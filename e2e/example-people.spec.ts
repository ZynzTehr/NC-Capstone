// e2e/example-people.spec.ts
// Browser suite example-people: all 9 made-up people on Examples, their hand-checked figures,
// resume-code round-trips (EX9), multi-cost day receipts (CD1–CD3), and guided start pay counting (NP1, CP3b, CP19).
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  calendarDayButtons,
  editFromPicture,
  listDayButtons,
  openDailyPlan,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { DAY_1, addCost, press, typeBalances } from './support/typed-dana.ts'
import {
  amount as moneyBox,
  arrived,
  fillCost,
  fillIncome,
  next,
  openGuided,
  openOption,
  panel,
  typeAmount,
} from './support/typed-guided.ts'

const MINUS = '−'
const PEOPLE = ['Dana', 'John', 'Renee', 'Alma', 'Tomas', 'Wendell', 'Noor', 'Lena', 'Gus'] as const
type Person = (typeof PEOPLE)[number]

const LINES: Record<Person, string> = {
  Dana: 'Dana has $0 cash and $4,000 on a release card. A deposit, monthly rent, an $8.99 monthly card fee, a prepaid phone, state ID, work clothes, food and transit have to last 45 days.',
  John: 'John has $140 cash and $38 on a release card. Food, bus, a prepaid phone and a family contribution have to last 14 days.',
  Renee:
    'Renee has $150 cash and no card. Daily essentials and a $40 credit card minimum on Day 9 have to last 14 days.',
  Alma: 'Alma has $80 cash and no card. Food and a phone bill have to last 14 days, and a job pay is expected on Day 10.',
  Tomas: 'Tomas has $180 cash and no card. Food and five one-off costs, three of them on Day 5, have to last 14 days.',
  Wendell:
    'Wendell has no cash, $200 in checking that he counts and $300 in savings that he does not. Food and a bus cost have to last 14 days, and his pay is expected every week by direct deposit.',
  Noor: 'Noor has $650 cash and no card. Food, a monthly phone bill and monthly rent have to last 45 days.',
  Lena: 'Lena has $30 cash and $140 on a release card. She takes $90 out on Day 2 for a $2 fee, and food and a phone bill have to last 14 days. Her cash runs short first.',
  Gus: 'Gus has $60 cash and $40 on a release card he is not sure he can use. Food, a phone bill whose amount he does not know, a cost with no date and a rent due on Day 28 are on his list.',
}

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const tag = (page: Page) => page.locator('[data-fictional-tag]')
const ticket = (page: Page) => page.locator('main aside').first()
const receipt = (page: Page) => page.locator('#full-daily-plan aside')
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openExamples(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
}

async function load(page: Page, who: Person): Promise<void> {
  await openExamples(page)
  await press(page, `Load ${who}'s example`)
  await expectPicture(page)
}

// ------------------------------------------------------------------------------------------------------ Examples screen

test('EX1 the Examples screen lists all nine people in order with accessible descriptions and no overflow', async ({
  page,
  a11y,
}) => {
  await openExamples(page)
  const buttons = page.getByRole('button', { name: /^Load .+'s example$/ })
  await expect(buttons).toHaveText(PEOPLE.map((who) => `Load ${who}'s example`))
  for (const who of PEOPLE) {
    await expect(page.getByText(LINES[who], { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: `Load ${who}'s example`, exact: true })).toHaveAccessibleDescription(
      LINES[who],
    )
  }
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    expect(await sideways(page), `${width} wide`).toBeLessThanOrEqual(0)
  }
  await a11y.check('examples/empty')
})

// ------------------------------------------------------------------------------------------------------ each person

type Headline = {
  usable: string
  ticketDate: string
  ticketHead: string
  endDay: string
  endWithoutPay: string
  endWithPay?: string
}

const HEADLINES: Record<Exclude<Person, 'John' | 'Renee'>, Headline> = {
  Dana: {
    usable: '$4,000',
    ticketDate: 'Jan 1',
    ticketHead: '$1,061.98 short',
    endDay: 'Thu Jan 14',
    endWithoutPay: '$1,282.98 short',
  },
  Alma: {
    usable: '$80',
    ticketDate: 'Dec 7',
    ticketHead: '$6 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$62 short',
    endWithPay: '$88 left',
  },
  Tomas: {
    usable: '$180',
    ticketDate: 'Dec 12',
    ticketHead: '$4 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$16 short',
  },
  Wendell: {
    usable: '$200',
    ticketDate: 'Dec 10',
    ticketHead: '$10 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$58 short',
    endWithPay: '$62 left',
  },
  Noor: {
    usable: '$650',
    ticketDate: 'Without new pay',
    ticketHead: '$20 left on Jan 14',
    endDay: 'Thu Jan 14',
    endWithoutPay: '$20 left',
  },
  Lena: {
    usable: '$170',
    ticketDate: 'Dec 12',
    ticketHead: '$1 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$25 short',
  },
  Gus: {
    usable: 'Up to $60',
    ticketDate: 'Dec 13',
    ticketHead: '$5 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: 'At least $10 short',
  },
}

for (const who of ['Dana', 'Alma', 'Tomas', 'Wendell', 'Noor', 'Lena', 'Gus'] as const) {
  test(`EX2 ${who}: spending plan opens, tag names ${who}, and headline & end figures match hand-checked oracles`, async ({
    page,
    a11y,
  }) => {
    await load(page, who)
    await expect(tag(page)).toHaveText(`FICTIONAL: ${who.toUpperCase()}`)
    const want = HEADLINES[who]
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(want.usable)
    await expect(ticket(page)).toContainText(want.ticketDate)
    await expect(ticket(page)).toContainText(want.ticketHead)
    await openDailyPlan(page, 'list')
    await expect(listDayButtons(page).filter({ hasText: want.endDay })).toContainText(want.endWithoutPay)
    if (want.endWithPay !== undefined) {
      await page
        .locator('#full-daily-plan')
        .getByRole('button', { name: /With pay/ })
        .click()
      await expect(listDayButtons(page).filter({ hasText: want.endDay })).toContainText(want.endWithPay)
    }
    await a11y.check('picture/fictional')
  })
}

test('EX3 Alma: Without pay stays short on Dec 7, With pay adds $150 on Dec 10 to $120 left, usable stays $80', async ({
  page,
  a11y,
}) => {
  await load(page, 'Alma')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$80')
  await expect(ticket(page)).toContainText('Dec 7')
  await expect(ticket(page)).toContainText('$6 short')
  await openDailyPlan(page, 'list')
  await expect(listDayButtons(page).filter({ hasText: 'Mon Dec 14' })).toContainText('$62 short')
  await page
    .locator('#full-daily-plan')
    .getByRole('button', { name: /With pay/ })
    .click()
  await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
  await listDayButtons(page).filter({ hasText: 'Thu Dec 10' }).click()
  await expect(receipt(page)).toContainText('Expected pay usable')
  await expect(receipt(page)).toContainText('+$150')
  await expect(receipt(page)).toContainText('$120 left')
  await expect(listDayButtons(page).filter({ hasText: 'Mon Dec 14' })).toContainText('$88 left')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$80')
  await a11y.check('picture/fictional')
})

test('EX4 Wendell: Checking $200 usable, Savings $300 not counted, Dec 10 short, Dec 11 deposit +$120 -> $98 left', async ({
  page,
  a11y,
}) => {
  await load(page, 'Wendell')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$200')
  const breakdown = await openTodayBreakdown(page)
  await expect(breakdown).toContainText('Checking')
  await expect(breakdown).toContainText('$200')
  await expect(breakdown).toContainText('Savings')
  await expect(breakdown).toContainText('$300')
  await expect(breakdown).toContainText('Not counted')
  await breakdown.getByRole('button', { name: 'Close', exact: true }).click()

  await expect(ticket(page)).toContainText('Dec 10')
  await expect(ticket(page)).toContainText('$10 short')
  await openDailyPlan(page, 'calendar')
  await page
    .locator('#full-daily-plan')
    .getByRole('button', { name: /With pay/ })
    .click()
  await calendarDayButtons(page)
    .filter({ hasText: /^Fri Dec 11/ })
    .click()
  await expect(receipt(page)).toContainText('+$120')
  await expect(receipt(page)).toContainText('$98 left')
  for (const width of [320, 390, 700, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await sideways(page), `Wendell at ${width}`).toBeLessThanOrEqual(0)
  }
  await a11y.check('picture/fictional')
})

test('EX5 Tomas: Dec 5 lists all three one-off costs ($156 -> $90) and Dec 9 ends $14 with zero overflow', async ({
  page,
  a11y,
}) => {
  await load(page, 'Tomas')
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await expect(receipt(page)).toContainText('$156')
  await expect(receipt(page)).toContainText('Phone')
  await expect(receipt(page)).toContainText('−$25')
  await expect(receipt(page)).toContainText('Bus')
  await expect(receipt(page)).toContainText('−$20')
  await expect(receipt(page)).toContainText('Calling card')
  await expect(receipt(page)).toContainText('−$15')
  await expect(receipt(page)).toContainText('$90 left')
  await calendarDayButtons(page)
    .filter({ hasText: /^Wed Dec 9/ })
    .click()
  await expect(receipt(page)).toContainText('Essentials')
  await expect(receipt(page)).toContainText('Family contribution')
  await expect(receipt(page)).toContainText('$14 left')
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
  }
  await a11y.check('picture/fictional')
})

test('EX6 Noor: no short day in 45-day plan, $20 left on Jan 14, and Phone & Rent listed under Owed later', async ({
  page,
  a11y,
}) => {
  await load(page, 'Noor')
  await expect(ticket(page)).toContainText('$20 left on Jan 14')
  const owed = page.getByRole('region', { name: 'Owed later', exact: true })
  await expect(owed).toContainText('Phone: $30 on Wed Feb 10, 2027. Owed later, and not in the end figure.')
  await expect(owed).toContainText('Rent or housing: $300 on Wed Jan 20, 2027. Owed later, and not in the end figure.')
  await a11y.check('picture/fictional')
})

test('EX7 Lena: cash runs short on Dec 11 before total on Dec 12, and Dec 2 carries the $2 withdrawal fee', async ({
  page,
  a11y,
}) => {
  await load(page, 'Lena')
  await expect(ticket(page)).toContainText('Cash runs short first: Fri Dec 11')
  await expect(ticket(page)).toContainText('Dec 12')
  await expect(ticket(page)).toContainText('$1 short')
  await openDailyPlan(page, 'list')
  await listDayButtons(page).filter({ hasText: 'Wed Dec 2' }).click()
  await expect(receipt(page)).toContainText('ATM withdrawal fee')
  await expect(receipt(page)).toContainText(`${MINUS}$2`)
  await a11y.check('picture/fictional')
})

test('EX8 Gus: partial figures name excluded items and Rent due Dec 28 shows under Owed later', async ({
  page,
  a11y,
}) => {
  await load(page, 'Gus')
  const main = page.locator('main')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Up to $60')
  await expect(main).toContainText('does not include: card money, access not confirmed')
  await expect(main).toContainText(
    'does not include: card money, access not confirmed; Phone, amount not known; Calling card, no date',
  )
  await expect(page.getByRole('region', { name: 'Owed later', exact: true })).toContainText(
    'Rent or housing: $350 on Mon Dec 28, 2026. Owed later, and not in the end figure.',
  )
  await a11y.check('picture/fictional')
})

// ------------------------------------------------------------------------------------------------------ resume code round-trip

const ENDS: Record<Person, { usable: string; end: string; endDay: string }> = {
  Dana: { usable: '$4,000', end: `${MINUS}$1,282.98 short`, endDay: 'Day 45, Thu Jan 14' },
  John: { usable: '$178', end: `${MINUS}$37 short`, endDay: 'Day 14, Mon Dec 14' },
  Renee: { usable: '$150', end: `${MINUS}$30 short`, endDay: 'Day 14, Mon Dec 14' },
  Alma: { usable: '$80', end: '$88', endDay: 'Day 14, Mon Dec 14' },
  Tomas: { usable: '$180', end: `${MINUS}$16 short`, endDay: 'Day 14, Mon Dec 14' },
  Wendell: { usable: '$200', end: '$62', endDay: 'Day 14, Mon Dec 14' },
  Noor: { usable: '$650', end: '$20', endDay: 'Day 45, Thu Jan 14' },
  Lena: { usable: '$170', end: `${MINUS}$25 short`, endDay: 'Day 14, Mon Dec 14' },
  Gus: { usable: '$60', end: `${MINUS}$10 short`, endDay: 'Day 14, Mon Dec 14' },
}

test('EX9 each person: resume code on My week sheet reads back through Continue as the same figures (R61)', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('the resume-code suite checks the screens; this row reads the words and the rebuilt figures')
  test.slow()
  for (const who of PEOPLE) {
    await load(page, who)
    await openWeekSheet(page)
    const code = (await page.locator('[data-sheet-code]').allInnerTexts()).join(' ')
    const words = code.split(/\s+/).filter((word) => /^[a-z]+$/.test(word))
    expect(words.length, who).toBeGreaterThanOrEqual(12)
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await press(page, 'Open a saved plan')
    await page.getByLabel('Line 1, word 1', { exact: true }).fill(words.join(' '))
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' }), who).toBeFocused()
    await expect(
      page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
      who,
    ).toBeVisible()
    const rows = page.locator('dl > div')
    await expect(rows.nth(0), who).toContainText('Usable total')
    await expect(rows.nth(0), who).toContainText(ENDS[who].usable)
    await expect(rows.nth(1), who).toContainText(`End of plan, ${ENDS[who].endDay}`)
    await expect(rows.nth(1), who).toContainText(ENDS[who].end)
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
  }
})

// ------------------------------------------------------------------------------------------------------ crowded day

async function typeCrowded(page: Page, third: string, second = '20'): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '300', null)
  await addCost(page, counter, { label: 'Phone', amount: '25', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Bus', amount: second, day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  if (third !== '')
    await addCost(page, counter, { label: 'Contact', amount: third, day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await submitEnter(page)
}

test('CD1 a day with three known one-off costs shows all three in the day receipt with zero overflow from 320 to 1280', async ({
  page,
  a11y,
}) => {
  await typeCrowded(page, '15')
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await expect(receipt(page)).toContainText('Phone')
  await expect(receipt(page)).toContainText('Bus')
  await expect(receipt(page)).toContainText('Contact')
  await expect(receipt(page)).toContainText('$240 left')
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
  }
  await a11y.check('picture/filled')
})

test('CD2 a day with an unknown one-off cost shows Unknown and partial end balance', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '300', null)
  await addCost(page, counter, { label: 'Phone', amount: '25', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Bus', amount: 'unknown', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Contact', amount: '15', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await submitEnter(page)
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await expect(receipt(page)).toContainText('Bus')
  await expect(receipt(page)).toContainText('Unknown')
  await expect(receipt(page)).toContainText('Up to $260 left')
  await a11y.check('picture/partial')
})

test('CD3 a day with two one-off costs shows both in the day receipt at 390 and 1280', async ({ page, a11y }) => {
  await typeCrowded(page, '')
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await expect(receipt(page)).toContainText('Phone')
  await expect(receipt(page)).toContainText('Bus')
  await expect(receipt(page)).toContainText('$255 left')
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
  }
  await a11y.check('picture/filled')
})

// ------------------------------------------------------------------------------------------------------ guided start pay run

async function typeNp1(page: Page, how: string | null): Promise<void> {
  await openGuided(page)
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Release card')
  await typeAmount(page, 'Money on my release card', '40')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Not available', exact: true })
    .check()
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '80')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '8', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    often: 'Just once',
    expected: 'Day 13, Sun Dec 13',
    amount: '100',
    ...(how === null ? {} : { how }),
  })
  await expect(moneyBox(page, 'Pay from a job')).toHaveCount(0)
  await next(page)
  await press(page, 'See my money picture')
  await expectPicture(page)
  await expect(tag(page)).toHaveCount(0)
}

test('NP1 guided start with Cash pay: Day 11 -$8 short, With pay lifts Day 13 to $76 left and Day 14 to $68 left', async ({
  page,
  a11y,
}) => {
  test.slow()
  await typeNp1(page, 'Cash')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$80')
  await expect(ticket(page)).toContainText('Dec 11')
  await expect(ticket(page)).toContainText('$8 short')
  await openDailyPlan(page, 'list')
  await expect(listDayButtons(page).filter({ hasText: 'Fri Dec 11' })).toContainText('$8 short')
  await expect(listDayButtons(page).filter({ hasText: 'Sat Dec 12' })).toContainText('$16 short')
  await page
    .locator('#full-daily-plan')
    .getByRole('button', { name: /With pay/ })
    .click()
  await listDayButtons(page).filter({ hasText: 'Sun Dec 13' }).click()
  await expect(receipt(page)).toContainText('+$100')
  await expect(receipt(page)).toContainText('$76 left')
  await expect(listDayButtons(page).filter({ hasText: 'Mon Dec 14' })).toContainText('$68 left')
  await a11y.check('picture/partial')
})

test('CP3b same guided run with method unknown: Day 11 to 14 stay -$8 to -$32 and pay says why it stays out', async ({
  page,
  a11y,
}) => {
  test.slow()
  await typeNp1(page, null)
  await expect(page.getByRole('region', { name: 'Coming up', exact: true })).toContainText(
    'Stays out until you choose cash or a counted bank account.',
  )
  await openDailyPlan(page, 'list')
  await expect(page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })).toBeDisabled()
  for (const [label, figure] of [
    ['Fri Dec 11', '$8 short'],
    ['Sat Dec 12', '$16 short'],
    ['Sun Dec 13', '$24 short'],
    ['Mon Dec 14', '$32 short'],
  ] as const) {
    await expect(listDayButtons(page).filter({ hasText: label })).toContainText(figure)
  }
  await a11y.check('picture/partial')
})

test('CP19 Remove expected pay in Enter returns Alma Day 14 from $88 left (With pay) to $62 short only', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EX3 checks the picture')
  test.slow()
  await load(page, 'Alma')
  await openDailyPlan(page, 'list')
  await page
    .locator('#full-daily-plan')
    .getByRole('button', { name: /With pay/ })
    .click()
  await expect(listDayButtons(page).filter({ hasText: 'Mon Dec 14' })).toContainText('$88 left')
  await editFromPicture(page)
  await press(page, 'Remove expected pay')
  await submitEnter(page)
  await openDailyPlan(page, 'list')
  await expect(page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })).toBeDisabled()
  await expect(listDayButtons(page).filter({ hasText: 'Mon Dec 14' })).toContainText('$62 short')
})
