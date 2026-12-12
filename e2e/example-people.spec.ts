// e2e/example-people.spec.ts
// Browser suite example-people: rows EX1 to EX10, CD1 to CD3 and NP1 of ticket 63. The six made-up people the Examples screen
// adds to Dana and Renee, the calendar day that lists more costs than fit (one count line), and the run with no example person
// that the owner's video types into the guided start. The clock is fixed at 2026-12-01 09:00, so Day 1 is Tue Dec 1.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { DAY_1, addCost, press, typeBalances, typePay } from './support/typed-dana.ts'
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

const NOTES: Record<Exclude<Person, 'John' | 'Renee'>, string> = {
  Dana: 'Fictional example. Made-up $4,000 release card balance and made-up $8.99 monthly card fee. This is not a fee schedule. Real fees depend on the actual card agreement.',
  Alma: 'Fictional example. The made-up job pay is expected, and the figures from its day count it. The green circle marks the day it brings the money back to $0 or above. Real pay can come late, or be a different amount, or not come.',
  Tomas: 'Fictional example. Several made-up costs fall on the same day, so that day lists each one.',
  Wendell:
    'Fictional example. Only the checking account is counted. The made-up savings stay out of every figure. The made-up pay by direct deposit is expected, and the figures from each pay day count it, because the checking account is counted. Real deposits can arrive on another day.',
  Noor: 'Fictional example. The plan is 45 days, so monthly costs show by month and a cost due after the plan end is listed as owed later. Rent and the phone bill come again every month, past the plan end.',
  Lena: 'Fictional example. A made-up $90 cash withdrawal with a $2 fee comes after the money was counted, so only the fee is lost. Cash can run short before the total does. This is not a fee schedule. Real fees depend on the actual card agreement.',
  Gus: 'Fictional example. Some answers are missing, so the figures say what they leave out. Entering the missing amounts fills them in.',
}

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const tag = (page: Page) => page.locator('[data-fictional-tag]')
const lead = (page: Page) => page.locator('[data-lead]')
const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const key = (page: Page) => page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')
const dayPanel = (page: Page) => page.locator('[data-day-panel]')
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const dock = (page: Page) => page.locator('[data-wren="dock"]')
const endLabel = (who: Person): string =>
  who === 'Noor' || who === 'Dana'
    ? 'Money left at the end of Day 45, Thu Jan 14'
    : 'Money left at the end of Day 14, Mon Dec 14'

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openExamples(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
}

async function load(page: Page, who: Person): Promise<void> {
  await openExamples(page)
  await press(page, `Load ${who}'s example`)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Every part of a calendar box that must stay inside it, read in the browser against the box's inside edge (its border is
 *  not room): the date, the figure, the word short, the Pay chip, the words With pay and the count line's total. The pencil ring spills past the
 *  box by design and is not read. */
async function boxProblems(page: Page, label: string): Promise<string[]> {
  return day(page, label).evaluate((button) => {
    const cell = button.closest('td')
    const inner = button.querySelector('[data-cell-inner]')
    if (cell === null || inner === null) return ['no box']
    const box = cell.getBoundingClientRect()
    const edge = getComputedStyle(cell)
    const left = box.left + Number.parseFloat(edge.borderLeftWidth)
    const right = box.right - Number.parseFloat(edge.borderRightWidth)
    const top = box.top + Number.parseFloat(edge.borderTopWidth)
    const bottom = box.bottom - Number.parseFloat(edge.borderBottomWidth)
    const problems: string[] = []
    for (const part of inner.querySelectorAll<HTMLElement>('[data-fit], [data-with-pay]')) {
      const rect = part.getBoundingClientRect()
      if (rect.width === 0) continue
      const name = (part.textContent ?? '').trim()
      if (rect.left < left - 0.5 || rect.right > right + 0.5) problems.push(`'${name}' sticks out sideways`)
      if (rect.bottom > bottom + 0.5 || rect.top < top - 0.5)
        problems.push(
          `'${name}' sticks out above or below by ${Math.max(rect.bottom - bottom, top - rect.top).toFixed(1)}px`,
        )
    }
    const middle = inner.querySelector('[data-cell-middle]')
    if (middle !== null && middle.getBoundingClientRect().bottom > bottom + 0.5)
      problems.push('the money figure is below the box')
    return problems
  })
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

// ------------------------------------------------------------------------------------------------------ the Examples screen

test('EX1 the Examples screen: eight buttons in order, each with its line, and the dock covers none at rest', async ({
  page,
  a11y,
}) => {
  await openExamples(page)
  const buttons = page.getByRole('button', { name: /^Load .+'s example$/ })
  await expect(buttons).toHaveText(PEOPLE.map((who) => `Load ${who}'s example`))
  for (const who of PEOPLE) await expect(page.getByText(LINES[who], { exact: true })).toBeVisible()
  // Each button names its line: the line is its description.
  for (const who of PEOPLE)
    await expect(page.getByRole('button', { name: `Load ${who}'s example`, exact: true })).toHaveAccessibleDescription(
      LINES[who],
    )
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    // Below 40em the dock is not drawn and Ask Wren is a button in the top bar; from 40em the dock is (ticket 61, stage 3a, D3).
    if (width <= 640) {
      await expect(dock(page)).toBeHidden()
      await expect(page.locator('[data-wren="bar"]')).toBeVisible()
    } else await expect(dock(page)).toBeVisible()
    const result = await page.evaluate(() => {
      const near = document.querySelector('[data-wren="dock"]')?.getBoundingClientRect()
      const covered: string[] = []
      const atRest: string[] = []
      if (near === undefined) return { covered: ['no dock'], atRest }
      scrollTo(0, 0)
      for (const control of document.querySelectorAll<HTMLElement>('main button')) {
        const rect = control.getBoundingClientRect()
        const inWindow = rect.top < innerHeight && rect.bottom > 0
        const overlaps =
          rect.left < near.right && rect.right > near.left && rect.top < near.bottom && rect.bottom > near.top
        if (inWindow && overlaps) atRest.push((control.textContent ?? '').trim())
      }
      // Each is reached the way a person reaches it: scrolled to, and the element at its centre must be the button.
      for (const control of document.querySelectorAll<HTMLElement>('main button')) {
        control.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        const rect = control.getBoundingClientRect()
        const top = document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)[0]
        if (top === undefined || !(top === control || control.contains(top)))
          covered.push((control.textContent ?? '').trim())
      }
      return { covered, atRest }
    })
    expect(result.atRest, `${width} by ${height} at rest`).toEqual([])
    expect(result.covered, `${width} by ${height} scrolled to`).toEqual([])
    expect(await sideways(page), `${width} wide`).toBeLessThanOrEqual(0)
  }
  await a11y.check('examples/empty')
})

test('EX1 walking the eight buttons by Tab leaves none under the dock', async ({ page, a11y }) => {
  a11y.notApplicable('EX1 above checks the screen')
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize({ width, height })
    await openExamples(page)
    for (const who of PEOPLE) {
      await page.getByRole('button', { name: `Load ${who}'s example`, exact: true }).focus()
      await page.waitForTimeout(60)
      const under = await page.evaluate(() => {
        const active = document.activeElement
        const near = document.querySelector('[data-wren="dock"]')?.getBoundingClientRect()
        if (active === null || near === undefined) return true
        const at = active.getBoundingClientRect()
        return at.left < near.right && at.right > near.left && at.top < near.bottom && at.bottom > near.top
      })
      expect(under, `${who} at ${width}`).toBe(false)
    }
  }
})

// ------------------------------------------------------------------------------------------------------ each person

type Headline = { poster: string; sub: string; usable: string; end: string }
const HEADLINES: Record<Exclude<Person, 'John' | 'Renee'>, Headline> = {
  Dana: { poster: 'Fri Jan 1', sub: 'Day 32, −$1,061.98 short', usable: '$4,000', end: '−$1,282.98 short' },
  Alma: { poster: 'Mon Dec 7', sub: 'Day 7, −$6 short', usable: '$80', end: '$88' },
  Tomas: { poster: 'Sat Dec 12', sub: 'Day 12, −$4 short', usable: '$180', end: '−$16 short' },
  Wendell: { poster: 'Thu Dec 10', sub: 'Day 10, −$10 short', usable: '$200', end: '$62' },
  Noor: { poster: 'No short day in this plan for the costs listed.', sub: '', usable: '$650', end: '$20' },
  Lena: { poster: 'Sat Dec 12', sub: 'Day 12, −$1 short', usable: '$170', end: '−$25 short' },
  Gus: { poster: '', sub: '', usable: '$60', end: '−$10 short' },
}

for (const who of ['Dana', 'Alma', 'Tomas', 'Wendell', 'Noor', 'Lena', 'Gus'] as const) {
  test(`EX2 ${who}: the money picture opens, the tag names ${who}, the note shows and the headline figures are the hand-checked ones`, async ({
    page,
    a11y,
  }) => {
    await load(page, who)
    await expect(tag(page)).toHaveText(`FICTIONAL: ${who.toUpperCase()}`)
    await expect(page.getByText(NOTES[who], { exact: true })).toBeVisible()
    const want = HEADLINES[who]
    if (want.poster !== '') await expect(lead(page)).toContainText(want.poster)
    if (want.sub !== '') await expect(lead(page)).toContainText(want.sub)
    await expect(rowOf(page, 'Usable total')).toContainText(want.usable)
    await expect(rowOf(page, endLabel(who))).toContainText(want.end)
    await a11y.check('picture/fictional')
  })
}

const RING_NAME = /back at \$0 or above if the pay I expect comes$/

test('EX3 Alma: the pay is in the figures from Dec 10, the green circle and the bar, and $120 in that day panel', async ({
  page,
  a11y,
}) => {
  await load(page, 'Alma')
  const rings = page.locator('main').getByRole('button', { name: RING_NAME })
  await expect(rings).toHaveCount(1)
  await expect(rings).toHaveAccessibleName(/^Day 10, Thu Dec 10, money left \$120, pay expected, counted \+\$150, /)
  await expect(key(page)).toContainText([
    'Pay expected, counted',
    'Back at $0 or above if the pay I expect comes',
    'Green bar: figure counts the expected pay',
  ])
  await expect(page.locator('main')).toContainText(
    'These figures count the pay I expect, from Thu Dec 10. Without that pay, Day 14, Mon Dec 14 reads −$62 short.',
  )
  await expect(page.locator('main')).toContainText(
    'The green bar under a day means its figure counts the expected pay ($150 on Thu Dec 10), from Thu Dec 10.',
  )
  // The bar is under Dec 10 to 14, and the words With pay are under Dec 11 to 14 on a wide cell.
  for (const label of [
    'Day 10, Thu Dec 10',
    'Day 11, Fri Dec 11',
    'Day 12, Sat Dec 12',
    'Day 13, Sun Dec 13',
    'Day 14, Mon Dec 14',
  ])
    await expect(day(page, label).locator('xpath=ancestor::td[1]'), label).toHaveClass(/paidBar/)
  await expect(day(page, 'Day 9, Wed Dec 9').locator('xpath=ancestor::td[1]')).not.toHaveClass(/paidBar/)
  await expect(page.locator('[data-with-pay]')).toHaveCount(4)
  await day(page, 'Day 10, Thu Dec 10').click()
  await expect(dayPanel(page)).toContainText('Pay counted')
  await expect(dayPanel(page)).toContainText('+$150')
  await expect(dayPanel(page)).toContainText('$120')
  await expect(dayPanel(page)).toContainText('Back at $0 or above on this day if the pay I expect comes.')
  // Ticket 61, stage 3b (U3 A): the panel's own words, and the button beside them.
  await expect(dayPanel(page)).toContainText('If it does not come, remove it or change its day.')
  await expect(dayPanel(page).getByRole('button', { name: 'Change or remove expected pay' })).toBeVisible()
  await expect(dayPanel(page)).toContainText('Pay expected, counted.')
  // The first short day keeps its mark, and the usable total is received money only.
  await expect(day(page, 'Day 7, Mon Dec 7')).toHaveAccessibleName(/first short day$/)
  await expect(rowOf(page, 'Usable total')).toContainText('$80')
  await a11y.check('picture/fictional')
})

test('EX4 Wendell: the first deposit is Dec 11, short on Dec 10 and the green circle on Dec 11, savings not counted, usable $200', async ({
  page,
  a11y,
}) => {
  await load(page, 'Wendell')
  const rings = page.locator('main').getByRole('button', { name: RING_NAME })
  await expect(rings).toHaveCount(1)
  await expect(rings).toHaveAccessibleName(/^Day 11, Fri Dec 11, /)
  await day(page, 'Day 11, Fri Dec 11').click()
  await expect(dayPanel(page)).toContainText('+$120')
  await expect(dayPanel(page)).toContainText('$98')
  await expect(rowOf(page, 'Usable total')).toContainText('$200')
  const assets = page.getByRole('region', { name: 'Assets' }).or(page.locator('main'))
  await expect(assets.first()).toContainText(/Savings.*\$300.*not counted/is)
  await expect(day(page, 'Day 10, Thu Dec 10')).toHaveAccessibleName(/first short day$/)
  // Dec 11 is a pay day with the circle and the bar: its Pay chip stays inside the box at every width.
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 700, height: 900 },
    { width: 1100, height: 900 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    expect(await boxProblems(page, 'Day 11, Fri Dec 11'), `Dec 11 at ${width}`).toEqual([])
    expect(await boxProblems(page, 'Day 12, Sat Dec 12'), `Dec 12 at ${width}`).toEqual([])
  }
  await a11y.check('picture/fictional')
})

test('EX5 Tomas: Dec 5 lists "3 costs −$60" with its figure $90 inside the box at 320, 390 and 1280; Dec 9 lists two at 1280 and a count at 390', async ({
  page,
  a11y,
}) => {
  await load(page, 'Tomas')
  const dec5 = day(page, 'Day 5, Sat Dec 5')
  const dec9 = day(page, 'Day 9, Wed Dec 9')
  const count = (button: ReturnType<typeof day>) => button.locator('[data-count-line]:visible')
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    // Dec 5: three costs, so the count line and no name at any width.
    await expect(count(dec5), `${width}`).toHaveText('3 costs −$60')
    await expect(dec5.locator('[data-cell-inner]').getByText(/Phone|Bus|Calling card/)).toHaveCount(0)
    await expect(dec5.locator('[data-cell-middle]'), `${width}`).toContainText('$90')
    expect(await boxProblems(page, 'Day 5, Sat Dec 5'), `Dec 5 at ${width}`).toEqual([])
    // Dec 9: two costs. Both names on a wide cell, the count line on a phone.
    if (width >= 1280) {
      await expect(count(dec9)).toHaveCount(0)
      await expect(dec9.locator('[data-cell-inner]').getByText('Essentials')).toBeVisible()
      await expect(dec9.locator('[data-cell-inner]').getByText('Family contribution')).toBeVisible()
    } else {
      await expect(count(dec9), `${width}`).toHaveText('2 costs −$52')
      await expect(dec9.locator('[data-cell-inner]').getByText('Essentials')).toBeHidden()
    }
    await expect(dec9.locator('[data-cell-middle]'), `${width}`).toContainText('$14')
    expect(await boxProblems(page, 'Day 9, Wed Dec 9'), `Dec 9 at ${width}`).toEqual([])
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
  }
  // The day's button still says every cost, and the day panel lists all three by name.
  await expect(dec5).toHaveAccessibleName(/one-off cost: Phone −\$25; Bus −\$20; Calling card −\$15$/)
  await dec5.click()
  await expect(dayPanel(page)).toContainText('Phone −$25')
  await expect(dayPanel(page)).toContainText('Bus −$20')
  await expect(dayPanel(page)).toContainText('Calling card −$15')
  await expect(dayPanel(page)).toContainText('$156')
  await expect(dayPanel(page)).toContainText('$90')
  await a11y.check('picture/fictional')
})

test('EX6 Noor: no short day in the plan, the end figure $20, and rent and phone owed later', async ({
  page,
  a11y,
}) => {
  await load(page, 'Noor')
  await expect(lead(page)).toContainText('No short day in this plan for the costs listed.')
  await expect(rowOf(page, 'Money left at the end of Day 45, Thu Jan 14')).toContainText('$20')
  const owed = page
    .getByRole('region', { name: 'Owed later' })
    .or(page.getByRole('heading', { name: 'Owed later' }).locator('..'))
  await expect(owed.first()).toContainText('Phone: $30 on Wed Feb 10, 2027. Owed later, and not in the end figure.')
  await expect(owed.first()).toContainText(
    'Rent or housing: $300 on Wed Jan 20, 2027. Owed later, and not in the end figure.',
  )
  await expect(page.getByText('First short day after the plan: Mon Jan 18, 2027')).toBeVisible()
  await a11y.check('picture/fictional')
})

test('EX7 Lena: cash runs short on Dec 11, the total on Dec 12, and Dec 2 carries the $2 fee', async ({
  page,
  a11y,
}) => {
  await load(page, 'Lena')
  await expect(page.getByText('Cash runs short first: Day 11, Fri Dec 11', { exact: true })).toBeVisible()
  await expect(lead(page)).toContainText('Sat Dec 12')
  await day(page, 'Day 2, Wed Dec 2').click()
  await expect(dayPanel(page)).toContainText(`Withdrawal fee ${MINUS}$2`)
  await expect(dayPanel(page)).toContainText(`${MINUS}$14`)
  await a11y.check('picture/fictional')
})

test('EX8 Gus: the figures say what they leave out, and the food help hint and its rent line show', async ({
  page,
  a11y,
}) => {
  await load(page, 'Gus')
  const main = page.locator('main')
  await expect(main).toContainText('† does not include: card money, access not confirmed')
  await expect(main).toContainText(
    'does not include: card money, access not confirmed; Phone, amount not known; Calling card, no date',
  )
  const help = page.getByRole('region', { name: 'Food help you can ask for', exact: true })
  await expect(help.getByText('Help within 3 days', { exact: true })).toBeVisible()
  await expect(
    help.getByText(
      "You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now.",
      { exact: true },
    ),
  ).toBeVisible()
  await expect(help.getByText(/^Your rent of \$350 is more than the \$100 you have/)).toBeVisible()
  await expect(
    page.getByText('Rent or housing: $350 on Mon Dec 28, 2026. Owed later, and not in the end figure.'),
  ).toBeVisible()
  await expect(page.getByText('Calling card: $15. No date yet, so it is in no figure.')).toBeVisible()
  await a11y.check('picture/fictional')
})

// ------------------------------------------------------------------------------------------------------ the resume code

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

test('EX9 each person: the code on the picture reads back through Continue as the same figures, with the example note (R61)', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('the resume-code suite checks the screens; this row reads the words and the rebuilt figures')
  test.slow()
  for (const who of PEOPLE) {
    await load(page, who)
    const code = (await page.locator('[data-code-words]').allInnerTexts()).join(' ')
    // The card writes each line's label and then its words; the words are the lower-case ones.
    const words = code.split(/\s+/).filter((word) => /^[a-z]+$/.test(word))
    expect(words.length, who).toBeGreaterThanOrEqual(12)
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await press(page, 'Continue my work')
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

// ------------------------------------------------------------------------------------------------------ the crowded day

async function typeCrowded(page: Page, third: string, second = '20'): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '300', null)
  await addCost(page, counter, { label: 'Phone', amount: '25', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Bus', amount: second, day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  if (third !== '')
    await addCost(page, counter, { label: 'Contact', amount: third, day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('CD1 a day with three one-off costs, all known: the count line with the total, no name, nothing overflows at 320, 390 or 1280', async ({
  page,
  a11y,
}) => {
  await typeCrowded(page, '15')
  const dec5 = day(page, 'Day 5, Sat Dec 5')
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    await expect(dec5.locator('[data-count-line]:visible'), `${width}`).toHaveText('3 costs −$60')
    await expect(dec5.locator('[data-cell-inner]').getByText(/Phone|Bus|Contact/)).toHaveCount(0)
    expect(await boxProblems(page, 'Day 5, Sat Dec 5'), `${width}`).toEqual([])
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
  }
  // At 200 percent text the calendar gives way to the list, and nothing runs sideways.
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await expect(page.getByText('Showing as a list because the calendar does not fit at this text size.')).toBeVisible()
  expect(await sideways(page)).toBeLessThanOrEqual(0)
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  await a11y.check('picture/filled')
})

test('CD2 a day with three one-off costs, one with an amount not known: "3 costs" with no total', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '300', null)
  await addCost(page, counter, { label: 'Phone', amount: '25', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Bus', amount: 'unknown', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Contact', amount: '15', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const dec5 = day(page, 'Day 5, Sat Dec 5')
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    await expect(dec5.locator('[data-count-line]:visible'), `${width}`).toHaveText('3 costs')
    await expect(dec5.locator('[data-count-line]:visible'), `${width}`).not.toContainText('$')
    expect(await boxProblems(page, 'Day 5, Sat Dec 5'), `${width}`).toEqual([])
  }
  await a11y.check('picture/partial')
})

test('CD3 a day with two one-off costs: the count line at 390 and both names at 1280', async ({ page, a11y }) => {
  await typeCrowded(page, '')
  const dec5 = day(page, 'Day 5, Sat Dec 5')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(dec5.locator('[data-count-line]:visible')).toHaveText('2 costs −$45')
  expect(await boxProblems(page, 'Day 5, Sat Dec 5')).toEqual([])
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(dec5.locator('[data-count-line]:visible')).toHaveCount(0)
  await expect(dec5.getByText(/^Phone/)).toBeVisible()
  await expect(dec5.getByText(/^Bus/)).toBeVisible()
  expect(await boxProblems(page, 'Day 5, Sat Dec 5')).toEqual([])
  await a11y.check('picture/filled')
})

type Mood = 'plain' | 'first' | 'later'

/** A day with one, two or three costs on Day 5, in each mood: `plain` (money to spare), `first` (the first short day) and `later`
 *  (short, after an earlier short day on Day 3), with or without a pay expected on that day. */
async function typeCostsOnDay5(page: Page, costs: number, mood: Mood, pay: boolean): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, mood === 'plain' ? '300' : '40', null)
  if (mood === 'later')
    await addCost(page, counter, { label: 'Rent', amount: '50', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
  await addCost(page, counter, {
    label: 'Phone',
    amount: costs === 1 ? '45' : '25',
    day: 'Day 5, Sat Dec 5',
    permitted: 'Cash only',
  })
  if (costs >= 2)
    await addCost(page, counter, { label: 'Bus', amount: '20', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  if (costs === 3)
    await addCost(page, counter, { label: 'Contact', amount: '15', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  if (pay) await typePay(page, counter, '2026-12-05')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const ALL_WIDTHS = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 700, height: 900 },
  { width: 1024, height: 900 },
  { width: 1100, height: 900 },
  { width: 1280, height: 900 },
]

// A day with two lines of names or a count line that wraps, a short word, a double border and a Pay chip all want room: the
// figure and every part of the box stay inside it from a phone to a wide screen, not only at the three widths of CD1 to CD3.
for (const [costs, mood, pay] of [
  [1, 'plain', false],
  [2, 'plain', false],
  [3, 'plain', false],
  [1, 'first', false],
  [2, 'first', false],
  [3, 'first', false],
  [1, 'later', false],
  [2, 'later', false],
  [3, 'later', false],
  [1, 'plain', true],
  [2, 'plain', true],
  [3, 'plain', true],
  [1, 'first', true],
  [2, 'first', true],
  [3, 'first', true],
  [1, 'later', true],
  [2, 'later', true],
  [3, 'later', true],
] as const) {
  test(`CD4 ${costs} costs on Day 5, ${mood}${pay ? ', pay expected' : ''}: everything stays inside the box from 320 to 1280`, async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CD1 to CD3 check the same calendar; this row reads the size of each box')
    await typeCostsOnDay5(page, costs, mood, pay)
    const dec5 = day(page, 'Day 5, Sat Dec 5')
    if (mood === 'first') await expect(dec5).toHaveAccessibleName(/first short day/)
    if (mood === 'later')
      await expect(dec5).toHaveAccessibleName(/money left [^,]+ short, (pay expected, not counted, )?one-off cost/)
    const found: Record<number, string[]> = {}
    for (const { width, height } of ALL_WIDTHS) {
      await page.setViewportSize({ width, height })
      found[width] = await boxProblems(page, 'Day 5, Sat Dec 5')
      expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
    }
    expect(found).toEqual(Object.fromEntries(ALL_WIDTHS.map(({ width }) => [width, []])))
  })
}

// The last plan day has a bar of Ink along its foot on a wide screen: what the day holds must end above the bar, not only
// inside the card, and the same day is as tall as it needs to be whatever it holds.
for (const costs of [1, 2, 3] as const) {
  test(`CD5 ${costs} costs on Day 14, a short day: the figure and the word short end above the Plan ends bar at 1024 and 1280`, async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CD1 to CD3 check the same calendar; this row reads the size of each box')
    await openStart(page)
    await openEnter(page)
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    const counter = entryCounter()
    await typeBalances(page, counter, '40', null)
    await addCost(page, counter, { label: 'Rent', amount: '50', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
    const names = ['Phone', 'Bus', 'Contact']
    for (let index = 0; index < costs; index += 1)
      await addCost(page, counter, {
        label: names[index]!,
        amount: '5',
        day: 'Day 14, Mon Dec 14',
        permitted: 'Cash only',
      })
    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    for (const { width, height } of [
      { width: 1024, height: 900 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize({ width, height })
      expect(await boxProblems(page, 'Day 14, Mon Dec 14'), `${width}`).toEqual([])
      const crossings = await day(page, 'Day 14, Mon Dec 14').evaluate((button) => {
        const bar = button.querySelector('[class*="endBar"]')
        if (bar === null) return ['no bar']
        const top = bar.getBoundingClientRect().top
        const found: string[] = []
        for (const part of button.querySelectorAll<HTMLElement>('[data-fit], [data-cell-middle]')) {
          const rect = part.getBoundingClientRect()
          if (rect.width > 0 && rect.bottom > top + 0.5)
            found.push(`'${(part.textContent ?? '').trim()}' reaches ${(rect.bottom - top).toFixed(1)}px into the bar`)
        }
        return found
      })
      expect(crossings, `${width}`).toEqual([])
    }
  })
}

// A Pay chip on the last plan day sits under the figure, so with no cost on the day it still needs to end above the bar.
for (const short of [false, true] as const) {
  test(`CD6 pay expected on Day 14 with no cost there${short ? ', a short day' : ''}: the chip ends above the Plan ends bar at 1024 and 1280`, async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CD1 to CD3 check the same calendar; this row reads the size of each box')
    await openStart(page)
    await openEnter(page)
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    const counter = entryCounter()
    await typeBalances(page, counter, short ? '40' : '300', null)
    // The calendar draws once a cost is listed; the cash decides whether the last day is short.
    await addCost(page, counter, { label: 'Rent', amount: '50', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
    await typePay(page, counter, '2026-12-14')
    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(/pay expected, not counted/)
    for (const { width, height } of [
      { width: 1024, height: 900 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize({ width, height })
      expect(await boxProblems(page, 'Day 14, Mon Dec 14'), `${width}`).toEqual([])
      const crossings = await day(page, 'Day 14, Mon Dec 14').evaluate((button) => {
        const bar = button.querySelector('[class*="endBar"]')
        if (bar === null) return ['no bar']
        const top = bar.getBoundingClientRect().top
        const found: string[] = []
        for (const part of button.querySelectorAll<HTMLElement>('[data-fit], [data-cell-middle]')) {
          const rect = part.getBoundingClientRect()
          if (rect.width > 0 && rect.bottom > top + 0.5)
            found.push(`'${(part.textContent ?? '').trim()}' reaches ${(rect.bottom - top).toFixed(1)}px into the bar`)
        }
        return found
      })
      expect(crossings, `${width}`).toEqual([])
    }
  })
}

// ------------------------------------------------------------------------------------------------------ the run with no person

/** The video's run, typed into the guided start with no example person. `how` is the answer to How it will be paid. */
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
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(tag(page)).toHaveCount(0)
}

test('NP1 the video run typed into the guided start with How it will be paid: Cash: first short day Day 11 (−$8), Day 13 $76 with the green circle and the bar, Day 14 $68', async ({
  page,
  a11y,
}) => {
  test.slow()
  await typeNp1(page, 'Cash')
  await expect(lead(page)).toContainText('Day 11, −$8 short')
  await expect(rowOf(page, 'Usable total')).toContainText('$80')
  await expect(rowOf(page, 'Money left at the end of Day 14, Mon Dec 14')).toContainText('$68')
  await expect(day(page, 'Day 11, Fri Dec 11')).toHaveAccessibleName(/money left −\$8 short/)
  await expect(day(page, 'Day 12, Sat Dec 12')).toHaveAccessibleName(/money left −\$16 short/)
  const rings = page.locator('main').getByRole('button', { name: RING_NAME })
  await expect(rings).toHaveCount(1)
  await expect(rings).toHaveAccessibleName(/^Day 13, Sun Dec 13, money left \$76, pay expected, counted \+\$100, /)
  await expect(day(page, 'Day 13, Sun Dec 13').locator('xpath=ancestor::td[1]')).toHaveClass(/paidBar/)
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(/money left \$68, counts expected pay, plan ends$/)
  await expect(page.locator('main')).toContainText('In the figures: counted from the day it is paid')
  await day(page, 'Day 13, Sun Dec 13').click()
  await expect(dayPanel(page)).toContainText('+$100')
  await expect(dayPanel(page)).toContainText('$76')
  await a11y.check('picture/partial')
})

test('CP3b the same run left at I do not know: Day 11 to 14 are −$8, −$16, −$24, −$32, no circle, the pay is not counted and says why', async ({
  page,
  a11y,
}) => {
  test.slow()
  await typeNp1(page, null)
  await expect(lead(page)).toContainText('Day 11, −$8 short')
  for (const [label, figure] of [
    ['Day 11, Fri Dec 11', '−$8'],
    ['Day 12, Sat Dec 12', '−$16'],
    ['Day 13, Sun Dec 13', '−$24'],
    ['Day 14, Mon Dec 14', '−$32'],
  ] as const)
    await expect(day(page, label)).toHaveAccessibleName(new RegExp(`money left ${figure.replace('$', '\\$')} short`))
  await expect(page.locator('main').getByRole('button', { name: RING_NAME })).toHaveCount(0)
  await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(/pay expected, not counted$/)
  await expect(page.locator('[data-with-pay]')).toHaveCount(0)
  await expect(page.locator('main')).toContainText('In the figures: not counted, how it will be paid is not known')
  await a11y.check('picture/partial')
})

// ------------------------------------------------------------------------------------------------------ counted pay (ticket 64)

test('CP17 Alma at 320, 390 and 1280: the chip fits its cell, the bar shows, With pay hides on a phone, and the last day keeps the bar and the Plan ends band apart', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EX3 checks the picture')
  await load(page, 'Alma')
  const dates = [
    'Day 10, Thu Dec 10',
    'Day 11, Fri Dec 11',
    'Day 12, Sat Dec 12',
    'Day 13, Sun Dec 13',
    'Day 14, Mon Dec 14',
  ]
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize({ width, height })
    for (const label of dates) expect(await boxProblems(page, label), `${label} at ${width}`).toEqual([])
    const bars = await page.locator('td[class*="paidBar"]').evaluateAll((cells) =>
      cells.map((cell) => {
        const after = getComputedStyle(cell, '::after')
        return { content: after.content, height: after.height, background: after.backgroundColor }
      }),
    )
    expect(bars, `${width} bars`).toHaveLength(5)
    for (const bar of bars) expect(bar).toEqual({ content: '""', height: '6px', background: 'rgb(31, 107, 74)' })
    const withPay = page.locator('[data-with-pay]')
    if (width === 1280) await expect(withPay.first()).toBeVisible()
    else for (const one of await withPay.all()) await expect(one).toBeHidden()
    expect(await sideways(page), `${width} wide`).toBeLessThanOrEqual(0)
  }
  // At 1280 the plan's last day holds the chip-free figure, the bar above the Plan ends band, and no part reaches into the band.
  const crossings = await day(page, 'Day 14, Mon Dec 14').evaluate((button) => {
    const band = button.querySelector('[class*="endBar"]')
    if (band === null) return ['no band']
    const top = band.getBoundingClientRect().top
    const found: string[] = []
    for (const part of button.querySelectorAll<HTMLElement>('[data-fit], [data-cell-middle]')) {
      const rect = part.getBoundingClientRect()
      if (rect.width > 0 && rect.bottom > top + 0.5)
        found.push(`'${(part.textContent ?? '').trim()}' reaches into the band`)
    }
    return found
  })
  expect(crossings).toEqual([])
})

test('CP19 Remove expected pay in Enter returns every figure to the figures without it', async ({ page, a11y }) => {
  a11y.notApplicable('EX3 checks the picture')
  test.slow()
  await load(page, 'Alma')
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(/money left \$88/)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const fold = page.locator('details').filter({ hasText: 'Also add' })
  if ((await fold.first().getAttribute('open')) === null) await fold.first().locator('summary').click()
  await press(page, 'Remove expected pay')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(new RegExp(`money left ${MINUS}\\$62 short`))
  await expect(page.locator('[data-with-pay]')).toHaveCount(0)
  await expect(page.locator('[data-headline-pay-note]')).toHaveCount(0)
  await expect(page.locator('main').getByRole('button', { name: /back at \$0 or above/ })).toHaveCount(0)
})
