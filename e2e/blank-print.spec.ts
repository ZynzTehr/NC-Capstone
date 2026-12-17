// e2e/blank-print.spec.ts
// Browser suite blank-print: rows P1 to P12, at 360 by 740, with the clock fixed at 2026-12-02 and window.print stubbed.
// Row EU22 of ticket 38 is the last test: the blank week sheet holds none of the person's choices, so it gains no way back.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name, siteUrl } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import { openWeekSheet } from './support/picture-helpers.ts'
import { E2E_ORIGIN } from './support/ports.ts'

test.use({ viewport: { width: 360, height: 740 } })

const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const ORIGIN = E2E_ORIGIN
const HEADINGS = [
  'Balances and plan dates',
  'Costs and day by day',
  'First gap and payment limits',
  'Requests',
  'What happened',
  'Next official step',
  'To continue on the website',
  'Notes by hand',
]
const PDF_PATH = 'artifacts/blank-print/blank-week-sheet.pdf'

const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

/** Replaces window.print before any page script runs. The stub counts its calls, or throws. */
async function stubPrint(page: Page, throws = false): Promise<void> {
  await page.addInitScript((shouldThrow) => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
      if (shouldThrow) throw new Error('print is not available')
    }
  }, throws)
}
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function openStart(page: Page, options: { throws?: boolean } = {}): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await stubPrint(page, options.throws === true)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openPreview(page: Page, options: { throws?: boolean } = {}): Promise<void> {
  await openStart(page, options)
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
}

test('P1 Start offers the blank sheet and opens the preview with nothing typed', async ({ page, a11y }) => {
  a11y.notApplicable('P1 repeats Start, which S1 checks')
  await openStart(page)
  await expect(page.getByRole('button', { name: 'Blank worksheet', exact: true })).toBeVisible()
  // Start has its own row, so the foot leaves its link out here (ticket 61, stage 3b, U2 A).
  await expect(page.locator('footer').getByRole('button', { name: 'Blank sheet to print' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  expect(page.url()).toBe(ORIGIN)
  await expect(page).toHaveTitle(`Sheet preview - ${name}`)
})

test('P1 the foot action opens the preview from a screen with no blank-sheet button of its own', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('P1 repeats the preview, which P10 checks')
  await openStart(page)
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await page.locator('footer').getByRole('button', { name: 'Blank sheet to print' }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
})

test('P2 the preview shows the eight sections and the sixteen lines', async ({ page, a11y }) => {
  await openPreview(page)
  await expect(page.getByText('This is what the printer gets. The sheet prints whole.')).toBeVisible()
  await expect(page.locator('[data-sheet-section] > h2')).toHaveText(HEADINGS)
  const dayTable = page.locator('caption', { hasText: 'Day by day' }).locator('..')
  await expect(dayTable.locator('tbody tr')).toHaveCount(21)
  const numbers = page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
  await expect(numbers).toHaveText(Array.from({ length: 16 }, (_, index) => String(index + 1)))
  await expect(page.locator('main input, main select, main textarea')).toHaveCount(0)
  await expect(page.locator('main').getByRole('checkbox')).toHaveCount(0)
  await a11y.check('sheet/empty')
})

test('P3 under print media only the sheet is visible, with its strip and footer', async ({ page, a11y }) => {
  a11y.notApplicable('P3 repeats the preview, which P10 checks')
  await openPreview(page)
  await page.emulateMedia({ media: 'print' })
  const strip = page.locator('[data-sheet-strip]')
  await expect(strip).toBeVisible()
  await expect(strip).toHaveText(`${name} · Blank week sheet`)
  await expect(strip).not.toContainText('FICTIONAL')
  const footer = page.locator('[data-sheet-footer]')
  await expect(footer).toBeVisible()
  await expect(footer).toContainText(siteUrl)
  await expect(footer).toContainText('Print date: 2026-12-02')
  await expect(footer).toContainText('Self-prepared and user-reported')
  await expect(heading(page, 'Blank week sheet')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeHidden()
  await expect(page.getByRole('status')).toBeHidden()
  await expect(page.locator('header').first()).toBeHidden()
  await expect(page.locator('footer').first()).toBeHidden()
  await expect(page.locator('#demonstration-notice')).toBeHidden()
})

test('P4 rows and sections do not split under print media', async ({ page, a11y }) => {
  a11y.notApplicable('P4 repeats the preview, which P10 checks')
  await openPreview(page)
  await page.emulateMedia({ media: 'print' })
  const values = await page.evaluate(() => ({
    // The day table and the return block are each taller than a page, so they may break between rows.
    sections: [...document.querySelectorAll('[data-sheet-section]')]
      .filter((el) => !['sheet-costs', 'sheet-returnBlock'].includes(el.getAttribute('aria-labelledby') ?? ''))
      .map((el) => getComputedStyle(el).breakInside),
    rows: [...document.querySelectorAll('[data-sheet-row]')].map((el) => getComputedStyle(el).breakInside),
  }))
  expect(values.sections).toHaveLength(6)
  expect(values.rows.length).toBeGreaterThan(80)
  expect(new Set([...values.sections, ...values.rows])).toEqual(new Set(['avoid']))
})

test('P5 the paper is black on white, plain and large enough', async ({ page, a11y }) => {
  a11y.notApplicable('P5 repeats the preview, which P10 checks')
  await openPreview(page)
  await page.emulateMedia({ media: 'print' })
  const found = await page.evaluate(() => {
    const strip = document.querySelector('[data-sheet-strip]')
    const sheet = strip?.parentElement
    if (sheet === null || sheet === undefined) return null
    const all = [sheet, ...sheet.querySelectorAll('*')]
    const colours = new Set<string>()
    const backgrounds = new Set<string>()
    const small: string[] = []
    for (const element of all) {
      const style = getComputedStyle(element)
      colours.add(style.color)
      backgrounds.add(style.backgroundColor)
      const ownText = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
      )
      if (ownText && parseFloat(style.fontSize) < 16) small.push(`${element.tagName} ${style.fontSize}`)
    }
    const heights = (selector: string) =>
      [...sheet.querySelectorAll(selector)].map((element) => element.getBoundingClientRect().height)
    return {
      colours: [...colours],
      backgrounds: [...backgrounds],
      small,
      media: sheet.querySelectorAll('img, svg, canvas, a').length,
      blanks: heights('[data-sheet-blank]'),
      ruled: heights('div[data-sheet-row]:empty'),
    }
  })
  expect(found).not.toBeNull()
  expect(found?.colours).toEqual(['rgb(0, 0, 0)'])
  expect(
    (found?.backgrounds ?? []).filter((value) => value !== 'rgba(0, 0, 0, 0)' && value !== 'rgb(255, 255, 255)'),
  ).toEqual([])
  expect(found?.small).toEqual([])
  expect(found?.media).toBe(0)
  expect(found?.blanks.length).toBeGreaterThan(100)
  expect(Math.min(...(found?.blanks ?? [0]))).toBeGreaterThanOrEqual(30)
  expect(found?.ruled.length).toBeGreaterThan(0)
  expect(Math.min(...(found?.ruled ?? [0]))).toBeGreaterThanOrEqual(30)
})

test('P6 Print this sheet calls print once and says only what is known', async ({ page, a11y }) => {
  await openPreview(page)
  await expect(page.getByRole('status')).toHaveText('')
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await expect(heading(page, 'Blank week sheet')).toBeVisible()
  await expect(page.getByText(/printed successfully|has been printed|was printed/i)).toHaveCount(0)
  await a11y.check('sheet/after-print')
})

test('P7 a print call that throws gives the same line and no error screen', async ({ page, a11y }) => {
  a11y.notApplicable('P7 repeats the after-print state, which P6 checks')
  await openPreview(page, { throws: true })
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await expect(heading(page, 'Blank week sheet')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
})

test('P8 Copy by hand instead shows the return block as large plain text', async ({ page, a11y }) => {
  await openPreview(page)
  await page.evaluate(() => {
    Reflect.set(window, 'mark', 'still here')
  })
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await expect(page).toHaveTitle(`Copy by hand - ${name}`)
  const text = page.locator('main pre')
  const content = (await text.textContent()) ?? ''
  expect(content.split('\n')[0]).toBe('To continue on the website')
  expect(content.split('\n')).toContain('1. Plan start, Day 1 (a date): ________')
  const size = await text.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
  expect(size).toBeGreaterThanOrEqual(24)
  await a11y.check('copy/empty')
  await page.getByRole('button', { name: 'Back to the sheet' }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
})

test('P9 the blank sheet prints to a PDF, and its pages are counted', async ({ page, browserName, a11y }) => {
  a11y.notApplicable('P9 repeats the preview, which P10 checks')
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')
  await openPreview(page)
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/blank-print', { recursive: true })
  writeFileSync(PDF_PATH, pdf)
  expect(statSync(PDF_PATH).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: String(pages) })
  // The default mechanism prints the blank sheet on 10 pages. A layout change that adds or drops one is noticed here.
  expect(pages).toBe(10)
})

test('P11 Back, Forward and a reload', async ({ page, a11y }) => {
  a11y.notApplicable('P11 repeats screens that P1 and P2 check')
  await openPreview(page)
  await page.evaluate(() => {
    Reflect.set(window, 'mark', 'still here')
  })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.goForward()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
  expect(requests).toEqual([])
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.goForward()
  await expect(heading(page, START_HEADING)).toBeVisible()
})

function shape(state: unknown): { keys: string[]; screen: unknown } {
  const record = state !== null && typeof state === 'object' ? Object.fromEntries(Object.entries(state)) : {}
  return { keys: Object.keys(record).toSorted(), screen: record['screen'] }
}

test('P12 the entry holds only the marker, a screen id and the load id', async ({ page, a11y }) => {
  a11y.notApplicable('P12 repeats screens that P2 and P8 check')
  await openPreview(page)
  const read = () => entryState(page)
  expect(shape(await read())).toEqual({ keys: ['app', 'load', 'screen'], screen: 'sheet' })
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  expect(shape(await read())).toEqual({ keys: ['app', 'load', 'screen'], screen: 'copy' })
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
  expect(stored).toBe(0)
})

test('P13 the foot action on the preview shows a fresh blank sheet', async ({ page, a11y }) => {
  a11y.notApplicable('P13 repeats the preview, which P2 checks')
  await openPreview(page)
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await page.locator('footer').getByRole('button', { name: 'Blank sheet to print' }).click()
  await expect(page.getByRole('status')).toHaveText('')
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await expect(page).toHaveTitle(`Sheet preview - ${name}`)
})

test('P14 no two regions on the preview share a name', async ({ page, a11y }) => {
  a11y.notApplicable('P14 repeats the preview, which P2 checks')
  await openPreview(page)
  const names = await page.evaluate(() =>
    [...document.querySelectorAll('section[aria-label], section[aria-labelledby]')].map((el) => {
      const labelled = el.getAttribute('aria-labelledby')
      return (
        el.getAttribute('aria-label') ??
        (labelled === null ? '' : (document.getElementById(labelled)?.textContent ?? ''))
      )
    }),
  )
  expect(names.length).toBeGreaterThan(8)
  expect(new Set(names).size).toBe(names.length)
})

test('P15 the footer never cuts text, even with a long versions list', async ({ page, a11y }) => {
  a11y.notApplicable('P15 repeats the preview, which P2 checks')
  await openPreview(page)
  await page.emulateMedia({ media: 'print' })
  const longList = Array.from({ length: 30 }, (_, index) => `record${index} v${index}`).join(', ')
  expect(longList.length).toBeGreaterThanOrEqual(300)
  const found = await page.locator('[data-sheet-footer]').evaluate((footer, list) => {
    footer.textContent = `Versions: ${list} · Self-prepared and user-reported`
    const style = getComputedStyle(footer)
    return { overflow: style.overflow, clipped: footer.scrollHeight > footer.clientHeight }
  }, longList)
  expect(found).toEqual({ overflow: 'visible', clipped: false })
  await expect(page.locator('[data-sheet-footer]')).toContainText('Self-prepared and user-reported')
})

test('EU22 a blank week sheet preview gains no way back, with or without work in memory', async ({ page, a11y }) => {
  a11y.notApplicable('EU22 repeats the preview, which P2 checks')
  const buttons = ['Print this sheet', 'Copy by hand instead', 'Back to start']
  const expectNoWayBack = async () => {
    await expect(page.locator('main').getByRole('button')).toHaveText(buttons)
    for (const label of ['Change what prints', 'Back to food assistance']) {
      await expect(page.getByRole('button', { name: label })).toHaveCount(0)
    }
  }
  await openPreview(page)
  await expectNoWayBack()
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expectPicture(page)
  await page.locator('[data-guide-header] header button').click()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await page.locator('footer').getByRole('button', { name: 'Blank sheet to print', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await expectNoWayBack()
  // A filled week sheet is held, then the blank sheet takes its place from the week sheet's own button (the foot has no link there).
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
  await page.locator('main').getByRole('button', { name: 'Use a blank handwriting sheet', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await expectNoWayBack()
})
