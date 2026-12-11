// e2e/food-california.spec.ts
// Browser suite food-california: rows K1 to K41 of ticket 40, at 360 by 740 unless a row sets its own size.
// The clock is fixed at 2026-12-03 with page.clock.setFixedTime, except in rows K18 and K19, which set their own.
import { openAbout } from './support/about-dialog.ts'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { siteUrl } from '../app.config.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { withdrawnNotice } from '../src/packages/content/strings.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

test.use({ viewport: { width: 360, height: 740 } })

const NEW_TAB = '(opens the official site in a new tab)'
const NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'
const PRINT_OR_COPY = 'Before I open this link: print or copy my work. This page can lose it while I am away.'
const AFTER_PRINT = 'If nothing printed, your work is still here.'
const TODAY = '2026-12-03'

const CHOOSER_ONE =
  "Enter your ZIP code or choose your county. You see the ways to apply that the county's own page states."
const CHOOSER_ELSEWHERE_ONE = 'Open the USAGov state agency directory. Local steps are not reviewed here.'
const CHOOSER_ELSEWHERE_TWO = 'This choice is for places outside California.'
const PURPOSE = 'Enter your ZIP code to see the official ways to apply.'
const ZIP_HINT = 'Stays on this device. Nothing is kept or sent.'
const FOOD_LINE =
  'The California Association of Food Banks lists food banks to reach out to. It is a nonprofit, not a state agency. Food, a visit or acceptance is not promised.'
const S3 = 'The state says BenefitsCal is available in all 58 California counties.'
const S5 = '1-877-847-3663'
const S6 = 'The state lists this line under How to Apply, By Phone.'
const S10 = 'CF 285, Application for CalFresh Benefits, from the state:'
const S12 = "For other ways, check the county's CalFresh page:"
const S15 = "This county's page does not say how to send proof. Ask the county how it takes proof."
const S16 =
  'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.'
const S19 = 'The county decides eligibility and timing.'
const S20 = 'Opening a link is not applying.'
const staleSteps = (id: string) =>
  `The steps for this place were last checked on ${longDate(checkedDate(id))}. That is more than 30 days ago, so they are not shown here. Use the official sources below.`
const checkedLineOf = (id: string) => `Official sources checked ${longDate(checkedDate(id))}.`
/** An Alameda card reads the statewide record too, so a clock for the card must suit both records. */
const LAST_CURRENT_BOTH = [lastCurrentDay('california'), lastCurrentDay('ca-alameda')].toSorted()[0] ?? ''
const FIRST_STALE_BOTH = [firstStaleDay('california'), firstStaleDay('ca-alameda')].toSorted().at(-1) ?? ''
/** The county's warning and the statewide warning, each once, or the one text twice when the two records share a date. */
async function expectBothWarnings(page: Page): Promise<void> {
  const warnings = [staleSteps('ca-alameda'), staleSteps('california')]
  for (const warning of new Set(warnings)) {
    await expect(main(page).getByText(warning, { exact: true })).toHaveCount(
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
const FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'
const COUNTY_LIST = 'https://www.cdss.ca.gov/county-offices'
const DIRECTORY = 'https://www.usa.gov/state-social-services'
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

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const card = (page: Page, county: string) =>
  page.getByRole('heading', { level: 2, name: `CalFresh, ${county}`, exact: true })
const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })
const countyList = (page: Page) => page.getByLabel('Choose my county instead', { exact: true })
const status = (page: Page) => page.getByRole('status')
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')
const main = (page: Page) => page.locator('main')
/** The summary of the proof fold on a county's card: the serif "Show the options". */
const proofSummary = (page: Page) => main(page).locator('summary', { hasText: 'Show the options' })
const proofFold = (page: Page) =>
  page.locator('main details', { has: page.locator('summary', { hasText: 'Show the options' }) })
const linkText = (text: string) => `${text} ${NEW_TAB}`

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function tabToId(page: Page, id: string): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    if ((await page.evaluate(() => document.activeElement?.id ?? '')) === id) return
  }
  throw new Error(`Tab never reached #${id}`)
}

async function openStart(page: Page, day = TODAY): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openChooser(page: Page, day = TODAY): Promise<void> {
  await openStart(page, day)
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
}

async function openCalifornia(page: Page, day = TODAY): Promise<void> {
  await openChooser(page, day)
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
}

async function openElsewhere(page: Page, day = TODAY): Promise<void> {
  await openChooser(page, day)
  await tabTo(page, 'Somewhere else')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
}

/** Chooses a county in the list and waits for its card. */
async function chooseCounty(page: Page, county: string): Promise<void> {
  await countyList(page).selectOption({ label: county })
  await expect(card(page, county)).toBeVisible()
}

async function typeZip(page: Page, zip: string): Promise<void> {
  await zipBox(page).fill('')
  await zipBox(page).pressSequentially(zip)
}

async function openCard(page: Page, county: string, day = TODAY): Promise<void> {
  await openCalifornia(page, day)
  await chooseCounty(page, county)
}

/** Every outside link in main, as text and href, with the line that follows it. */
async function checkLinks(page: Page, expected: [string, string][]): Promise<void> {
  const links = main(page).locator('a')
  await expect(links).toHaveCount(expected.length)
  for (const [index, [text, address]] of expected.entries()) {
    const link = links.nth(index)
    await expect(link).toHaveText(linkText(text))
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    await expect(link.locator('xpath=following-sibling::*[1]')).toHaveText(NOT_WORKING)
  }
}

async function expectSourceIndex(page: Page, entries: string[]): Promise<void> {
  const sources = main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
  await expect(sources.locator('li')).toHaveCount(entries.length)
  for (const address of entries) await expect(sources).toContainText(address)
  await expect(sources.getByRole('link')).toHaveCount(0)
}

/** Presses an outside link by keyboard and checks the one request and the page it left. */
async function seeHandoff(page: Page, address: string, text: string, zip: string | null): Promise<void> {
  const href = new URL(address).href
  const stateBefore = await entryState(page)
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
  await tabTo(page, text)
  await page.keyboard.press('Enter')
  await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  expect(seen).toHaveLength(1)
  expect(seen[0]?.method).toBe('GET')
  expect(seen[0]?.headers['referer']).toBeUndefined()
  if (zip !== null) expect(seen[0]?.url).not.toContain(zip)
  await page.bringToFront()
  await expect(heading(page, 'Start food assistance')).toBeVisible()
  expect(await entryState(page)).toEqual(stateBefore)
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
  expect(stored).toBe(0)
}

async function openSheet(page: Page, button: string, title: string): Promise<void> {
  await tabTo(page, button)
  await page.keyboard.press('Enter')
  await expect(heading(page, title)).toBeFocused()
}

async function writePdf(page: Page, browserName: string, file: string): Promise<number> {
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
  const text = ((await sheetOf(page).textContent()) ?? '').replaceAll(/\s+/g, ' ')
  let from = 0
  for (const part of parts) {
    const at = text.indexOf(part, from)
    expect(at, `"${part}" should follow the earlier parts`).toBeGreaterThanOrEqual(0)
    from = at + part.length
  }
}

/** Each button above the sheet sits on a line of its own, below the one before it, in a narrow and a wide window. */
async function expectOwnLines(page: Page): Promise<void> {
  const size = page.viewportSize()
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    const boxes = await main(page)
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

/** No sideways scroll, and every button, link, box and list at least 44 by 44. */
async function expectFits(page: Page): Promise<void> {
  const measured = await page.evaluate(() => {
    const small: string[] = []
    for (const element of document.querySelectorAll('main a, main button, main input, main select')) {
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
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('K1 the chooser lists California and Somewhere else', async ({ page, a11y }) => {
  await openStart(page)
  const before = await page.evaluate(() => history.length)
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  expect(await page.evaluate(() => history.length)).toBe(before + 1)
  await expect(page.locator('main button')).toHaveText([
    'California · CalFresh',
    'Somewhere else',
    'Print the blank assistance worksheet',
    'Back to start',
  ])
  await expect(page.getByText('Checked steps for applying', { exact: true })).toBeVisible()
  await expect(page.getByText(CHOOSER_ONE, { exact: true })).toBeVisible()
  await expect(page.getByText('Official starting point only', { exact: true })).toBeVisible()
  await expect(page.getByText(CHOOSER_ELSEWHERE_ONE, { exact: true })).toBeVisible()
  await expect(page.getByText(CHOOSER_ELSEWHERE_TWO, { exact: true })).toBeVisible()
  await expect(page.getByText('This choice also covers every other California county.')).toHaveCount(0)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Your release card is separate from food assistance' }),
  ).toBeVisible()
  await expect(
    page.getByText('This list is only for food assistance. For card fees, check your own card and its agreement.'),
  ).toBeVisible()
  expect(await entryState(page)).toEqual({ app: true, screen: 'routes', load: expect.stringMatching(/^[a-f0-9]{16}$/) })
  await a11y.check('routes/empty')
})

test('K2 the California screen with nothing typed', async ({ page, a11y }) => {
  await openChooser(page)
  const before = await page.evaluate(() => history.length)
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  expect(await page.evaluate(() => history.length)).toBe(before + 1)
  expect(await entryState(page)).toEqual({ app: true, screen: 'food', load: expect.stringMatching(/^[a-f0-9]{16}$/) })
  await expect(page.getByText(PURPOSE, { exact: true })).toBeVisible()
  await expect(zipBox(page)).toBeVisible()
  await expect(page.getByText(ZIP_HINT, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show the ways to apply', exact: true })).toBeVisible()
  await expect(countyList(page)).toBeVisible()
  await expect(countyList(page).locator('option').first()).toHaveText('Choose a county')
  await expect(page.getByText(FOOD_LINE, { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: linkText('Open the food bank finder') })).toHaveAttribute(
    'href',
    FOOD_FINDER,
  )
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Print the food checklist', exact: true })).toBeVisible()
  // The order of the screen, top to bottom.
  const tops = await Promise.all(
    [
      page.getByText(PURPOSE, { exact: true }),
      zipBox(page),
      page.getByRole('button', { name: 'Show the ways to apply', exact: true }),
      countyList(page),
      page.getByRole('heading', { level: 2, name: 'A worksheet to keep by hand' }),
      page.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' }),
      page.getByRole('button', { name: 'Print the food checklist', exact: true }),
      page.getByRole('button', { name: 'Record what happened', exact: true }),
      page.getByRole('heading', { level: 2, name: 'Official sources' }),
      page.getByRole('button', { name: 'Choose a different place', exact: true }),
    ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
  )
  expect(tops.every((top) => top >= 0)).toBe(true)
  expect(tops).toEqual(tops.toSorted((a, b) => a - b))
  await a11y.check('food/empty')
})

test('K3 a ZIP of five digits shows its county at once', async ({ page, a11y }) => {
  a11y.notApplicable('K3 repeats the card that K9 and K26 check')
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await expect(main(page).getByText('County of San Mateo Human Services Agency', { exact: true })).toBeVisible()
  await expect(main(page).getByText('ZIP 94401', { exact: true })).toBeVisible()
  for (const row of SAN_MATEO_ROWS) await expect(main(page).getByText(row, { exact: true })).toBeVisible()
  await expect(status(page)).toHaveText('Showing the ways to apply for San Mateo County.')
  await expect(zipBox(page)).toBeFocused()
  await page.keyboard.press('Backspace')
  await expect(card(page, 'San Mateo County')).toHaveCount(0)
  await expect(zipBox(page)).toHaveValue('9440')
  await page.keyboard.press('1')
  await expect(card(page, 'San Mateo County')).toBeVisible()
})

test('K4 Enter in the box shows the card and moves focus to its heading', async ({ page, a11y }) => {
  a11y.notApplicable('K4 repeats the card that K3 checks')
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await page.keyboard.press('Enter')
  await expect(card(page, 'San Mateo County')).toBeFocused()
})

test('K5 fewer than five digits and a press shows the error and clears nothing else', async ({ page, a11y }) => {
  await openCalifornia(page)
  await zipBox(page).pressSequentially('944')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  const error = page.getByText('Enter the 5 digits of your ZIP code.', { exact: true })
  await expect(error).toBeVisible()
  await expect(zipBox(page)).toHaveAttribute('aria-invalid', 'true')
  const described = (await zipBox(page).getAttribute('aria-describedby')) ?? ''
  const errorId = (await error.getAttribute('id')) ?? ''
  const hintId = (await page.getByText(ZIP_HINT, { exact: true }).getAttribute('id')) ?? ''
  expect(errorId).not.toBe('')
  expect(hintId).not.toBe('')
  expect(described.split(' ').toSorted()).toEqual([errorId, hintId].toSorted())
  await expect(zipBox(page)).toHaveValue('944')
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
  await a11y.check('food/empty')
  // With a card from the list showing, the press leaves it there.
  await chooseCounty(page, 'Alameda County')
  await zipBox(page).pressSequentially('944')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  await expect(error).toBeVisible()
  await expect(card(page, 'Alameda County')).toBeVisible()
  await expect(countyList(page)).toHaveValue(/ca-alameda/)
})

test('K6 a ZIP in more than one county asks which', async ({ page, a11y }) => {
  await openCalifornia(page)
  const group = page.getByRole('group', { name: 'Which county do you live in?' })
  await zipBox(page).pressSequentially('96161')
  await expect(group).toBeVisible()
  await expect(group.getByText('ZIP code 96161 is in more than one county.', { exact: true })).toBeVisible()
  await expect(group.getByRole('button')).toHaveText(['Nevada County', 'Placer County'])
  await expect(group.getByRole('group', { name: 'Counties' })).toBeVisible()
  await expect(status(page)).toHaveText('That ZIP code is in more than one county. Choose your county.')
  await a11y.check('food/filled')
  await group.getByRole('button', { name: 'Placer County', exact: true }).click()
  await expect(card(page, 'Placer County')).toBeFocused()
  await expect(main(page).getByText('ZIP 96161, you chose this county', { exact: true })).toBeVisible()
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
  await openCalifornia(page)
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
    await expect(countyList(page)).toBeVisible()
    await expect(countyList(page)).toHaveValue('')
  }
  await a11y.check('food/filled')
  await chooseCounty(page, 'Alameda County')
})

test('K8 a changed ZIP changes the result, and a ZIP after a list choice shows its own card', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K8 repeats screens that K6 and K7 check')
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await typeZip(page, '90000')
  await expect(card(page, 'San Mateo County')).toHaveCount(0)
  await expect(
    page.getByRole('heading', { level: 2, name: 'ZIP code 90000 is not in the California list.' }),
  ).toBeVisible()
  await expect(countyList(page)).toHaveValue('')
  await chooseCounty(page, 'Alameda County')
  await expect(zipBox(page)).toHaveValue('')
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await expect(card(page, 'Alameda County')).toHaveCount(0)
  await expect(countyList(page)).toHaveValue('')
})

/** Types a county's name in the closed list, then checks the card, that focus stays in the list and the status line. */
async function typeCountyInList(page: Page, name: string): Promise<void> {
  await page.keyboard.type(name)
  await expect(card(page, `${name} County`)).toBeVisible()
  // Typing does not stop at the first county that matches the first letter.
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(1)
  await expect(countyList(page)).toBeFocused()
  await expect(status(page)).toHaveText(`Showing the ways to apply for ${name} County.`)
  await expect(main(page).getByText('You chose this county', { exact: true })).toBeVisible()
  await expect(main(page).getByText(S20, { exact: true })).toBeVisible()
  await expect(main(page).getByText(S19, { exact: true })).toBeVisible()
  await expect(zipBox(page)).toHaveValue('')
  // Let the type-ahead buffer lapse before the next name.
  await page.waitForTimeout(1200)
}

test('K9 typing San Mateo, then Yuba, in the closed list shows each card and keeps focus in the list', async ({
  page,
  browserName,
  a11y,
}) => {
  // WebKit under Playwright ends the type-ahead at a space: typing "San Mateo" lands on San Benito. The row is not
  // weakened for it, and the names with no space are run on both engines by the next row.
  test.fixme(browserName === 'webkit', 'WebKit select type-ahead stops at a space')
  await openCalifornia(page)
  await zipBox(page).pressSequentially('944')
  await tabToId(page, 'county-list')
  await typeCountyInList(page, 'San Mateo')
  await a11y.check('food/filled')
  await typeCountyInList(page, 'Yuba')
  await a11y.check('food/filled')
})

test('K9 typing Yuba, then Alameda, in the closed list shows each card and keeps focus in the list, in both engines', async ({
  page,
  a11y,
}) => {
  await openCalifornia(page)
  await zipBox(page).pressSequentially('944')
  await tabToId(page, 'county-list')
  await typeCountyInList(page, 'Yuba')
  await typeCountyInList(page, 'Alameda')
  await expect(card(page, 'Yuba County')).toHaveCount(0)
  await a11y.check('food/filled')
})

test('K10 the Sacramento fax row holds both numbers and its caution', async ({ page, a11y }) => {
  a11y.notApplicable('K10 repeats the card that K9 checks')
  await openCard(page, 'Sacramento County')
  const fax = main(page)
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
  await openCard(page, 'Alpine County')
  const labels = main(page).locator('dl > div > dt')
  await expect(labels).toHaveText(['Phone', 'Fax', 'In person', 'Paper form', 'California CalFresh line'])
  await expect(main(page).getByText('Mail', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Open BenefitsCal', { exact: false })).toBeVisible()

  await chooseCounty(page, 'Riverside County')
  await expect(labels).toHaveText(['Phone', 'Mail', 'Fax', 'In person', 'Paper form', 'California CalFresh line'])
  await expect(main(page).getByText('1-877-410-8827, to apply by phone', { exact: true })).toBeVisible()
  const offices = main(page).getByRole('link', { name: linkText('Riverside County: office list') })
  await expect(offices).toHaveCount(3)
  for (const index of [0, 1, 2]) await expect(offices.nth(index)).toHaveAttribute('href', RIVERSIDE_OFFICES)
  for (const row of ['Mail', 'Fax', 'In person']) {
    const item = main(page)
      .locator('dl > div')
      .filter({ has: page.getByText(row, { exact: true }) })
    await expect(item.getByRole('link', { name: linkText('Riverside County: office list') })).toHaveCount(1)
  }
  await expect(
    page.getByText("This county's own phone, mail, fax and office details are not in our checked list."),
  ).toHaveCount(0)
  await expect(main(page).getByText(S12, { exact: true })).toBeVisible()
  await expect(main(page).getByRole('link', { name: linkText('Riverside County: CalFresh page') })).toHaveAttribute(
    'href',
    'https://rivcodpss.org/calfresh-food-assistance',
  )
  await expect(proofSummary(page)).toBeVisible()
  await proofSummary(page).click()
  await expect(main(page).getByText(S15, { exact: true })).toBeVisible()
  await expect(main(page).getByText(S16, { exact: true })).toHaveCount(0)
  await expectSourceIndex(page, [
    'https://rivcodpss.org/calfresh-food-assistance',
    RIVERSIDE_OFFICES,
    'https://calfresh.dss.ca.gov/food/index.html',
    BENEFITSCAL,
    'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
    CF285,
    COUNTY_LIST,
    'https://calfresh.dss.ca.gov/food/officelocator/',
    FOOD_FINDER,
    'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
    CENSUS,
  ])
})

test("K12 Lassen, withdrawn on the owner's word of 2026-12-09, shows the withdrawn notice and no read note, and Ventura shows its mail caution only", async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K12 repeats the card that K9 checks')
  await openCard(page, 'Lassen County')
  await expect(main(page).getByText(withdrawnNotice, { exact: true })).toBeVisible()
  await expect(main(page).getByText(S16, { exact: true })).toHaveCount(0)
  await chooseCounty(page, 'Ventura County')
  await expect(main(page).getByText(S16, { exact: true })).toHaveCount(0)
  const mail = main(page)
    .locator('dl > div')
    .filter({ has: page.getByText('Mail', { exact: true }) })
  await expect(mail.getByText('Confirm the full address with the county.', { exact: true })).toBeVisible()
})

test('K13 the proof fold is closed on arrival and opens and closes by keyboard', async ({ page, a11y }) => {
  a11y.notApplicable('K13 repeats the card that K9 checks')
  await openCard(page, 'San Mateo County')
  // A native fold: its summary is the serif "Show the options", and the proof is its body.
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
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await checkLinks(page, [
    ['Open BenefitsCal', BENEFITSCAL],
    ['San Mateo County: office list', SAN_MATEO_OFFICES],
    ['Open form CF 285', CF285],
    ['San Mateo County: CalFresh page', SAN_MATEO_PAGE],
    ['Open the food bank finder', FOOD_FINDER],
  ])
  for (const href of await main(page)
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))) {
    expect(href).not.toContain('94401')
  }
  await seeHandoff(page, FOOD_FINDER, linkText('Open the food bank finder'), '94401')
  await expect(zipBox(page)).toHaveValue('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await expectSourceIndex(page, [
    ...SAN_MATEO_SOURCES,
    'https://calfresh.dss.ca.gov/food/index.html',
    BENEFITSCAL,
    'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
    CF285,
    COUNTY_LIST,
    'https://calfresh.dss.ca.gov/food/officelocator/',
    FOOD_FINDER,
    'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
    CENSUS,
  ])
  await expect(main(page).locator('h2', { hasText: 'Official sources' }).locator('..')).toContainText(CENSUS_LABEL)
})

test("K15 with Dana's work held, each link has the print-or-copy line, and a link opens one bare request", async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K15 repeats the card that K9 checks')
  await openStart(page)
  await loadDana(page)
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await chooseCounty(page, 'Alameda County')
  const benefits = main(page).getByRole('link', { name: linkText('Open BenefitsCal') })
  await expect(benefits.locator('xpath=preceding-sibling::p[1]')).toHaveText(PRINT_OR_COPY)
  await expect(benefits.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
  await seeHandoff(page, BENEFITSCAL, linkText('Open BenefitsCal'), null)
  await seeHandoff(page, CF285, linkText('Open form CF 285'), null)
})

test('K16 the route card of San Mateo County previews and prints', async ({ page, browserName, a11y }) => {
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  const parts = [
    SAN_MATEO_TITLE,
    'Checked steps for applying',
    checkedLineOf('ca-san-mateo'),
    'County of San Mateo Human Services Agency',
    'Ways to apply',
    'Online',
    S3,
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
    S10,
    CF285,
    'California CalFresh line',
    S5,
    S6,
    S12,
    SAN_MATEO_PAGE,
    'If the county asks for proof',
    SAN_MATEO_PROOF,
    'Food needed before benefits arrive',
    FOOD_LINE,
    FOOD_FINDER,
    'Official sources',
    'My notes',
    'The way I chose:',
    'What I did, and when:',
    LIMITS,
  ]
  await expectSheetText(page, parts)
  for (const address of SAN_MATEO_SOURCES) await expect(sheetOf(page)).toContainText(address)
  expect((await sheetOf(page).textContent()) ?? '').not.toContain('94401')
  const footer = page.locator('[data-sheet-footer]')
  await expect(footer).toContainText(siteUrl)
  await expect(footer).toContainText(`Print date: ${TODAY}`)
  await expect(footer).toContainText('Versions: ca-san-mateo v1, california v2')
  await expect(main(page).getByRole('button')).toHaveText([
    'Print this sheet',
    'Back to food assistance',
    'Back to start',
  ])
  await expectOwnLines(page)
  await page.emulateMedia({ media: 'print' })
  await expectSheetText(page, parts)
  await page.emulateMedia({ media: 'screen' })
  await writePdf(page, browserName, 'route-card-san-mateo.pdf')
  await a11y.check('sheet/filled')
})

test('K17 Back to food assistance shows the county card with no chip and an empty box', async ({ page, a11y }) => {
  a11y.notApplicable('K17 repeats the preview that K16 checks')
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await expect(main(page).getByText(/^ZIP \d/)).toHaveCount(0)
  await expect(main(page).getByText('You chose this county', { exact: false })).toHaveCount(0)
  await expect(zipBox(page)).toHaveValue('')
})

test('K18 on day 31 a county and the state show their warnings in place of their ways', async ({ page, a11y }) => {
  await openCalifornia(page, FIRST_STALE_BOTH)
  await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Print the food checklist', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })).toHaveCount(0)
  await tabToId(page, 'county-list')
  await page.keyboard.type('Alameda')
  await expect(card(page, 'Alameda County')).toBeVisible()
  await expect(countyList(page)).toBeFocused()
  await expectBothWarnings(page)
  await expect(main(page).getByText(checkedLineOf('ca-alameda'), { exact: true })).toBeVisible()
  await expect(main(page).getByRole('button', { name: 'Show the options', exact: true })).toHaveCount(0)
  await expect(main(page).locator('li > p:first-child')).toHaveCount(0)
  await expect(main(page).getByText('Alameda County Social Services Agency')).toHaveCount(0)
  await expect(main(page).getByText(FOOD_LINE)).toHaveCount(0)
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
    FOOD_FINDER,
    'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
    CENSUS,
  ])
  await expect(main(page).getByRole('button', { name: 'Print this route card', exact: true })).toBeVisible()
  await expect(main(page).getByRole('button', { name: 'Print the food checklist', exact: true })).toHaveCount(0)
  await a11y.check('food/stale')
  await tabTo(page, 'Print this route card')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Food assistance route: Alameda County, California · CalFresh')).toBeFocused()
  await expectSheetText(page, [
    'Food assistance route: Alameda County, California · CalFresh',
    staleSteps('ca-alameda'),
    'Official sources',
    'My notes',
  ])
  const text = (await sheetOf(page).textContent()) ?? ''
  for (const absent of ['Ways to apply', 'Phone', 'Fax', 'If the county asks for proof'])
    expect(text).not.toContain(absent)
  await a11y.check('sheet/stale')
})

test('K19 day 30 shows the steps, and the clock is read again each time the screen opens', async ({ page, a11y }) => {
  a11y.notApplicable('K19 repeats screens that K9 and K18 check')
  await openCard(page, 'Alameda County', LAST_CURRENT_BOTH)
  await expect(main(page).getByText(/more than 30 days ago/)).toHaveCount(0)
  await expect(main(page).getByRole('link', { name: linkText('Open BenefitsCal') })).toBeVisible()
  await page.clock.setFixedTime(new Date(`${FIRST_STALE_BOTH}T12:00:00`))
  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await chooseCounty(page, 'Alameda County')
  await expectBothWarnings(page)
  await expect(main(page).getByRole('link', { name: linkText('Open BenefitsCal') })).toHaveCount(0)
})

test('K20 a typed ZIP is in no address, state, title, cookie, storage or request', async ({ page, a11y }) => {
  a11y.notApplicable('K20 repeats the card that K3 checks')
  const requests: string[] = []
  await openCalifornia(page)
  page.on('request', (request) => requests.push(request.url()))
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  const read = await page.evaluate(async () => ({
    href: location.href,
    state: JSON.stringify(history.state),
    title: document.title,
    cookie: document.cookie,
    local: JSON.stringify(Object.entries(localStorage)),
    session: JSON.stringify(Object.entries(sessionStorage)),
    databases: JSON.stringify(await indexedDB.databases()),
  }))
  expect(read.href).toBe('http://127.0.0.1:4173/')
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
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  expect((await main(page).textContent()) ?? '').not.toContain('94401')
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(dialogs).toEqual([])
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(zipBox(page)).toHaveValue('')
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
    await openCalifornia(page)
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
  await openCalifornia(page)
  await tabToId(page, 'zip-code')
  await page.keyboard.type('94401')
  await page.keyboard.press('Enter')
  await expect(card(page, 'San Mateo County')).toBeFocused()
  const seen: string[] = []
  for (let step = 0; step < 40; step += 1) {
    await pressTab(page)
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
  // The card's foot holds the ghost print button, then the link that chooses another county; the food bank box follows.
  expect(seen.indexOf('Show the options')).toBeLessThan(seen.indexOf('Print this route card'))
  await pressTab(page)
  expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toBe(
    'Not your county? Choose another',
  )
  await pressTab(page)
  expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toBe(
    'Print the blank assistance worksheet',
  )
  await pressTab(page)
  expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toBe(
    linkText('Open the food bank finder'),
  )
  await tabTo(page, 'Print the food checklist')
  await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Print this route card', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(heading(page, SAN_MATEO_TITLE)).toBeFocused()
  await tabTo(page, 'Back to food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(card(page, 'San Mateo County')).toBeVisible()
})

test('K24 Not your county moves focus to the list and leaves the card', async ({ page, a11y }) => {
  a11y.notApplicable('K24 repeats the card that K9 checks')
  await openCard(page, 'Alameda County')
  await main(page).getByRole('button', { name: 'Not your county? Choose another', exact: true }).click()
  await expect(countyList(page)).toBeFocused()
  await expect(card(page, 'Alameda County')).toBeVisible()
})

test('K25 the names and roles of the box, the list, the status line, the notice, the fold and the buttons', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K25 repeats the screens that K2 and K6 check')
  await openCalifornia(page)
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
  const heading2 = card(page, 'San Mateo County')
  await expect(heading2).toHaveAttribute('tabindex', '-1')
  await expect(proofSummary(page)).toBeVisible()
  await expect(proofFold(page)).toHaveJSProperty('open', false)
})

test('K27 the county list holds 58 counties by name after the placeholder', async ({ page, a11y }) => {
  a11y.notApplicable('K27 repeats the screen that K2 checks')
  await openCalifornia(page)
  const options = countyList(page).locator('option')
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
  await openStart(page)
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

test('K29 Somewhere else is as before, with its new chooser line and nothing of California', async ({ page, a11y }) => {
  await openElsewhere(page)
  await expect(main(page).locator('button')).toHaveText([
    'Print the blank assistance worksheet',
    'Print this route card',
    'Print the food checklist',
    'Record what happened',
    'Choose a different place',
  ])
  await expect(
    main(page).getByRole('link', { name: linkText('Open the official state agency directory') }),
  ).toHaveAttribute('href', DIRECTORY)
  const text = (await main(page).textContent()) ?? ''
  for (const absent of ['CalFresh', 'BenefitsCal', 'San Mateo', 'Indiana']) expect(text).not.toContain(absent)
  await expect(zipBox(page)).toHaveCount(0)
  await a11y.check('food/outside-link')
})

test('K30 Print calls print once, and Back returns to the California screen with an empty box', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K30 repeats the preview that K16 checks')
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  await expect(page.getByRole('status')).toHaveText('')
  await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
  expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(zipBox(page)).toHaveValue('')
})

test('K31 the Somewhere else card and the San Bernardino card print', async ({ page, browserName, a11y }) => {
  await openElsewhere(page)
  await openSheet(page, 'Print this route card', 'Food assistance route: Somewhere else')
  await expectSheetText(page, [
    'Official starting point only',
    "Find my state's agency",
    DIRECTORY,
    'Food needed before benefits arrive',
    EMERGENCY,
    'My notes',
  ])
  expect((await sheetOf(page).textContent()) ?? '').not.toContain('Before a trip')
  await writePdf(page, browserName, 'route-card-somewhere-else.pdf')

  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await chooseCounty(page, 'San Bernardino County')
  await openSheet(page, 'Print this route card', 'Food assistance route: San Bernardino County, California · CalFresh')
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
  const text = (await sheetOf(page).textContent()) ?? ''
  expect(text).not.toContain('Mail')
  expect(text).not.toContain('Fax')
  await writePdf(page, browserName, 'route-card-san-bernardino.pdf')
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
    await expect(sheetOf(page).locator('li')).toHaveCount(4)
    expect((await sheetOf(page).textContent()) ?? '').not.toContain('Second Harvest')
    await writePdf(page, browserName, file)
  }
  await openCard(page, 'Alameda County')
  await check('California', checkedLineOf('california'), FOOD_FINDER, 'food-checklist-california.pdf')
  await openCalifornia(page)
  await check('California', checkedLineOf('california'), FOOD_FINDER, 'food-checklist-california-no-county.pdf')
  await openElsewhere(page)
  await check('Somewhere else', checkedLineOf('somewhere-else'), EMERGENCY, 'food-checklist-somewhere-else.pdf')
})

test('K33 Back after choosing another place shows the place the holder has', async ({ page, a11y }) => {
  a11y.notApplicable('K33 repeats screens that K1 and K29 check')
  await openCalifornia(page)
  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'Somewhere else')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(main(page).getByText('Somewhere else', { exact: true })).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(main(page).getByText('Somewhere else', { exact: true })).toBeVisible()
  await expect(zipBox(page)).toHaveCount(0)
})

test('K34 a checklist button pressed after the state went stale lands on Start', async ({ page, a11y }) => {
  a11y.notApplicable('K34 repeats screens that K2 and K18 check')
  await openCalifornia(page, lastCurrentDay('california'))
  await page.clock.setFixedTime(new Date(`${firstStaleDay('california')}T12:00:00`))
  await tabTo(page, 'Print the food checklist')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
})

test('K35 Back to a copy entry whose sheet has nothing to copy lands on Start', async ({ page, a11y }) => {
  a11y.notApplicable('K35 repeats screens that K16 checks')
  await openStart(page)
  await page.getByRole('button', { name: 'Print a blank week sheet' }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await page.getByRole('button', { name: 'Back to the sheet' }).click()
  await page.getByRole('button', { name: 'Back to start' }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await tabTo(page, 'California · CalFresh')
  await page.keyboard.press('Enter')
  await chooseCounty(page, 'Alameda County')
  await tabTo(page, 'Print this route card')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Food assistance route: Alameda County, California · CalFresh')).toBeFocused()
  for (let step = 0; step < 5; step += 1) await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
})

test('K36 neighbouring foot actions do not touch', async ({ page, a11y }) => {
  a11y.notApplicable('K36 repeats Start, which S1 checks')
  await openStart(page)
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
  await openCard(page, 'Alameda County')
  await openSheet(page, 'Print the food checklist', 'Before I go for food: checklist')
  await expect(main(page).getByRole('button')).toHaveText([
    'Print this sheet',
    'Back to food assistance',
    'Back to start',
  ])
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(zipBox(page)).toHaveValue('')
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
})

test('K38 the way back opens the county the sheet was built for, not a place opened after it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K38 repeats the preview that K16 checks')
  await openCalifornia(page)
  await chooseCounty(page, 'San Mateo County')
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, 'Somewhere else')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(main(page).getByText('Somewhere else', { exact: true })).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await page.goBack()
  await expect(heading(page, SAN_MATEO_TITLE)).toBeFocused()
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await expect(main(page).getByText('Somewhere else', { exact: true })).toHaveCount(0)
})

const LONGEST = ['Sonoma County', 'Sacramento County', 'Santa Barbara County', 'Butte County', 'Kern County']

/** Opens a county's route card preview and writes its PDF. The count is Chromium's and is recorded as pdf-pages. */
async function pagesOfCard(page: Page, browserName: string, county: string): Promise<number> {
  await openCard(page, county)
  await openSheet(page, 'Print this route card', `Food assistance route: ${county}, California · CalFresh`)
  const file = `route-card-${county.replace(' County', '').toLowerCase().replaceAll(' ', '-')}.pdf`
  return writePdf(page, browserName, file)
}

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
    // Every section is whole but the ways to apply, which are about a page long and break between their ways, so page 1 is
    // not left almost empty (review-12 F-10, row PF3 of print-fixes).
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
    // Back to the browser's own media, so the next PDF is made in print media.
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
  await openCalifornia(page)
  const box = zipBox(page)
  for (const [pasted, shown, county] of [
    [' 94401', '94401', 'San Mateo County'],
    ['94401-1234', '94401', 'San Mateo County'],
    ['9440', '9440', null],
    ['abc94401xyz', '94401', 'San Mateo County'],
  ] as const) {
    await box.fill('')
    await countyList(page).selectOption('')
    await box.fill(pasted)
    await expect(box).toHaveValue(shown)
    if (county === null) await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
    else await expect(card(page, county)).toBeVisible()
    await expect(page.getByText('Enter the 5 digits of your ZIP code.')).toHaveCount(0)
  }
})

test('K41 setting the list back drops a card from the list and keeps one from a ZIP', async ({ page, a11y }) => {
  a11y.notApplicable('K41 repeats the card that K9 checks')
  await openCalifornia(page)
  await chooseCounty(page, 'Alameda County')
  await countyList(page).selectOption('')
  await expect(card(page, 'Alameda County')).toHaveCount(0)
  await zipBox(page).pressSequentially('94401')
  await expect(card(page, 'San Mateo County')).toBeVisible()
  await countyList(page).selectOption('')
  await expect(card(page, 'San Mateo County')).toBeVisible()
})

/** Shows San Mateo's card by a ZIP, prints it and comes back with Back to food assistance, so the memory holds that county. */
async function returnToSanMateo(page: Page): Promise<void> {
  await openCalifornia(page)
  await zipBox(page).pressSequentially('94401')
  await openSheet(page, 'Print this route card', SAN_MATEO_TITLE)
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(card(page, 'San Mateo County')).toBeVisible()
}

test('K42 a screen left and opened again by browser Back shows no card, even after Back to food assistance', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K42 repeats the screens that K16 and K17 check')
  await returnToSanMateo(page)
  await chooseCounty(page, 'Alameda County')
  await openSheet(page, 'Print this route card', 'Food assistance route: Alameda County, California · CalFresh')
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(zipBox(page)).toHaveValue('')
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
})

test('K43 Choose a different place and browser Back shows no card, even after Back to food assistance', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K43 repeats the screens that K16 and K17 check')
  await returnToSanMateo(page)
  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
})

test('K44 the checklist button leaves no card behind either', async ({ page, a11y }) => {
  a11y.notApplicable('K44 repeats the screens that K16 and K37 check')
  await returnToSanMateo(page)
  await openSheet(page, 'Print the food checklist', 'Before I go for food: checklist')
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: /^CalFresh,/ })).toHaveCount(0)
})
