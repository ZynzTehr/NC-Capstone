// e2e/assistance-worksheet.spec.ts
// Browser suite assistance-worksheet: rows A1 to A14 of ticket 21, at 360 by 740 with the clock fixed at 2026-12-02 unless a row says otherwise.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name, siteUrl } from '../app.config.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { checkedDate, firstStaleDay } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

test.use({ viewport: { width: 360, height: 740 } })

const ORIGIN = 'http://127.0.0.1:4173/'
const WORKSHEET_TITLE = 'Blank assistance worksheet'
const OFFER_HEADING = 'A worksheet to keep by hand'
const OFFER_LINE =
  'Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.'
const OFFER_BUTTON = 'Print the blank assistance worksheet'
const COPY_BY_HAND_LINE = 'If you cannot print it, copy it by hand from this screen.'
const STALE_WARNING = `This worksheet was last checked on ${longDate(checkedDate('assistance-worksheet'))}. That is more than 30 days ago. Check the official sources below for anything that has changed.`
const DIRECTORY_URL = 'https://www.usa.gov/state-social-services'
const STALE_BOTH_DAY =
  [firstStaleDay('california'), firstStaleDay('ca-san-mateo'), firstStaleDay('assistance-worksheet')]
    .toSorted()
    .at(-1) ?? '2027-01-11'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const main = (page: Page) => page.locator('main')
const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

async function stubPrint(page: Page, fail = false): Promise<void> {
  await page.addInitScript((shouldFail) => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
      if (shouldFail) throw new Error('print failed')
    }
  }, fail)
}

async function pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function tabToId(page: Page, id: string): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
    if ((await page.evaluate(() => document.activeElement?.id ?? '')) === id) return
  }
  throw new Error(`Tab never reached #${id}`)
}

async function tabStopsOfMain(page: Page): Promise<string[]> {
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
    const info = await page.evaluate(() => {
      const active = document.activeElement
      const region = document.querySelector('main')
      if (active === null || region === null || !region.contains(active)) return null
      return (active.getAttribute('aria-label') ?? active.textContent ?? '').trim()
    })
    if (info === null) return stops
    stops.push(info)
  }
  throw new Error(`Tab never left main after ${stops.length} stops: ${stops.join(', ')}`)
}

async function openStart(page: Page, day = '2026-12-02', failPrint = false): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await stubPrint(page, failPrint)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openWorksheetFromElsewhere(page: Page, day = '2026-12-02'): Promise<void> {
  await openStart(page, day)
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'Somewhere else')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await tabTo(page, OFFER_BUTTON)
  await page.keyboard.press('Enter')
  await expect(heading(page, WORKSHEET_TITLE)).toBeFocused()
}

async function expectOfferPresent(page: Page): Promise<void> {
  const offer = main(page)
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: OFFER_HEADING, exact: true }) })
  await expect(offer).toHaveCount(1)
  await expect(offer.getByText(OFFER_LINE, { exact: true })).toBeVisible()
  await expect(offer.getByRole('button', { name: OFFER_BUTTON, exact: true })).toBeVisible()
  await expect(offer.locator('input, select, textarea')).toHaveCount(0)
}

test('A1 keyboard path from Start through Somewhere else opens worksheet with zero typing', async ({ page, a11y }) => {
  await openWorksheetFromElsewhere(page)
  await expect(page).toHaveTitle(`Sheet preview - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  expect(await page.evaluate(() => history.state as unknown)).toEqual({
    app: true,
    screen: 'sheet',
    load: expect.stringMatching(/^[0-9a-f]{16}$/),
  })
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
  await expect(main(page).locator('input, select, textarea')).toHaveCount(0)
  await a11y.check('sheet/empty')
})

test('A2 worksheet opened from chooser and from Somewhere else are character-for-character equal', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A2 repeats the preview that A1 checks')
  await openStart(page)
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, OFFER_BUTTON)
  await page.keyboard.press('Enter')
  await expect(heading(page, WORKSHEET_TITLE)).toBeFocused()
  const fromChooser = (await sheetOf(page).textContent()) ?? ''
  expect(fromChooser.length).toBeGreaterThan(200)

  await page.goBack()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'Somewhere else')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await tabTo(page, OFFER_BUTTON)
  await page.keyboard.press('Enter')
  await expect(heading(page, WORKSHEET_TITLE)).toBeFocused()
  const fromElsewhere = (await sheetOf(page).textContent()) ?? ''
  expect(fromElsewhere).toBe(fromChooser)
})

test('A3 chooser, California (empty and San Mateo County) and Somewhere else all offer the worksheet in order', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await expectOfferPresent(page)
  expect(await tabStopsOfMain(page)).toEqual(['California · CalFresh', 'Somewhere else', OFFER_BUTTON, 'Back to start'])
  await a11y.check('routes/filled')

  await heading(page, 'Choose my assistance route').focus()
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expectOfferPresent(page)
  await expect(page.getByLabel('ZIP code', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Choose my county instead', { exact: true })).toBeVisible()
  await expect(main(page).locator('h2')).toHaveText([
    OFFER_HEADING,
    'Food needed before benefits arrive',
    'Official sources',
  ])

  await tabToId(page, 'county-list')
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'San Mateo County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
  await expectOfferPresent(page)
  await expect(main(page).locator('h2')).toHaveText([
    'CalFresh, San Mateo County',
    OFFER_HEADING,
    'Food needed before benefits arrive',
    'Official sources',
  ])
  await a11y.check('food/filled')

  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'Somewhere else')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expectOfferPresent(page)
  await expect(main(page).locator('h2')).toHaveText([
    'Find the official starting point',
    OFFER_HEADING,
    'Food needed before benefits arrive',
    'Official sources',
  ])
  expect(await tabStopsOfMain(page)).toEqual([
    'Open the official state agency directory (opens the official site in a new tab)',
    OFFER_BUTTON,
    'Open USAGov emergency food help (opens the official site in a new tab)',
    'Print this route card',
    'Print the food checklist',
    'Record what happened',
    'Choose a different place',
  ])
})

test('A4 preview lists all twelve sections, both tables, disclaimers, screen-only copy line and no place words', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A4 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  await expect(page.locator('[data-sheet-section] > h2')).toHaveText([
    'About this worksheet',
    'Dates from my notice',
    'Items my notice asks for',
    'Dates and receipts I do not have',
    'Asking for help',
    'Interview',
    'Questions to ask the agency',
    'Before a trip',
    'Ways to send proof or follow up',
    'If I cannot use any of these',
    'My next check',
    'Official sources',
  ])

  const itemsTable = page.locator('[data-sheet-section] table', {
    has: page.locator('caption', { hasText: 'Requested items' }),
  })
  await expect(itemsTable.locator('thead th')).toHaveText([
    'Item',
    'Have it',
    'Handed in',
    'Need help',
    'Receipt held',
    'Agency accepted',
  ])
  await expect(itemsTable.locator('tbody tr')).toHaveCount(6)

  const waysTable = page.locator('[data-sheet-section] table', {
    has: page.locator('caption', { hasText: 'What each way needs' }),
  })
  await expect(waysTable.locator('tbody tr td:first-child')).toHaveText(['Upload', 'Fax', 'Mail', 'Another visit'])

  const sheetText = (await sheetOf(page).textContent()) ?? ''
  expect(sheetText).toContain('It is optional.')
  expect(sheetText).toContain(
    'It is not an official form, substitute proof, an eligibility decision or a confirmed appointment.',
  )
  await expect(main(page).getByText(COPY_BY_HAND_LINE, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy by hand instead' })).toHaveCount(0)

  for (const forbidden of ['San Mateo', 'CalFresh', 'California', 'Indiana', 'DFR', 'BenefitsCal', 'Second Harvest']) {
    expect(sheetText).not.toContain(forbidden)
  }
})

test('A5 print media layout has 44 blanks, 15 write-in lines >= 30px, avoid breaks, black-on-white and >= 16px type', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A5 checks print media on the screen that A1 checks')
  await openWorksheetFromElsewhere(page)
  await page.emulateMedia({ media: 'print' })

  await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · ${WORKSHEET_TITLE}`)
  await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
  const footer = page.locator('[data-sheet-footer]')
  await expect(footer).toContainText(siteUrl)
  await expect(footer).toContainText('Print date: 2026-12-02')
  await expect(footer).toContainText('Versions: assistance-worksheet v1')
  await expect(footer).toContainText('Self-prepared and user-reported')

  const report = await page.evaluate(() => {
    const strip = document.querySelector('[data-sheet-strip]')
    const sheet = strip?.parentElement
    if (sheet === null || sheet === undefined) throw new Error('missing sheet')
    const sectionBreaks = [...sheet.querySelectorAll('[data-sheet-section]')].map(
      (el) => getComputedStyle(el).breakInside,
    )
    const rowBreaks = [...sheet.querySelectorAll('[data-sheet-row]')].map((el) => getComputedStyle(el).breakInside)
    const blankHeights = [...sheet.querySelectorAll('[data-sheet-blank]')].map(
      (el) => el.getBoundingClientRect().height,
    )
    const writeInHeights = [...sheet.querySelectorAll('div[data-sheet-row]:empty')].map(
      (el) => el.getBoundingClientRect().height,
    )
    const badColors: string[] = []
    const badBackgrounds: string[] = []
    const smallFonts: string[] = []
    for (const el of [sheet, ...sheet.querySelectorAll('*')]) {
      const style = getComputedStyle(el)
      if (style.color !== 'rgb(0, 0, 0)') badColors.push(`${el.tagName}:${style.color}`)
      if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'rgb(255, 255, 255)') {
        badBackgrounds.push(`${el.tagName}:${style.backgroundColor}`)
      }
      const hasOwnText = [...el.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
      )
      if (hasOwnText && Number.parseFloat(style.fontSize) < 16) {
        smallFonts.push(`${el.tagName}:${style.fontSize}`)
      }
    }
    const disallowed = sheet.querySelectorAll('a, img, svg, canvas').length
    return { sectionBreaks, rowBreaks, blankHeights, writeInHeights, badColors, badBackgrounds, smallFonts, disallowed }
  })

  expect(report.sectionBreaks.length).toBe(12)
  expect(report.sectionBreaks.every((value) => value === 'avoid')).toBe(true)
  expect(report.rowBreaks.length).toBeGreaterThan(0)
  expect(report.rowBreaks.every((value) => value === 'avoid')).toBe(true)
  expect(report.blankHeights).toHaveLength(44)
  for (const height of report.blankHeights) expect(height).toBeGreaterThanOrEqual(30)
  expect(report.writeInHeights).toHaveLength(15)
  for (const height of report.writeInHeights) expect(height).toBeGreaterThanOrEqual(30)
  expect(report.badColors).toEqual([])
  expect(report.badBackgrounds).toEqual([])
  expect(report.smallFonts).toEqual([])
  expect(report.disallowed).toBe(0)
})

test('A6 Chromium Letter PDF prints on 4 pages or fewer and records pdf-pages', async ({ page, browserName, a11y }) => {
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')
  a11y.notApplicable('A6 prints the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  const dir = 'artifacts/assistance-worksheet'
  const file = `${dir}/assistance-worksheet.pdf`
  mkdirSync(dir, { recursive: true })
  writeFileSync(file, pdf)
  expect(statSync(file).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: String(pages) })
  expect(pages).toBeGreaterThan(0)
  expect(pages).toBeLessThanOrEqual(4)
})

test('A7 missing-proof, no-phone case has every distinct box, checklist, date row and question with no form fields', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A7 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  const itemsTable = page.locator('[data-sheet-section] table', {
    has: page.locator('caption', { hasText: 'Requested items' }),
  })
  const rows = itemsTable.locator('tbody tr')
  await expect(rows).toHaveCount(6)
  for (let i = 0; i < 6; i += 1) {
    await expect(rows.nth(i).locator('[data-sheet-blank]')).toHaveCount(6)
  }

  const interview = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'Interview' }),
  })
  await expect(interview.locator('li')).toHaveText([
    'Interview not arranged',
    'Interview requested',
    'Interview scheduled',
  ])

  const dates = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'Dates from my notice' }),
  })
  await expect(dates.locator('[data-sheet-row]')).toHaveCount(3)
  await expect(dates).toContainText('Date I report that I filed')
  await expect(dates).toContainText('Date on the notice')
  await expect(dates).toContainText('Proof due date on the notice')

  const check = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'My next check' }),
  })
  await expect(check.locator('[data-sheet-row]')).toHaveCount(1)
  await expect(check).toContainText('Date I chose to check again')

  const questions = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'Questions to ask the agency' }),
  })
  await expect(questions.locator('li')).toHaveCount(6)
  await expect(questions).toContainText(
    'If I have no job or no wages, so there is no paystub, which evidence applies to me?',
  )
  await expect(page.locator('input, textarea, select')).toHaveCount(0)
})

test('A8 unknown dates, missing receipt and no paystub wording present with no required fields', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A8 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  const sheet = sheetOf(page)
  await expect(sheet).toContainText('Copy these from the notice. Write not known for a date you do not have.')
  await expect(sheet).toContainText(
    'An unknown date, a missing receipt or no paystub does not stop you from writing down what you did.',
  )
  await expect(sheet).toContainText('Dates I do not know, and receipts or items I do not have')
  await expect(sheet).toContainText('A request for help getting proof is a request. It is not proof.')
  await expect(sheet.locator('[required], [aria-required]')).toHaveCount(0)
})

test('A9 unresolved follow-up section holds checklist item, write-in and non-promise paragraph', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A9 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  const unresolved = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'If I cannot use any of these' }),
  })
  await expect(unresolved.locator('li')).toHaveText(['Access unresolved: I cannot use any of these ways yet'])
  await expect(unresolved).toContainText('What stands in the way')
  await expect(unresolved).toContainText(
    'No answer is not a denial, a new application, a deadline extension or money received. Marking access unresolved does not promise a response or change your application or your money.',
  )
})

test('A10 worksheet from Inyo County matches Somewhere else and carries no place detail', async ({ page, a11y }) => {
  a11y.notApplicable('A10 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  const fromElsewhere = (await sheetOf(page).textContent()) ?? ''

  await openStart(page)
  await page.getByRole('button', { name: 'Start food assistance', exact: true }).click()
  await page.getByRole('button', { name: 'California · CalFresh', exact: true }).click()
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'Inyo County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County', exact: true })).toBeVisible()
  await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
  await expect(heading(page, WORKSHEET_TITLE)).toBeFocused()
  const fromInyo = (await sheetOf(page).textContent()) ?? ''
  expect(fromInyo).toBe(fromElsewhere)
  for (const absent of ['Inyo', 'CalFresh', 'BenefitsCal', 'cafoodbanks']) {
    expect(fromInyo).not.toContain(absent)
  }
  const sectionTexts = await page.locator('[data-sheet-section]').allTextContents()
  const urls = sectionTexts.join(' ').match(/https?:\/\/\S+/g) ?? []
  expect(urls).toEqual([DIRECTORY_URL])
  const ways = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'Ways to send proof or follow up' }),
  })
  await expect(ways).toContainText(
    'This sheet does not say which of these your agency takes. Ask the agency. Write yes, no or not known in each box.',
  )
})

for (const failPrint of [false, true]) {
  test(`A11 print ${failPrint ? 'throwing' : 'counting'} leaves work intact, no FICTIONAL strip and no Day 1 lock`, async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A11 repeats screens that A1 and entry suites check')
    await openStart(page, '2026-12-02', failPrint)
    await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
    await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await page.getByRole('button', { name: 'Start food assistance', exact: true }).click()
    await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(heading(page, WORKSHEET_TITLE)).toBeFocused()

    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
    expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
    await expect(page.getByRole('status')).toHaveText('If nothing printed, your work is still here.')
    await expect(heading(page, WORKSHEET_TITLE)).toBeVisible()
    await expect(page.locator('[data-sheet-section]')).toHaveCount(12)
    await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
    await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
    expect((await main(page).textContent()) ?? '').not.toMatch(/printed successfully|has been printed|was printed/i)

    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
    await expect(page.getByLabel('Day 1: the day I counted this money', { exact: true })).toBeVisible()
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
  })
}

test('A12 stale worksheet keeps all sections with warning first, and stale California still offers it', async ({
  page,
  a11y,
}) => {
  await openWorksheetFromElsewhere(page, STALE_BOTH_DAY)
  const about = page.locator('[data-sheet-section]', {
    has: page.locator('h2', { hasText: 'About this worksheet' }),
  })
  await expect(about.locator('p').first()).toHaveText(STALE_WARNING)
  await expect(page.locator('[data-sheet-section] > h2')).toHaveCount(12)
  await expect(about).toContainText('It is optional.')
  await a11y.check('sheet/stale')

  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await tabToId(page, 'county-list')
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'San Mateo County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
  await expectOfferPresent(page)
  const warningY =
    (
      await main(page)
        .getByText(/more than 30 days ago/)
        .last()
        .boundingBox()
    )?.y ?? -1
  const offerY = (await main(page).getByRole('heading', { level: 2, name: OFFER_HEADING }).boundingBox())?.y ?? -1
  expect(warningY).toBeGreaterThan(0)
  expect(offerY).toBeGreaterThan(warningY)
  await a11y.check('food/stale')
})

test('A13 preview tab stops in main at 360px, no horizontal scroll, and Back to start returns to Start', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('A13 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  expect(await tabStopsOfMain(page)).toEqual([
    'Print this sheet',
    'Back to start',
    'Requested items',
    'What each way needs',
  ])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  )
  await heading(page, WORKSHEET_TITLE).focus()
  await tabTo(page, 'Back to start')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
})

test('A14 Back, Forward and reload behave without requests or storage', async ({ page, a11y }) => {
  a11y.notApplicable('A14 repeats the preview that A1 checks')
  await openWorksheetFromElsewhere(page)
  await page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))

  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await page.goForward()
  await expect(heading(page, WORKSHEET_TITLE)).toBeFocused()
  expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
  expect(requests).toEqual([])

  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.goForward()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
})
