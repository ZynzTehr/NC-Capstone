// e2e/stale-and-withdrawn.spec.ts
// Browser suite stale-and-withdrawn: rows D1 to D12, E6, N2, L1 and V1 to V8 of ticket 29,
// migrated to the third-build spreads while preserving every freshness, withdrawn-export, link and a11y check.
import { readFileSync } from 'node:fs'
import { headersForPath, readHeaderRules } from '../scripts/header-file.ts'
import { zipTableSource } from '../src/packages/content/california.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'
import { shippedRegister } from '../src/packages/content/shipped-register.ts'
import type { OfficialLink } from '../src/packages/content/types.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture, heading } from './support/a11y-states.ts'
import { pickOption, selectControl } from './support/entry-count.ts'
import { backToStart, openDailyPlan, openWeekSheet } from './support/picture-helpers.ts'
import { registerAddresses } from './support/register-addresses.ts'
import { fillBill, openBillDetails, saveBillForm } from './support/typed-card-bill.ts'
import { press } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MAIN_ORIGIN = 'http://127.0.0.1:4173/'
const WITHDRAWN_ORIGIN = 'http://127.0.0.1:4175/'
const CARD_BILL_HEADING = 'A lower payment.'
const ROUTES_HEADING = 'Help with essentials.'
const FOOD_HEADING = 'Start food assistance.'
const GUIDE_HEADING = 'Using your card.'
const BANK_HEADING = 'Before you open one.'
const RECORD_HEADING = 'Record what happened'

const STALE_MAINT =
  'The steps for this place were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.'
const STALE_ENTRY =
  'These links were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
const STALE_GUIDE =
  'The questions on this page were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
const STALE_EXAMPLE =
  'The terms in this example were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official source below.'
const STALE_HARDSHIP =
  'These links and questions were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
const STALE_WORKSHEET =
  'This worksheet was last checked on {date}. That is more than 30 days ago. Check the official sources below for anything that has changed.'
const GUIDE_WITHDRAWN_NOTICE = 'This guide is closed to new use on this site. The official sources are listed below.'
const WITHDRAWN_HARDSHIP_NOTICE =
  'This request wording is closed to new use on this site. The official sources are listed below.'
const LINK_NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'

const warnFor = (template: string, id: string): string => template.replaceAll('{date}', longDate(checkedDate(id)))
const W_MAINT_CAL = warnFor(STALE_MAINT, 'california')
const W_MAINT_MATEO = warnFor(STALE_MAINT, 'ca-san-mateo')
const W_MAINT_ALAMEDA = warnFor(STALE_MAINT, 'ca-alameda')
const W_ENTRY_ELSEWHERE = warnFor(STALE_ENTRY, 'somewhere-else')
const W_GUIDE = warnFor(STALE_GUIDE, 'card-guide')
const W_EXAMPLE_JPY8 = warnFor(STALE_EXAMPLE, 'jpy8')
const W_EXAMPLE_RP = warnFor(STALE_EXAMPLE, 'release-pay')
const W_HARDSHIP = warnFor(STALE_HARDSHIP, 'hardship-request')
const W_SHEET = warnFor(STALE_WORKSHEET, 'assistance-worksheet')

const STALE_CAL_AND_MATEO =
  [firstStaleDay('california'), firstStaleDay('ca-san-mateo')].toSorted().at(-1) ?? '2027-01-09'
const CURRENT_CAL_AND_MATEO =
  [lastCurrentDay('california'), lastCurrentDay('ca-san-mateo')].toSorted()[0] ?? '2027-01-02'
const STALE_CAL_AND_ALAMEDA =
  [firstStaleDay('california'), firstStaleDay('ca-alameda')].toSorted().at(-1) ?? '2027-01-09'

const squash = (text: string): string => text.replaceAll(/\s+/g, '')
const main = (page: Page) => page.locator('main')

function linksOf(id: string): OfficialLink[] {
  const found = shippedRegister.find((record) => record.id === id)
  if (found === undefined || !('links' in found)) throw new Error(`no links for ${id}`)
  const primary = found.links.find((link) => link.id === found.primarySource)
  const rest = found.links.filter((link) => link.id !== found.primarySource)
  return primary === undefined ? [...found.links] : [primary, ...rest]
}

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openTopic(page: Page, index: 0 | 1 | 2 | 3 | 4): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(index).click()
}

async function openPlacesFold(page: Page): Promise<void> {
  const summary = page
    .locator('main summary')
    .filter({ hasText: /In California\? Search by ZIP or county|Choose your state or area/ })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function openRoutes(page: Page): Promise<void> {
  await openTopic(page, 2)
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
}

async function openCaliforniaFromRoutes(page: Page): Promise<void> {
  await openPlacesFold(page)
  await press(page, 'California · CalFresh')
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
}

async function openSomewhereElseFromRoutes(page: Page): Promise<void> {
  await openPlacesFold(page)
  await press(page, 'Somewhere else')
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
}

async function openWorksheetFromRoutes(page: Page): Promise<void> {
  await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
  await press(page, 'Print the blank assistance worksheet')
  await expect(heading(page, 'Blank assistance worksheet')).toBeFocused()
}

async function openGuide(page: Page): Promise<void> {
  await openTopic(page, 0)
  await expect(heading(page, GUIDE_HEADING)).toBeFocused()
}

async function openGuideWithdrawn(page: Page): Promise<void> {
  await openTopic(page, 0)
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
}

async function openGuideFold(page: Page, text: string): Promise<void> {
  const summary = page.locator('main summary', { hasText: text })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function openBankFromGuide(page: Page): Promise<void> {
  await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Money back' }).click()
  await press(page, 'Explore bank accounts')
  await expect(heading(page, BANK_HEADING)).toBeFocused()
}

async function openCardBill(page: Page): Promise<void> {
  await openTopic(page, 3)
  await expect(heading(page, CARD_BILL_HEADING)).toBeFocused()
}

async function loadExample(page: Page, which: "Dana's example" | "John's example" = "Dana's example"): Promise<void> {
  await press(page, 'Try an example')
  await press(page, `Load ${which}`)
  await expectPicture(page)
}

/** Presses Tab from the focused h1 until focus leaves main and returns each distinct focused element's name in order. */
async function stopsOfMain(page: Page): Promise<string[]> {
  const stops: string[] = []
  let entered = false
  await page.evaluate(() => {
    Reflect.set(window, '__lastStopEl', null)
  })
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    const info = await page.evaluate(() => {
      const active = document.activeElement
      const region = document.querySelector('main')
      if (active === null || region === null) return { inside: false, same: false, name: '' }
      const inside = region.contains(active)
      const same = active === Reflect.get(window, '__lastStopEl')
      Reflect.set(window, '__lastStopEl', active)
      const name = (active.getAttribute('aria-label') ?? active.textContent ?? '').replaceAll(/\s+/g, ' ').trim()
      return { inside, same, name }
    })
    if (info.inside) {
      entered = true
      if (!info.same) stops.push(info.name)
    } else if (entered) {
      return stops
    }
  }
  throw new Error(`Tab never left main after ${stops.length} stops`)
}

async function expectedFocusableNames(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const region = document.querySelector('main')
    if (region === null) return []
    const controls = [...region.querySelectorAll('button, a[href], textarea, input, select, summary')].filter((el) => {
      if (el.hasAttribute('disabled')) return false
      const style = getComputedStyle(el)
      return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0
    })
    const seenGroups = new Set<string>()
    const tabStops: Element[] = []
    for (const el of controls) {
      if (el instanceof HTMLInputElement && el.type === 'radio' && el.name !== '') {
        if (seenGroups.has(el.name)) continue
        seenGroups.add(el.name)
        const group = controls.filter(
          (candidate): candidate is HTMLInputElement =>
            candidate instanceof HTMLInputElement && candidate.type === 'radio' && candidate.name === el.name,
        )
        const checked = group.find((radio) => radio.checked)
        tabStops.push(checked ?? el)
        continue
      }
      tabStops.push(el)
    }
    return tabStops.map((el) => (el.getAttribute('aria-label') ?? el.textContent ?? '').replaceAll(/\s+/g, ' ').trim())
  })
}

async function expectStopsMatchFocusable(page: Page): Promise<string[]> {
  const h1 = page.locator('h1').first()
  await h1.focus()
  const stops = await stopsOfMain(page)
  const expected = await expectedFocusableNames(page)
  expect(stops).toEqual(expected)
  return stops
}

async function expectSourcesListed(page: Page, links: OfficialLink[]): Promise<void> {
  const sources = main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
  const text = (await sources.textContent()) ?? ''
  let cursor = 0
  for (const link of links) {
    const labelAt = text.indexOf(link.label, cursor)
    expect(labelAt, `missing label ${link.label}`).toBeGreaterThanOrEqual(0)
    const urlAt = text.indexOf(link.url, labelAt)
    expect(urlAt, `missing url ${link.url}`).toBeGreaterThanOrEqual(0)
    cursor = urlAt + link.url.length
  }
}

async function fillCardBillJ1(page: Page, issuer: "The card's issuer" | 'Someone else'): Promise<void> {
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer,
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
}

test('D1 day 30 shows no stale warning on any screen and no test-register marker', async ({ page, a11y }) => {
  a11y.notApplicable('D1 repeats screens that other suites check')
  const earliestDay30 =
    shippedRegister
      .filter((record) => !record.withdrawn)
      .map((record) => lastCurrentDay(record.id))
      .toSorted()[0] ?? '2026-12-25'
  await openStart(page, earliestDay30)
  await expect(page.locator('meta[name="test-register"]')).toHaveCount(0)

  const checkClean = async () => {
    await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
  }

  await openRoutes(page)
  await checkClean()

  await openCaliforniaFromRoutes(page)
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
  await checkClean()

  await press(page, 'Choose a different place')
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await openSomewhereElseFromRoutes(page)
  await checkClean()

  await press(page, 'Choose a different place')
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await openWorksheetFromRoutes(page)
  await checkClean()

  await press(page, 'Back to start')
  await expect(heading(page, START_HEADING)).toBeFocused()
  await openGuide(page)
  await checkClean()

  await openBankFromGuide(page)
  await checkClean()

  await press(page, 'Release card')
  await expect(heading(page, GUIDE_HEADING)).toBeFocused()
  await press(page, 'All topics')
  await expect(heading(page, START_HEADING)).toBeFocused()
  await openCardBill(page)
  await checkClean()
})

test('D2 stale California and San Mateo card show warnings, sources as text, no links and worksheet offer', async ({
  page,
  a11y,
}) => {
  await openStart(page, STALE_CAL_AND_MATEO)
  await openRoutes(page)
  await openCaliforniaFromRoutes(page)
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()

  const expectedWarnings = [W_MAINT_MATEO, W_MAINT_CAL]
  for (const text of new Set(expectedWarnings)) {
    await expect(main(page).getByText(text, { exact: true })).toHaveCount(
      expectedWarnings.filter((candidate) => candidate === text).length,
    )
  }
  await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Paper and other ways to apply' })).toHaveCount(0)
  await expect(main(page).locator('summary')).toHaveCount(0)
  await expect(main(page).locator('a')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Food needed before benefits arrive' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Print the food checklist' })).toHaveCount(0)
  await expectSourcesListed(page, [...linksOf('ca-san-mateo'), ...linksOf('california')])

  await expect(page.getByRole('button', { name: 'Show the ways to apply', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Not your county? Choose another', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print the blank assistance worksheet', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choose a different place', exact: true })).toBeVisible()
  await expectStopsMatchFocusable(page)
  await a11y.check('food/stale')
})

test('D3 stale California with Alameda County chosen from list shows both warnings and no ZIP chip', async ({
  page,
  a11y,
}) => {
  await openStart(page, STALE_CAL_AND_ALAMEDA)
  await openRoutes(page)
  await openCaliforniaFromRoutes(page)
  await pickOption(selectControl(page, 'Choose my county instead'), 'Alameda County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
  await expect(main(page).getByText(/^ZIP \d/)).toHaveCount(0)
  const expectedWarnings = [W_MAINT_ALAMEDA, W_MAINT_CAL]
  for (const text of new Set(expectedWarnings)) {
    await expect(main(page).getByText(text, { exact: true })).toHaveCount(
      expectedWarnings.filter((candidate) => candidate === text).length,
    )
  }
  await expect(main(page).locator('a')).toHaveCount(0)
  await expectSourcesListed(page, [...linksOf('ca-alameda'), ...linksOf('california')])
  await expectStopsMatchFocusable(page)
  await a11y.check('food/stale')
})

test('D4 stale Somewhere else keeps directory link and warns once', async ({ page, a11y }) => {
  await openStart(page, firstStaleDay('somewhere-else'))
  await openRoutes(page)
  await openSomewhereElseFromRoutes(page)

  await expect(main(page).getByText(W_ENTRY_ELSEWHERE, { exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 3, name: 'Find the official starting point' })).toBeVisible()
  const directoryLink = main(page).getByRole('link', {
    name: 'Open the official state agency directory (opens the official site in a new tab)',
  })
  const elsewhereLinks = linksOf('somewhere-else')
  await expect(directoryLink).toHaveAttribute('href', elsewhereLinks[0]?.url ?? '')
  await expect(directoryLink.locator('xpath=following-sibling::*[1]')).toHaveText(LINK_NOT_WORKING)
  await expectSourcesListed(page, elsewhereLinks)
  await expectStopsMatchFocusable(page)
  await a11y.check('food/stale')
})

test('D5 stale release-card guide keeps questions and replaces example terms with fallback warnings', async ({
  page,
  a11y,
}) => {
  await openStart(page, firstStaleDay('card-guide'))
  await openGuide(page)
  await expect(main(page).getByText(W_GUIDE, { exact: true })).toHaveCount(1)

  await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
  await openGuideFold(page, 'Two examples, with their sources')
  const exampleWarnings = [W_EXAMPLE_JPY8, W_EXAMPLE_RP]
  for (const text of new Set(exampleWarnings)) {
    await expect(main(page).getByText(text, { exact: true })).toHaveCount(
      exampleWarnings.filter((candidate) => candidate === text).length,
    )
  }
  const jpy8Heading = page.getByRole('heading', { level: 3, name: 'Example: JPY8' })
  const rpHeading = page.getByRole('heading', { level: 3, name: 'Example: Release Pay' })
  await expect(jpy8Heading).toBeVisible()
  await expect(rpHeading).toBeVisible()
  await expect(jpy8Heading.locator('..').locator('a')).toHaveCount(1)
  await expect(jpy8Heading.locator('..').locator('a')).toHaveAttribute('href', linksOf('jpy8')[0]?.url ?? '')
  await expect(rpHeading.locator('..').locator('a')).toHaveCount(1)
  await expect(rpHeading.locator('..').locator('a')).toHaveAttribute('href', linksOf('release-pay')[0]?.url ?? '')
  for (const absent of [
    'Before first use: declining the agreement',
    'After cancellation: the remaining balance',
    'Teller withdrawals',
    'How to ask for the balance',
    'Questions for this example',
  ]) {
    await expect(main(page).getByText(absent)).toHaveCount(0)
  }
  await openGuideFold(page, 'Questions to ask & printable sheet')
  await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
    'How can I get my entire remaining balance without issuer fees?',
  )
  const asksHeading = page.getByRole('heading', { level: 3, name: 'Ask which of these apply' })
  await expect(asksHeading).toBeVisible()
  await expect(asksHeading.locator('xpath=following-sibling::ul[1]').locator('li')).toHaveCount(5)
  await a11y.check('card-guide/stale')
})

test('D6 stale bank screen keeps bank checklist and shows guide warning once', async ({ page, a11y }) => {
  await openStart(page, firstStaleDay('card-guide'))
  await openGuide(page)
  await openBankFromGuide(page)

  await expect(main(page).getByText(W_GUIDE, { exact: true })).toHaveCount(1)
  const aside = page.getByRole('complementary', { name: 'Questions to ask at the bank' })
  await expect(aside.getByRole('checkbox')).toHaveCount(6)
  await expect(aside.getByRole('button', { name: 'Print my checklist' })).toBeVisible()
  await a11y.check('bank/stale')
})

test('D7 stale card bill screen shows warning and keeps call prep and bill form', async ({ page, a11y }) => {
  await openStart(page, firstStaleDay('hardship-request'))
  await openCardBill(page)

  await expect(main(page).getByText(W_HARDSHIP, { exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: 'Prepare my call' })).toBeVisible()
  await openBillDetails(page)
  await expect(page.getByRole('radiogroup', { name: 'What kind of bill is it?' })).toBeVisible()
  await a11y.check('card-bill/stale')
})

test('D8 stale assistance worksheet prepends warning inside About this worksheet and keeps all 12 sections', async ({
  page,
  a11y,
}) => {
  await openStart(page, lastCurrentDay('assistance-worksheet'))
  await openRoutes(page)
  await openWorksheetFromRoutes(page)
  const day30Sections = (await page.locator('[data-sheet-section]').allTextContents()).map(squash)

  await openStart(page, firstStaleDay('assistance-worksheet'))
  await openRoutes(page)
  await openWorksheetFromRoutes(page)
  const day31Sections = (await page.locator('[data-sheet-section]').allTextContents()).map(squash)

  expect(day31Sections).toHaveLength(12)
  const aboutHeading = squash('About this worksheet')
  const day30Body = (day30Sections[0] ?? '').slice(aboutHeading.length)
  expect(day31Sections[0]).toBe(`${aboutHeading}${squash(W_SHEET)}${day30Body}`)
  expect(day31Sections.slice(1)).toEqual(day30Sections.slice(1))
  await a11y.check('sheet/stale')
})

test('D9 freshness is re-read when the food screen opens again after crossing day 31 without a reload', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('D9 repeats screens that K3 and D2 check')
  await openStart(page, CURRENT_CAL_AND_MATEO)
  await openRoutes(page)
  await openCaliforniaFromRoutes(page)
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toBeVisible()
  await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)

  await page.clock.setFixedTime(new Date(`${STALE_CAL_AND_MATEO}T12:00:00`))
  await press(page, 'Choose a different place')
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await openCaliforniaFromRoutes(page)
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(main(page).getByText(W_MAINT_MATEO, { exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toHaveCount(0)
})

test('D12 stale card bill request sheet prints checked line, warning, Status and version footer', async ({
  page,
  a11y,
}) => {
  await stubPrint(page)
  await openStart(page, firstStaleDay('hardship-request'))
  await openCardBill(page)
  await fillCardBillJ1(page, "The card's issuer")
  await press(page, 'Show me what to say')
  await press(page, 'Print call sheet')
  await expect(heading(page, 'My card bill request')).toBeFocused()

  const first = squash((await page.locator('[data-sheet-section]').first().textContent()) ?? '')
  const checkedPos = first.indexOf(squash(`Official sources checked ${longDate(checkedDate('hardship-request'))}.`))
  const warnPos = first.indexOf(squash(W_HARDSHIP))
  const statusPos = first.indexOf(squash('Status'))
  expect(checkedPos).toBeGreaterThanOrEqual(0)
  expect(warnPos).toBeGreaterThan(checkedPos)
  expect(statusPos).toBeGreaterThan(warnPos)
  await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: hardship-request v1')
  await a11y.check('sheet/stale')
})

test('E6 pressing an outside link preserves session, history and John 14-day forecast figures', async ({
  page,
  context,
  a11y,
}) => {
  await openStart(page, '2026-12-02')
  await loadExample(page, "John's example")
  await backToStart(page)
  await openRoutes(page)
  await openCaliforniaFromRoutes(page)
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()

  const benefitsLink = main(page).getByRole('link', {
    name: 'Open BenefitsCal (opens the official site in a new tab)',
  })
  const benefitsUrl = linksOf('california').find((link) => link.id === 'benefitscal')?.url ?? ''
  await expect(benefitsLink.locator('xpath=preceding-sibling::p[1]')).toHaveText(
    'Before I open this link: print or copy my work. This page can lose it while I am away.',
  )
  await expect(benefitsLink.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
  await expect(benefitsLink.locator('xpath=following-sibling::*[1]')).toHaveText(LINK_NOT_WORKING)
  const sources = main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
  await expect(sources).toContainText(benefitsUrl)

  const beforeLen = await page.evaluate(() => history.length)
  const beforeState = await page.evaluate(() => history.state as unknown)
  const popupPromise = context.waitForEvent('page')
  await benefitsLink.click()
  const popup = await popupPromise
  await popup.close()
  await page.bringToFront()

  await expect(heading(page, FOOD_HEADING)).toBeVisible()
  expect(await page.evaluate(() => history.length)).toBe(beforeLen)
  expect(await page.evaluate(() => history.state as unknown)).toEqual(beforeState)
  expect(page.url()).toBe(MAIN_ORIGIN)
  await a11y.check('food/outside-link')

  await page.goBack()
  await page.goBack()
  await page.goBack()
  await expectPicture(page)
  await expect(main(page)).toContainText('$178')
  await expect(main(page)).toContainText('Fri Dec 11')
  await openDailyPlan(page)
  await expect(main(page)).toContainText('$7 short')
  await expect(main(page)).toContainText('$37 short')
})

test('N2 choosing California or Somewhere else never alters the release-card guide examples', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('N2 repeats the guide screen that ticket 20 checks')
  await openStart(page, '2026-12-02')
  await openGuide(page)
  await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
  await openGuideFold(page, 'Two examples, with their sources')
  await expect(page.getByRole('heading', { level: 3, name: /^Example:/ })).toHaveText([
    'Example: JPY8',
    'Example: Release Pay',
  ])
  const initial = (await main(page).textContent()) ?? ''

  for (const place of ['california', 'elsewhere'] as const) {
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await openRoutes(page)
    if (place === 'california') await openCaliforniaFromRoutes(page)
    else await openSomewhereElseFromRoutes(page)
    await press(page, 'Choose a different place')
    await expect(heading(page, ROUTES_HEADING)).toBeFocused()
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await openGuide(page)
    await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
    await openGuideFold(page, 'Two examples, with their sources')
    expect((await main(page).textContent()) ?? '').toBe(initial)
  }
})

test('L1 every outside link across food, guide, bank and card-bill screens has linkNotWorking, source text and registered href', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('L1 repeats screens that other suites check')
  const allowed = new Set(registerAddresses())
  const checkScreenLinks = async (expectedCount: number, scopeUrls?: Set<string>, requireCensus = false) => {
    const anchors = main(page).locator('a[href^="http"]')
    const count = await anchors.count()
    expect(count).toBe(expectedCount)
    await expect(main(page).getByText(LINK_NOT_WORKING, { exact: true })).toHaveCount(count)
    const sourcesText =
      (await main(page).locator('h2', { hasText: 'Official sources' }).locator('..').textContent()) ?? ''
    for (let i = 0; i < count; i += 1) {
      const link = anchors.nth(i)
      const href = (await link.getAttribute('href')) ?? ''
      expect(allowed.has(href), `unregistered href ${href}`).toBe(true)
      if (scopeUrls !== undefined) expect(scopeUrls.has(href), `unexpected href ${href}`).toBe(true)
      await expect(link.locator('xpath=following-sibling::*[1]')).toHaveText(LINK_NOT_WORKING)
      expect(sourcesText).toContain(href)
    }
    if (requireCensus) expect(sourcesText).toContain(zipTableSource.link.url)
  }

  await openStart(page, '2026-12-02')
  await openRoutes(page)
  await openCaliforniaFromRoutes(page)
  await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
  await checkScreenLinks(
    5,
    new Set([...linksOf('ca-san-mateo'), ...linksOf('california')].map((link) => link.url)),
    true,
  )

  await pickOption(selectControl(page, 'Choose my county instead'), 'Alameda County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
  await checkScreenLinks(5, new Set([...linksOf('ca-alameda'), ...linksOf('california')].map((link) => link.url)), true)

  await press(page, 'Choose a different place')
  await openSomewhereElseFromRoutes(page)
  await checkScreenLinks(2, new Set(linksOf('somewhere-else').map((link) => link.url)))

  await openStart(page, '2026-12-02')
  await openGuide(page)
  await openGuideFold(page, 'Where’s my fee list?')
  await openGuideFold(page, 'Questions to ask & printable sheet')
  await checkScreenLinks(1)
  await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
  await openGuideFold(page, 'Two examples, with their sources')
  await checkScreenLinks(2)

  await openBankFromGuide(page)
  await openGuideFold(page, 'What if they turned me down?')
  await openGuideFold(page, `Official sources checked ${longDate(checkedDate('card-guide'))}.`)
  await checkScreenLinks(2)

  await openStart(page, '2026-12-02')
  await openCardBill(page)
  await fillCardBillJ1(page, "The card's issuer")
  await checkScreenLinks(1)

  await openStart(page, '2026-12-02')
  await openCardBill(page)
  await fillCardBillJ1(page, 'Someone else')
  await expect(page.getByRole('heading', { level: 2, name: 'Official help with this bill' })).toBeVisible()
  await checkScreenLinks(2)
})

test.describe('withdrawn second export: rows V1 to V8', () => {
  test.use({ baseURL: 'http://127.0.0.1:4175', siteFolder: 'artifacts/withdrawn-export' })

  test('V1 withdrawn document carries meta test-register and the same policy header as out/', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('V1 reads the document, not a screen')
    const rules = readHeaderRules(readFileSync('public/vercel.json', 'utf8'))
    const expectedCsp = headersForPath(rules, '/')['Content-Security-Policy']
    expect(expectedCsp).toBeDefined()

    const response = await page.goto('/')
    expect(response?.headers()['content-security-policy']).toBe(expectedCsp)
    await expect(page.locator('meta[name="test-register"]')).toHaveAttribute('content', 'withdrawn')
  })

  test('V2 chooser omits withdrawn California and withdrawn worksheet offer', async ({ page, a11y }) => {
    await openStart(page, '2026-12-02')
    await openRoutes(page)
    await openPlacesFold(page)
    await expect(main(page).getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    await expect(main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
    expect((await main(page).textContent()) ?? '').not.toContain('CalFresh')
    await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
    await expect(main(page).getByRole('button', { name: 'Print the blank assistance worksheet' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
    await a11y.check('routes/withdrawn')
  })

  test('V3 Somewhere else stays current and omits the withdrawn worksheet offer', async ({ page, a11y }) => {
    a11y.notApplicable('V3 repeats screens that tickets 08 and 21 check')
    await openStart(page, '2026-12-02')
    await openRoutes(page)
    await openSomewhereElseFromRoutes(page)
    await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
    await expect(
      main(page).getByRole('link', {
        name: 'Open the official state agency directory (opens the official site in a new tab)',
      }),
    ).toBeVisible()
    await expect(main(page).getByText(/worksheet/i)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Print the blank assistance worksheet' })).toHaveCount(0)
    await expectStopsMatchFocusable(page)
  })

  test('V4 withdrawn release-card guide shows notice, 3 sources as text, All topics only', async ({ page, a11y }) => {
    await openStart(page, '2026-12-02')
    await openGuideWithdrawn(page)
    await expect(main(page).getByText(`Official sources checked ${longDate(checkedDate('card-guide'))}.`)).toBeVisible()
    await expect(main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
    await expectSourcesListed(page, linksOf('card-guide'))
    await expect(main(page).locator('a, textarea, input, select')).toHaveCount(0)
    expect(await expectStopsMatchFocusable(page)).toEqual(['All topics'])
    await a11y.check('card-guide/withdrawn')
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
  })

  test('V5 withdrawn card bill screen shows notice, 2 sources as text, All topics only', async ({ page, a11y }) => {
    await openStart(page, '2026-12-02')
    await openCardBill(page)
    await expect(
      main(page).getByText(`Official sources checked ${longDate(checkedDate('hardship-request'))}.`),
    ).toBeVisible()
    await expect(main(page).getByText(WITHDRAWN_HARDSHIP_NOTICE, { exact: true })).toHaveCount(1)
    await expectSourcesListed(page, linksOf('hardship-request'))
    await expect(main(page).locator('a, textarea, input, select')).toHaveCount(0)
    expect(await expectStopsMatchFocusable(page)).toEqual(['All topics'])
    await a11y.check('card-bill/withdrawn')
  })

  test('V6 withdrawn wins over stale on day 31 for guide, card bill and chooser', async ({ page, a11y }) => {
    a11y.notApplicable('V6 repeats screens that V2, V4 and V5 check')
    const staleAllDay =
      [firstStaleDay('card-guide'), firstStaleDay('hardship-request'), firstStaleDay('california')].toSorted().at(-1) ??
      '2027-01-11'
    await openStart(page, staleAllDay)
    await openGuideWithdrawn(page)
    await expect(main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
    await expect(main(page).getByText(W_GUIDE)).toHaveCount(0)

    await press(page, 'All topics')
    await openCardBill(page)
    await expect(main(page).getByText(WITHDRAWN_HARDSHIP_NOTICE, { exact: true })).toHaveCount(1)
    await expect(main(page).getByText(W_HARDSHIP)).toHaveCount(0)

    await press(page, 'All topics')
    await openRoutes(page)
    await openPlacesFold(page)
    await expect(main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
    expect((await main(page).textContent()) ?? '').not.toContain('CalFresh')
  })

  test('V7 new action record place list omits withdrawn California', async ({ page, a11y }) => {
    a11y.notApplicable('V7 repeats the record screen that ticket 22 checks')
    await openStart(page, '2026-12-02')
    await openRoutes(page)
    await openSomewhereElseFromRoutes(page)
    await press(page, 'Record what happened')
    await expect(heading(page, RECORD_HEADING)).toBeFocused()
    await page.getByRole('radio', { name: 'Applying for help from an agency', exact: true }).check()
    const placeGroup = page.getByRole('radiogroup', { name: 'Which place?', exact: true })
    await expect(placeGroup.getByRole('radio')).toHaveCount(1)
    await expect(placeGroup.getByRole('radio', { name: 'Somewhere else', exact: true })).toBeVisible()
  })

  test('V8 full withdrawn journey stays clean under guard and shows withdrawn notice on My week sheet', async ({
    page,
    guard,
    a11y,
  }) => {
    a11y.notApplicable('V8 repeats screens that V2 to V7 and week-sheet check')
    await openStart(page, '2026-12-02')
    const assertClean = async () => {
      expect(page.url()).toBe(WITHDRAWN_ORIGIN)
      await guard.check()
    }
    await assertClean()

    await openRoutes(page)
    await assertClean()

    await openSomewhereElseFromRoutes(page)
    await assertClean()

    await press(page, 'Record what happened')
    await expect(heading(page, RECORD_HEADING)).toBeFocused()
    await page.getByRole('radio', { name: 'Applying for help from an agency', exact: true }).check()
    await assertClean()

    await press(page, 'Back to start')
    await openGuideWithdrawn(page)
    await assertClean()

    await press(page, 'All topics')
    await openCardBill(page)
    await assertClean()

    await press(page, 'All topics')
    await loadExample(page, "Dana's example")
    await openWeekSheet(page)
    await page.getByRole('checkbox', { name: 'Questions about getting my card balance back' }).check()
    await expect(main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
    await assertClean()
  })
})
