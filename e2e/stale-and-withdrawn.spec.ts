// e2e/stale-and-withdrawn.spec.ts
// Browser suite stale-and-withdrawn: rows D1 to D12, E6, N2, L1 and V1 to V8 of ticket 29, at 360 by 740.
import { readFileSync } from 'node:fs'
import { headersForPath, readHeaderRules } from '../scripts/header-file.ts'
import { zipTableSource } from '../src/packages/content/california.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'
import { shippedRegister } from '../src/packages/content/shipped-register.ts'
import type { OfficialLink } from '../src/packages/content/types.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { registerAddresses } from './support/register-addresses.ts'
import { fillBill, saveBillForm } from './support/typed-card-bill.ts'
import { openRequest, typeSplit } from './support/typed-request.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MAIN_ORIGIN = 'http://127.0.0.1:4173/'
const WITHDRAWN_ORIGIN = 'http://127.0.0.1:4175/'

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
const STALE_TIMING =
  'The suggested words on this page were last checked on {date}. That is more than 30 days ago. Read them again before you use them.'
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
const W_TIMING = warnFor(STALE_TIMING, 'timing-request')

const STALE_CAL_AND_MATEO =
  [firstStaleDay('california'), firstStaleDay('ca-san-mateo')].toSorted().at(-1) ?? '2027-01-09'
const CURRENT_CAL_AND_MATEO =
  [lastCurrentDay('california'), lastCurrentDay('ca-san-mateo')].toSorted()[0] ?? '2027-01-02'
const STALE_CAL_AND_ALAMEDA =
  [firstStaleDay('california'), firstStaleDay('ca-alameda')].toSorted().at(-1) ?? '2027-01-09'

const squash = (text: string): string => text.replaceAll(/\s+/g, '')
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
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

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function pressByKeyboard(page: Page, label: string): Promise<void> {
  await tabTo(page, label)
  await page.keyboard.press('Enter')
}

async function loadDana(page: Page): Promise<void> {
  await pressByKeyboard(page, 'Try a fictional example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await pressByKeyboard(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Presses Tab from the focused h1 until focus leaves main and returns each distinct focused element's name in order. */
async function stopsOfMain(page: Page): Promise<string[]> {
  const stops: string[] = []
  await page.evaluate(() => {
    Reflect.set(window, '__lastStopEl', null)
  })
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    const info = await page.evaluate(() => {
      const active = document.activeElement
      const region = document.querySelector('main')
      if (active === null || region === null || !region.contains(active)) return { left: true, same: false, name: '' }
      const same = active === Reflect.get(window, '__lastStopEl')
      Reflect.set(window, '__lastStopEl', active)
      const name = (active.getAttribute('aria-label') ?? active.textContent ?? '').replaceAll(/\s+/g, ' ').trim()
      return { left: false, same, name }
    })
    if (info.left) return stops
    if (!info.same) stops.push(info.name)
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
  const h1 = main(page).locator('h1').first()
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

  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await checkClean()

  await pressByKeyboard(page, 'California · CalFresh')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
  await checkClean()

  await pressByKeyboard(page, 'Choose a different place')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'Somewhere else')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await checkClean()

  await pressByKeyboard(page, 'Choose a different place')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'Print the blank assistance worksheet')
  await expect(heading(page, 'Blank assistance worksheet')).toBeFocused()
  await checkClean()

  await pressByKeyboard(page, 'Back to start')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await pressByKeyboard(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await checkClean()

  await pressByKeyboard(page, 'Do I want a bank account?')
  await expect(heading(page, 'Do I want a bank account?')).toBeFocused()
  await checkClean()

  await pressByKeyboard(page, 'Back to start')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await pressByKeyboard(page, 'Ask about a card bill')
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await checkClean()

  await pressByKeyboard(page, 'Back to start')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await loadDana(page)
  await openRequest(page, 'Family contribution')
  await checkClean()
})

test('D2 stale California and San Mateo card show warnings, sources as text, no links and worksheet offer', async ({
  page,
  a11y,
}) => {
  await openStart(page, STALE_CAL_AND_MATEO)
  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await expect(main(page).locator('button')).toHaveText([
    'California · CalFresh',
    'Somewhere else',
    'Print the blank assistance worksheet',
    'Back to start',
  ])

  await pressByKeyboard(page, 'California · CalFresh')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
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

  await expect(main(page).locator('button')).toHaveText([
    'Show the ways to apply',
    'Print this route card',
    'Not your county? Choose another',
    'Print the blank assistance worksheet',
    'Record what happened',
    'Choose a different place',
  ])
  await expectStopsMatchFocusable(page)
  await a11y.check('food/stale')
})

test('D3 stale California with Alameda County chosen from list shows both warnings and no ZIP chip', async ({
  page,
  a11y,
}) => {
  await openStart(page, STALE_CAL_AND_ALAMEDA)
  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'California · CalFresh')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'Alameda County' })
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
  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'Somewhere else')
  await expect(heading(page, 'Start food assistance')).toBeFocused()

  await expect(main(page).getByText(W_ENTRY_ELSEWHERE, { exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: 'Find the official starting point' })).toBeVisible()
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
  await pressByKeyboard(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()

  await expect(main(page).getByText(W_GUIDE, { exact: true })).toHaveCount(1)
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
  await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
    'How can I get my entire remaining balance without issuer fees?',
  )
  const asksHeading = page.getByRole('heading', { level: 3, name: 'Ask which of these apply' })
  await expect(asksHeading).toBeVisible()
  await expect(asksHeading.locator('xpath=following-sibling::ul[1]').locator('li')).toHaveCount(5)
  await expectStopsMatchFocusable(page)
  await a11y.check('card-guide/stale')
})

test('D6 stale bank screen keeps 8 account topics and shows guide warning once', async ({ page, a11y }) => {
  await openStart(page, firstStaleDay('card-guide'))
  await pressByKeyboard(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await pressByKeyboard(page, 'Do I want a bank account?')
  await expect(heading(page, 'Do I want a bank account?')).toBeFocused()

  await expect(main(page).getByText(W_GUIDE, { exact: true })).toHaveCount(1)
  const topics = page.getByRole('heading', { level: 2, name: 'Questions to ask about an account' })
  await expect(topics).toBeVisible()
  await expect(topics.locator('xpath=following-sibling::ul[1]').locator('li')).toHaveCount(8)
  await expectStopsMatchFocusable(page)
  await a11y.check('bank/stale')
})

test('D7 stale card bill screen shows warning below checked line and keeps form', async ({ page, a11y }) => {
  await openStart(page, firstStaleDay('hardship-request'))
  await pressByKeyboard(page, 'Ask about a card bill')
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()

  await expect(main(page).getByText(W_HARDSHIP, { exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: 'About this bill' })).toBeVisible()
  await expectStopsMatchFocusable(page)
  await a11y.check('card-bill/stale')
})

test('D8 stale assistance worksheet prepends warning inside About this worksheet and keeps all 12 sections', async ({
  page,
  a11y,
}) => {
  await openStart(page, lastCurrentDay('assistance-worksheet'))
  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'Print the blank assistance worksheet')
  await expect(heading(page, 'Blank assistance worksheet')).toBeFocused()
  const day30Sections = (await page.locator('[data-sheet-section]').allTextContents()).map(squash)

  await openStart(page, firstStaleDay('assistance-worksheet'))
  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'Print the blank assistance worksheet')
  await expect(heading(page, 'Blank assistance worksheet')).toBeFocused()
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
  await pressByKeyboard(page, 'Start food assistance')
  await pressByKeyboard(page, 'California · CalFresh')
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toBeVisible()
  await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)

  await page.clock.setFixedTime(new Date(`${STALE_CAL_AND_MATEO}T12:00:00`))
  await pressByKeyboard(page, 'Choose a different place')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'California · CalFresh')
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await expect(main(page).getByText(W_MAINT_MATEO, { exact: true })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toHaveCount(0)
})

test('D10 stale timing request screen shows warning directly under heading and keeps form', async ({ page, a11y }) => {
  await openStart(page, firstStaleDay('timing-request'))
  await loadDana(page)
  await openRequest(page, 'Family contribution')

  await expect(main(page).getByText(W_TIMING, { exact: true })).toHaveCount(1)
  await expect(
    main(page).getByText(
      `Suggested words written by the site owner. Last checked ${longDate(checkedDate('timing-request'))}.`,
    ),
  ).toBeVisible()
  await expect(page.getByLabel('My request, in my own words', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print my request', exact: true })).toBeVisible()
  await a11y.check('request/stale')
})

test('D11 stale timing request sheet prints warning before Who I am asking while day 30 omits it', async ({
  page,
  a11y,
}) => {
  await stubPrint(page)
  await openStart(page, firstStaleDay('timing-request'))
  await loadDana(page)
  await openRequest(page, 'Family contribution')
  await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
  await page.getByRole('button', { name: 'Print my request', exact: true }).click()
  await expect(heading(page, 'My request')).toBeFocused()

  const first31 = squash((await page.locator('[data-sheet-section]').first().textContent()) ?? '')
  const warnPos = first31.indexOf(squash(W_TIMING))
  const whoPos = first31.indexOf(squash('Who I am asking'))
  expect(warnPos).toBeGreaterThanOrEqual(0)
  expect(whoPos).toBeGreaterThan(warnPos)
  await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: timing-request v1')
  await a11y.check('sheet/stale')

  await openStart(page, lastCurrentDay('timing-request'))
  await loadDana(page)
  await openRequest(page, 'Family contribution')
  await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
  await page.getByRole('button', { name: 'Print my request', exact: true }).click()
  await expect(heading(page, 'My request')).toBeFocused()
  const first30 = squash((await page.locator('[data-sheet-section]').first().textContent()) ?? '')
  expect(first30).not.toContain(squash(W_TIMING))
})

test('D12 stale card bill request sheet prints checked line, warning, Status and version footer', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('D12 repeats the sheet that D11 checks')
  await stubPrint(page)
  await openStart(page, firstStaleDay('hardship-request'))
  await pressByKeyboard(page, 'Ask about a card bill')
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await fillCardBillJ1(page, "The card's issuer")
  await page.getByRole('button', { name: 'Print questions and terms', exact: true }).click()
  await expect(heading(page, 'My card bill request')).toBeFocused()

  const first = squash((await page.locator('[data-sheet-section]').first().textContent()) ?? '')
  const checkedPos = first.indexOf(squash(`Official sources checked ${longDate(checkedDate('hardship-request'))}.`))
  const warnPos = first.indexOf(squash(W_HARDSHIP))
  const statusPos = first.indexOf(squash('Status'))
  expect(checkedPos).toBeGreaterThanOrEqual(0)
  expect(warnPos).toBeGreaterThan(checkedPos)
  expect(statusPos).toBeGreaterThan(warnPos)
  await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: hardship-request v1')
})

test('E6 pressing an outside link preserves session, history and Dana PRD forecast figures', async ({
  page,
  context,
  a11y,
}) => {
  await openStart(page, '2026-12-02')
  await loadDana(page)
  await pressByKeyboard(page, 'Back to start')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await pressByKeyboard(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await pressByKeyboard(page, 'California · CalFresh')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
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

  await expect(heading(page, 'Start food assistance')).toBeVisible()
  expect(await page.evaluate(() => history.length)).toBe(beforeLen)
  expect(await page.evaluate(() => history.state as unknown)).toEqual(beforeState)
  expect(page.url()).toBe(MAIN_ORIGIN)
  await a11y.check('food/outside-link')

  await page.goBack()
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(main(page)).toContainText('$178')
  await expect(main(page)).toContainText('First short day')
  await expect(main(page)).toContainText('Fri Dec 11')
  await expect(main(page)).toContainText('Day 11, −$7 short')
  await expect(main(page)).toContainText('Money left at the end of Day 14, Mon Dec 14')
  await expect(main(page)).toContainText('−$37 short')
})

test('N2 choosing California or Somewhere else never alters the release-card guide examples', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('N2 repeats the guide screen that ticket 20 checks')
  await openStart(page, '2026-12-02')
  await pressByKeyboard(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await expect(page.getByRole('heading', { level: 3, name: /^Example:/ })).toHaveText([
    'Example: JPY8',
    'Example: Release Pay',
  ])
  const initial = (await main(page).textContent()) ?? ''

  for (const place of ['California · CalFresh', 'Somewhere else']) {
    await pressByKeyboard(page, 'Back to start')
    await expect(heading(page, 'What do you need today?')).toBeFocused()
    await pressByKeyboard(page, 'Start food assistance')
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await pressByKeyboard(page, place)
    await expect(heading(page, 'Start food assistance')).toBeFocused()
    await pressByKeyboard(page, 'Choose a different place')
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await pressByKeyboard(page, 'Back to start')
    await expect(heading(page, 'What do you need today?')).toBeFocused()
    await pressByKeyboard(page, 'Check release-card terms')
    await expect(heading(page, 'Get my remaining balance')).toBeFocused()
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
    const anchors = main(page).locator('a')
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
  await pressByKeyboard(page, 'Start food assistance')
  await pressByKeyboard(page, 'California · CalFresh')
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'San Mateo County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
  await checkScreenLinks(
    5,
    new Set([...linksOf('ca-san-mateo'), ...linksOf('california')].map((link) => link.url)),
    true,
  )

  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'Alameda County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
  await checkScreenLinks(5, new Set([...linksOf('ca-alameda'), ...linksOf('california')].map((link) => link.url)), true)

  await pressByKeyboard(page, 'Choose a different place')
  await pressByKeyboard(page, 'Somewhere else')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await checkScreenLinks(2, new Set(linksOf('somewhere-else').map((link) => link.url)))

  await openStart(page, '2026-12-02')
  await pressByKeyboard(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await checkScreenLinks(3)

  await pressByKeyboard(page, 'Do I want a bank account?')
  await expect(heading(page, 'Do I want a bank account?')).toBeFocused()
  await checkScreenLinks(2)

  await openStart(page, '2026-12-02')
  await pressByKeyboard(page, 'Ask about a card bill')
  await fillCardBillJ1(page, "The card's issuer")
  await expect(page.getByRole('button', { name: 'Print questions and terms', exact: true })).toBeVisible()
  await checkScreenLinks(1)

  await openStart(page, '2026-12-02')
  await pressByKeyboard(page, 'Ask about a card bill')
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
    await pressByKeyboard(page, 'Start food assistance')
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await expect(main(page).locator('button')).toHaveText(['Somewhere else', 'Back to start'])
    await expect(main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
    expect((await main(page).textContent()) ?? '').not.toContain('CalFresh')
    await expect(main(page).locator('h2')).toHaveText([
      'Somewhere else',
      'Your release card is separate from food assistance',
    ])
    await expectStopsMatchFocusable(page)
    await a11y.check('routes/withdrawn')
  })

  test('V3 Somewhere else stays current and omits the withdrawn worksheet offer', async ({ page, a11y }) => {
    a11y.notApplicable('V3 repeats screens that tickets 08 and 21 check')
    await openStart(page, '2026-12-02')
    await pressByKeyboard(page, 'Start food assistance')
    await pressByKeyboard(page, 'Somewhere else')
    await expect(heading(page, 'Start food assistance')).toBeFocused()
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

  test('V4 withdrawn release-card guide shows notice, 3 sources as text, Back to start only', async ({
    page,
    a11y,
  }) => {
    await openStart(page, '2026-12-02')
    await pressByKeyboard(page, 'Check release-card terms')
    await expect(heading(page, 'Get my remaining balance')).toBeFocused()
    await expect(main(page).getByText(`Official sources checked ${longDate(checkedDate('card-guide'))}.`)).toBeVisible()
    await expect(main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
    await expectSourcesListed(page, linksOf('card-guide'))
    await expect(main(page).locator('a, textarea, input, select')).toHaveCount(0)
    expect(await expectStopsMatchFocusable(page)).toEqual(['Back to start'])
    await a11y.check('card-guide/withdrawn')
    await pressByKeyboard(page, 'Back to start')
    await expect(heading(page, 'What do you need today?')).toBeFocused()
  })

  test('V5 withdrawn card bill screen shows notice, 2 sources as text, Back to start only', async ({ page, a11y }) => {
    await openStart(page, '2026-12-02')
    await pressByKeyboard(page, 'Ask about a card bill')
    await expect(heading(page, 'Ask about my card bill')).toBeFocused()
    await expect(
      main(page).getByText(`Official sources checked ${longDate(checkedDate('hardship-request'))}.`),
    ).toBeVisible()
    await expect(main(page).getByText(WITHDRAWN_HARDSHIP_NOTICE, { exact: true })).toHaveCount(1)
    await expectSourcesListed(page, linksOf('hardship-request'))
    await expect(main(page).locator('a, textarea, input, select')).toHaveCount(0)
    expect(await expectStopsMatchFocusable(page)).toEqual(['Back to start'])
    await a11y.check('card-bill/withdrawn')
  })

  test('V6 withdrawn wins over stale on day 31 for guide, card bill and chooser', async ({ page, a11y }) => {
    a11y.notApplicable('V6 repeats screens that V2, V4 and V5 check')
    const staleAllDay =
      [firstStaleDay('card-guide'), firstStaleDay('hardship-request'), firstStaleDay('california')].toSorted().at(-1) ??
      '2027-01-11'
    await openStart(page, staleAllDay)
    await pressByKeyboard(page, 'Check release-card terms')
    await expect(heading(page, 'Get my remaining balance')).toBeFocused()
    await expect(main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
    await expect(main(page).getByText(W_GUIDE)).toHaveCount(0)

    await pressByKeyboard(page, 'Back to start')
    await pressByKeyboard(page, 'Ask about a card bill')
    await expect(heading(page, 'Ask about my card bill')).toBeFocused()
    await expect(main(page).getByText(WITHDRAWN_HARDSHIP_NOTICE, { exact: true })).toHaveCount(1)
    await expect(main(page).getByText(W_HARDSHIP)).toHaveCount(0)

    await pressByKeyboard(page, 'Back to start')
    await pressByKeyboard(page, 'Start food assistance')
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await expect(main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
    expect((await main(page).textContent()) ?? '').not.toContain('CalFresh')
  })

  test('V7 new action record place list omits withdrawn California', async ({ page, a11y }) => {
    a11y.notApplicable('V7 repeats the record screen that ticket 22 checks')
    await openStart(page, '2026-12-02')
    await pressByKeyboard(page, 'Start food assistance')
    await pressByKeyboard(page, 'Somewhere else')
    await pressByKeyboard(page, 'Record what happened')
    await expect(heading(page, 'Record what happened')).toBeFocused()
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

    await pressByKeyboard(page, 'Start food assistance')
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await assertClean()

    await pressByKeyboard(page, 'Somewhere else')
    await expect(heading(page, 'Start food assistance')).toBeFocused()
    await assertClean()

    await pressByKeyboard(page, 'Record what happened')
    await expect(heading(page, 'Record what happened')).toBeFocused()
    await page.getByRole('radio', { name: 'Applying for help from an agency', exact: true }).check()
    await assertClean()

    await pressByKeyboard(page, 'Back to start')
    await pressByKeyboard(page, 'Check release-card terms')
    await expect(heading(page, 'Get my remaining balance')).toBeFocused()
    await assertClean()

    await pressByKeyboard(page, 'Back to start')
    await pressByKeyboard(page, 'Ask about a card bill')
    await expect(heading(page, 'Ask about my card bill')).toBeFocused()
    await assertClean()

    await pressByKeyboard(page, 'Back to start')
    await loadDana(page)
    await page.getByRole('button', { name: 'My week sheet', exact: true }).click()
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await page.getByRole('checkbox', { name: 'Questions about getting my card balance back' }).check()
    await expect(main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
    await assertClean()
  })
})
