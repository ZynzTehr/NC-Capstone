// e2e/food-help-hint.spec.ts
// Browser suite food-help-hint: rows FH1, FH2, FH4, FH10, FH14 and FH15 of ticket 51, and RR1 to RR4, RR9, RR12, RR13, RR16
// and the printed sheet of ticket 52 (the rent rule), "Food help you can ask for" on the
// money picture. Every row runs at 360 by 740 with the clock fixed at 2026-12-01 noon and window.print stubbed. The
// strings are pinned literally. Rows FH3, FH5 to FH9 and FH11 to FH13 are the unit suite of packages/domain/food-help.
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import type { EntryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { DAY_1, addCost, press, typeBalances } from './support/typed-dana.ts'
import type { CostSpec } from './support/typed-dana.ts'
import { openNoteDown } from './support/note-down.ts'
import { chooseIncomeKind } from './support/typed-income.ts'

test.use({ viewport: { width: 360, height: 740 } })

const S1 = 'Food help you can ask for'
const S2 = 'For one person who buys and makes food on their own.'
const S3 = 'CalFresh'
const S4 =
  'From what you entered, your expected income this month is under the CalFresh limit for one person. The limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'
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
const S14A =
  "Your rent of $600 is more than the $160 you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now."
const S14B =
  "Your rent of $600 is more than the $400 you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now."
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
  await openNoteDown(page)
  await press(page, 'Add pay I expect')
  const pay = page.getByRole('group', { name: 'Pay I expect', exact: true })
  await chooseIncomeKind(pay)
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
  over: {
    income?: [string, string]
    short?: boolean
    today?: string
    cash?: string
    /** A cost named as typed, in dollars, on one date (Day 20, Dec 20) after the plan ends and inside Day 1 to Day 30, so
     *  it is this month's rent and is not one of the plan's days. */
    rent?: [string, string]
    /** The date of that rent when the clock is not on Dec 1, 2026: inside Day 1 to Day 30 of the plan that starts on that
     *  clock date. It may be one of the plan's days. */
    rentOn?: string
    /** Costs typed as given, for rows that need a schedule of their own. */
    costs?: CostSpec[]
  } = {},
): Promise<void> {
  await openStart(page, over.today)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function loadDana(page: Page, today = '2026-12-01'): Promise<void> {
  await openStart(page, today)
  await press(page, 'Try a fictional example')
  await press(page, "Load John's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The section sits below the calendar's heading and above the Next step button, wherever the picture puts it. My week sheet is
 *  not the mark any more: it moved up under the calendar (ticket 61, stage 3b, U1 C). */
async function expectBetweenCalendarAndSheetActions(page: Page): Promise<void> {
  const calendar = await page
    .getByRole('heading', { level: 2, name: 'Money left at the end of each day', exact: true })
    .boundingBox()
  const here = await section(page).boundingBox()
  const after = await page.getByRole('button', { name: 'Start food assistance', exact: true }).boundingBox()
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
  await expect(page.locator('[data-lead]').getByText('Fri Dec 11', { exact: true })).toBeVisible()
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

/** True when the section is the first of the sections the picture draws under the calendar's side column (the "rest"): nothing
 *  comes before it inside its container. */
const isFirstOfRest = (page: Page) => section(page).evaluate((element) => element.previousElementSibling === null)
const EXPECTED_PAY = 'Expected pay'
const expectedPay = (page: Page) => page.getByRole('region', { name: EXPECTED_PAY, exact: true })
const isBefore = (page: Page, later: string) =>
  section(page).evaluate((element, name) => {
    const other = [...document.querySelectorAll('main section[aria-labelledby]')].find(
      (candidate) => candidate.querySelector('h2')?.textContent === name,
    )
    return other !== undefined && Boolean(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
  }, later)

test('FH5 (ticket 57) food comes first when the numbers compare under the limits: a 3 day line, an income under the limit, a rent line', async ({
  page,
  a11y,
}) => {
  // Cash $40 and no income: the 3 day line (S8b) is shown, so food is the first section, above Expected pay, with the same words.
  await typePicture(page)
  await expect(line(page, S8B)).toBeVisible()
  await expect(isFirstOfRest(page)).resolves.toBe(true)
  await expect(isBefore(page, EXPECTED_PAY)).resolves.toBe(true)
  await expect(expectedPay(page)).toBeVisible()
  await expectBetweenCalendarAndSheetActions(page)
  await expectNoPromise(page)
  // Income $120 on Day 9: the CalFresh line says the income is under the limit.
  await typePicture(page, { income: ['120', '2026-12-09'] })
  await expect(line(page, S4)).toBeVisible()
  await expect(isFirstOfRest(page)).resolves.toBe(true)
  // A rent line (S14b) alone: cash $400, no income, Rent $600.
  await typePicture(page, { cash: '400', rent: ['Rent', '600'] })
  await expect(line(page, S14B)).toBeVisible()
  await expect(isFirstOfRest(page)).resolves.toBe(true)
  await a11y.check('picture/filled')
})

test('FH5 (ticket 57) under the limit alone, or a short day alone, food keeps its place after Expected pay', async ({
  page,
  a11y,
}) => {
  // Dana: the limit alone (S5) and her short day. Her figures are the same as before and so is the order of her sections.
  await loadDana(page)
  await expect(line(page, S5)).toBeVisible()
  await expect(isFirstOfRest(page)).resolves.toBe(false)
  await expect(isBefore(page, EXPECTED_PAY)).resolves.toBe(false)
  await expectBetweenCalendarAndSheetActions(page)
  // Cash $400 and no income: the limit alone, so food stays where it was.
  await typePicture(page, { cash: '400' })
  await expect(line(page, S5)).toBeVisible()
  await expect(isFirstOfRest(page)).resolves.toBe(false)
  await expect(isBefore(page, EXPECTED_PAY)).resolves.toBe(false)
  await a11y.check('picture/filled')
})

test('FH7 (ticket 57) the section is on screen only, wherever it sits, and the week sheet holds none of its words', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FH5 runs axe on both orders')
  await typePicture(page)
  await expect(isFirstOfRest(page)).resolves.toBe(true)
  await page.emulateMedia({ media: 'print' })
  await expect(section(page)).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await expect(section(page)).toBeVisible()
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

test('RR1 cash $40, income $120 on Day 9, "Rent or housing" $600: S8a, then S14a with $600 and $160', async ({
  page,
  a11y,
}) => {
  await typePicture(page, { income: ['120', '2026-12-09'], rent: ['Rent or housing', '600'] })
  await expect(sub(page, S12)).toBeVisible()
  await expect(line(page, S8A)).toBeVisible()
  await expect(line(page, S14A)).toBeVisible()
  await expect(line(page, S14B)).toHaveCount(0)
  // S14a follows S8a, under the one S12.
  const lines = await section(page).locator('p').allInnerTexts()
  expect(lines.indexOf(S14A)).toBe(lines.indexOf(S8A) + 1)
  await expect(section(page).getByRole('heading', { level: 3, name: S12 })).toHaveCount(1)
  await expectNoPromise(page)
  await a11y.check('picture/filled')
})

test('RR3 cash $400, no income, Rent $600: S14b with $600 and $400, and no S8b', async ({ page, a11y }) => {
  await typePicture(page, { cash: '400', rent: ['Rent', '600'] })
  await expect(sub(page, S12)).toBeVisible()
  await expect(line(page, S14B)).toBeVisible()
  await expect(line(page, S14A)).toHaveCount(0)
  await expect(line(page, S8B)).toHaveCount(0)
  await expect(line(page, S8A)).toHaveCount(0)
  await expectNoPromise(page)
  await a11y.check('picture/filled')
})

test('RR2 cash $400, income $120 on Day 9, Rent $600: S14a with $600 and $520 and no S8a', async ({ page, a11y }) => {
  await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Rent', '600'] })
  await expect(line(page, S14A.replace('$160', '$520'))).toBeVisible()
  await expect(line(page, S8A)).toHaveCount(0)
  await a11y.check('picture/filled')
})

test('RR4 cash $40, no income, Rent $600: S8b, then S14b with $600 and $40', async ({ page, a11y }) => {
  await typePicture(page, { rent: ['Rent', '600'] })
  await expect(line(page, S8B)).toBeVisible()
  await expect(line(page, S14B.replace('$400', '$40'))).toBeVisible()
  const lines = await section(page).locator('p').allInnerTexts()
  expect(lines.findIndex((l) => l.startsWith('Your rent of'))).toBe(lines.indexOf(S8B) + 1)
  await a11y.check('picture/filled')
})

test('RR9 a cost named "Car rental" is not rent: no rent line', async ({ page, a11y }) => {
  await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Car rental', '600'] })
  await expect(section(page)).toBeVisible()
  await expect(section(page)).not.toContainText('Your rent of')
  await expect(sub(page, S12)).toHaveCount(0)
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
  await expect(sub(page, S12)).toHaveCount(0)
  await a11y.check('picture/filled')
})

test('RR12 cash $400, income $3,000, Rent $4,000: no CalFresh part, no 3 day part and no rent line', async ({
  page,
  a11y,
}) => {
  await typePicture(page, { cash: '400', income: ['3000', '2026-12-09'], rent: ['Rent', '4000'] })
  // The $4,000 rent makes a short day well past the plan, so only the food bank part of the section is left.
  await expect(sub(page, S3)).toHaveCount(0)
  await expect(sub(page, S12)).toHaveCount(0)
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
  await expect(sub(page, S12)).toHaveCount(0)
  await expect(section(page)).not.toContainText('Your rent of')
  await a11y.check('picture/stale')
})

test('RR1 the rent line stays on this screen: the week sheet and the printed page hold neither S14a nor S14b', async ({
  page,
  a11y,
}) => {
  await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Rent', '600'] })
  await expect(line(page, S14A.replace('$160', '$520'))).toBeVisible()
  await a11y.check('picture/filled')
  await page.emulateMedia({ media: 'print' })
  await expect(section(page)).toBeHidden()
  expect(await page.locator('body').innerText()).not.toContain('Your rent of')
  await page.emulateMedia({ media: 'screen' })
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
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
  // No outside link shown (fresh limits, no short day): no Official sources heading on the picture.
  await typePicture(page)
  await expect(page.getByRole('heading', { level: 2, name: 'Official sources', exact: true })).toHaveCount(0)
  // Dana (short day, fresh limits): Official sources lists the food finder address in plain text and hides in print.
  await loadDana(page)
  const sources = page.locator('main section', {
    has: page.getByRole('heading', { level: 2, name: 'Official sources', exact: true }),
  })
  await expect(sources).toBeVisible()
  await expect(sources).toContainText(FOOD_FINDER)
  await expect(sources.getByRole('link')).toHaveCount(0)
  await page.emulateMedia({ media: 'print' })
  await expect(sources).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await a11y.check('picture/outside-link')
  // Stale limits on Dana: Official sources includes both stale CDSS sources and the food finder address.
  await loadDana(page, '2027-01-10')
  await expect(sources).toBeVisible()
  await expect(sources).toContainText(FOOD_FINDER)
  await expect(sources).toContainText('cdss.ca.gov')
  await a11y.check('picture/stale')
})
