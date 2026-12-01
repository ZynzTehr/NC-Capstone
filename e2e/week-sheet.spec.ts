// e2e/week-sheet.spec.ts
// Browser suite week-sheet: rows K1 to K12, at 360 by 740 unless a row says otherwise, with the clock fixed at
// 2026-12-01 noon and window.print stubbed. Row K2 ends on a filled preview built from typed input.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { addCost, press, typeBalances, typeDana } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const AFTER_PRINT = 'If nothing printed, copy the boxed lines by hand. Your work is still here.'
const PLAN_LINE = 'Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)'
const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`
const CHECK_LINE = 'Before I open this link: print or copy my work. This page can lose it while I am away.'
const RETURN_LABEL = 'Return values, to continue on the website'
const APPLICATION_LABEL = 'Facts for an official application (money on hand, not income)'
const SECTION_LABELS = [
  'Balances and plan dates',
  'Costs and the day-by-day table',
  'First gap and payment restrictions',
  RETURN_LABEL,
  'Handwriting space',
]
const FAMILY_LINE =
  '12. Family contribution: $60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')
const returnNumbers = (page: Page) =>
  page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))
const list = (page: Page) => page.getByRole('group', { name: 'What prints on my sheet' })

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function openSheetScreen(page: Page): Promise<void> {
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
}

async function openPreview(page: Page): Promise<void> {
  await press(page, 'Preview and print')
  await expect(page).toHaveTitle(`Sheet preview - ${name}`)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
}

/** Writes the Letter PDF of the open preview in Chromium, the only browser with page.pdf, and notes its page count. */
async function writePdf(page: Page, path: string): Promise<void> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/week-sheet', { recursive: true })
  writeFileSync(path, pdf)
  expect(statSync(path).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${pages}` })
}

/** The preview's own words: the plan line, the check line and the return block, as page text. */
async function expectFilledSheet(page: Page): Promise<void> {
  await expect(page.getByText(PLAN_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
  await expect(returnNumbers(page)).toHaveText(Array.from({ length: 12 }, (_, index) => String(index + 1)))
  const block = page.locator('section[aria-labelledby="sheet-returnBlock"]')
  await expect(block).toContainText('Family contribution')
  await expect(block).toContainText('Day: Tue Dec 15, 2026; Amount: I don')
  await expect(block).toContainText('None used on this sheet')
}

async function openTypedDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await typeDana(page, entryCounter())
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => {
      const active = document.activeElement
      const named = active instanceof HTMLInputElement ? active.labels?.[0]?.textContent : active?.textContent
      return (named ?? '').trim()
    })
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

test('K1 the Dana example opens as a filled sheet, marked FICTIONAL, and prints to a PDF', async ({ page, a11y }) => {
  await loadDana(page)
  await expect(page.getByRole('button', { name: 'My week sheet', exact: true })).toBeVisible()
  await openSheetScreen(page)
  await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$178')
  await expect(page.getByText('End of plan, Day 14, Mon Dec 14', { exact: true }).locator('..')).toContainText(
    `${MINUS}$37 short`,
  )
  await expect(page.getByText('First short day', { exact: true }).locator('..')).toContainText(
    `Day 11, Fri Dec 11, ${MINUS}$7 short`,
  )
  await a11y.check('week-sheet/fictional')
  await openPreview(page)
  await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet · FICTIONAL`)
  await expect(page.getByText('This is what the printer gets.', { exact: true })).toBeVisible()
  await expectFilledSheet(page)
  await writePdf(page, 'artifacts/week-sheet/k1-dana-example.pdf')
})

test('K2 Dana typed through the entry screen gives the same sheet, without FICTIONAL', async ({ page, a11y }) => {
  await openTypedDana(page)
  await openSheetScreen(page)
  await a11y.check('week-sheet/filled')
  await openPreview(page)
  await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet`)
  await expectFilledSheet(page)
  await expect(page.getByText('Family contribution', { exact: true }).first()).toBeVisible()
  await writePdf(page, 'artifacts/week-sheet/k2-dana-typed.pdf')
  await a11y.check('sheet/filled')
})

test('K3 the first print fixes the plan dates and a print call leaves the work in place', async ({ page, a11y }) => {
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await page.getByRole('button', { name: 'Back to start' }).click()
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
  await expect(page.getByLabel('Day 1: the day I counted this money')).toHaveCount(0)
  await a11y.check('sheet/after-print')
})

test('K4 leaving the return values off keeps them in the copy-by-hand view', async ({ page, a11y }) => {
  a11y.notApplicable('K4 repeats the screen and the preview, which K1 and K2 check')
  await loadDana(page)
  await openSheetScreen(page)
  await list(page).getByRole('checkbox', { name: RETURN_LABEL, exact: true }).uncheck()
  await openPreview(page)
  await expect(page.locator('[data-sheet-section] > h2')).toHaveText([
    'My week sheet',
    'Balances and plan dates',
    'Costs and day by day',
    'First gap and payment limits',
    'Notes by hand',
  ])
  await expect(page.getByText('To continue on the website')).toHaveCount(0)
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  const text = (await page.locator('main pre').textContent()) ?? ''
  expect(text.split('\n')).toContain('1. Plan start, Day 1: Tue Dec 1, 2026')
  expect(text.split('\n')).toContain(FAMILY_LINE)
  expect(text.split('\n')).toContain(`Check: ${CHECK_DANA}`)
})

test('K5 the application facts print only when chosen', async ({ page, a11y }) => {
  a11y.notApplicable('K5 repeats the screen and the preview, which K1 and K2 check')
  await loadDana(page)
  await openSheetScreen(page)
  await expect(page.getByRole('group', { name: 'Which facts print' })).toHaveCount(0)
  await list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).check()
  const facts = page.getByRole('group', { name: 'Which facts print' })
  await expect(facts.getByRole('checkbox', { checked: true })).toHaveCount(0)
  await facts.getByRole('checkbox', { name: 'Cash on hand', exact: true }).check()
  await openPreview(page)
  const summary = page.locator('section[aria-labelledby="sheet-applicationSummary"]')
  await expect(summary).toContainText('Money on hand, not income')
  await expect(summary).toContainText('Cash on hand')
  await expect(summary).toContainText('$140')
  await expect(summary).not.toContainText('Card money')
})

test('K6 with nothing ticked the screen stays and says so beside the list', async ({ page, a11y }) => {
  await loadDana(page)
  await openSheetScreen(page)
  for (const label of SECTION_LABELS) await list(page).getByRole('checkbox', { name: label, exact: true }).uncheck()
  await press(page, 'Preview and print')
  await expect(heading(page, 'My week sheet')).toBeVisible()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  await expect(list(page).getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Choose at least one part to print.')
  await expect(list(page).getByRole('checkbox').first()).toBeFocused()
  await a11y.check('week-sheet/error')
  await list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).check()
  await expect(page.getByRole('status')).toHaveText('')
})

test('K7 a cost with no known amount keeps its line in the check line and the plain text', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, {
    label: 'Phone',
    amount: 'unknown',
    day: 'Day 3, Thu Dec 3',
    permitted: 'Cash only',
  })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await openSheetScreen(page)
  await a11y.check('week-sheet/partial')
  await openPreview(page)
  const line =
    'End of plan, Day 14, Mon Dec 14: $100 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.'
  await expect(page.getByText(line, { exact: true })).toBeVisible()
  await expect(
    page.locator('[data-sheet-row]').filter({ hasText: 'does not include: Phone, amount not known' }).first(),
  ).toBeVisible()
  await writePdf(page, 'artifacts/week-sheet/k7-partial.pdf')
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  const text = (await page.locator('main pre').textContent()) ?? ''
  expect(text).toContain('does not include: Phone, amount not known')
  expect(text.split('\n')).toContain(`Check: ${line}`)
})

test('K8 Back from the preview keeps the session and the ticked parts', async ({ page, a11y }) => {
  a11y.notApplicable('K8 repeats the screen, which K1 checks')
  await loadDana(page)
  await openSheetScreen(page)
  await list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).uncheck()
  await openPreview(page)
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await printCalls(page)).toBe(1)
  await page.goBack()
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page.getByText('End of plan, Day 14, Mon Dec 14', { exact: true }).locator('..')).toContainText(
    `${MINUS}$37 short`,
  )
  for (const label of SECTION_LABELS) {
    const box = list(page).getByRole('checkbox', { name: label, exact: true })
    if (label === 'Handwriting space') await expect(box).not.toBeChecked()
    else await expect(box).toBeChecked()
  }
  await expect(list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true })).not.toBeChecked()
})

test('K9 every outside link is preceded by the print-or-copy line while work is held', async ({ page, a11y }) => {
  await loadDana(page)
  await page.getByRole('button', { name: 'Back to start' }).click()
  await press(page, 'Start food assistance')
  await page.getByRole('button', { name: /^San Mateo County/ }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  const links = await page.locator('main a').count()
  expect(links).toBeGreaterThan(0)
  await expect(page.getByText(CHECK_LINE, { exact: true })).toHaveCount(links)
  await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(links)
  const first = page.locator('main a').first()
  await expect(first.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
  await a11y.check('food/outside-link')
  await page.getByRole('button', { name: 'Print or copy my work first' }).first().click()
  await expect(heading(page, 'My week sheet')).toBeFocused()

  await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await press(page, 'Start food assistance')
  await page.getByRole('button', { name: /^San Mateo County/ }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  expect(await page.locator('main a').count()).toBe(links)
  await expect(page.getByText(CHECK_LINE, { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(0)
})

test('K10 the error screen shows the return values while the clock is broken', async ({ page, a11y }) => {
  await loadDana(page)
  await page.getByRole('button', { name: 'Back to start' }).click()
  await page.getByRole('button', { name: 'Back to my money picture' }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.evaluate(() => {
    const dates: object = Object.getPrototypeOf(new Date())
    Reflect.set(window, 'savedGetter', Object.getOwnPropertyDescriptor(dates, 'getFullYear'))
    Object.defineProperty(dates, 'getFullYear', {
      configurable: true,
      value: () => {
        throw new Error('planted by test')
      },
    })
  })
  await page.getByRole('button', { name: 'Print a blank week sheet' }).click()
  await expect(heading(page, 'Something went wrong on this screen')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
  const text = (await page.locator('main pre').textContent()) ?? ''
  const rows = text.split('\n')
  expect(rows.slice(0, 4)).toEqual(['My week sheet', PLAN_LINE, '', 'To continue on the website'])
  expect(rows).toContain('4. Cash: $140')
  expect(rows).toContain(`Check: ${CHECK_DANA}`)
  const returnBox = await page.locator('main pre').boundingBox()
  const back = await page.getByRole('button', { name: 'Go back to Start' }).boundingBox()
  expect((returnBox?.y ?? Infinity) < (back?.y ?? 0)).toBe(true)
  await a11y.check('error-screen/error')
  await page.evaluate(() => {
    const saved: PropertyDescriptor | undefined = Reflect.get(window, 'savedGetter')
    const dates: object = Object.getPrototypeOf(new Date())
    if (saved !== undefined) Object.defineProperty(dates, 'getFullYear', saved)
  })
  await page.getByRole('button', { name: 'Go back to Start' }).click()
  await page.getByRole('button', { name: 'Back to my money picture' }).click()
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText(`${MINUS}$37 short`)
})

test('K10b with no return values the error screen says so', async ({ page, a11y }) => {
  a11y.notApplicable('K10b repeats the error screen, which K10 checks')
  await openStart(page)
  await page.evaluate(() => {
    const dates: object = Object.getPrototypeOf(new Date())
    Reflect.set(window, 'savedGetter', Object.getOwnPropertyDescriptor(dates, 'getFullYear'))
    Object.defineProperty(dates, 'getFullYear', {
      configurable: true,
      value: () => {
        throw new Error('planted by test')
      },
    })
  })
  await press(page, 'Print a blank week sheet')
  await expect(heading(page, 'Something went wrong on this screen')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
  await expect(page.getByText('There are no return values to copy yet.', { exact: true })).toBeVisible()
  await expect(page.locator('main pre')).toHaveCount(0)
})

test('K11 under print media at Letter size the strip, the footer and the rules are in place', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K11 repeats the preview, which K1 checks')
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
  await expect(page.locator('[data-sheet-strip]')).toContainText('FICTIONAL')
  await expect(page.locator('[data-sheet-footer]')).toBeVisible()
  await expect(page.locator('[data-sheet-footer]')).toContainText('Self-prepared and user-reported')
  const found = await page.evaluate(() => {
    const sheet = document.querySelector('[data-sheet-strip]')?.parentElement
    if (sheet === null || sheet === undefined) return null
    const colours = new Set<string>()
    const backgrounds = new Set<string>()
    const small: string[] = []
    for (const element of [sheet, ...sheet.querySelectorAll('*')]) {
      const style = getComputedStyle(element)
      colours.add(style.color)
      backgrounds.add(style.backgroundColor)
      const own = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
      )
      if (own && parseFloat(style.fontSize) < 16) small.push(`${element.tagName} ${style.fontSize}`)
    }
    return {
      colours: [...colours],
      backgrounds: [...backgrounds],
      small,
      rows: [...document.querySelectorAll('[data-sheet-row]')].map((el) => getComputedStyle(el).breakInside),
      sections: [...document.querySelectorAll('[data-sheet-section]')]
        .filter((el) => !['sheet-costs', 'sheet-returnBlock'].includes(el.getAttribute('aria-labelledby') ?? ''))
        .map((el) => getComputedStyle(el).breakInside),
    }
  })
  expect(found?.rows.length).toBeGreaterThan(30)
  expect(new Set([...(found?.rows ?? []), ...(found?.sections ?? [])])).toEqual(new Set(['avoid']))
  expect(found?.colours).toEqual(['rgb(0, 0, 0)'])
  expect(
    (found?.backgrounds ?? []).filter((value) => value !== 'rgba(0, 0, 0, 0)' && value !== 'rgb(255, 255, 255)'),
  ).toEqual([])
  expect(found?.small).toEqual([])
})

for (const width of [360, 1280]) {
  test(`K12 the Dana example to a filled preview with the keyboard only, at ${width}px`, async ({ page, a11y }) => {
    a11y.notApplicable('K12 repeats screens that K1 checks')
    await page.setViewportSize({ width, height: 740 })
    await openStart(page)
    await tabTo(page, 'Try a fictional example')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    await tabTo(page, "Load Dana's example")
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await tabTo(page, 'My week sheet')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await tabTo(page, 'Handwriting space')
    await page.keyboard.press('Space')
    await expect(list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true })).not.toBeChecked()
    await tabTo(page, APPLICATION_LABEL)
    await page.keyboard.press('Space')
    await tabTo(page, 'Cash on hand')
    await page.keyboard.press('Space')
    await tabTo(page, 'Preview and print')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await expect(page).toHaveTitle(`Sheet preview - ${name}`)
    await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
    await expect(sheetOf(page).locator('[data-sheet-section] > h2').last()).toHaveText('To continue on the website')
    await tabTo(page, 'Print this sheet')
    await page.keyboard.press('Enter')
    expect(await printCalls(page)).toBe(1)
    await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(wide).toBe(false)
  })
}
