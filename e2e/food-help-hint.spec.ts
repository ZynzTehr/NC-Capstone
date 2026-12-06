// e2e/food-help-hint.spec.ts
// Browser suite food-help-hint: rows FH1, FH2, FH4, FH10, FH14 and FH15 of ticket 51, "Food help you can ask for" on the
// money picture. Every row runs at 360 by 740 with the clock fixed at 2026-12-01 noon and window.print stubbed. The
// strings are pinned literally. Rows FH3, FH5 to FH9 and FH11 to FH13 are the unit suite of packages/domain/food-help.
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import type { EntryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { DAY_1, addCost, press, typeBalances } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const S1 = 'Food help you can ask for'
const S2 = 'For one person who buys and makes food on their own.'
const S3 = 'CalFresh'
const S4 =
  'From what you entered, your expected income this month is under the CalFresh limit for one person: $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'
const S5 =
  'For one person, the CalFresh limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'
const S6 = 'Only the county decides who gets CalFresh. Applying is free.'
const S7 = 'How to apply in my county'
const S12 = 'Help within 3 days'
const S13 =
  'These limits were last checked on December 5 2026. They may have changed, so they are not shown here. Use the official sources below.'
const S8A =
  "You have $100 or less, and you expect under $150 this month. Counties check every application for help within 3 days. Answer the application's questions about the money you have now."
const S8B =
  "You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now."
const S9_DANA = 'Money runs short Fri Dec 11'
const S10 = 'Food banks and food pantries give food at no cost.'
const S11 = 'Find food near you'
const FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const section = (page: Page) => page.getByRole('region', { name: S1, exact: true })
const sub = (page: Page, name: string) => section(page).getByRole('heading', { level: 3, name, exact: true })
const line = (page: Page, text: string) => section(page).getByText(text, { exact: true })
const finder = (page: Page) =>
  section(page).getByRole('link', { name: `${S11} (opens the official site in a new tab)` })

async function openStart(page: Page, today = '2026-12-01'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${today}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

/** Pay I expect with an amount that is known, on a date typed as 'YYYY-MM-DD'. */
async function typeIncome(page: Page, c: EntryCounter, dollars: string, date: string): Promise<void> {
  await press(page, 'Add pay I expect')
  const pay = page.getByRole('group', { name: 'Pay I expect', exact: true })
  await c.select(page.getByLabel('Day I expect it', { exact: true }), 'Another date')
  await c.fill(page.getByLabel('Date I expect it', { exact: true }), date)
  await c.fill(pay.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars'), dollars)
  await c.select(page.getByLabel('Day I can use it', { exact: true }), "I don't know")
  await c.check(
    page
      .getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
      .getByRole('radio', { name: 'No', exact: true }),
  )
}

/** $40 cash, no card, and optionally pay and a $50 cost on Day 1 that makes Day 1 short, then the money picture. */
async function typePicture(
  page: Page,
  over: { income?: [string, string]; short?: boolean; today?: string } = {},
): Promise<void> {
  await openStart(page, over.today)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '40', null)
  if (over.income !== undefined) await typeIncome(page, counter, over.income[0], over.income[1])
  if (over.short === true) {
    await addCost(page, counter, { label: 'Food', amount: '50', day: DAY_1, permitted: 'Cash only' })
  }
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function loadDana(page: Page, today = '2026-12-01'): Promise<void> {
  await openStart(page, today)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The section sits below the calendar's heading and above the button that opens the week sheet. */
async function expectBetweenCalendarAndSheetActions(page: Page): Promise<void> {
  const calendar = await page
    .getByRole('heading', { level: 2, name: 'Money left at the end of each day', exact: true })
    .boundingBox()
  const here = await section(page).boundingBox()
  const after = await page.getByRole('button', { name: 'My week sheet', exact: true }).boundingBox()
  expect(calendar?.y).toBeLessThan(here?.y ?? 0)
  expect(here?.y).toBeLessThan(after?.y ?? 0)
}

/** Every string in the section passes the banned-phrase check and none says qualify, eligible, approved or the like. */
async function expectNoPromise(page: Page): Promise<void> {
  const text = await section(page).innerText()
  expect(findBannedPhrases(text)).toEqual([])
  expect(text).not.toMatch(/qualif|eligible|approved|guarantee|will get/i)
  expect(text).not.toMatch(/\bnot (?:qualify|eligible)/i)
}

test('FH1 cash $40 and nothing else: the limit alone, the way to apply and the 3 day part, no short day', async ({
  page,
  a11y,
}) => {
  await typePicture(page)
  await expect(section(page).getByRole('heading', { level: 2, name: S1 })).toBeVisible()
  await expect(line(page, S2)).toBeVisible()
  await expect(sub(page, S3)).toBeVisible()
  await expect(line(page, S5)).toBeVisible()
  await expect(line(page, S4)).toHaveCount(0)
  await expect(line(page, S6)).toBeVisible()
  await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
  await expect(sub(page, S12)).toBeVisible()
  await expect(line(page, S8B)).toBeVisible()
  await expect(line(page, S8A)).toHaveCount(0)
  // No short day, so no food bank part and no outside link.
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([S3, S12])
  await expect(section(page).getByRole('link')).toHaveCount(0)
  await expectNoPromise(page)
  // After the calendar and the expected pay, before the actions that lead to the sheet.
  await expectBetweenCalendarAndSheetActions(page)
  await a11y.check('picture/filled')
})

test('FH2 cash $40, income $120 on Day 9: the comparison and the 3 day part for income under $150', async ({
  page,
  a11y,
}) => {
  await typePicture(page, { income: ['120', '2026-12-09'] })
  await expect(line(page, S4)).toBeVisible()
  await expect(line(page, S5)).toHaveCount(0)
  await expect(line(page, S6)).toBeVisible()
  await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
  await expect(line(page, S8A)).toBeVisible()
  await expect(line(page, S8B)).toHaveCount(0)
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
  await expect(page.getByText(S5, { exact: true })).toHaveCount(0)
  await a11y.check('picture/filled')
})

test('FH4 with a short day the section holds only the food bank part', async ({ page, a11y }) => {
  await typePicture(page, { income: ['3000', '2026-12-15'], short: true })
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveText(['Money runs short Tue Dec 1'])
  await expect(line(page, S10)).toBeVisible()
  await expect(finder(page)).toBeVisible()
  await expect(sub(page, S3)).toHaveCount(0)
  await expect(sub(page, S12)).toHaveCount(0)
  await expect(section(page).getByRole('button', { name: S7, exact: true })).toHaveCount(0)
  await expectNoPromise(page)
  await a11y.check('picture/outside-link')
})

test('FH10 Dana: her figures are unchanged and the section ends with her first short day', async ({ page, a11y }) => {
  await loadDana(page)
  // Her lead is unchanged: the first short day, from the calendar of the picture.
  await expect(page.getByText('First short day: Day 11, Fri Dec 11')).toBeVisible()
  await expectBetweenCalendarAndSheetActions(page)
  // Her expected income has no amount, so the limit alone; she has $178 on hand, so no 3 day part.
  await expect(line(page, S2)).toBeVisible()
  await expect(sub(page, S3)).toBeVisible()
  await expect(line(page, S5)).toBeVisible()
  await expect(line(page, S6)).toBeVisible()
  await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
  await expect(sub(page, S12)).toHaveCount(0)
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([S3, S9_DANA])
  await expect(line(page, S10)).toBeVisible()
  await expect(finder(page)).toBeVisible()
  await expectNoPromise(page)
  await a11y.check('picture/outside-link')
})

test('FH14 the way to apply opens the food help screen, as Start does', async ({ page, a11y }) => {
  await loadDana(page)
  await section(page).getByRole('button', { name: S7, exact: true }).click()
  await expect(heading(page, 'Choose my assistance route')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
  await a11y.check('routes/filled')
})

test('FH15 the food bank link is the official finder in a new tab, with no typed value in it', async ({
  page,
  a11y,
}) => {
  await loadDana(page)
  const link = finder(page)
  await expect(link).toHaveAttribute('href', FOOD_FINDER)
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  const href = (await link.getAttribute('href')) ?? ''
  expect(new URL(href).search).toBe('')
  expect(new URL(href).hash).toBe('')
  // It is the one outside link of the section, and it is a link, not a button.
  await expect(section(page).getByRole('link')).toHaveCount(1)
  await a11y.check('picture/outside-link')
})

test('FH16 with the clock past the 30 days, S13 and the official sources stand in place of the figures', async ({
  page,
  a11y,
}) => {
  await loadDana(page, '2027-01-10')
  await expect(line(page, S13)).toBeVisible()
  await expect(
    section(page).getByRole('link', { name: /^California Department of Social Services: All County/ }),
  ).toBeVisible()
  await expect(
    section(page).getByRole('link', { name: /^California Department of Social Services: CalFresh eligibility basics/ }),
  ).toBeVisible()
  // No figure and no comparison, and still S6, S7 and the short day part.
  await expect(section(page)).not.toContainText('$2,660')
  await expect(line(page, S4)).toHaveCount(0)
  await expect(line(page, S5)).toHaveCount(0)
  await expect(sub(page, S12)).toHaveCount(0)
  await expect(line(page, S6)).toBeVisible()
  await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([S3, S9_DANA])
  await expect(finder(page)).toBeVisible()
  await expectNoPromise(page)
  await a11y.check('picture/stale')
})

test('FH17 stale from a typed $40 and no income: no 3 day part and no $100, where the current record shows S8b', async ({
  page,
  a11y,
}) => {
  await typePicture(page, { today: '2027-01-10' })
  await expect(sub(page, S3)).toBeVisible()
  await expect(line(page, S13)).toBeVisible()
  await expect(sub(page, S12)).toHaveCount(0)
  await expect(line(page, S8B)).toHaveCount(0)
  await expect(section(page)).not.toContainText('$100')
  await expect(section(page)).not.toContainText('$')
  await expect(line(page, S6)).toBeVisible()
  await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
  await expect(section(page).getByRole('link')).toHaveCount(2)
  await expectNoPromise(page)
  await a11y.check('picture/stale')
})
