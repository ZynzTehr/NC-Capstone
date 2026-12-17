// e2e/04-food-assistance.spec.ts

import {
  name as assistanceWorksheet_name,
  name as foodEntryOnly_name,
  name as recordWhatHappened_name,
  siteUrl,
} from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { findBannedPhrases } from '../src/content/banned-phrases.ts'
import { longDate } from '../src/content/dates.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/content/register-dates.ts'
import { withdrawnNotice } from '../src/content/strings.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, expectPicture, START_HEADING } from './support/a11y-states.ts'
import { openAbout } from './support/about-dialog.ts'
import {
  dateControl,
  entryCounter,
  type EntryCounter,
  pickDate,
  pickOption,
  selectControl,
} from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  backToStart,
  editFromPicture,
  findListDay,
  openDailyPlan,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { E2E_ORIGIN } from './support/ports.ts'
import { addCost, type CostSpec, DAY_1, ensureCheck, press, typeBalances } from './support/typed-dana.ts'
import { chooseIncomeKind, payBox } from './support/typed-income.ts'
import {
  CARD_RECORD,
  choose,
  HELP_RECORD,
  radios,
  saveRecord,
  SUBJECT_LABEL,
  typeRecord,
} from './support/typed-record.ts'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'

// --- food-california ---

const foodCalifornia_ROUTES_HEADING = 'Help with essentials.'

const foodCalifornia_FOOD_HEADING = 'Start food assistance.'

const NEW_TAB = '(opens the official site in a new tab)'

const foodCalifornia_NOT_WORKING =
  'Link not working? The official addresses are written out under Official sources on this page.'

const PRINT_OR_COPY = 'Before I open this link: print or copy my work. This page can lose it while I am away.'

const AFTER_PRINT = 'If nothing printed, your work is still here.'

const foodCalifornia_TODAY = '2026-12-03'

const PURPOSE = 'Enter your ZIP code to see the official ways to apply.'

const ZIP_HINT = 'Stays on this device. Nothing is kept or sent.'

const FOOD_LINE =
  'The California Association of Food Banks lists food banks to reach out to. It is a nonprofit, not a state agency. Food, a visit or acceptance is not promised.'

const foodCalifornia_S3 = 'The state says BenefitsCal is available in all 58 California counties.'

const foodCalifornia_S5 = '1-877-847-3663'

const foodCalifornia_S6 = 'The state lists this line under How to Apply, By Phone.'

const foodCalifornia_S10 = 'CF 285, Application for CalFresh Benefits, from the state:'

const foodCalifornia_S12 = "For other ways, check the county's CalFresh page:"

const S15 = "This county's page does not say how to send proof. Ask the county how it takes proof."

const S16 =
  'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.'

const S19 = 'The county decides eligibility and timing.'

const S20 = 'Opening a link is not applying.'

const staleSteps = (id: string) =>
  `The steps for this place were last checked on ${longDate(checkedDate(id))}. That is more than 30 days ago, so they are not shown here. Use the official sources below.`

const checkedLineOf = (id: string) => `Official sources checked ${longDate(checkedDate(id))}.`

const LAST_CURRENT_BOTH = [lastCurrentDay('california'), lastCurrentDay('ca-alameda')].toSorted()[0] ?? ''

const FIRST_STALE_BOTH = [firstStaleDay('california'), firstStaleDay('ca-alameda')].toSorted().at(-1) ?? ''

async function expectBothWarnings(page: Page): Promise<void> {
  const warnings = [staleSteps('ca-alameda'), staleSteps('california')]
  for (const warning of new Set(warnings)) {
    await expect(foodCalifornia_main(page).getByText(warning, { exact: true })).toHaveCount(
      warnings.filter((text) => text === warning).length,
    )
  }
}

const LIMITS =
  'This card is not an official form. Submitted does not mean accepted. The agency decides eligibility and timing.'

const CHECK_ROWS = [
  'The location, and how I will get there',
  'The days and hours it is open, and any holiday closures',
  'Who can use it, and how to get in',
  'What I need to bring or show, if anything',
]

const CHECK_LIMITS =
  'Public food services are separate from this site. No stock, appointment, delivery or acceptance is guaranteed.'

const BENEFITSCAL = 'https://benefitscal.com'

const CF285 = 'https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf'

const foodCalifornia_FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const COUNTY_LIST = 'https://www.cdss.ca.gov/county-offices'

const foodCalifornia_DIRECTORY = 'https://www.usa.gov/state-social-services'

const EMERGENCY = 'https://www.usa.gov/emergency-food-assistance'

const CENSUS_LABEL = 'US Census Bureau: 2020 ZCTA to County Relationship File'

const CENSUS = 'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt'

const SAN_MATEO_PAGE = 'https://www.smcgov.org/hsa/apply-calfresh'

const SAN_MATEO_OFFICES = 'https://www.smcgov.org/hsa/office-locations'

const SAN_MATEO_SOURCES = [
  'https://www.smcgov.org/hsa/apply-calfresh',
  'https://www.smcgov.org/hsa/apply-mail-phone-or-fax',
  'https://www.smcgov.org/hsa/office-locations',
  'https://www.smcgov.org/hsa/submit-verifications',
]

const RIVERSIDE_OFFICES =
  'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work'

const SAN_MATEO_ROWS = [
  '1-800-223-8383, to apply by phone or request a paper application; Monday - Friday 8:00 am - 5:00 pm',
  'County of San Mateo Human Services Agency, PO BOX 25030, San Mateo, CA 94402',
  '(650) 654-8885',
  'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
]

const SAN_MATEO_PROOF =
  'Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885'

const SAN_MATEO_TITLE = 'Food assistance route: San Mateo County, California · CalFresh'

const foodCalifornia_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const foodCalifornia_card = (page: Page, county: string) =>
  page.getByRole('heading', { level: 2, name: `CalFresh, ${county}`, exact: true })

const foodCalifornia_zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })

const foodCalifornia_countyList = (page: Page) => selectControl(page, 'Choose my county instead')

const status = (page: Page) => page.getByRole('status')

const foodCalifornia_entryState = (page: Page) => page.evaluate(() => history.state as unknown)

const foodCalifornia_sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

const foodCalifornia_main = (page: Page) => page.locator('main')

const proofSummary = (page: Page) => foodCalifornia_main(page).locator('summary', { hasText: 'Show the options' })

const proofFold = (page: Page) =>
  page.locator('main details', { has: page.locator('summary', { hasText: 'Show the options' }) })

const linkText = (text: string) => `${text} ${NEW_TAB}`

async function foodCalifornia_stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function foodCalifornia_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function foodCalifornia_tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    await foodCalifornia_pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function tabToId(page: Page, id: string): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    await foodCalifornia_pressTab(page)
    if ((await page.evaluate(() => document.activeElement?.id ?? '')) === id) return
  }
  throw new Error(`Tab never reached #${id}`)
}

async function foodCalifornia_openStart(page: Page, day = foodCalifornia_TODAY): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await foodCalifornia_stubPrint(page)
  await page.goto('/')
  await expect(foodCalifornia_heading(page, START_HEADING)).toBeVisible()
}

async function clickFoodTopic(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
}

async function foodCalifornia_openPlacesFold(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function foodCalifornia_openChooser(page: Page, day = foodCalifornia_TODAY): Promise<void> {
  await foodCalifornia_openStart(page, day)
  await clickFoodTopic(page)
}

async function openCaliforniaFromChooser(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'California county steps', exact: true }).click()
  await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
}

async function openElsewhereFromChooser(page: Page): Promise<void> {
  await foodCalifornia_openPlacesFold(page)
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
}

async function foodCalifornia_openCalifornia(page: Page, day = foodCalifornia_TODAY): Promise<void> {
  await foodCalifornia_openChooser(page, day)
  await openCaliforniaFromChooser(page)
}

async function foodCalifornia_openElsewhere(page: Page, day = foodCalifornia_TODAY): Promise<void> {
  await foodCalifornia_openChooser(page, day)
  await openElsewhereFromChooser(page)
}

async function chooseCounty(page: Page, county: string): Promise<void> {
  await pickOption(foodCalifornia_countyList(page), county)
  await expect(foodCalifornia_card(page, county)).toBeVisible()
}

async function clearCounty(page: Page): Promise<void> {
  await pickOption(foodCalifornia_countyList(page), 'Choose a county')
}

async function typeZip(page: Page, zip: string): Promise<void> {
  await foodCalifornia_zipBox(page).fill('')
  await foodCalifornia_zipBox(page).pressSequentially(zip)
}

async function foodCalifornia_openCard(page: Page, county: string, day = foodCalifornia_TODAY): Promise<void> {
  await foodCalifornia_openCalifornia(page, day)
  await chooseCounty(page, county)
}

async function checkLinks(page: Page, expected: [string, string][]): Promise<void> {
  const links = foodCalifornia_main(page).locator('a')
  await expect(links).toHaveCount(expected.length)
  for (const [index, [text, address]] of expected.entries()) {
    const link = links.nth(index)
    await expect(link).toHaveText(linkText(text))
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  }
  await expect(foodCalifornia_main(page).getByText(foodCalifornia_NOT_WORKING, { exact: true })).toHaveCount(1)
}

async function expectSourceIndex(page: Page, entries: string[]): Promise<void> {
  const sources = foodCalifornia_main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
  await expect(sources.locator('li')).toHaveCount(entries.length)
  for (const address of entries) await expect(sources).toContainText(address)
  await expect(sources.getByRole('link')).toHaveCount(0)
}

async function seeHandoff(page: Page, address: string, text: string, zip: string | null): Promise<void> {
  const href = new URL(address).href
  const stateBefore = await foodCalifornia_entryState(page)
  const seen: { url: string; method: string; headers: Record<string, string> }[] = []
  const pending: Promise<void>[] = []
  page.context().on('request', (request) => {
    if (request.url() !== href) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), headers })
      }),
    )
  })
  const opened = page.context().waitForEvent('page')
  await foodCalifornia_tabTo(page, text)
  await page.keyboard.press('Enter')
  await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  expect(seen).toHaveLength(1)
  expect(seen[0]?.method).toBe('GET')
  expect(seen[0]?.headers['referer']).toBeUndefined()
  if (zip !== null) expect(seen[0]?.url).not.toContain(zip)
  await page.bringToFront()
  await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeVisible()
  expect(await foodCalifornia_entryState(page)).toEqual(stateBefore)
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
  expect(stored).toBe(0)
}

async function openSheet(page: Page, button: string, title: string): Promise<void> {
  await foodCalifornia_main(page).getByRole('button', { name: button, exact: true }).click()
  await expect(foodCalifornia_heading(page, title)).toBeFocused()
}

async function foodCalifornia_writePdf(page: Page, browserName: string, file: string): Promise<number> {
  if (browserName !== 'chromium') return 0
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/food-california', { recursive: true })
  writeFileSync(`artifacts/food-california/${file}`, pdf)
  expect(statSync(`artifacts/food-california/${file}`).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${file}: ${pages}` })
  return pages
}

async function expectSheetText(page: Page, parts: string[]): Promise<void> {
  const text = ((await foodCalifornia_sheetOf(page).textContent()) ?? '').replaceAll(/\s+/g, ' ')
  let from = 0
  for (const part of parts) {
    const at = text.indexOf(part, from)
    expect(at, `"${part}" should follow the earlier parts`).toBeGreaterThanOrEqual(0)
    from = at + part.length
  }
}

async function expectOwnLines(page: Page): Promise<void> {
  const size = page.viewportSize()
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    const boxes = await foodCalifornia_main(page)
      .getByRole('button')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom } = element.getBoundingClientRect()
          return { top, bottom }
        }),
      )
    expect(boxes.length).toBeGreaterThanOrEqual(3)
    for (const [index, box] of boxes.entries()) {
      const next = boxes[index + 1]
      if (next !== undefined) expect(next.top).toBeGreaterThanOrEqual(box.bottom)
    }
  }
  if (size !== null) await page.setViewportSize(size)
}

async function expectFits(page: Page): Promise<void> {
  const measured = await page.evaluate(() => {
    const small: string[] = []
    for (const element of document.querySelectorAll('main a, main button, main input')) {
      if (element.getClientRects().length === 0) continue
      const { width, height } = element.getBoundingClientRect()
      if (width < 44 || height < 44) small.push(`${element.tagName} ${(element.textContent ?? '').trim().slice(0, 30)}`)
    }
    return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, small }
  })
  expect(measured.overflow).toBeLessThanOrEqual(0)
  expect(measured.small).toEqual([])
}

async function loadDana(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(foodCalifornia_heading(page, 'Try a fictional example')).toBeFocused()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expectPicture(page)
}

/** Types a county's name in CustomSelect, presses Enter to select, and verifies card, focus and status. */
async function typeCountyInList(page: Page, name: string): Promise<void> {
  await page.keyboard.type(name)
  await page.keyboard.press('Enter')
  await expect(foodCalifornia_card(page, `${name} County`)).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(1)
  await expect(foodCalifornia_countyList(page)).toBeFocused()
  await expect(status(page)).toHaveText(`Showing the ways to apply for ${name} County.`)
  await expect(foodCalifornia_main(page).getByText('You chose this county', { exact: true })).toBeVisible()
  await expect(foodCalifornia_main(page).getByText(S20, { exact: true })).toBeVisible()
  await expect(foodCalifornia_main(page).getByText(S19, { exact: true })).toBeVisible()
  await expect(foodCalifornia_zipBox(page)).toHaveValue('')
  await page.waitForTimeout(800)
}

const LONGEST = ['Sonoma County', 'Sacramento County', 'Santa Barbara County', 'Butte County', 'Kern County']

async function pagesOfCard(page: Page, browserName: string, county: string): Promise<number> {
  await foodCalifornia_openCard(page, county)
  await openSheet(page, 'Print this route card', `Food assistance route: ${county}, California · CalFresh`)
  const file = `route-card-${county.replace(' County', '').toLowerCase().replaceAll(' ', '-')}.pdf`
  return foodCalifornia_writePdf(page, browserName, file)
}

async function returnToSanMateo(page: Page): Promise<void> {
  await foodCalifornia_openCalifornia(page)
  await foodCalifornia_zipBox(page).pressSequentially('94401')
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
  await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
}

test.describe('food-california', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('K1 the essentials screen lists California and Somewhere else and routes state @fast', async ({
    page,
    a11y,
  }) => {
    await foodCalifornia_openStart(page)
    const before = await page.evaluate(() => history.length)
    await clickFoodTopic(page)
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
    await foodCalifornia_openPlacesFold(page)
    await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    await expect(page.getByText('This choice also covers every other California county.')).toHaveCount(0)
    expect(await foodCalifornia_entryState(page)).toEqual({
      app: true,
      screen: 'routes',
      load: expect.stringMatching(/^[a-f0-9]{16}$/),
    })
    await a11y.check('routes/empty')
  })

  test('K2 the California screen with nothing typed', async ({ page, a11y }) => {
    await foodCalifornia_openChooser(page)
    const before = await page.evaluate(() => history.length)
    await openCaliforniaFromChooser(page)
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
    expect(await foodCalifornia_entryState(page)).toEqual({
      app: true,
      screen: 'food',
      load: expect.stringMatching(/^[a-f0-9]{16}$/),
    })
    await expect(page.getByText(PURPOSE, { exact: true })).toBeVisible()
    await expect(foodCalifornia_zipBox(page)).toBeVisible()
    await expect(page.getByText(ZIP_HINT, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Show the ways to apply', exact: true })).toBeVisible()
    await expect(foodCalifornia_countyList(page)).toBeVisible()
    await expect(foodCalifornia_countyList(page)).toContainText('Choose a county')
    await expect(page.getByText(FOOD_LINE, { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: linkText('Open the food bank finder') })).toHaveAttribute(
      'href',
      foodCalifornia_FOOD_FINDER,
    )
    await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Print the food checklist', exact: true })).toBeVisible()
    const tops = await Promise.all(
      [
        page.getByRole('button', { name: 'Choose a different place', exact: true }),
        page.getByText(PURPOSE, { exact: true }),
        foodCalifornia_zipBox(page),
        page.getByRole('button', { name: 'Show the ways to apply', exact: true }),
        foodCalifornia_countyList(page),
        page.getByRole('heading', { level: 2, name: 'A worksheet to keep by hand' }),
        page.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' }),
        page.getByRole('button', { name: 'Print the food checklist', exact: true }),
        page.getByRole('button', { name: 'Record what happened', exact: true }),
        page.getByRole('heading', { level: 2, name: 'Official sources' }),
      ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
    )
    expect(tops.every((top) => top >= 0)).toBe(true)
    expect(tops).toEqual(tops.toSorted((a, b) => a - b))
    await a11y.check('food/empty')
  })

  test('K3 a ZIP of five digits shows its county at once', async ({ page, a11y }) => {
    a11y.notApplicable('K3 repeats the card that K9 checks')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await expect(
      foodCalifornia_main(page).getByText('County of San Mateo Human Services Agency', { exact: true }),
    ).toBeVisible()
    await expect(foodCalifornia_main(page).getByText('ZIP 94401', { exact: true })).toBeVisible()
    for (const row of SAN_MATEO_ROWS)
      await expect(foodCalifornia_main(page).getByText(row, { exact: true })).toBeVisible()
    await expect(status(page)).toHaveText('Showing the ways to apply for San Mateo County.')
    await expect(foodCalifornia_zipBox(page)).toBeFocused()
    await page.keyboard.press('Backspace')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toHaveCount(0)
    await expect(foodCalifornia_zipBox(page)).toHaveValue('9440')
    await page.keyboard.press('1')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
  })

  test('K4 Enter in the box shows the card and moves focus to its heading', async ({ page, a11y }) => {
    a11y.notApplicable('K4 repeats the card that K3 checks')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await page.keyboard.press('Enter')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeFocused()
  })

  test('K5 fewer than five digits and a press shows the error and clears nothing else', async ({ page, a11y }) => {
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('944')
    await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
    const error = page.getByText('Enter the 5 digits of your ZIP code.', { exact: true })
    await expect(error).toBeVisible()
    await expect(foodCalifornia_zipBox(page)).toHaveAttribute('aria-invalid', 'true')
    const described = (await foodCalifornia_zipBox(page).getAttribute('aria-describedby')) ?? ''
    const errorId = (await error.getAttribute('id')) ?? ''
    const hintId = (await page.getByText(ZIP_HINT, { exact: true }).getAttribute('id')) ?? ''
    expect(errorId).not.toBe('')
    expect(hintId).not.toBe('')
    expect(described.split(' ').toSorted()).toEqual([errorId, hintId].toSorted())
    await expect(foodCalifornia_zipBox(page)).toHaveValue('944')
    await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
    await a11y.check('food/empty')
    await chooseCounty(page, 'Alameda County')
    await foodCalifornia_zipBox(page).pressSequentially('944')
    await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
    await expect(error).toBeVisible()
    await expect(foodCalifornia_card(page, 'Alameda County')).toBeVisible()
    await expect(foodCalifornia_countyList(page)).toContainText('Alameda County')
  })

  test('K6 a ZIP in more than one county asks which', async ({ page, a11y }) => {
    await foodCalifornia_openCalifornia(page)
    const group = page.getByRole('group', { name: 'Which county do you live in?' })
    await foodCalifornia_zipBox(page).pressSequentially('96161')
    await expect(group).toBeVisible()
    await expect(group.getByText('ZIP code 96161 is in more than one county.', { exact: true })).toBeVisible()
    await expect(group.getByRole('button')).toHaveText(['Nevada County', 'Placer County'])
    await expect(group.getByRole('group', { name: 'Counties' })).toBeVisible()
    await expect(status(page)).toHaveText('That ZIP code is in more than one county. Choose your county.')
    await a11y.check('food/filled')
    await group.getByRole('button', { name: 'Placer County', exact: true }).click()
    await expect(foodCalifornia_card(page, 'Placer County')).toBeFocused()
    await expect(foodCalifornia_main(page).getByText('ZIP 96161, you chose this county', { exact: true })).toBeVisible()
    await typeZip(page, '93210')
    await expect(group.getByRole('button')).toHaveText(['Fresno County', 'Monterey County', 'San Benito County'])
    await typeZip(page, '93252')
    await expect(group.getByRole('button')).toHaveText([
      'Ventura County',
      'Kern County',
      'Santa Barbara County',
      'San Luis Obispo County',
    ])
  })

  test('K7 a ZIP the list does not hold says so and points to the county list', async ({ page, a11y }) => {
    await foodCalifornia_openCalifornia(page)
    for (const zip of ['90000', '10001', '94119', '89019']) {
      await typeZip(page, zip)
      await expect(
        page.getByRole('heading', { level: 2, name: `ZIP code ${zip} is not in the California list.` }),
      ).toBeVisible()
      await expect(
        page.getByText(
          'This page covers California only. Choose your county from the list above to see the ways to apply. Living somewhere else? Use Choose a different place.',
          { exact: true },
        ),
      ).toBeVisible()
      await expect(status(page)).toHaveText('That ZIP code is not in the California list.')
      await expect(foodCalifornia_countyList(page)).toBeVisible()
      await expect(foodCalifornia_countyList(page)).toContainText('Choose a county')
    }
    await a11y.check('food/filled')
    await chooseCounty(page, 'Alameda County')
  })

  test('K8 a changed ZIP changes the result, and a ZIP after a list choice shows its own card', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K8 repeats screens that K6 and K7 check')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await typeZip(page, '90000')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toHaveCount(0)
    await expect(
      page.getByRole('heading', { level: 2, name: 'ZIP code 90000 is not in the California list.' }),
    ).toBeVisible()
    await expect(foodCalifornia_countyList(page)).toContainText('Choose a county')
    await chooseCounty(page, 'Alameda County')
    await expect(foodCalifornia_zipBox(page)).toHaveValue('')
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await expect(foodCalifornia_card(page, 'Alameda County')).toHaveCount(0)
    await expect(foodCalifornia_countyList(page)).toContainText('Choose a county')
  })

  test('K9 typing San Mateo, then Yuba, in the county combobox shows each card and keeps focus on it', async ({
    page,
    a11y,
  }) => {
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('944')
    await tabToId(page, 'county-list')
    await typeCountyInList(page, 'San Mateo')
    await a11y.check('food/filled')
    await typeCountyInList(page, 'Yuba')
    await a11y.check('food/filled')
  })

  test('K9 typing Yuba, then Alameda, in the county combobox shows each card and keeps focus on it', async ({
    page,
    a11y,
  }) => {
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('944')
    await tabToId(page, 'county-list')
    await typeCountyInList(page, 'Yuba')
    await typeCountyInList(page, 'Alameda')
    await expect(foodCalifornia_card(page, 'Yuba County')).toHaveCount(0)
    await a11y.check('food/filled')
  })

  test('K10 the Sacramento fax row holds both numbers and its caution', async ({ page, a11y }) => {
    a11y.notApplicable('K10 repeats the card that K9 checks')
    await foodCalifornia_openCard(page, 'Sacramento County')
    const fax = foodCalifornia_main(page)
      .locator('dl > div')
      .filter({ has: page.getByText('Fax', { exact: true }) })
    await expect(fax).toContainText('(916) 854-9225')
    await expect(fax).toContainText('(916) 854-9307')
    await expect(
      fax.getByText("The county's two pages list different fax numbers. (916) 854-9225 is on both.", { exact: true }),
    ).toBeVisible()
  })

  test('K11 Alpine has no mail row and Riverside has four rows with the office list', async ({ page, a11y }) => {
    a11y.notApplicable('K11 repeats the card that K9 checks')
    await foodCalifornia_openCard(page, 'Alpine County')
    const labels = foodCalifornia_main(page).locator('dl > div > dt')
    await expect(labels).toHaveText(['Phone', 'Fax', 'In person', 'Paper form', 'California CalFresh line'])
    await expect(foodCalifornia_main(page).getByText('Mail', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Open BenefitsCal', { exact: false })).toBeVisible()

    await chooseCounty(page, 'Riverside County')
    await expect(labels).toHaveText(['Phone', 'Mail', 'Fax', 'In person', 'Paper form', 'California CalFresh line'])
    await expect(
      foodCalifornia_main(page).getByText('1-877-410-8827, to apply by phone', { exact: true }),
    ).toBeVisible()
    const offices = foodCalifornia_main(page).getByRole('link', { name: linkText('Riverside County: office list') })
    await expect(offices).toHaveCount(3)
    for (const index of [0, 1, 2]) await expect(offices.nth(index)).toHaveAttribute('href', RIVERSIDE_OFFICES)
    for (const row of ['Mail', 'Fax', 'In person']) {
      const item = foodCalifornia_main(page)
        .locator('dl > div')
        .filter({ has: page.getByText(row, { exact: true }) })
      await expect(item.getByRole('link', { name: linkText('Riverside County: office list') })).toHaveCount(1)
    }
    await expect(
      page.getByText("This county's own phone, mail, fax and office details are not in our checked list."),
    ).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByText(foodCalifornia_S12, { exact: true })).toBeVisible()
    await expect(
      foodCalifornia_main(page).getByRole('link', { name: linkText('Riverside County: CalFresh page') }),
    ).toHaveAttribute('href', 'https://rivcodpss.org/calfresh-food-assistance')
    await expect(proofSummary(page)).toBeVisible()
    await proofSummary(page).click()
    await expect(foodCalifornia_main(page).getByText(S15, { exact: true })).toBeVisible()
    await expect(foodCalifornia_main(page).getByText(S16, { exact: true })).toHaveCount(0)
    await expectSourceIndex(page, [
      'https://rivcodpss.org/calfresh-food-assistance',
      RIVERSIDE_OFFICES,
      'https://calfresh.dss.ca.gov/food/index.html',
      BENEFITSCAL,
      'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
      CF285,
      COUNTY_LIST,
      'https://calfresh.dss.ca.gov/food/officelocator/',
      foodCalifornia_FOOD_FINDER,
      'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
      CENSUS,
    ])
  })

  test("K12 Lassen, withdrawn on the owner's word of 2026-12-09, shows the withdrawn notice and no read note, and Ventura shows its mail caution only", async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K12 repeats the card that K9 checks')
    await foodCalifornia_openCard(page, 'Lassen County')
    await expect(foodCalifornia_main(page).getByText(withdrawnNotice, { exact: true })).toBeVisible()
    await expect(foodCalifornia_main(page).getByText(S16, { exact: true })).toHaveCount(0)
    await chooseCounty(page, 'Ventura County')
    await expect(foodCalifornia_main(page).getByText(S16, { exact: true })).toHaveCount(0)
    const mail = foodCalifornia_main(page)
      .locator('dl > div')
      .filter({ has: page.getByText('Mail', { exact: true }) })
    await expect(mail.getByText('Confirm the full address with the county.', { exact: true })).toBeVisible()
  })

  test('K13 the proof fold is closed on arrival and opens and closes by keyboard', async ({ page, a11y }) => {
    a11y.notApplicable('K13 repeats the card that K9 checks')
    await foodCalifornia_openCard(page, 'San Mateo County')
    const fold = proofFold(page)
    await expect(fold).toHaveJSProperty('open', false)
    const body = fold.getByText(SAN_MATEO_PROOF, { exact: false })
    await expect(body).toBeHidden()
    await proofSummary(page).focus()
    await page.keyboard.press('Enter')
    await expect(fold).toHaveJSProperty('open', true)
    await expect(body).toBeVisible()
    await expect(fold).toContainText(SAN_MATEO_PROOF)
    await page.keyboard.press('Space')
    await expect(fold).toHaveJSProperty('open', false)
    await expect(body).toBeHidden()
  })

  test('K14 every outside link on the San Mateo card is safe and has its line beneath', async ({ page, a11y }) => {
    a11y.notApplicable('K14 repeats the card that K9 checks')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await checkLinks(page, [
      ['Open BenefitsCal', BENEFITSCAL],
      ['San Mateo County: office list', SAN_MATEO_OFFICES],
      ['Open form CF 285', CF285],
      ['San Mateo County: CalFresh page', SAN_MATEO_PAGE],
      ['Open the food bank finder', foodCalifornia_FOOD_FINDER],
    ])
    for (const href of await foodCalifornia_main(page)
      .locator('a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))) {
      expect(href).not.toContain('94401')
    }
    await seeHandoff(page, foodCalifornia_FOOD_FINDER, linkText('Open the food bank finder'), '94401')
    await expect(foodCalifornia_zipBox(page)).toHaveValue('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await expectSourceIndex(page, [
      ...SAN_MATEO_SOURCES,
      'https://calfresh.dss.ca.gov/food/index.html',
      BENEFITSCAL,
      'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
      CF285,
      COUNTY_LIST,
      'https://calfresh.dss.ca.gov/food/officelocator/',
      foodCalifornia_FOOD_FINDER,
      'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
      CENSUS,
    ])
    await expect(foodCalifornia_main(page).locator('h2', { hasText: 'Official sources' }).locator('..')).toContainText(
      CENSUS_LABEL,
    )
  })

  test("K15 with Dana's work held, each link has the print-or-copy line, and a link opens one bare request", async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K15 repeats the card that K9 checks')
    await foodCalifornia_openStart(page)
    await loadDana(page)
    await backToStart(page)
    await clickFoodTopic(page)
    await openCaliforniaFromChooser(page)
    await chooseCounty(page, 'Alameda County')
    const benefits = foodCalifornia_main(page).getByRole('link', { name: linkText('Open BenefitsCal') })
    await expect(benefits.locator('xpath=preceding-sibling::p[1]')).toHaveText(PRINT_OR_COPY)
    await expect(benefits.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
    await seeHandoff(page, BENEFITSCAL, linkText('Open BenefitsCal'), null)
    await seeHandoff(page, CF285, linkText('Open form CF 285'), null)
  })

  test('K16 the route card of San Mateo County previews and prints', async ({ page, browserName, a11y }) => {
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
    expect(page.url()).toBe(E2E_ORIGIN)
    const parts = [
      SAN_MATEO_TITLE,
      'Checked steps for applying',
      checkedLineOf('ca-san-mateo'),
      'County of San Mateo Human Services Agency',
      'Ways to apply',
      'Online',
      foodCalifornia_S3,
      BENEFITSCAL,
      'Phone',
      SAN_MATEO_ROWS[0] ?? '',
      'Mail',
      SAN_MATEO_ROWS[1] ?? '',
      'Fax',
      SAN_MATEO_ROWS[2] ?? '',
      'In person',
      SAN_MATEO_ROWS[3] ?? '',
      'Paper form',
      foodCalifornia_S10,
      CF285,
      'California CalFresh line',
      foodCalifornia_S5,
      foodCalifornia_S6,
      foodCalifornia_S12,
      SAN_MATEO_PAGE,
      'If the county asks for proof',
      SAN_MATEO_PROOF,
      'Food needed before benefits arrive',
      FOOD_LINE,
      foodCalifornia_FOOD_FINDER,
      'Official sources',
      'My notes',
      'The way I chose:',
      'What I did, and when:',
      LIMITS,
    ]
    await expectSheetText(page, parts)
    for (const address of SAN_MATEO_SOURCES) await expect(foodCalifornia_sheetOf(page)).toContainText(address)
    expect((await foodCalifornia_sheetOf(page).textContent()) ?? '').not.toContain('94401')
    const footer = page.locator('[data-sheet-footer]')
    await expect(footer).toContainText(siteUrl)
    await expect(footer).toContainText(`Print date: ${foodCalifornia_TODAY}`)
    await expect(footer).toContainText('Versions: ca-san-mateo v1, california v2')
    await expect(foodCalifornia_main(page).getByRole('button')).toHaveText([
      'Print this sheet',
      'Back to food assistance',
      'Back to start',
    ])
    await expectOwnLines(page)
    await page.emulateMedia({ media: 'print' })
    await expectSheetText(page, parts)
    await page.emulateMedia({ media: 'screen' })
    await foodCalifornia_writePdf(page, browserName, 'route-card-san-mateo.pdf')
    await a11y.check('sheet/filled')
  })

  test('K17 Back to food assistance shows the county card with no chip and an empty box', async ({ page, a11y }) => {
    a11y.notApplicable('K17 repeats the preview that K16 checks')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
    await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await expect(foodCalifornia_main(page).getByText(/^ZIP \d/)).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByText('You chose this county', { exact: false })).toHaveCount(0)
    await expect(foodCalifornia_zipBox(page)).toHaveValue('')
  })

  test('K18 on day 31 a county and the state show their warnings in place of their ways', async ({ page, a11y }) => {
    await foodCalifornia_openCalifornia(page, FIRST_STALE_BOTH)
    await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Print the food checklist', exact: true })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })).toHaveCount(0)
    await tabToId(page, 'county-list')
    await page.keyboard.type('Alameda')
    await page.keyboard.press('Enter')
    await expect(foodCalifornia_card(page, 'Alameda County')).toBeVisible()
    await expect(foodCalifornia_countyList(page)).toBeFocused()
    await expectBothWarnings(page)
    await expect(foodCalifornia_main(page).getByText(checkedLineOf('ca-alameda'), { exact: true })).toBeVisible()
    await expect(foodCalifornia_main(page).getByRole('button', { name: 'Show the options', exact: true })).toHaveCount(
      0,
    )
    await expect(foodCalifornia_main(page).locator('li > p:first-child')).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByText('Alameda County Social Services Agency')).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByText(FOOD_LINE)).toHaveCount(0)
    await expectSourceIndex(page, [
      'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index',
      'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
      'https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk',
      'https://socialservices.alamedacountyca.gov/contact-us/Our-Offices',
      'https://calfresh.dss.ca.gov/food/index.html',
      BENEFITSCAL,
      'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
      CF285,
      COUNTY_LIST,
      'https://calfresh.dss.ca.gov/food/officelocator/',
      foodCalifornia_FOOD_FINDER,
      'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
      CENSUS,
    ])
    await expect(
      foodCalifornia_main(page).getByRole('button', { name: 'Print this route card', exact: true }),
    ).toBeVisible()
    await expect(
      foodCalifornia_main(page).getByRole('button', { name: 'Print the food checklist', exact: true }),
    ).toHaveCount(0)
    await a11y.check('food/stale')
    await openSheet(page, 'Print this route card', 'Food assistance route: Alameda County, California · CalFresh')
    await expectSheetText(page, [
      'Food assistance route: Alameda County, California · CalFresh',
      staleSteps('ca-alameda'),
      'Official sources',
      'My notes',
    ])
    const text = (await foodCalifornia_sheetOf(page).textContent()) ?? ''
    for (const absent of ['Ways to apply', 'Phone', 'Fax', 'If the county asks for proof'])
      expect(text).not.toContain(absent)
    await a11y.check('sheet/stale')
  })

  test('K19 day 30 shows the steps, and the clock is read again each time the screen opens', async ({ page, a11y }) => {
    a11y.notApplicable('K19 repeats screens that K9 and K18 check')
    await foodCalifornia_openCard(page, 'Alameda County', LAST_CURRENT_BOTH)
    await expect(foodCalifornia_main(page).getByText(/more than 30 days ago/)).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByRole('link', { name: linkText('Open BenefitsCal') })).toBeVisible()
    await page.clock.setFixedTime(new Date(`${FIRST_STALE_BOTH}T12:00:00`))
    await foodCalifornia_main(page).getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
    await openCaliforniaFromChooser(page)
    await chooseCounty(page, 'Alameda County')
    await expectBothWarnings(page)
    await expect(foodCalifornia_main(page).getByRole('link', { name: linkText('Open BenefitsCal') })).toHaveCount(0)
  })

  test('K20 a typed ZIP is in no address, state, title, cookie, storage or request', async ({ page, a11y }) => {
    a11y.notApplicable('K20 repeats the card that K3 checks')
    const requests: string[] = []
    await foodCalifornia_openCalifornia(page)
    page.on('request', (request) => requests.push(request.url()))
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    const read = await page.evaluate(async () => ({
      href: location.href,
      state: JSON.stringify(history.state),
      title: document.title,
      cookie: document.cookie,
      local: JSON.stringify(Object.entries(localStorage)),
      session: JSON.stringify(Object.entries(sessionStorage)),
      databases: JSON.stringify(await indexedDB.databases()),
    }))
    expect(read.href).toBe(E2E_ORIGIN)
    for (const [name, value] of Object.entries(read)) expect(value, name).not.toContain('94401')
    expect(read.local).toBe('[]')
    expect(read.session).toBe('[]')
    expect(read.databases).toBe('[]')
    for (const url of requests) expect(url).not.toContain('94401')
    expect(requests).toEqual([])
  })

  test('K21 a ZIP is on no sheet, is gone after a reload, and arms no leave-page prompt', async ({ page, a11y }) => {
    a11y.notApplicable('K21 repeats the preview that K16 checks')
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.dismiss()
    })
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
    expect((await foodCalifornia_main(page).textContent()) ?? '').not.toContain('94401')
    await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await page.reload()
    await expect(foodCalifornia_heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual([])
    await clickFoodTopic(page)
    await openCaliforniaFromChooser(page)
    await expect(foodCalifornia_zipBox(page)).toHaveValue('')
    expect(dialogs).toEqual([])
  })

  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    test(`K22 the empty screen and the Butte card fit at ${viewport.width} by ${viewport.height}, at 200 percent too`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('K22 repeats screens that K2 and K9 check at these sizes')
      await page.setViewportSize(viewport)
      await foodCalifornia_openCalifornia(page)
      await expectFits(page)
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await expectFits(page)
      await page.evaluate(() => (document.documentElement.style.fontSize = ''))
      await chooseCounty(page, 'Butte County')
      await expectFits(page)
      await proofSummary(page).click()
      await expectFits(page)
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await expectFits(page)
    })
  }

  test('K23 the whole path by keyboard, with every control reached in reading order', async ({ page, a11y }) => {
    a11y.notApplicable('K23 repeats screens that K2, K9 and K16 check')
    await foodCalifornia_openCalifornia(page)
    await tabToId(page, 'zip-code')
    await page.keyboard.type('94401')
    await page.keyboard.press('Enter')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeFocused()
    const seen: string[] = []
    for (let step = 0; step < 40; step += 1) {
      await foodCalifornia_pressTab(page)
      const where = await page.evaluate(() => {
        const element = document.activeElement
        const box = element?.getBoundingClientRect()
        return { text: (element?.textContent ?? '').trim(), y: (box?.top ?? 0) + window.scrollY }
      })
      seen.push(where.text)
      const outline = await page.evaluate(() => {
        const style = document.activeElement === null ? null : getComputedStyle(document.activeElement)
        return style === null ? '' : `${style.outlineStyle} ${style.outlineWidth}`
      })
      expect(outline).not.toBe('none 0px')
      if (where.text === 'Print this route card') break
    }
    expect(seen.at(-1)).toBe('Print this route card')
    expect(seen.indexOf(linkText('Open BenefitsCal'))).toBeLessThan(seen.indexOf('Show the options'))
    expect(seen.indexOf('Show the options')).toBeLessThan(seen.indexOf('Print this route card'))
    await foodCalifornia_pressTab(page)
    expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toBe(
      'Not your county? Choose another',
    )
    await foodCalifornia_pressTab(page)
    expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toBe(
      'Print the blank assistance worksheet',
    )
    await foodCalifornia_pressTab(page)
    expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toBe(
      linkText('Open the food bank finder'),
    )
    await foodCalifornia_tabTo(page, 'Print the food checklist')
    await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Print this route card', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(foodCalifornia_heading(page, SAN_MATEO_TITLE)).toBeFocused()
    await foodCalifornia_tabTo(page, 'Back to food assistance')
    await page.keyboard.press('Enter')
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
  })

  test('K24 Not your county moves focus to the list and leaves the card', async ({ page, a11y }) => {
    a11y.notApplicable('K24 repeats the card that K9 checks')
    await foodCalifornia_openCard(page, 'Alameda County')
    await foodCalifornia_main(page)
      .getByRole('button', { name: 'Not your county? Choose another', exact: true })
      .click()
    await expect(foodCalifornia_countyList(page)).toBeFocused()
    await expect(foodCalifornia_card(page, 'Alameda County')).toBeVisible()
  })

  test('K25 the names and roles of the box, the list, the status line, the notice, the fold and the buttons', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K25 repeats the screens that K2 and K6 check')
    await foodCalifornia_openCalifornia(page)
    const box = page.getByRole('textbox', { name: 'ZIP code', exact: true })
    await expect(box).toHaveAccessibleDescription(ZIP_HINT)
    await expect(page.getByRole('combobox', { name: 'Choose my county instead', exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Show the ways to apply', exact: true })).toBeVisible()
    await expect(box).not.toHaveAttribute('name', /./)
    await expect(box).toHaveAttribute('inputmode', 'numeric')
    await expect(box).toHaveAttribute('pattern', '[0-9]{5}')
    await expect(box).toHaveAttribute('autocomplete', 'off')
    await expect(box).toHaveAttribute('autocapitalize', 'off')
    await expect(box).toHaveAttribute('autocorrect', 'off')
    await expect(box).toHaveAttribute('spellcheck', 'false')
    await expect(box).not.toHaveAttribute('maxlength', /./)
    await expect(page.locator('main form')).not.toHaveAttribute('action', /./)
    await expect(page.locator('main form')).not.toHaveAttribute('method', /./)
    await box.pressSequentially('96161')
    await expect(page.getByRole('group', { name: 'Which county do you live in?' })).toBeVisible()
    await typeZip(page, '94401')
    const heading2 = foodCalifornia_card(page, 'San Mateo County')
    await expect(heading2).toHaveAttribute('tabindex', '-1')
    await expect(proofSummary(page)).toBeVisible()
    await expect(proofFold(page)).toHaveJSProperty('open', false)
  })

  test('K27 the county combobox holds 58 counties by name after the placeholder', async ({ page, a11y }) => {
    a11y.notApplicable('K27 repeats the screen that K2 checks')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_countyList(page).click()
    const options = page.locator('#county-list-listbox [role="option"]')
    await expect(options).toHaveCount(59)
    const texts = await options.allTextContents()
    expect(texts[0]).toBe('Choose a county')
    expect(texts.slice(1)).toHaveLength(58)
    expect(texts[1]).toBe('Alameda County')
    expect(texts[2]).toBe('Alpine County')
    expect(texts[58]).toBe('Yuba County')
    expect(texts.slice(1).every((text) => text.endsWith(' County'))).toBe(true)
    expect(new Set(texts).size).toBe(59)
  })

  test('K28 the About dialog has the section ZIP codes', async ({ page, a11y }) => {
    await foodCalifornia_openStart(page)
    await openAbout(page)
    await expect(page.getByRole('heading', { level: 3, name: 'ZIP codes', exact: true })).toBeVisible()
    await expect(
      page.getByText(
        'The ZIP list comes from US Census areas. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line. If yours is missing or looks wrong, choose your county from the list.',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(
      page.getByText(
        "The list is built from the US Census Bureau's 2020 ZCTA to County Relationship File. A ZIP code is not an address. The one you type stays on this device.",
        { exact: true },
      ),
    ).toBeVisible()
    await a11y.check('about/empty')
  })

  test('K29 Somewhere else is as before, with its chooser line and nothing of California', async ({ page, a11y }) => {
    await foodCalifornia_openElsewhere(page)
    await expect(foodCalifornia_main(page).locator('button')).toHaveText([
      'Choose a different place',
      'Print the blank assistance worksheet',
      'Print this route card',
      'Print the food checklist',
      'Record what happened',
    ])
    await expect(
      foodCalifornia_main(page).getByRole('link', { name: linkText('Open the official state agency directory') }),
    ).toHaveAttribute('href', foodCalifornia_DIRECTORY)
    const text = (await foodCalifornia_main(page).textContent()) ?? ''
    for (const absent of ['CalFresh', 'BenefitsCal', 'San Mateo', 'Indiana']) expect(text).not.toContain(absent)
    await expect(foodCalifornia_zipBox(page)).toHaveCount(0)
    await a11y.check('food/outside-link')
  })

  test('K30 Print calls print once, and Back returns to the California screen with an empty box', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K30 repeats the preview that K16 checks')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
    await expect(page.getByRole('status')).toHaveText('')
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
    await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_zipBox(page)).toHaveValue('')
  })

  test('K31 the Somewhere else card and the San Bernardino card print', async ({ page, browserName, a11y }) => {
    await foodCalifornia_openElsewhere(page)
    await openSheet(page, 'Print this route card', 'Food assistance route: Somewhere else')
    await expectSheetText(page, [
      'Official starting point only',
      "Find my state's agency",
      foodCalifornia_DIRECTORY,
      'Food needed before benefits arrive',
      EMERGENCY,
      'My notes',
    ])
    expect((await foodCalifornia_sheetOf(page).textContent()) ?? '').not.toContain('Before a trip')
    await foodCalifornia_writePdf(page, browserName, 'route-card-somewhere-else.pdf')

    await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
    await foodCalifornia_main(page).getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await openCaliforniaFromChooser(page)
    await chooseCounty(page, 'San Bernardino County')
    await openSheet(
      page,
      'Print this route card',
      'Food assistance route: San Bernardino County, California · CalFresh',
    )
    await expectSheetText(page, [
      'Food assistance route: San Bernardino County, California · CalFresh',
      'Phone',
      '1-877-410-8829, to apply by telephone',
      'In person',
      'San Bernardino County: office list',
      'https://wp.sbcounty.gov/tad/find-an-office/',
      'If the county asks for proof',
      S15,
    ])
    const text = (await foodCalifornia_sheetOf(page).textContent()) ?? ''
    expect(text).not.toContain('Mail')
    expect(text).not.toContain('Fax')
    await foodCalifornia_writePdf(page, browserName, 'route-card-san-bernardino.pdf')
    await a11y.check('sheet/filled')
  })

  test('K32 the food checklist for California with and without a county, and for Somewhere else', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('K32 repeats the preview that K16 checks')
    async function check(place: string, date: string, address: string, file: string): Promise<void> {
      await openSheet(page, 'Print the food checklist', 'Before I go for food: checklist')
      await expectSheetText(page, [
        'Before I go for food: checklist',
        place,
        date,
        address,
        'Check each of these before you travel. Write what you find.',
        ...CHECK_ROWS,
        'What I found',
        CHECK_LIMITS,
      ])
      await expect(foodCalifornia_sheetOf(page).locator('li')).toHaveCount(4)
      expect((await foodCalifornia_sheetOf(page).textContent()) ?? '').not.toContain('Second Harvest')
      await foodCalifornia_writePdf(page, browserName, file)
    }
    await foodCalifornia_openCard(page, 'Alameda County')
    await check('California', checkedLineOf('california'), foodCalifornia_FOOD_FINDER, 'food-checklist-california.pdf')
    await foodCalifornia_openCalifornia(page)
    await check(
      'California',
      checkedLineOf('california'),
      foodCalifornia_FOOD_FINDER,
      'food-checklist-california-no-county.pdf',
    )
    await foodCalifornia_openElsewhere(page)
    await check('Somewhere else', checkedLineOf('somewhere-else'), EMERGENCY, 'food-checklist-somewhere-else.pdf')
  })

  test('K33 Back after choosing another place shows the place the holder has', async ({ page, a11y }) => {
    a11y.notApplicable('K33 repeats screens that K1 and K29 check')
    await foodCalifornia_openCalifornia(page)
    await foodCalifornia_main(page).getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
    await openElsewhereFromChooser(page)
    await expect(foodCalifornia_main(page).getByText('Somewhere else', { exact: true })).toBeVisible()
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_main(page).getByText('Somewhere else', { exact: true })).toBeVisible()
    await expect(foodCalifornia_zipBox(page)).toHaveCount(0)
  })

  test('K34 a checklist button pressed after the state went stale lands on Start', async ({ page, a11y }) => {
    a11y.notApplicable('K34 repeats screens that K2 and K18 check')
    await foodCalifornia_openCalifornia(page, lastCurrentDay('california'))
    await page.clock.setFixedTime(new Date(`${firstStaleDay('california')}T12:00:00`))
    await foodCalifornia_main(page).getByRole('button', { name: 'Print the food checklist', exact: true }).click()
    await expect(foodCalifornia_heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
  })

  test('K35 Back to a copy entry whose sheet has nothing to copy lands on Start', async ({ page, a11y }) => {
    a11y.notApplicable('K35 repeats screens that K16 checks')
    await foodCalifornia_openStart(page)
    await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
    await expect(foodCalifornia_heading(page, 'Blank week sheet')).toBeFocused()
    await page.getByRole('button', { name: 'Copy by hand instead' }).click()
    await expect(foodCalifornia_heading(page, 'Copy by hand')).toBeFocused()
    await page.getByRole('button', { name: 'Back to the sheet' }).click()
    await page.getByRole('button', { name: 'Back to start' }).click()
    await expect(foodCalifornia_heading(page, START_HEADING)).toBeFocused()
    await clickFoodTopic(page)
    await openCaliforniaFromChooser(page)
    await chooseCounty(page, 'Alameda County')
    await openSheet(page, 'Print this route card', 'Food assistance route: Alameda County, California · CalFresh')
    for (let step = 0; step < 5; step += 1) await page.goBack()
    await expect(foodCalifornia_heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
  })

  test('K36 neighbouring foot actions do not touch', async ({ page, a11y }) => {
    a11y.notApplicable('K36 repeats Start, which S1 checks')
    await foodCalifornia_openStart(page)
    const boxes = await page.locator('footer button').evaluateAll((elements) =>
      elements.map((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect()
        return { left, right, top, bottom }
      }),
    )
    expect(boxes.length).toBeGreaterThanOrEqual(2)
    for (const [index, box] of boxes.entries()) {
      const next = boxes[index + 1]
      if (next === undefined) continue
      const apart = next.left - box.right >= 8 || box.left - next.right >= 8
      const otherLine = next.top >= box.bottom || box.top >= next.bottom
      expect(apart || otherLine).toBe(true)
    }
  })

  test('K37 a food checklist preview leads back to the California screen with no card', async ({ page, a11y }) => {
    a11y.notApplicable('K37 repeats the preview that K16 checks')
    await foodCalifornia_openCard(page, 'Alameda County')
    await openSheet(page, 'Print the food checklist', 'Before I go for food: checklist')
    await expect(foodCalifornia_main(page).getByRole('button')).toHaveText([
      'Print this sheet',
      'Back to food assistance',
      'Back to start',
    ])
    await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_zipBox(page)).toHaveValue('')
    await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
  })

  test('K38 the way back opens the county the sheet was built for, not a place opened after it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K38 repeats the preview that K16 checks')
    await foodCalifornia_openCalifornia(page)
    await chooseCounty(page, 'San Mateo County')
    await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await expect(foodCalifornia_heading(page, START_HEADING)).toBeFocused()
    await clickFoodTopic(page)
    await openElsewhereFromChooser(page)
    await expect(foodCalifornia_main(page).getByText('Somewhere else', { exact: true })).toBeVisible()
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
    await page.goBack()
    await expect(foodCalifornia_heading(page, START_HEADING)).toBeFocused()
    await page.goBack()
    await expect(foodCalifornia_heading(page, SAN_MATEO_TITLE)).toBeFocused()
    await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await expect(foodCalifornia_main(page).getByText('Somewhere else', { exact: true })).toHaveCount(0)
  })

  test('K39 the longest cards print on at most 5 pages and the shortest on at most 3, split no section but the ways to apply and fit at 320 pixels', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('K39 repeats the preview that K16 checks')
    for (const county of [...LONGEST, 'San Bernardino County']) {
      const pages = await pagesOfCard(page, browserName, county)
      if (browserName === 'chromium') {
        expect(pages, county).toBeLessThanOrEqual(county === 'San Bernardino County' ? 3 : 5)
      }
      await page.emulateMedia({ media: 'print' })
      const splits = await page
        .locator('[data-sheet-section]')
        .evaluateAll((sections) =>
          sections
            .filter((section) => getComputedStyle(section).breakInside !== 'avoid')
            .map((section) => section.getAttribute('aria-labelledby')),
        )
      expect(
        splits.filter((id) => id !== 'sheet-ways'),
        county,
      ).toEqual([])
      await page.emulateMedia({ media: null })
      await page.setViewportSize({ width: 320, height: 640 })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      ).toBeLessThanOrEqual(0)
      await page.setViewportSize({ width: 360, height: 740 })
    }
  })

  test('K40 pasted and typed ZIPs are read the same way', async ({ page, a11y }) => {
    a11y.notApplicable('K40 repeats the card that K3 checks')
    await foodCalifornia_openCalifornia(page)
    const box = foodCalifornia_zipBox(page)
    for (const [pasted, shown, county] of [
      [' 94401', '94401', 'San Mateo County'],
      ['94401-1234', '94401', 'San Mateo County'],
      ['9440', '9440', null],
      ['abc94401xyz', '94401', 'San Mateo County'],
    ] as const) {
      await box.fill('')
      await clearCounty(page)
      await box.fill(pasted)
      await expect(box).toHaveValue(shown)
      if (county === null) await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
      else await expect(foodCalifornia_card(page, county)).toBeVisible()
      await expect(page.getByText('Enter the 5 digits of your ZIP code.')).toHaveCount(0)
    }
  })

  test('K41 setting the list back drops a card from the list and keeps one from a ZIP', async ({ page, a11y }) => {
    a11y.notApplicable('K41 repeats the card that K9 checks')
    await foodCalifornia_openCalifornia(page)
    await chooseCounty(page, 'Alameda County')
    await clearCounty(page)
    await expect(foodCalifornia_card(page, 'Alameda County')).toHaveCount(0)
    await foodCalifornia_zipBox(page).pressSequentially('94401')
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
    await clearCounty(page)
    await expect(foodCalifornia_card(page, 'San Mateo County')).toBeVisible()
  })

  test('K42 a screen left and opened again by browser Back shows no card, even after Back to food assistance', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K42 repeats the screens that K16 and K17 check')
    await returnToSanMateo(page)
    await chooseCounty(page, 'Alameda County')
    await openSheet(page, 'Print this route card', 'Food assistance route: Alameda County, California · CalFresh')
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(foodCalifornia_zipBox(page)).toHaveValue('')
    await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
  })

  test('K43 Choose a different place and browser Back shows no card, even after Back to food assistance', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K43 repeats the screens that K16 and K17 check')
    await returnToSanMateo(page)
    await foodCalifornia_main(page).getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
  })

  test('K44 the checklist button leaves no card behind either', async ({ page, a11y }) => {
    a11y.notApplicable('K44 repeats the screens that K16 and K37 check')
    await returnToSanMateo(page)
    await openSheet(page, 'Print the food checklist', 'Before I go for food: checklist')
    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
  })
})

// --- food-entry-only ---

const foodEntryOnly_ORIGIN = E2E_ORIGIN

const foodEntryOnly_ROUTES_HEADING = 'Help with essentials.'

const foodEntryOnly_FOOD_HEADING = 'Start food assistance.'

const foodEntryOnly_DIRECTORY = 'https://www.usa.gov/state-social-services'

const FOOD_PAGE = 'https://www.usa.gov/emergency-food-assistance'

const DIRECTORY_TEXT = 'Open the official state agency directory (opens the official site in a new tab)'

const FOOD_TEXT = 'Open USAGov emergency food help (opens the official site in a new tab)'

const foodEntryOnly_NOT_WORKING =
  'Link not working? The official addresses are written out under Official sources on this page.'

const CHECKED_LINE = `Official sources checked ${longDate(checkedDate('somewhere-else'))}.`

const foodEntryOnly_STALE_WARNING = `These links were last checked on ${longDate(checkedDate('somewhere-else'))}. That is more than 30 days ago. The official pages may have changed.`

const NOTICE_LINES = [
  'The task buttons have not started in this browser.',
  'This site needs a newer browser with scripts turned on. Until then, these two official pages are a place to start.',
  "Find your state's social services agency on USAGov (opens the official site in a new tab)",
  'Find emergency food help on USAGov (opens the official site in a new tab)',
  CHECKED_LINE,
  DEMONSTRATION_LINE,
]

const foodEntryOnly_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const foodEntryOnly_entryState = (page: Page) => page.evaluate(() => history.state as unknown)

async function fixClock(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
}

async function foodEntryOnly_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function foodEntryOnly_tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 30; step += 1) {
    await foodEntryOnly_pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function foodEntryOnly_openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await fixClock(page, day)
  await page.goto('/')
  await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
}

async function foodEntryOnly_openChooser(page: Page, day = '2026-12-02'): Promise<void> {
  await foodEntryOnly_openStart(page, day)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
}

async function foodEntryOnly_openPlacesFold(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function foodEntryOnly_openFood(page: Page, day = '2026-12-02'): Promise<void> {
  await foodEntryOnly_openChooser(page, day)
  await foodEntryOnly_openPlacesFold(page)
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
}

async function expectNotice(page: Page): Promise<void> {
  const notice = page.locator('.fallback')
  await expect(notice.locator('h1')).toHaveCount(1)
  await expect(notice.locator('h1')).toHaveText(foodEntryOnly_name)
  await expect(notice.locator('> *')).toHaveText([foodEntryOnly_name, ...NOTICE_LINES])
  const links = notice.locator('a')
  await expect(links).toHaveCount(2)
  for (const [index, address] of [foodEntryOnly_DIRECTORY, FOOD_PAGE].entries()) {
    const link = links.nth(index)
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  }
  await expect(page.locator('main button')).toHaveCount(0)
  await expect(page.getByRole('button')).toHaveCount(0)
}

test.describe('food-entry-only', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('F1 Start shows the Food & financial help topic with its description', async ({ page, a11y }) => {
    a11y.notApplicable('F1 repeats Start, which S1 checks')
    await foodEntryOnly_openStart(page)
    const topic = page.locator('main nav[aria-label="Choose a topic"] button').nth(2)
    await expect(topic).toContainText('Food & financial help')
    await expect(topic).toContainText('Find food today, check for benefits or get help with bills.')
  })

  test('F2 the Help with essentials spread lists California and Somewhere else and no money questions are asked', async ({
    page,
    a11y,
  }) => {
    const before = await (async () => {
      await foodEntryOnly_openStart(page)
      return page.evaluate(() => history.length)
    })()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
    await foodEntryOnly_openPlacesFold(page)
    await expect(page.getByText('Pick the place where you will apply. No money questions are asked.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    expect(page.url()).toBe(foodEntryOnly_ORIGIN)
    await a11y.check('routes/filled')
  })

  test('F3 the food screen for Somewhere else', async ({ page, a11y }) => {
    await foodEntryOnly_openChooser(page)
    const before = await page.evaluate(() => history.length)
    await foodEntryOnly_openPlacesFold(page)
    await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
    const main = page.locator('main')
    await expect(main.getByText('Somewhere else', { exact: true })).toBeVisible()
    await expect(main.getByText('Official starting point only', { exact: true })).toBeVisible()
    await expect(main.getByText(CHECKED_LINE)).toBeVisible()
    await expect(main.getByText('You can start here without entering any money.')).toBeVisible()
    for (const line of [
      "This site has no reviewed local steps for your place. It does not borrow another county's or another state's instructions.",
      'The official USAGov directory lists the social services agency for each state. Start there to find where food assistance is handled where you live.',
      'Each link opens the official site in a new tab. Nothing you typed here is sent with it.',
      'Opening a link is not filing. You review, answer and submit on the official site yourself.',
      'The official site may ask for an account, contact details or identity questions. Those are its own rules.',
      "USAGov's emergency food page is an official starting point. It links to lookups for food near you.",
      'This site does not know current pickup conditions. No stock, appointment, delivery or acceptance is guaranteed.',
      'The agency decides eligibility and timing. This site does not.',
    ]) {
      await expect(main.getByText(line)).toBeVisible()
    }
    await expect(main.getByRole('heading', { level: 3, name: 'Find the official starting point' })).toBeVisible()
    await expect(main.getByRole('heading', { level: 2, name: 'A worksheet to keep by hand' })).toBeVisible()
    await expect(main.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })).toBeVisible()
    await expect(main.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
    await expect(main.getByRole('link', { name: DIRECTORY_TEXT })).toBeVisible()
    await expect(main.getByRole('link', { name: FOOD_TEXT })).toBeVisible()
    const primary = await main.getByRole('link', { name: DIRECTORY_TEXT }).evaluate((element) => {
      const style = getComputedStyle(element)
      return style.backgroundColor
    })
    const plain = await main
      .getByRole('link', { name: FOOD_TEXT })
      .evaluate((element) => getComputedStyle(element).backgroundColor)
    expect(primary).not.toBe(plain)
    const sources = main.locator('h2', { hasText: 'Official sources' }).locator('..')
    await expect(sources).toContainText('USAGov: state social services agencies')
    await expect(sources).toContainText(foodEntryOnly_DIRECTORY)
    await expect(sources).toContainText('USAGov: emergency food help')
    await expect(sources).toContainText(FOOD_PAGE)
    await expect(sources.getByRole('link')).toHaveCount(0)
    await expect(page.getByText('Paper and other ways to apply')).toHaveCount(0)
    await a11y.check('food/outside-link')
  })

  test('F4 each outside link has the safe attributes and the line beneath it', async ({ page, a11y }) => {
    a11y.notApplicable('F4 repeats the screen that F3 checks')
    await foodEntryOnly_openFood(page)
    for (const [text, address] of [
      [DIRECTORY_TEXT, foodEntryOnly_DIRECTORY],
      [FOOD_TEXT, FOOD_PAGE],
    ] as const) {
      const link = page.locator('main').getByRole('link', { name: text })
      await expect(link).toHaveAttribute('href', address)
      await expect(link).toHaveAttribute('target', '_blank')
      expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
      await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    }
    await expect(page.locator('main').getByText(foodEntryOnly_NOT_WORKING, { exact: true })).toHaveCount(1)
    await expect(page.locator('main a')).toHaveCount(2)
  })

  for (const [row, text, address] of [
    ['F5', DIRECTORY_TEXT, foodEntryOnly_DIRECTORY],
    ['F6', FOOD_TEXT, FOOD_PAGE],
  ] as const) {
    test(`${row} Enter on the link opens one GET with no referrer and leaves this tab alone`, async ({
      page,
      context,
      a11y,
    }) => {
      a11y.notApplicable(`${row} repeats the screen that F3 checks`)
      await foodEntryOnly_openFood(page)
      const stateBefore = await foodEntryOnly_entryState(page)
      const seen: { url: string; method: string; headers: Record<string, string> }[] = []
      const pending: Promise<void>[] = []
      context.on('request', (request) => {
        if (request.url() !== address) return
        pending.push(
          request.allHeaders().then((headers) => {
            seen.push({ url: request.url(), method: request.method(), headers })
          }),
        )
      })
      const opened = context.waitForEvent('page')
      await foodEntryOnly_tabTo(page, text)
      await page.keyboard.press('Enter')
      await opened
      await expect.poll(() => seen.length).toBeGreaterThan(0)
      await Promise.all(pending)
      expect(seen).toHaveLength(1)
      expect(seen[0]?.method).toBe('GET')
      expect(seen[0]?.url).toBe(address)
      expect(seen[0]?.headers['referer']).toBeUndefined()
      await page.bringToFront()
      await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeVisible()
      expect(await foodEntryOnly_entryState(page)).toEqual(stateBefore)
      const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
      expect(stored).toBe(0)
    })
  }

  test('F7 Back and Forward move between the screens without a reload or a request', async ({ page, a11y }) => {
    a11y.notApplicable('F7 repeats screens that F2 and F3 check')
    await foodEntryOnly_openFood(page)
    await page.evaluate(() => {
      Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
    })
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await page.goBack()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
    await page.goBack()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
    await expect(page.locator('main').getByText('Somewhere else', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(requests).toEqual([])
  })

  test('F8 Choose a different place returns to the chooser', async ({ page, a11y }) => {
    a11y.notApplicable('F8 repeats a screen that F2 checks')
    await foodEntryOnly_openFood(page)
    await page.locator('main').getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
  })

  test('F2 All topics on Help with essentials returns to Start', async ({ page, a11y }) => {
    a11y.notApplicable('this row repeats screens that S1 and F2 check')
    await foodEntryOnly_openChooser(page)
    await page.locator('main').getByRole('button', { name: 'All topics', exact: true }).click()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
  })

  test('F9 a stale record keeps the links and shows the warning', async ({ page, a11y }) => {
    await foodEntryOnly_openChooser(page, firstStaleDay('somewhere-else'))
    await foodEntryOnly_openPlacesFold(page)
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
    await expect(page.getByText(foodEntryOnly_STALE_WARNING)).toBeVisible()
    await expect(page.locator('main').getByRole('link', { name: DIRECTORY_TEXT })).toHaveAttribute(
      'href',
      foodEntryOnly_DIRECTORY,
    )
    await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
    await a11y.check('food/stale')
  })

  test('F10 on day 30 the food screen shows no warning', async ({ page, a11y }) => {
    a11y.notApplicable('F10 repeats the screen that F3 checks')
    await foodEntryOnly_openFood(page, lastCurrentDay('somewhere-else'))
    await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
  })

  test.describe('with scripts turned off', () => {
    test.use({ javaScriptEnabled: false })
    test('F11 the notice shows and no task button does', async ({ page, a11y }) => {
      a11y.notApplicable('scripts are disabled')
      await page.goto('/')
      await expectNotice(page)
    })
  })

  test('F12 an app script that does nothing leaves the notice showing', async ({ page, a11y }) => {
    await page.route(
      (url) => url.pathname.endsWith('.js'),
      async (route) => {
        const response = await route.fetch()
        await route.fulfill({ response, body: '' })
      },
    )
    await page.goto('/')
    await expectNotice(page)
    await expect(page.locator('h1')).toHaveCount(1)
    await a11y.check('fallback/outside-link')
  })

  test('F13 the notice is gone when the app starts', async ({ page, a11y }) => {
    a11y.notApplicable('F13 repeats Start, which S1 checks')
    await page.goto('/')
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByText('The task buttons have not started in this browser.')).toHaveCount(0)
    await expect(page.locator('.fallback')).toHaveCount(0)
  })

  test('F14 an entry from an earlier load never shows a place', async ({ page, a11y }) => {
    a11y.notApplicable('F14 repeats Start, which S1 checks')
    await foodEntryOnly_openFood(page)
    await page.reload()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await page.goBack()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 1, name: foodEntryOnly_FOOD_HEADING })).toHaveCount(0)
    await page.goBack()
    await page.goBack()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await page.goForward()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: foodEntryOnly_FOOD_HEADING })).toHaveCount(0)
  })
})

// --- assistance-worksheet ---

const assistanceWorksheet_ORIGIN = E2E_ORIGIN

const assistanceWorksheet_ROUTES_HEADING = 'Help with essentials.'

const assistanceWorksheet_FOOD_HEADING = 'Start food assistance.'

const WORKSHEET_TITLE = 'Blank assistance worksheet'

const OFFER_HEADING = 'A worksheet to keep by hand'

const OFFER_LINE =
  'Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.'

const OFFER_BUTTON = 'Print the blank assistance worksheet'

const COPY_BY_HAND_LINE = 'If you cannot print it, copy it by hand from this screen.'

const assistanceWorksheet_STALE_WARNING = `This worksheet was last checked on ${longDate(checkedDate('assistance-worksheet'))}. That is more than 30 days ago. Check the official sources below for anything that has changed.`

const DIRECTORY_URL = 'https://www.usa.gov/state-social-services'

const STALE_BOTH_DAY =
  [firstStaleDay('california'), firstStaleDay('ca-san-mateo'), firstStaleDay('assistance-worksheet')]
    .toSorted()
    .at(-1) ?? '2027-01-11'

const assistanceWorksheet_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const assistanceWorksheet_main = (page: Page) => page.locator('main')

const assistanceWorksheet_sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

async function assistanceWorksheet_stubPrint(page: Page, fail = false): Promise<void> {
  await page.addInitScript((shouldFail) => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
      if (shouldFail) throw new Error('print failed')
    }
  }, fail)
}

async function assistanceWorksheet_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function assistanceWorksheet_tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await assistanceWorksheet_pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function tabStopsOfMain(page: Page): Promise<string[]> {
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await assistanceWorksheet_pressTab(page)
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

async function assistanceWorksheet_openStart(page: Page, day = '2026-12-02', failPrint = false): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await assistanceWorksheet_stubPrint(page, failPrint)
  await page.goto('/')
  await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeVisible()
}

async function openRoutes(page: Page, day = '2026-12-02', failPrint = false): Promise<void> {
  await assistanceWorksheet_openStart(page, day, failPrint)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
}

async function openElsewhereFromRoutes(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
}

async function openWorksheetFromElsewhere(page: Page, day = '2026-12-02'): Promise<void> {
  await openRoutes(page, day)
  await openElsewhereFromRoutes(page)
  await assistanceWorksheet_tabTo(page, OFFER_BUTTON)
  await page.keyboard.press('Enter')
  await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
}

async function expectOfferPresent(page: Page): Promise<void> {
  const offerHeading = assistanceWorksheet_main(page).getByRole('heading', {
    level: 2,
    name: OFFER_HEADING,
    exact: true,
  })
  await expect(offerHeading).toHaveCount(1)
  const offer = offerHeading.locator('..')
  await expect(offer.getByText(OFFER_LINE, { exact: true })).toBeVisible()
  await expect(offer.getByRole('button', { name: OFFER_BUTTON, exact: true })).toBeVisible()
  await expect(offer.locator('input, select, textarea')).toHaveCount(0)
}

test.describe('assistance-worksheet', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('A1 path from Start through Somewhere else opens worksheet with zero typing', async ({ page, a11y }) => {
    await openWorksheetFromElsewhere(page)
    await expect(page).toHaveTitle(`Sheet preview - ${assistanceWorksheet_name}`)
    expect(page.url()).toBe(assistanceWorksheet_ORIGIN)
    expect(await page.evaluate(() => history.state as unknown)).toEqual({
      app: true,
      screen: 'sheet',
      load: expect.stringMatching(/^[0-9a-f]{16}$/),
    })
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
    await expect(assistanceWorksheet_main(page).locator('input, select, textarea')).toHaveCount(0)
    await a11y.check('sheet/empty')
  })

  test('A2 worksheet opened from Food benefits tab and from Somewhere else are character-for-character equal', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A2 repeats the preview that A1 checks')
    await openRoutes(page)
    await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    const fromChooser = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(fromChooser.length).toBeGreaterThan(200)

    await page.goBack()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
    await openElsewhereFromRoutes(page)
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    const fromElsewhere = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(fromElsewhere).toBe(fromChooser)
  })

  test('A3 Food benefits tab, California (empty and San Mateo County) and Somewhere else all offer the worksheet in order', async ({
    page,
    a11y,
  }) => {
    await openRoutes(page)
    await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
    await expectOfferPresent(page)
    await a11y.check('routes/filled')

    await page.getByRole('button', { name: 'California county lookup', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await expectOfferPresent(page)
    await expect(page.getByLabel('ZIP code', { exact: true })).toBeVisible()
    await expect(selectControl(page, 'Choose my county instead')).toBeVisible()
    await expect(assistanceWorksheet_main(page).locator('h2')).toHaveText([
      OFFER_HEADING,
      'Food needed before benefits arrive',
      'Official sources',
    ])

    await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
    await expectOfferPresent(page)
    await expect(assistanceWorksheet_main(page).locator('h2')).toHaveText([
      'CalFresh, San Mateo County',
      OFFER_HEADING,
      'Food needed before benefits arrive',
      'Official sources',
    ])
    await a11y.check('food/filled')

    await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
    await openElsewhereFromRoutes(page)
    await expectOfferPresent(page)
    await expect(
      assistanceWorksheet_main(page).getByRole('heading', { level: 3, name: 'Find the official starting point' }),
    ).toBeVisible()
    await expect(assistanceWorksheet_main(page).locator('h2')).toHaveText([
      'Somewhere else',
      OFFER_HEADING,
      'Food needed before benefits arrive',
      'Official sources',
    ])
    expect(await tabStopsOfMain(page)).toEqual([
      'Choose a different place',
      'Open the official state agency directory (opens the official site in a new tab)',
      OFFER_BUTTON,
      'Open USAGov emergency food help (opens the official site in a new tab)',
      'Print this route card',
      'Print the food checklist',
      'Record what happened',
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

    const sheetText = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(sheetText).toContain('It is optional.')
    expect(sheetText).toContain(
      'It is not an official form, substitute proof, an eligibility decision or a confirmed appointment.',
    )
    await expect(assistanceWorksheet_main(page).getByText(COPY_BY_HAND_LINE, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy by hand instead' })).toHaveCount(0)

    for (const forbidden of [
      'San Mateo',
      'CalFresh',
      'California',
      'Indiana',
      'DFR',
      'BenefitsCal',
      'Second Harvest',
    ]) {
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

    await expect(page.locator('[data-sheet-strip]')).toHaveText(`${assistanceWorksheet_name} · ${WORKSHEET_TITLE}`)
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
      return {
        sectionBreaks,
        rowBreaks,
        blankHeights,
        writeInHeights,
        badColors,
        badBackgrounds,
        smallFonts,
        disallowed,
      }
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

  test('A6 Chromium Letter PDF prints on 4 pages or fewer and records pdf-pages', async ({
    page,
    browserName,
    a11y,
  }) => {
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
    const sheet = assistanceWorksheet_sheetOf(page)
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
    const fromElsewhere = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''

    await openRoutes(page)
    await page.getByRole('button', { name: 'California county steps', exact: true }).click()
    await pickOption(selectControl(page, 'Choose my county instead'), 'Inyo County')
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County', exact: true })).toBeVisible()
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    const fromInyo = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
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
      await assistanceWorksheet_openStart(page, '2026-12-02', failPrint)
      await page.getByRole('button', { name: 'Try an example', exact: true }).click()
      await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
      await expectPicture(page)
      await backToStart(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await openElsewhereFromRoutes(page)
      await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
      await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()

      await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
      expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
      await expect(page.getByRole('status')).toHaveText('If nothing printed, your work is still here.')
      await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeVisible()
      await expect(page.locator('[data-sheet-section]')).toHaveCount(12)
      await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
      await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
      expect((await assistanceWorksheet_main(page).textContent()) ?? '').not.toMatch(
        /printed successfully|has been printed|was printed/i,
      )

      await page.getByRole('button', { name: 'Back to start', exact: true }).click()
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expectPicture(page)
      await editFromPicture(page)
      await openPlanDates(page)
      await expect(page.getByRole('button', { name: /Day 1: the day I counted this money/ })).toBeVisible()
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
    await expect(about.locator('p').first()).toHaveText(assistanceWorksheet_STALE_WARNING)
    await expect(page.locator('[data-sheet-section] > h2')).toHaveCount(12)
    await expect(about).toContainText('It is optional.')
    await a11y.check('sheet/stale')

    await page.goBack()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
    await page.getByRole('button', { name: 'California county steps', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
    await expectOfferPresent(page)
    const warningY =
      (
        await assistanceWorksheet_main(page)
          .getByText(/more than 30 days ago/)
          .last()
          .boundingBox()
      )?.y ?? -1
    const offerY =
      (await assistanceWorksheet_main(page).getByRole('heading', { level: 2, name: OFFER_HEADING }).boundingBox())?.y ??
      -1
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
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
    await assistanceWorksheet_heading(page, WORKSHEET_TITLE).focus()
    await assistanceWorksheet_tabTo(page, 'Back to start')
    await page.keyboard.press('Enter')
    await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeFocused()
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
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await page.goForward()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(requests).toEqual([])

    await page.reload()
    await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeVisible()
    await page.goForward()
    await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeVisible()
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
  })
})

// --- food-help-hint ---

const S1 = 'Food help you can ask for'

const S2 = 'For one person who buys and makes food on their own.'

const foodHelpHint_S3 = 'CalFresh'

const S4 =
  'From what you entered, your expected income this month is under the CalFresh limit for one person. The limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'

const foodHelpHint_S5 =
  'For one person, the CalFresh limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'

const foodHelpHint_S6 = 'Only the county decides who gets CalFresh. Applying is free.'

const S7 = 'How to apply in my county'

const foodHelpHint_S12 = 'Help within 3 days'

const S13 =
  'These limits were last checked on December 5 2026. They may have changed, so they are not shown here. Use the official sources below.'

const S8A =
  "You have $100 or less, and you expect under $150 this month. Counties check every application for help within 3 days. Answer the application's questions about the money you have now."

const S8B =
  "You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now."

const S9_DANA = 'Money runs short Fri Dec 11'

const S14A =
  "Your rent of $600 is more than the $160 you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now."

const S14B =
  "Your rent of $600 is more than the $400 you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now."

const foodHelpHint_S10 = 'Food banks and food pantries give food at no cost.'

const S11 = 'Find food near you'

const foodHelpHint_FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const foodHelpHint_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const section = (page: Page) => page.getByRole('region', { name: S1, exact: true })

const sub = (page: Page, name: string) => section(page).getByRole('heading', { level: 3, name, exact: true })

const foodHelpHint_line = (page: Page, text: string) => section(page).getByText(text, { exact: true })

const finder = (page: Page) =>
  section(page).getByRole('link', { name: `${S11} (opens the official site in a new tab)` })

async function foodHelpHint_openStart(page: Page, today = '2026-12-01'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${today}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(foodHelpHint_heading(page, START_HEADING)).toBeVisible()
}

/** Pay I expect with a known amount on a date typed as 'YYYY-MM-DD'. */
async function typeIncome(page: Page, c: EntryCounter, dollars: string, date: string): Promise<void> {
  await ensureCheck(page, 'chk-pay')
  const inlineBtn = page.getByRole('button', { name: 'Add pay I expect', exact: true })
  if ((await inlineBtn.count()) > 0) {
    await inlineBtn.click()
  } else {
    await press(page, '+ Add expected pay')
    const dlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
    await dlg.locator('#add-pay-amount').fill(dollars)
    await dlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
  }
  const pay = payBox(page, 1, 1)
  await chooseIncomeKind(pay)
  await pickOption(selectControl(pay, 'Day I expect it'), 'Another date')
  await pickDate(dateControl(pay, 'Date I expect it'), date)
  await c.fill(pay.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars'), dollars)
  await pickOption(selectControl(pay, 'Day I can use it'), "I don't know")
  await c.check(
    pay
      .getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
      .getByRole('radio', { name: 'No', exact: true }),
  )
}

async function typePicture(
  page: Page,
  over: {
    income?: [string, string]
    short?: boolean
    today?: string
    cash?: string
    rent?: [string, string]
    rentOn?: string
    costs?: CostSpec[]
  } = {},
): Promise<void> {
  await foodHelpHint_openStart(page, over.today)
  await openEnter(page)
  await expect(foodHelpHint_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, over.cash ?? '40', null)
  if (over.income !== undefined) await typeIncome(page, counter, over.income[0], over.income[1])
  if (over.short === true) {
    await addCost(page, counter, { label: 'Food', amount: '50', day: DAY_1, permitted: 'Cash only' })
  }
  if (over.rent !== undefined) {
    await addCost(page, counter, {
      label: over.rent[0],
      amount: over.rent[1],
      after: over.rentOn ?? '2026-12-20',
      permitted: 'Cash only',
    })
  }
  for (const spec of over.costs ?? []) await addCost(page, counter, spec)
  await submitEnter(page)
}

async function foodHelpHint_loadJohn(page: Page, today = '2026-12-01'): Promise<void> {
  await foodHelpHint_openStart(page, today)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Food help sits below the daily-plan toggle and above the bottom support footer. */
async function expectBelowPlanToggle(page: Page): Promise<void> {
  const toggle = await page.getByRole('button', { name: /See daily plan|Hide daily plan/ }).boundingBox()
  const here = await section(page).boundingBox()
  const support = await page.getByRole('button', { name: /You’re not alone/ }).boundingBox()
  expect(toggle?.y ?? -1).toBeLessThan(here?.y ?? 0)
  expect(here?.y ?? 0).toBeLessThan(support?.y ?? 0)
}

async function expectNoPromise(page: Page): Promise<void> {
  const text = await section(page).innerText()
  expect(findBannedPhrases(text)).toEqual([])
  expect(text).not.toMatch(/qualif|eligible|approved|guarantee|will get/i)
  expect(text).not.toMatch(/\bnot (?:qualify|eligible)/i)
}

test.describe('food-help-hint', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('FH1 cash $40 and nothing else: the limit alone, the way to apply and the 3 day part, no short day', async ({
    page,
    a11y,
  }) => {
    await typePicture(page)
    await expect(section(page).getByRole('heading', { level: 2, name: S1 })).toBeVisible()
    await expect(foodHelpHint_line(page, S2)).toBeVisible()
    await expect(sub(page, foodHelpHint_S3)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toBeVisible()
    await expect(foodHelpHint_line(page, S4)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(sub(page, foodHelpHint_S12)).toBeVisible()
    await expect(foodHelpHint_line(page, S8B)).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toHaveCount(0)
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([foodHelpHint_S3, foodHelpHint_S12])
    await expect(section(page).getByRole('link')).toHaveCount(0)
    await expectNoPromise(page)
    await expectBelowPlanToggle(page)
    await a11y.check('picture/filled')
  })

  test('FH2 cash $40, income $120 on Day 9: the comparison and the 3 day part for income under $150', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { income: ['120', '2026-12-09'] })
    await expect(foodHelpHint_line(page, S4)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toBeVisible()
    await expect(foodHelpHint_line(page, S8B)).toHaveCount(0)
    await expectNoPromise(page)
    await a11y.check('picture/filled')
  })

  test('FH4 cash $40, income $3,000 on Day 15: no CalFresh part, no 3 day part and no section without a short day', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { income: ['3000', '2026-12-15'] })
    await expect(section(page)).toHaveCount(0)
    await expect(page.getByText(S1, { exact: true })).toHaveCount(0)
    await expect(page.getByText(foodHelpHint_S5, { exact: true })).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('FH4 with a short day the section holds only the food bank part', async ({ page, a11y }) => {
    await typePicture(page, { income: ['3000', '2026-12-15'], short: true })
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText(['Money runs short Tue Dec 1'])
    await expect(foodHelpHint_line(page, foodHelpHint_S10)).toBeVisible()
    await expect(finder(page)).toBeVisible()
    await expect(sub(page, foodHelpHint_S3)).toHaveCount(0)
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toHaveCount(0)
    await expectNoPromise(page)
    await a11y.check('picture/outside-link')
  })

  test('FH10 John: his figures are unchanged and the section ends with his first short day', async ({ page, a11y }) => {
    await foodHelpHint_loadJohn(page)
    await expect(page.locator('main')).toContainText('Dec 11')
    await expect(page.locator('main')).toContainText('$7 short')
    await expectBelowPlanToggle(page)
    await expect(foodHelpHint_line(page, S2)).toBeVisible()
    await expect(sub(page, foodHelpHint_S3)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([foodHelpHint_S3, S9_DANA])
    await expect(foodHelpHint_line(page, foodHelpHint_S10)).toBeVisible()
    await expect(finder(page)).toBeVisible()
    await expectNoPromise(page)
    await a11y.check('picture/outside-link')
  })

  test('FH7 the section is on screen only, and the week sheet holds none of its words', async ({ page, a11y }) => {
    a11y.notApplicable('FH1 runs axe on the same picture state')
    await typePicture(page)
    await expect(section(page)).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(section(page)).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await expect(section(page)).toBeVisible()
  })

  test('FH14 the way to apply opens the food help screen', async ({ page, a11y }) => {
    await foodHelpHint_loadJohn(page)
    await section(page).getByRole('button', { name: S7, exact: true }).click()
    await expect(foodHelpHint_heading(page, 'Help with essentials.')).toBeFocused()
    await expect(page).toHaveURL(/\/$/)
    await a11y.check('routes/filled')
  })

  test('FH15 the food bank link is the official finder in a new tab, with no typed value in it', async ({
    page,
    a11y,
  }) => {
    await foodHelpHint_loadJohn(page)
    const link = finder(page)
    await expect(link).toHaveAttribute('href', foodHelpHint_FOOD_FINDER)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    const href = (await link.getAttribute('href')) ?? ''
    expect(new URL(href).search).toBe('')
    expect(new URL(href).hash).toBe('')
    await expect(section(page).getByRole('link')).toHaveCount(1)
    await a11y.check('picture/outside-link')
  })

  test('FH16 with the clock past the 30 days, S13 and the official sources stand in place of the figures', async ({
    page,
    a11y,
  }) => {
    await foodHelpHint_loadJohn(page, '2027-01-10')
    await expect(foodHelpHint_line(page, S13)).toBeVisible()
    await expect(
      section(page).getByRole('link', { name: /^California Department of Social Services: All County/ }),
    ).toBeVisible()
    await expect(
      section(page).getByRole('link', {
        name: /^California Department of Social Services: CalFresh eligibility basics/,
      }),
    ).toBeVisible()
    await expect(section(page)).not.toContainText('$2,660')
    await expect(foodHelpHint_line(page, S4)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toHaveCount(0)
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([foodHelpHint_S3, S9_DANA])
    await expect(finder(page)).toBeVisible()
    await expectNoPromise(page)
    await a11y.check('picture/stale')
  })

  test('FH17 stale from a typed $40 and no income: no 3 day part and no $100, where the current record shows S8b', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { today: '2027-01-10' })
    await expect(sub(page, foodHelpHint_S3)).toBeVisible()
    await expect(foodHelpHint_line(page, S13)).toBeVisible()
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(foodHelpHint_line(page, S8B)).toHaveCount(0)
    await expect(section(page)).not.toContainText('$100')
    await expect(section(page)).not.toContainText('$')
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(section(page).getByRole('link')).toHaveCount(2)
    await expectNoPromise(page)
    await a11y.check('picture/stale')
  })

  test('RR1 cash $40, income $120 on Day 9, "Rent or housing" $600: S8a, then S14a with $600 and $160', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { income: ['120', '2026-12-09'], rent: ['Rent or housing', '600'] })
    await expect(sub(page, foodHelpHint_S12)).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toBeVisible()
    await expect(foodHelpHint_line(page, S14A)).toBeVisible()
    await expect(foodHelpHint_line(page, S14B)).toHaveCount(0)
    const lines = await section(page).locator('p').allInnerTexts()
    expect(lines.indexOf(S14A)).toBe(lines.indexOf(S8A) + 1)
    await expect(section(page).getByRole('heading', { level: 3, name: foodHelpHint_S12 })).toHaveCount(1)
    await expectNoPromise(page)
    await a11y.check('picture/filled')
  })

  test('RR3 cash $400, no income, Rent $600: S14b with $600 and $400, and no S8b', async ({ page, a11y }) => {
    await typePicture(page, { cash: '400', rent: ['Rent', '600'] })
    await expect(sub(page, foodHelpHint_S12)).toBeVisible()
    await expect(foodHelpHint_line(page, S14B)).toBeVisible()
    await expect(foodHelpHint_line(page, S14A)).toHaveCount(0)
    await expect(foodHelpHint_line(page, S8B)).toHaveCount(0)
    await expect(foodHelpHint_line(page, S8A)).toHaveCount(0)
    await expectNoPromise(page)
    await a11y.check('picture/filled')
  })

  test('RR2 cash $400, income $120 on Day 9, Rent $600: S14a with $600 and $520 and no S8a', async ({ page, a11y }) => {
    await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Rent', '600'] })
    await expect(foodHelpHint_line(page, S14A.replace('$160', '$520'))).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR4 cash $40, no income, Rent $600: S8b, then S14b with $600 and $40', async ({ page, a11y }) => {
    await typePicture(page, { rent: ['Rent', '600'] })
    await expect(foodHelpHint_line(page, S8B)).toBeVisible()
    await expect(foodHelpHint_line(page, S14B.replace('$400', '$40'))).toBeVisible()
    const lines = await section(page).locator('p').allInnerTexts()
    expect(lines.findIndex((l) => l.startsWith('Your rent of'))).toBe(lines.indexOf(S8B) + 1)
    await a11y.check('picture/filled')
  })

  test('RR9 a cost named "Car rental" is not rent: no rent line', async ({ page, a11y }) => {
    await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Car rental', '600'] })
    await expect(section(page)).toBeVisible()
    await expect(section(page)).not.toContainText('Your rent of')
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR16 "Rent" $600 once on Day 1 and once on Day 32 with $700 cash: this month\'s rent is $600, so no rent line', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, {
      cash: '700',
      costs: [
        { label: 'Rent', amount: '600', day: DAY_1, permitted: 'Cash only' },
        { label: 'Rent', amount: '600', after: '2027-01-01', permitted: 'Cash only' },
      ],
    })
    await expect(section(page)).toBeVisible()
    await expect(section(page)).not.toContainText('Your rent of')
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR12 cash $400, income $3,000, Rent $4,000: no CalFresh part, no 3 day part and no rent line', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { cash: '400', income: ['3000', '2026-12-09'], rent: ['Rent', '4000'] })
    await expect(sub(page, foodHelpHint_S3)).toHaveCount(0)
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(1)
    await expect(page.getByText('Your rent of', { exact: false })).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR13 the record stale: no 3 day part and no rent line', async ({ page, a11y }) => {
    await typePicture(page, {
      cash: '400',
      income: ['120', '2027-01-18'],
      rent: ['Rent', '600'],
      rentOn: '2027-01-20',
      today: '2027-01-10',
    })
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page)).not.toContainText('Your rent of')
    await a11y.check('picture/stale')
  })

  test('RR1 the rent line stays on this screen: the week sheet and the printed page hold neither S14a nor S14b', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Rent', '600'] })
    await expect(foodHelpHint_line(page, S14A.replace('$160', '$520'))).toBeVisible()
    await a11y.check('picture/filled')
    await page.emulateMedia({ media: 'print' })
    await expect(section(page)).toBeHidden()
    expect(await page.locator('body').innerText()).not.toContain('Your rent of')
    await page.emulateMedia({ media: 'screen' })
    await openWeekSheet(page)
    await expect(page.locator('[data-sheet-strip]')).toBeVisible()
    expect(await page.locator('body').innerText()).not.toContain('Your rent of')
    expect(await page.locator('body').innerText()).not.toContain('Counties can give help')
    await page.emulateMedia({ media: 'print' })
    expect(await page.locator('body').innerText()).not.toContain('Your rent of')
  })

  test('FH18 Official sources lists the plain addresses of every outside link shown in Food help, and stays off paper', async ({
    page,
    a11y,
  }) => {
    await typePicture(page)
    await expect(page.getByRole('heading', { level: 2, name: 'Official sources', exact: true })).toHaveCount(0)
    await foodHelpHint_loadJohn(page)
    const sources = page.locator('main section', {
      has: page.getByRole('heading', { level: 2, name: 'Official sources', exact: true }),
    })
    await expect(sources).toBeVisible()
    await expect(sources).toContainText(foodHelpHint_FOOD_FINDER)
    await expect(sources.getByRole('link')).toHaveCount(0)
    await page.emulateMedia({ media: 'print' })
    await expect(sources).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await a11y.check('picture/outside-link')
    await foodHelpHint_loadJohn(page, '2027-01-10')
    await expect(sources).toBeVisible()
    await expect(sources).toContainText(foodHelpHint_FOOD_FINDER)
    await expect(sources).toContainText('cdss.ca.gov')
    await a11y.check('picture/stale')
  })
})

// --- food-layout ---

const foodLayout_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const foodLayout_zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })

const countyControl = (page: Page) => selectControl(page, 'Choose my county instead')

const foodLayout_routeCard = (page: Page) => page.locator('[data-route-card]')

async function foodLayout_openChooser(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(foodLayout_heading(page, START_HEADING)).toBeVisible()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(foodLayout_heading(page, 'Help with essentials.')).toBeFocused()
}

async function foodLayout_openCalifornia(page: Page): Promise<void> {
  await foodLayout_openChooser(page)
  await page.getByRole('button', { name: 'California county steps', exact: true }).click()
  await expect(foodLayout_heading(page, 'Start food assistance.')).toBeFocused()
}

async function foodLayout_openElsewhere(page: Page): Promise<void> {
  await foodLayout_openChooser(page)
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(foodLayout_heading(page, 'Start food assistance.')).toBeFocused()
}

type Look = { border: string; style: string; radius: number; shadow: string; fill: string; overflow: string }

const lookOf = (locator: ReturnType<Page['locator']>): Promise<Look> =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      border: `${style.borderTopWidth} ${style.borderTopColor}`,
      style: style.borderTopStyle,
      radius: Number.parseFloat(style.borderTopLeftRadius),
      shadow: style.boxShadow,
      fill: style.backgroundColor,
      overflow: style.overflow,
    }
  })

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('food-layout', () => {
  test('FL1 the ZIP form is a framed card, the ZIP box fits cleanly, and there is zero sideways scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FL1 reads the look; K2 of food-california checks the empty screen')
    await foodLayout_openCalifornia(page)
    const form = page.locator('main form')
    const look = await lookOf(form)
    expect(look.style).not.toBe('none')
    expect(look.radius).toBeGreaterThanOrEqual(4)
    const zip = await foodLayout_zipBox(page).boundingBox()
    expect(zip?.height ?? 0).toBeGreaterThanOrEqual(44)
    await expect(countyControl(page)).toBeVisible()
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
      const [box, card] = await Promise.all([foodLayout_zipBox(page).boundingBox(), form.boundingBox()])
      expect((box?.x ?? 0) + (box?.width ?? 0), `${width}: the box stays in the card`).toBeLessThanOrEqual(
        (card?.x ?? 0) + (card?.width ?? 0) + 1,
      )
    }
  })

  test('FL2 a county card keeps visible overflow, readable head and foot, and page order across widths', async ({
    page,
    a11y,
  }) => {
    await foodLayout_openCalifornia(page)
    await foodLayout_zipBox(page).fill('94401')
    await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeFocused()
    const look = await lookOf(foodLayout_routeCard(page))
    expect(look.style).not.toBe('none')
    expect(look.overflow).toBe('visible')
    const head = foodLayout_routeCard(page).locator('[data-card-head]')
    const foot = foodLayout_routeCard(page).locator('[data-card-foot]')
    await expect(head.getByRole('heading', { level: 2 })).toHaveText('CalFresh, San Mateo County')
    await expect(head).toContainText('ZIP 94401')
    await expect(foot.getByRole('button', { name: 'Not your county? Choose another', exact: true })).toBeVisible()
    await expect(foot).toContainText('The county decides eligibility and timing.')
    const tops = await Promise.all(
      [
        head,
        foodLayout_routeCard(page).getByRole('heading', { level: 3, name: 'Apply on the official website' }),
        foodLayout_routeCard(page).getByRole('heading', { level: 3, name: 'If the county asks for proof' }),
        foot,
      ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
    )
    expect(tops.every((top) => top >= 0)).toBe(true)
    expect(tops).toEqual(tops.toSorted((a, b) => a - b))
    for (const width of [320, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
    }
    await a11y.check('food/filled')
  })

  test('FL3 the food-before-benefits card stays framed with or without a county card above it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FL3 reads the look; K2 of food-california checks the screen')
    await foodLayout_openCalifornia(page)
    const part = page.locator('[data-food-now]')
    await expect(part.getByRole('heading', { level: 2 })).toHaveText('Food needed before benefits arrive')
    expect((await lookOf(part)).style).not.toBe('none')
    await pickOption(countyControl(page), 'Alameda County')
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
    expect((await lookOf(part)).style).not.toBe('none')
  })

  test('FL4 the Help with essentials spread shows tabs and place choices without sideways scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FL4 reads the look; K1 of food-california checks routes')
    await foodLayout_openChooser(page)
    await expect(page.getByRole('tab', { name: 'Food today', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Food benefits', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Bill help', exact: true })).toBeVisible()
    const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
    await summary.click()
    await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
    }
  })

  test('FL5 the Somewhere else spread keeps its food card framed with zero sideways scroll', async ({ page, a11y }) => {
    a11y.notApplicable('FL5 reads the look; food-entry-only checks the screen')
    await foodLayout_openElsewhere(page)
    const part = page.locator('[data-food-now]')
    await expect(part).toHaveCount(1)
    expect((await lookOf(part)).style).not.toBe('none')
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
      const main = await page.locator('main').boundingBox()
      expect(main?.width ?? 0, `${width}`).toBeGreaterThan(280)
      expect(main?.width ?? 0, `${width}`).toBeLessThanOrEqual(width)
    }
  })

  test('FL6 an outside link in a county card or the food part sits close under the line it belongs to', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FL6 measures the spacing; FL2 checks the filled screen')
    await foodLayout_openCalifornia(page)
    await foodLayout_zipBox(page).fill('94401')
    await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeFocused()
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      const gaps = await page.evaluate(() =>
        [...document.querySelectorAll('main [data-route-card] a, main [data-food-now] a')].flatMap((link) => {
          const before = link.previousElementSibling
          if (!(before instanceof HTMLParagraphElement)) return []
          const range = document.createRange()
          range.selectNodeContents(link)
          const text = range.getClientRects()[0]
          if (text === undefined) return []
          return [
            { link: (link.textContent ?? '').slice(0, 30), gap: text.top - before.getBoundingClientRect().bottom },
          ]
        }),
      )
      expect(gaps.length, `${width}`).toBeGreaterThanOrEqual(4)
      for (const { link, gap } of gaps) expect(gap, `${width}: ${link}`).toBeLessThanOrEqual(32)
    }
  })
})

// --- food-mockup ---

const foodMockup_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const foodMockup_zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })

const foodMockup_countyList = (page: Page) => selectControl(page, 'Choose my county instead')

const foodMockup_routeCard = (page: Page) => page.locator('[data-route-card]')

const WIDE = { width: 1280, height: 900 }

const PHONE = { width: 390, height: 844 }

async function foodMockup_openCalifornia(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(foodMockup_heading(page, START_HEADING)).toBeVisible()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.getByRole('button', { name: 'California county steps', exact: true }).click()
  await expect(foodMockup_heading(page, 'Start food assistance.')).toBeFocused()
}

async function foodMockup_openCard(page: Page, county = 'Los Angeles County'): Promise<void> {
  await foodMockup_openCalifornia(page)
  await pickOption(foodMockup_countyList(page), county)
  await expect(foodMockup_routeCard(page)).toBeVisible()
}

const foodMockup_box = async (locator: ReturnType<Page['locator']>) => {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

const css = (locator: ReturnType<Page['locator']>, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property)

test.describe('food-mockup', () => {
  test('FM1 the California spread keeps the ZIP form and county card cleanly sized inside the reading column', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM1 measures; food-california checks the screens')
    await page.setViewportSize(WIDE)
    await foodMockup_openCard(page)
    const main = await foodMockup_box(page.locator('main'))
    expect(main.width).toBeGreaterThan(560)
    const form = await foodMockup_box(page.locator('main form'))
    expect(form.width).toBeLessThanOrEqual(main.width + 1)
    const card = await foodMockup_box(foodMockup_routeCard(page))
    expect(card.width).toBeLessThanOrEqual(main.width + 1)
    expect(card.width).toBeGreaterThan(main.width - 120)
  })

  test('FM2 the ZIP field has accessible description and stacks cleanly with its button on phones', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM2 measures; K25 of food-california checks the names')
    await page.setViewportSize(WIDE)
    await foodMockup_openCalifornia(page)
    const field = await foodMockup_box(foodMockup_zipBox(page))
    const help = await foodMockup_box(page.getByText('Stays on this device. Nothing is kept or sent.', { exact: true }))
    expect(help.y).toBeGreaterThanOrEqual(field.y + field.height - 1)
    await expect(foodMockup_zipBox(page)).toHaveAccessibleDescription('Stays on this device. Nothing is kept or sent.')
    await page.setViewportSize(PHONE)
    const phoneField = await foodMockup_box(foodMockup_zipBox(page))
    const phoneButton = await foodMockup_box(page.getByRole('button', { name: 'Show the ways to apply', exact: true }))
    expect(phoneButton.y).toBeGreaterThanOrEqual(phoneField.y + phoneField.height - 1)
  })

  test('FM3 the food-bank box shows heading, address, official finder link and fallback line on desktop and phone', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM3 measures; FL3 checks the look')
    await page.setViewportSize(WIDE)
    await foodMockup_openCalifornia(page)
    const part = page.locator('[data-food-now]')
    const title = part.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })
    await expect(title).toBeVisible()
    const link = part.getByRole('link', {
      name: 'Open the food bank finder (opens the official site in a new tab)',
      exact: true,
    })
    const address = part.getByText('https://www.cafoodbanks.org/find-food/', { exact: true })
    await expect(address).toBeVisible()
    await expect(link).toBeVisible()
    await expect(page.locator('main').getByText(/^Link not working\?/)).toBeVisible()
    await page.setViewportSize(PHONE)
    const phoneTitle = await foodMockup_box(title)
    const phoneLink = await foodMockup_box(link)
    expect(phoneLink.y).toBeGreaterThan(phoneTitle.y)
  })

  test('FM4 the route card head displays the county heading and chip inside the framed card', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM4 measures; FL2 checks the card')
    await page.setViewportSize(WIDE)
    await foodMockup_openCard(page)
    const card = foodMockup_routeCard(page)
    const head = card.locator('[data-card-head]')
    const heading2 = head.getByRole('heading', { level: 2 })
    await expect(heading2).toHaveText('CalFresh, Los Angeles County')
    const chip = head.locator('p').last()
    await expect(chip).toContainText('You chose this county')
    const [cBox, hBox] = await Promise.all([foodMockup_box(card), foodMockup_box(heading2)])
    expect(hBox.x).toBeGreaterThanOrEqual(cBox.x)
    expect(hBox.x + hBox.width).toBeLessThanOrEqual(cBox.x + cBox.width + 1)
  })

  test('FM5 the card has two numbered stops hidden from assistive technology and all three headings', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM5 measures; FL2 checks the card')
    await page.setViewportSize(WIDE)
    await foodMockup_openCard(page)
    const dots = foodMockup_routeCard(page).locator('span[aria-hidden="true"]')
    await expect(dots).toHaveText(['1', '2'])
    for (const dot of await dots.all()) {
      const found = await foodMockup_box(dot)
      expect(found.width).toBeGreaterThanOrEqual(24)
      expect(found.height).toBeGreaterThanOrEqual(24)
      expect(await css(dot, 'border-top-left-radius')).toBe('50%')
    }
    await expect(foodMockup_routeCard(page).getByRole('heading', { level: 3 })).toHaveText([
      'Apply on the official website',
      'Paper and other ways to apply',
      'If the county asks for proof',
    ])
    await page.setViewportSize(PHONE)
    for (const dot of await dots.all()) expect((await foodMockup_box(dot)).width).toBeGreaterThanOrEqual(24)
  })

  test('FM6 the ways to apply are a definition list with six rows and safe outside links', async ({ page, a11y }) => {
    a11y.notApplicable('FM6 measures; K10 and K11 of food-california check the rows')
    await page.setViewportSize(WIDE)
    await foodMockup_openCard(page)
    const list = foodMockup_routeCard(page).locator('dl')
    await expect(list).toHaveCount(1)
    const rows = list.locator(':scope > div')
    await expect(rows.locator('dt')).toHaveText([
      'Phone',
      'Mail',
      'Fax',
      'In person',
      'Paper form',
      'California CalFresh line',
    ])
    const first = rows.first()
    await page.setViewportSize(PHONE)
    const [label, text] = await Promise.all([foodMockup_box(first.locator('dt')), foodMockup_box(first.locator('dd'))])
    expect(text.y).toBeGreaterThanOrEqual(label.y + label.height - 1)
    for (const link of await foodMockup_routeCard(page).locator('a').all()) {
      await expect(link).toContainText('(opens the official site in a new tab)')
    }
    await expect(page.locator('main').getByText(/^Link not working\?/)).toBeVisible()
  })

  test('FM7 the proof options are a native fold and the card foot holds the print and switch buttons', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM7 measures; K13 of food-california checks the fold')
    await page.setViewportSize(WIDE)
    await foodMockup_openCard(page)
    const details = foodMockup_routeCard(page).locator('details')
    const summary = foodMockup_routeCard(page).locator('summary')
    await expect(summary).toHaveText('Show the options')
    await expect(details).not.toHaveAttribute('open', '')
    await summary.click()
    await expect(details).toHaveAttribute('open', '')
    const foot = foodMockup_routeCard(page).locator('[data-card-foot]')
    await expect(foot.locator('strong')).toHaveText('The county decides eligibility and timing.')
    const print = foot.getByRole('button', { name: 'Print this route card', exact: true })
    const another = foot.getByRole('button', { name: 'Not your county? Choose another', exact: true })
    await expect(print).toBeVisible()
    await expect(another).toBeVisible()
    await page.setViewportSize(PHONE)
    expect((await foodMockup_box(print)).height).toBeGreaterThanOrEqual(44)
    expect((await foodMockup_box(another)).height).toBeGreaterThanOrEqual(44)
  })

  test('FM8 the unknown-ZIP notice fits cleanly and returning to Help with essentials shows all three tabs', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM8 measures; K7 of food-california checks the words')
    await page.setViewportSize(WIDE)
    await foodMockup_openCalifornia(page)
    await foodMockup_zipBox(page).fill('00000')
    await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
    const notice = page.locator('main h2', { hasText: 'is not in the California list' }).locator('xpath=..')
    await expect(notice).toBeVisible()
    expect((await foodMockup_box(notice)).width).toBeLessThanOrEqual(
      (await foodMockup_box(page.locator('main'))).width + 1,
    )
    await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodMockup_heading(page, 'Help with essentials.')).toBeFocused()
    await expect(page.getByRole('tab')).toHaveText(['Food today', 'Food benefits', 'Bill help'])
  })
})

// --- record-what-happened ---

const MINUS = '−'

const recordWhatHappened_TODAY = '2026-12-03'

const NOT_YET = 'None yet.'

const NEED_MONEY = 'To print a record on a week sheet, enter my money and costs first.'

const FULL = 'Six records are saved. Remove one to add another.'

const T1 =
  "Started: Yes, Day 2, Wed Dec 2; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: I don't know"

const T2 =
  "Started: No; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: No; Card access: Not available"

const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`

const ACTION_BOX = 'Action summaries (what I wrote down on Record what happened)'

const NO_RECORD = 'Choose at least one record, or untick action summaries.'

const PAGE_CAP = 5

const NEVER_CHANGES_MONEY =
  'This record never changes my money. Money that becomes usable counts only after I enter my balances again.'

const recordWhatHappened_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const recordWhatHappened_main = (page: Page) => page.locator('main')

const recordWhatHappened_summary = (page: Page) => page.locator('main output')

const recordWhatHappened_boxes = (page: Page) => page.getByRole('group', { name: 'What prints on my sheet' })

const recordWhatHappened_sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

const state = (page: Page) => page.evaluate(() => history.state as unknown)

const recordOf = (page: Page, n: number) => recordWhatHappened_main(page).locator('li', { hasText: `Record ${n}:` })

const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function recordWhatHappened_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(`${recordWhatHappened_TODAY}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(recordWhatHappened_heading(page, START_HEADING)).toBeVisible()
}

async function recordWhatHappened_openFood(
  page: Page,
  place: 'California · CalFresh' | 'Somewhere else',
): Promise<void> {
  await recordWhatHappened_openStart(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(recordWhatHappened_heading(page, 'Help with essentials.')).toBeFocused()
  if (place === 'California · CalFresh') {
    await press(page, 'California county steps')
  } else {
    const fold = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
    if ((await fold.locator('..').getAttribute('open')) === null) await fold.click()
    await press(page, 'Somewhere else')
  }
  await expect(recordWhatHappened_heading(page, 'Start food assistance.')).toBeFocused()
}

async function openRecord(page: Page): Promise<void> {
  await press(page, 'Record what happened')
  await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeFocused()
}

async function openEmptyRecord(page: Page): Promise<void> {
  await recordWhatHappened_openFood(page, 'California · CalFresh')
  await openRecord(page)
}

async function recordWhatHappened_loadJohn(page: Page): Promise<void> {
  await recordWhatHappened_openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

async function openJohnRecord(page: Page): Promise<void> {
  await recordWhatHappened_loadJohn(page)
  await openRecord(page)
}

async function typeMoney(page: Page, cash: string, card: string, access: string): Promise<void> {
  const amount = (legend: string) =>
    page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
  await ensureCheck(page, 'chk-cash')
  await amount('Cash').fill(cash)
  await ensureCheck(page, 'chk-card')
  await amount('Money on my release card').fill(card)
  await page.getByRole('radio', { name: access, exact: true }).check()
  await submitEnter(page)
}

async function enterMoney(page: Page, cash: string, card: string, access: string): Promise<void> {
  await recordWhatHappened_openStart(page)
  await openEnter(page)
  await expect(recordWhatHappened_heading(page, ENTER_HEADING)).toBeFocused()
  await typeMoney(page, cash, card, access)
}

async function expectUsable(page: Page, expected: string, cardLeftOut?: boolean): Promise<void> {
  const dlg = await openTodayBreakdown(page)
  const esc = expected.replaceAll('$', '\\$')
  await expect(dlg).toContainText(new RegExp(`Money you can spend now(Up to )?${esc}`))
  if (cardLeftOut === true) await expect(dlg).toContainText('Left out until usable')
  if (cardLeftOut === false) await expect(dlg).not.toContainText('Left out until usable')
  await dlg.getByRole('button', { name: 'Back to plan', exact: true }).click()
}

async function backToPicture(page: Page): Promise<void> {
  await press(page, 'Back to my money picture')
  await expectPicture(page)
}

async function recordWhatHappened_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 instanceof HTMLElement) h1.focus()
  })
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await recordWhatHappened_pressTab(page)
    const found = await page.evaluate(() => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || active === document.body) return null
      const group = active.closest('fieldset')
      let text = (active.textContent ?? '').trim()
      if (group !== null && active instanceof HTMLInputElement && active.type === 'radio') {
        text = (group.querySelector('legend')?.textContent ?? '').trim()
      } else if (active instanceof HTMLInputElement || active instanceof HTMLSelectElement) {
        text = (active.labels?.[0]?.textContent ?? '').trim()
      }
      const style = getComputedStyle(active)
      const ring =
        style.outlineStyle === 'solid' && style.outlineWidth === '3px' && style.outlineColor === 'rgb(29, 78, 216)'
      return { text, ring }
    })
    if (found === null) break
    expect(found.ring, `${found.text} has a focus ring`).toBe(true)
    stops.push(found.text)
    if (found.text === 'About and limits') break
  }
  return stops
}

async function recordWhatHappened_writePdf(
  page: Page,
  path: string,
): Promise<{ pages: string[]; count: number } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/record-what-happened', { recursive: true })
  writeFileSync(path, pdf)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${count}` })
  return { pages: pdfPageTexts(pdf).map(squash), count }
}

async function johnWithTwo(page: Page): Promise<void> {
  await openJohnRecord(page)
  await saveRecord(page, HELP_RECORD, 1)
  await saveRecord(page, CARD_RECORD, 2)
}

async function openWeekSheetFromRecord(page: Page): Promise<void> {
  await press(page, 'Choose records to print on My week sheet')
  await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeFocused()
}

async function chooseByKeyboard(page: Page, label: string, option: string): Promise<void> {
  const combo = selectControl(page, label)
  await expect(combo).toBeFocused()
  await page.keyboard.type(option)
  await page.keyboard.press('Enter')
  await expect(combo).toContainText(option)
}

async function previewTwo(page: Page): Promise<void> {
  await johnWithTwo(page)
  await openWeekSheetFromRecord(page)
  await recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
  const records = page.getByRole('group', { name: 'Which records print', exact: true })
  await records.getByRole('checkbox', { name: 'Record 1: California, Online', exact: true }).check()
  await records.getByRole('checkbox', { name: 'Record 2: Card balance return', exact: true }).check()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
}

test.describe('record-what-happened', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('K1 the record screen opens from the California food screen, empty @fast', async ({ page, a11y }) => {
    await openEmptyRecord(page)
    await expect(page).toHaveTitle(`Record what happened - ${recordWhatHappened_name}`)
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
    await expect(recordWhatHappened_main(page).locator('input[type="file"]')).toHaveCount(0)
    await a11y.check('record/empty')
  })

  test('K2 a help record is saved, listed in words, and the form starts again', async ({ page, a11y }) => {
    await openJohnRecord(page)
    await saveRecord(page, HELP_RECORD, 1)
    const item = recordOf(page, 1)
    await expect(item).toContainText('Record 1: California, Online')
    await expect(item).toContainText(T1)
    await expect(page.getByRole('button', { name: 'Change record 1', exact: true })).toBeFocused()
    await expect(radios(page, 'What is this about?').getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(recordWhatHappened_main(page).getByText(NEVER_CHANGES_MONEY, { exact: true })).toHaveCount(0)
    await choose(page, 'What is this about?', SUBJECT_LABEL.card)
    const line = recordWhatHappened_main(page).getByText(NEVER_CHANGES_MONEY, { exact: true })
    await expect(line).toBeVisible()
    const tops = await Promise.all(
      [radios(page, 'Can I use the money now?'), line, radios(page, 'Can the card be used today?')].map(
        async (locator) => (await locator.boundingBox())?.y ?? -1,
      ),
    )
    expect(tops).toEqual(tops.toSorted((a, b) => a - b))
    expect(tops.every((top) => top >= 0)).toBe(true)
    await a11y.check('record/filled')
  })

  test('every fixed line, hint and legend of the screen table shows', async ({ page, a11y }) => {
    a11y.notApplicable('K1 and K14 check the same screen')
    await openEmptyRecord(page)
    const shown = async (...texts: string[]) => {
      for (const text of texts)
        await expect(recordWhatHappened_main(page).getByText(text, { exact: true }), text).toBeVisible()
    }
    await shown(
      'Write down what happened with one outside action. Each fact is separate, so answer only what I know.',
      'Opening a link on this site records nothing. Nothing here changes my money or is sent anywhere.',
      'Detailed proof and interview notes stay on the paper worksheet.',
      'Records I have written down',
      'Add a record',
      'What is this about?',
    )
    await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
    await choose(page, 'Which place?', 'California')
    await shown(
      'How did I do it?',
      'Choose Not sure if I cannot say.',
      'Did I start it?',
      'For example, I opened an online form and began it.',
      'Did I submit it or hand it in?',
      'Say yes only if I did it myself. I do not need a receipt.',
      'Do I hold something that shows it?',
      'A receipt, a confirmation page or a copy. Having none changes nothing else here.',
      'Did the agency ask me for proof or more information?',
      'Being asked does not undo what I reported submitting.',
      'Did I get an answer?',
      'An answer is not the same as money received.',
      'Has the benefit been issued?',
      'Issued is not the same as usable.',
      'Can I use it now?',
      NEVER_CHANGES_MONEY,
      'Note (optional)',
      'Prints only if I choose it on My week sheet. Do not write a name, a case number or a card number.',
    )
    await choose(page, 'Did I get an answer?', 'Yes')
    await shown('What did the answer say?')
    await choose(page, 'What is this about?', SUBJECT_LABEL.card)
    await shown(
      'Did I start asking for my card balance?',
      'For example, I began a request, or asked for a check or a transfer.',
      'Did I send the request?',
      'Did the card company ask me for proof or more information?',
      'An answer is not the same as money I can use.',
      'Has a check or transfer been issued?',
      'Can I use the money now?',
      'Can the card be used today?',
    )
  })

  test('K3 opening an outside link records nothing', async ({ page, a11y }) => {
    a11y.notApplicable('K3 repeats the empty record screen that K1 checks')
    await recordWhatHappened_openFood(page, 'California · CalFresh')
    await page.getByLabel('ZIP code', { exact: true }).pressSequentially('94401')
    const link = recordWhatHappened_main(page).getByRole('link', { name: /^Open BenefitsCal/ })
    await expect(link).toBeVisible()
    const opened = page.context().waitForEvent('page')
    await link.click()
    const tab = await opened
    await tab.close()
    await page.bringToFront()
    await openRecord(page)
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
    await expect(recordWhatHappened_main(page).getByText('Yes', { exact: false })).toHaveCount(0)
  })

  test('K4 a card record changes no balance, and only a new count adds the money', async ({ page, a11y }) => {
    a11y.notApplicable('K4 repeats the screens that K1 and K2 check')
    await enterMoney(page, '0', '50', 'Not available')
    await expectUsable(page, '$0', true)
    await openRecord(page)
    await saveRecord(page, { ...CARD_RECORD, issued: "I don't know" }, 1)
    await backToPicture(page)
    await expectUsable(page, '$0', true)
    await openRecord(page)
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    await choose(page, 'Has a check or transfer been issued?', 'Yes')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(recordWhatHappened_summary(page)).toHaveText('Record 1 saved.')
    await backToPicture(page)
    await expectUsable(page, '$0', true)
    await openRecord(page)
    await press(page, 'Confirm card access again')
    await expect(recordWhatHappened_heading(page, 'Update from today')).toBeFocused()
    await page.getByRole('checkbox', { name: /^Replace my count from/ }).check()
    const amount = (legend: string) =>
      page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
    await amount('Cash').fill('50')
    await amount('Money on my release card').fill('0')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await press(page, 'Update my money picture')
    await expectPicture(page)
    await expectUsable(page, '$50', false)
    await openRecord(page)
    await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')
    await expect(recordOf(page, 1)).toContainText('Issued: Yes; Usable: No; Card access: Not available')
  })

  test('K5 a card access written on a record does not confirm the card', async ({ page, a11y }) => {
    a11y.notApplicable('K5 repeats the screens that K1 and K2 check')
    await enterMoney(page, '0', '50', "I don't know")
    await openRecord(page)
    await saveRecord(page, { ...CARD_RECORD, access: 'Available' }, 1)
    await backToPicture(page)
    await expectUsable(page, '$0', true)
  })

  test('K6 an approved, issued and usable answer changes no figure on John', async ({ page, a11y }) => {
    a11y.notApplicable('K6 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(
      page,
      {
        subject: 'assistance',
        place: 'California',
        channel: 'Online',
        response: { day: 'Day 5, Sat Dec 5' },
        responseKind: 'Approved, as told to me',
        issued: 'Yes',
        usable: 'Yes',
      },
      1,
    )
    await backToPicture(page)
    await expect(recordWhatHappened_main(page)).toContainText('Dec 11')
    await expect(recordWhatHappened_main(page)).toContainText('$7 short')
    await openDailyPlan(page, 'list')
    await expect(await findListDay(page, 'Mon Dec 14')).toContainText('$37 short')
    await editFromPicture(page)
    await ensureCheck(page, 'chk-daily')
    await expect(recordWhatHappened_main(page)).toContainText('$6; Every day')
  })

  test('K7 each missing answer shows beside its field and moves focus there', async ({ page, a11y }) => {
    await openEmptyRecord(page)
    const save = page.getByRole('button', { name: 'Write this record down', exact: true })
    await save.click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await expect(radios(page, 'What is this about?').getByRole('radio').first()).toBeFocused()
    await expect(page.getByText('Choose what this is about.', { exact: true })).toBeVisible()
    await expect(radios(page, 'What is this about?')).toHaveAttribute('aria-invalid', 'true')
    await a11y.check('record/error')
    await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
    await expect(page.getByText('Choose what this is about.', { exact: true })).toHaveCount(0)
    await save.click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await expect(page.getByText('Choose the place.', { exact: true })).toBeVisible()
    await expect(radios(page, 'Which place?')).toHaveAttribute('aria-invalid', 'true')
    await expect(radios(page, 'Which place?').getByRole('radio').first()).toBeFocused()
    await choose(page, 'Which place?', 'California')
    await save.click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await expect(page.getByText('Choose how, or choose Not sure.', { exact: true })).toBeVisible()
    await expect(radios(page, 'How did I do it?')).toHaveAttribute('aria-invalid', 'true')
    await expect(radios(page, 'How did I do it?').getByRole('radio').first()).toBeFocused()
  })

  test('K8 a date outside the plan uses the custom calendar picker', async ({ page, a11y }) => {
    a11y.notApplicable('K8 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(
      page,
      { subject: 'assistance', place: 'California', channel: 'Not sure', started: { typed: '2026-11-28' } },
      1,
    )
    await expect(recordOf(page, 1)).toContainText('Started: Yes, Sat Nov 28, 2026')
    await expect(recordOf(page, 1)).toContainText('Record 1: California')
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    const picker = dateControl(page, 'Date I started')
    await expect(picker).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(picker).toContainText('Nov 28, 2026')
  })

  test('K9 with no plan a date is chosen as I know the date, and a sheet needs money first', async ({ page, a11y }) => {
    a11y.notApplicable('K9 repeats the screens that K1 and K2 check')
    await openEmptyRecord(page)
    await saveRecord(
      page,
      { subject: 'assistance', place: 'California', channel: 'Online', started: { typed: '2026-11-28' } },
      1,
    )
    await expect(recordOf(page, 1)).toContainText('Started: Yes, Sat Nov 28, 2026')
    await expect(recordWhatHappened_main(page).getByText(NEED_MONEY, { exact: true })).toBeVisible()
    await expect(
      recordWhatHappened_main(page).getByRole('button', { name: 'Enter my money and costs', exact: true }),
    ).toBeVisible()
  })

  test('K10 a record is changed one fact at a time and removed at once', async ({ page, a11y }) => {
    a11y.notApplicable('K10 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(page, HELP_RECORD, 1)
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Change record 1', exact: true })).toBeVisible()
    await expect(radios(page, 'What is this about?').getByRole('radio').first()).toBeFocused()
    await choose(page, 'Did I start it?', 'No')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(recordWhatHappened_summary(page)).toHaveText('Record 1 saved.')
    await expect(recordOf(page, 1)).toContainText('Started: No; Reported submitted: Yes, date not known')
    await page.getByRole('button', { name: 'Remove record 1', exact: true }).click()
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
    await expect(recordWhatHappened_summary(page)).toHaveText('Record removed.')
    await expect(page.locator('#rec-list-heading')).toBeFocused()
  })

  test('K11 Confirm card access again opens Update from today with a count and Enter without one, and keeps the record', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K11 repeats the screens that K1 and K2 check')
    await openEmptyRecord(page)
    await saveRecord(page, CARD_RECORD, 1)
    await press(page, 'Confirm card access again')
    await expect(recordWhatHappened_heading(page, ENTER_HEADING)).toBeFocused()
    await page.goBack()
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeVisible()
    await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')

    await enterMoney(page, '0', '50', 'Not available')
    await openRecord(page)
    await saveRecord(page, CARD_RECORD, 1)
    await press(page, 'Confirm card access again')
    await expect(recordWhatHappened_heading(page, 'Update from today')).toBeFocused()
    await page.goBack()
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeVisible()
    await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')
  })

  test('K12 Clear my work drops the record', async ({ page, a11y }) => {
    a11y.notApplicable('K12 repeats the screens that K1 and K2 check')
    await openEmptyRecord(page)
    await saveRecord(page, CARD_RECORD, 1)
    await press(page, 'Clear my work')
    await expect(recordWhatHappened_heading(page, 'Clear my work')).toBeFocused()
    await press(page, 'Clear my work now')
    await expect(recordWhatHappened_heading(page, 'No work is held on this page')).toBeFocused()
    await press(page, 'Back to start')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await press(page, 'California county steps')
    await openRecord(page)
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
  })

  test('K13 the keyboard reaches every control in order, each with a focus ring', async ({ page, a11y }) => {
    a11y.notApplicable('K13 repeats the screens that K1 and K7 check')
    await openEmptyRecord(page)
    expect(await tabStops(page)).toEqual([
      'What is this about?',
      'Write this record down',
      'Back to start',
      'About and limits',
    ])
    await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
    expect(await tabStops(page)).toEqual([
      'What is this about?',
      'Which place?',
      'Did I start it?',
      'Did I submit it or hand it in?',
      'Do I hold something that shows it?',
      'Did the agency ask me for proof or more information?',
      'Did I get an answer?',
      'Has the benefit been issued?',
      'Can I use it now?',
      'Note (optional)',
      'Write this record down',
      'Back to start',
      'About and limits',
    ])
  })

  test('K14 every state passes the accessibility fixture', async ({ page, a11y }) => {
    await openJohnRecord(page)
    await a11y.check('record/empty')
    await saveRecord(page, HELP_RECORD, 1)
    await a11y.check('record/filled')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await a11y.check('record/error')
  })

  test('K15 the tag over the heading reads FICTIONAL: JOHN on the record screen, and the header does not', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K15 repeats the empty screen that K14 checks')
    await openJohnRecord(page)
    await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: JOHN')
    await expect(page.locator('header')).not.toContainText('FICTIONAL')
  })

  test('K16 Back from My week sheet shows the saved record and drops what was not saved', async ({ page, a11y }) => {
    a11y.notApplicable('K16 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(page, HELP_RECORD, 1)
    await typeRecord(page, { subject: 'assistance', note: 'not saved' })
    await openWeekSheetFromRecord(page)
    await page.goBack()
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeVisible()
    await expect(recordOf(page, 1)).toContainText('Record 1: California, Online')
    await expect(page.getByLabel('Note (optional)', { exact: true })).toHaveCount(0)
  })

  test('K17 six records fill the form away, and a saved record can still change', async ({ page, a11y }) => {
    a11y.notApplicable('K17 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    for (let n = 1; n <= 6; n += 1) await saveRecord(page, { subject: 'card' }, n)
    await expect(recordWhatHappened_main(page).getByText(FULL, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Write this record down', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Write this record down', exact: true })).toBeVisible()
  })

  test('K19 K2 with the keyboard alone at 360 wide', async ({ page, a11y }) => {
    await openJohnRecord(page)
    const focused = (label: string) =>
      page.evaluate((text) => {
        const active = document.activeElement
        if (!(active instanceof HTMLElement)) return false
        const group = active.closest('fieldset')?.querySelector('legend')?.textContent ?? ''
        const labelledBy = active.getAttribute('aria-labelledby')
        const comboLabel = labelledBy ? (document.getElementById(labelledBy)?.textContent ?? '') : ''
        const labelText = active instanceof HTMLInputElement ? (active.labels?.[0]?.textContent ?? '') : comboLabel
        return (active.textContent ?? '').trim() === text || group.trim() === text || labelText.trim() === text
      }, label)
    const reach = async (label: string): Promise<void> => {
      for (let step = 0; step < 60; step += 1) {
        await recordWhatHappened_pressTab(page)
        if (await focused(label)) return
      }
      throw new Error(`Tab never reached ${label}`)
    }
    await page.evaluate(() => {
      const h1 = document.querySelector('main h1')
      if (h1 instanceof HTMLElement) h1.focus()
    })
    await reach('What is this about?')
    await page.keyboard.press('Space')
    await reach('Which place?')
    await page.keyboard.press('Space')
    await reach('How did I do it?')
    await page.keyboard.press('Space')
    await reach('Did I start it?')
    await page.keyboard.press('ArrowUp')
    await reach('Day I started')
    await chooseByKeyboard(page, 'Day I started', 'Day 2, Wed Dec 2')
    await reach('Did I submit it or hand it in?')
    await page.keyboard.press('ArrowUp')
    await reach('Day I submitted or handed it in')
    await chooseByKeyboard(page, 'Day I submitted or handed it in', 'Date not known')
    await reach('Write this record down')
    await page.keyboard.press('Enter')
    await expect(recordWhatHappened_summary(page)).toHaveText('Record 1 saved.')
    await expect(recordOf(page, 1)).toContainText(T1)
    await a11y.check('record/filled')
  })

  test('Y1 the action summaries box is last and unticked, and asks for a record', async ({ page, a11y }) => {
    a11y.notApplicable('Y1 repeats the week sheet screen that the week-sheet suite checks')
    await johnWithTwo(page)
    await openWeekSheetFromRecord(page)
    const last = recordWhatHappened_boxes(page).getByRole('checkbox').last()
    await expect(last).toHaveAccessibleName(ACTION_BOX)
    await expect(last).not.toBeChecked()
    await expect(page.getByRole('group', { name: 'Which records print', exact: true })).toHaveCount(0)
    await last.check()
    const records = page.getByRole('group', { name: 'Which records print', exact: true })
    await expect(records.getByRole('checkbox')).toHaveCount(2)
    await expect(records.getByRole('checkbox').first()).toHaveAccessibleName('Record 1: California, Online')
    await press(page, 'Print this sheet')
    await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeVisible()
    await expect(page.locator('#actionRecords-error')).toHaveText(NO_RECORD)
    await expect(records.getByRole('checkbox').first()).toBeFocused()
    await records.getByRole('checkbox').last().focus()
    await press(page, 'Print this sheet')
    await expect(records.getByRole('checkbox').first()).toBeFocused()
    await records.getByRole('checkbox').first().check()
    await expect(page.locator('#actionRecords-error')).toHaveCount(0)
  })

  test('Y1b with only action summaries ticked and no record chosen, the empty paper asks for a record', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Y1b reads the empty paper, which is not part of the screen reader tree')
    await johnWithTwo(page)
    await openWeekSheetFromRecord(page)
    for (const box of await recordWhatHappened_boxes(page).getByRole('checkbox').all()) await box.uncheck()
    await expect(page.getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
    await recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
    await expect(page.getByText(NO_RECORD, { exact: true }).locator('visible=true')).toHaveCount(1)
    await expect(page.getByText('Choose at least one part to print.', { exact: true })).toHaveCount(0)
  })

  test('Y2 the preview holds the action lines, and the sheet prints on at most 5 pages', async ({ page, a11y }) => {
    a11y.notApplicable('Y2 repeats the preview that the week-sheet suite checks')
    await previewTwo(page)
    const sheet = recordWhatHappened_sheetOf(page)
    await expect(sheet).toContainText('Action summaries')
    await expect(sheet).toContainText('Self-reported. Nothing here shows that an agency received or accepted anything.')
    await expect(sheet).toContainText('Next official step: California')
    await expect(sheet).toContainText(`Official sources checked ${longDate(checkedDate('california'))}.`)
    const printed = ((await sheet.textContent()) ?? '').replaceAll(/\s+/g, ' ')
    expect(printed).toContain(T1)
    expect(printed).toContain(T2)
    expect(printed).toContain(CHECK_DANA)
    const summaries = page.locator('section[aria-labelledby="sheet-actionSummaries"]')
    await expect(summaries).toContainText('California CalFresh: how to apply')
    await expect(summaries).toContainText('https://calfresh.dss.ca.gov/food/index.html')
    await expect(summaries).toContainText('The agency decides eligibility and timing. This site does not.')
    await expect(summaries).toContainText('Money that becomes usable counts only after I count my balances again.')
    const lines = page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
    await expect(lines).toHaveText(Array.from({ length: 14 }, (_, index) => String(index + 1)))
    await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: california v2')
    await expect(
      recordWhatHappened_boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true }),
    ).not.toBeChecked()
    const pdf = await recordWhatHappened_writePdf(page, 'artifacts/record-what-happened/y2-dana-records.pdf')
    if (pdf !== null) {
      expect(pdf.count).toBeLessThanOrEqual(PAGE_CAP)
      for (const text of pdf.pages) {
        expect(text).toContain(squash('Versions: california v2'))
        expect(text).toContain('FICTIONAL')
      }
    }
    await recordWhatHappened_boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true }).check()
    const withCode = await recordWhatHappened_writePdf(
      page,
      'artifacts/record-what-happened/y2-dana-records-with-code.pdf',
    )
    if (withCode !== null) {
      test.info().annotations.push({ type: 'pdf-pages-with-code', description: String(withCode.count) })
      for (const text of withCode.pages) expect(text).toContain(squash('Self-prepared and user-reported'))
    }
  })

  test('Y3 a note prints only when it is ticked, and never in the copy view or the return lines', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Y3 repeats the screens that the other rows check')
    await openJohnRecord(page)
    await saveRecord(page, { ...HELP_RECORD, note: 'Ask about the paper form' }, 1)
    await openWeekSheetFromRecord(page)
    await recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
    const records = page.getByRole('group', { name: 'Which records print', exact: true })
    await expect(page.getByRole('group', { name: 'Which notes print', exact: true })).toHaveCount(0)
    await records.getByRole('checkbox', { name: 'Record 1: California, Online', exact: true }).check()
    const notes = page.getByRole('group', { name: 'Which notes print', exact: true })
    await expect(notes.getByRole('checkbox', { name: 'Note for record 1', exact: true })).not.toBeChecked()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    await expect(recordWhatHappened_sheetOf(page)).not.toContainText('Ask about the paper form')
    await notes.getByRole('checkbox', { name: 'Note for record 1', exact: true }).check()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    await expect(recordWhatHappened_sheetOf(page)).toContainText('Ask about the paper form')
    const returned = page.locator('section[aria-labelledby="sheet-returnBlock"]')
    await expect(returned).not.toContainText('Ask about the paper form')
    await press(page, 'Copy by hand instead')
    await expect(recordWhatHappened_heading(page, 'Copy by hand')).toBeVisible()
    await expect(recordWhatHappened_main(page)).not.toContainText('Ask about the paper form')
  })

  test('Y4 Back from the preview shows the ticks as they were, and drops a removed record', async ({ page, a11y }) => {
    a11y.notApplicable('Y4 repeats the screens that the other rows check')
    await previewTwo(page)
    await press(page, 'Record what happened')
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeFocused()
    await press(page, 'Choose records to print on My week sheet')
    await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeFocused()
    await expect(recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true })).toBeChecked()
    const records = page.getByRole('group', { name: 'Which records print', exact: true })
    await expect(records.getByRole('checkbox', { checked: true })).toHaveCount(2)
    await press(page, 'Record what happened')
    await page.getByRole('button', { name: 'Remove record 2', exact: true }).click()
    await press(page, 'Choose records to print on My week sheet')
    await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeFocused()
    await expect(records.getByRole('checkbox')).toHaveCount(1)
    await expect(records.getByRole('checkbox', { checked: true })).toHaveCount(1)
  })

  test('Y5 John with no record has the earlier boxes and the code box, a Record what happened button and a 5 page sheet, 4 without the code', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Y5 repeats the week sheet screen that the week-sheet suite checks')
    await recordWhatHappened_loadJohn(page)
    await openWeekSheet(page)
    await expect(recordWhatHappened_boxes(page).getByRole('checkbox')).toHaveCount(9)
    await expect(recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    const pdf = await recordWhatHappened_writePdf(page, 'artifacts/record-what-happened/y5-dana-default.pdf')
    if (pdf !== null) expect(pdf.count).toBe(5)
    await recordWhatHappened_boxes(page)
      .getByRole('checkbox', { name: 'Code to continue later', exact: true })
      .uncheck()
    const without = await recordWhatHappened_writePdf(
      page,
      'artifacts/record-what-happened/y5-dana-default-no-code.pdf',
    )
    if (without !== null) {
      expect(without.count).toBe(4)
      for (const text of without.pages) expect(text).toContain(squash('Self-prepared and user-reported'))
    }
  })

  test('Y6 the copy-by-hand view holds the action lines and not the section', async ({ page, a11y }) => {
    a11y.notApplicable('Y6 repeats the copy screen that the week-sheet suite checks')
    await previewTwo(page)
    await press(page, 'Copy by hand instead')
    await expect(recordWhatHappened_heading(page, 'Copy by hand')).toBeVisible()
    const text = ((await recordWhatHappened_main(page).textContent()) ?? '').replaceAll(/\s+/g, ' ')
    expect(text).toContain(`13. California, Online: ${T1}`)
    expect(text).toContain(`14. Card balance return: ${T2}`)
    expect(text).not.toContain('Action summaries')
  })

  test('Y7 the spending plan prints cleanly without screen-only action buttons', async ({ page, a11y }) => {
    a11y.notApplicable('Y7 repeats the spending plan that the money-calendar suite checks')
    await recordWhatHappened_loadJohn(page)
    await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    const pdf = await recordWhatHappened_writePdf(page, 'artifacts/record-what-happened/y7-dana-picture.pdf')
    await page.emulateMedia({ media: 'screen' })
    if (pdf !== null) {
      expect(pdf.count).toBeLessThanOrEqual(4)
    }
  })

  test('the record screen leaves no typed value in the address or the history state', async ({ page, a11y }) => {
    a11y.notApplicable('the guard rows of the privacy-guard suite check this screen too')
    await openJohnRecord(page)
    await saveRecord(page, { ...HELP_RECORD, note: 'Ask about the paper form' }, 1)
    expect(page.url()).toBe(E2E_ORIGIN)
    expect(JSON.stringify(await state(page))).not.toContain('paper form')
    expect(await printCalls(page)).toBe(0)
  })

  test('the record screen opens from the Somewhere else food screen and names its channel', async ({ page, a11y }) => {
    a11y.notApplicable('K1 checks the empty record screen')
    await recordWhatHappened_openFood(page, 'Somewhere else')
    await openRecord(page)
    await saveRecord(page, { subject: 'assistance', place: 'Somewhere else', channel: "Find my state's agency" }, 1)
    await expect(recordOf(page, 1)).toContainText("Record 1: Somewhere else, Find my state's agency")
  })

  test.fixme('K18 a record of a route closed to new use', async () => {
    // Covered by F15; the withdrawn-route browser case is ticket 29.
  })

  test.fixme('X9 the Renee sheet with a card record numbers the first action line 12', async () => {
    // Blocked by the deferred tickets 18 and 19: it needs the hardship request and reneeConfirmedSession.
  })
})
