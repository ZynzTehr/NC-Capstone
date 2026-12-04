// e2e/guided-start.spec.ts
// Browser suite guided-start: rows GB1 to GB18 of ticket 43, the guided start before the money picture and the
// back-on-track ring. The clock is 2026-12-01 noon. Every row runs under the privacy guard.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  DAY_1,
  answerDanaLike,
  back,
  box,
  fillCost,
  fillIncome,
  group,
  heading,
  next,
  openGuided,
  progress,
  setClock,
  stepHeading,
  toStep,
  typeAmount,
} from './support/typed-guided.ts'
import { DANA_COSTS, addCost, amountIn, press } from './support/typed-dana.ts'
import { pressTab } from './support/keyboard.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const HEX16 = /^[0-9a-f]{16}$/
const NOTE = [
  "A release card can charge fees. Which fees, and how much, depends on the card's own terms.",
  'Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.',
  'If you know of a fee, you can add it as a cost.',
]
const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const ringOf = (page: Page, label: string) =>
  page
    .getByRole('button', { name: new RegExp(`^${label}`) })
    .locator('xpath=ancestor::td[1]')
    .evaluate((cell) => {
      const date = cell.querySelector('[data-cell-date]')
      if (date === null) throw new Error('the cell has no date')
      const style = getComputedStyle(date)
      return {
        width: style.borderTopWidth,
        style: style.borderTopStyle,
        colour: style.borderTopColor,
        round: Number.parseFloat(style.borderTopLeftRadius) >= date.getBoundingClientRect().height / 2,
        after: getComputedStyle(cell, '::after').content,
      }
    })
const key = (page: Page) => page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')

test('GB1 Dana-like answers reach the money picture, and Enter then adds the rest of Dana', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start and GB17 the picture')
  await openGuided(page)
  await answerDanaLike(page)
  const lines = page.getByRole('listitem')
  await expect(lines.filter({ hasText: /^Cash: \$40$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Release card: \$140, access Available$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Plan: 14 days$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Food: \$6; Every day from Day 1, Tue Dec 1 through plan end;/ })).toHaveCount(
    1,
  )
  await expect(lines.filter({ hasText: /^Bus or transport: \$4; Every day from Day 1/ })).toHaveCount(1)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName('Day 14, Mon Dec 14, money left $40')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('$40')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('$140')
  await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
  const c = entryCounter()
  const contact = DANA_COSTS[2]
  const family = DANA_COSTS[3]
  if (contact === undefined || family === undefined)
    throw new Error('the Dana costs lack Contact or Family contribution')
  await addCost(page, c, contact)
  await addCost(page, c, family)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: DAY_1 })
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 7, Mon Dec 7')).toHaveAccessibleName('Day 7, Mon Dec 7, money left $33')
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(`Day 14, Mon Dec 14, money left ${MINUS}$37 short`)
  await expect(rowOf(page, 'First short day: Day 11, Fri Dec 11')).toContainText(`${MINUS}$7 short`)
})

test('GB2 Back and Next keep the answers', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await back(page)
  await expect(box(page, 'Cash')).toBeChecked()
  await expect(amountIn(page, 'Cash')).toHaveValue('40')
  await next(page)
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Income')).toBeFocused()
  for (const text of ['Step 4 of 6', 'Step 3 of 6', 'Step 2 of 6', 'Step 1 of 6']) {
    await back(page)
    await expect(progress(page)).toHaveText(text)
  }
  await expect(stepHeading(page, 'Taking stock')).toBeFocused()
  await back(page)
  await expect(heading(page, 'What do you need today?')).toBeVisible()
})

test('GB3 Skip to entering my money opens an empty Enter, and the browser Back returns to step 1', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start and B1 the entry screen')
  await openGuided(page)
  await press(page, 'Skip to entering my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  await page.goBack()
  await expect(heading(page, 'A few questions first')).toBeVisible()
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await expect(page.getByText('Looking at your money plainly is a good place to begin.')).toBeVisible()
})

test('GB4 I do not know answers are kept as unknown and never read as zero', async ({ page, a11y }) => {
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await group(page, 'Cash').getByRole('checkbox', { name: "I don't know" }).check()
  await box(page, 'Release card').check()
  await group(page, 'Money on my release card').getByRole('checkbox', { name: "I don't know" }).check()
  await next(page)
  await box(page, 'Food').check()
  await fillCost(page, 'Food', { unknown: true, when: 'One day', day: 'Day 2, Wed Dec 2', way: 'Cash only' })
  await next(page)
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await a11y.check('guided/partial')
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.locator('main')).not.toContainText('$0')
  await press(page, 'Change my money and costs')
  await expect(group(page, 'Cash').getByRole('checkbox', { name: "I don't know" })).toBeChecked()
  await expect(amountIn(page, 'Cash')).toBeDisabled()
  await expect(group(page, 'Money on my release card').getByRole('checkbox', { name: "I don't know" })).toBeChecked()
  await expect(amountIn(page, 'Money on my release card')).toBeDisabled()
  await expect(page.getByText(/^I don't know; One day: Day 2, Wed Dec 2;/)).toBeVisible()
})

test('GB5 the release card note, the fee group and an unchosen box that keeps what was typed', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await next(page)
  await box(page, 'Release card').check()
  for (const line of NOTE) await expect(page.getByText(line, { exact: true })).toBeVisible()
  await expect(page.locator('main a')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText(/\(\d{3}\)|\d{3}-\d{4}/)
  await press(page, 'Add a card fee')
  const fee = group(page, 'Release card fee')
  await expect(fee.getByRole('group', { name: 'Amount', exact: true })).toBeVisible()
  await expect(fee.getByRole('radiogroup', { name: 'When', exact: true })).toBeVisible()
  await expect(fee.getByRole('button', { name: 'Remove this fee', exact: true })).toBeVisible()
  await fillCost(page, 'Release card fee', { amount: '2', when: 'One day', day: 'Day 2, Wed Dec 2' })
  await box(page, 'Release card').uncheck()
  for (const line of NOTE) await expect(page.getByText(line, { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add a card fee', exact: true })).toHaveCount(0)
  await expect(group(page, 'Release card fee')).toHaveCount(0)
  await box(page, 'Release card').check()
  await expect(group(page, 'Release card fee')).toBeVisible()
  await expect(group(page, 'Release card fee').getByLabel('Amount in dollars')).toHaveValue('2')
  await a11y.check('guided/empty')
})

test('GB6 Child support is a court-ordered payment and no request is offered for it', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await next(page)
  await box(page, 'Child support').check()
  await expect(
    page.getByText(
      'Child support is listed as a court-ordered payment. This site does not prepare a request to move it.',
      { exact: true },
    ),
  ).toBeVisible()
  await fillCost(page, 'Child support', { amount: '50', when: 'One day', day: 'Day 5, Sat Dec 5', way: 'Cash only' })
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByRole('button', { name: /Prepare a request for Child support/ })).toHaveCount(0)
  await press(page, 'Change my money and costs')
  await expect(page.getByText(/^\$50; One day: Day 5, Sat Dec 5;.*Kind: Court-ordered payment$/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Child support', exact: true })).toBeVisible()
})

test('GB7 under the privacy guard, nothing typed leaves the page, in any step', async ({ page, guard, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  const origin = page.url()
  const lengthAtStart = await page.evaluate(() => history.length)
  expect(await entryState(page)).toEqual({ app: true, screen: 'guided', load: expect.stringMatching(HEX16) })
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '731.19')
  await box(page, 'Release card').check()
  await typeAmount(page, 'Money on my release card', '268.43')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Available', exact: true })
    .check()
  await guard.check()
  expect(page.url()).toBe(origin)
  await next(page)
  await next(page)
  await next(page)
  await box(page, 'Pay from a job').check()
  await fillIncome(page, 'Pay from a job', { amount: '412.77', how: 'Cash' })
  await guard.check()
  expect(page.url()).toBe(origin)
  expect(await page.evaluate(() => history.length)).toBe(lengthAtStart)
  expect(await entryState(page)).toEqual({ app: true, screen: 'guided', load: expect.stringMatching(HEX16) })
  await next(page)
  await expect(progress(page)).toHaveText('Step 6 of 6')
  expect(page.url()).toBe(origin)
  expect(await page.evaluate(() => history.length)).toBe(lengthAtStart)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  expect(page.url()).toBe(origin)
  expect(await page.evaluate(() => history.length)).toBe(lengthAtStart + 1)
  const state = await entryState(page)
  expect(state).toEqual({ app: true, screen: 'picture', load: expect.stringMatching(HEX16) })
  expect(await guard.problems()).toEqual([])
  await a11y.check('picture/filled')
})

test('GB8 the guided start passes axe empty, filled and with an error', async ({ page, a11y }) => {
  test.slow()
  await openGuided(page)
  await next(page)
  await a11y.check('guided/empty')
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '40')
  await box(page, 'Release card').check()
  await typeAmount(page, 'Money on my release card', '140')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Available', exact: true })
    .check()
  await next(page)
  await box(page, 'Food').check()
  await fillCost(page, 'Food', { amount: '6', when: 'Every day', first: DAY_1, way: 'Cash or card' })
  await next(page)
  await next(page)
  await box(page, 'Pay from a job').check()
  await fillIncome(page, 'Pay from a job', {
    expected: 'Day 13, Sun Dec 13',
    amount: '70',
    usable: 'Day 13, Sun Dec 13',
    how: 'Cash',
  })
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await a11y.check('guided/filled')
  await back(page)
  await back(page)
  await back(page)
  await box(page, 'Bus or transport').check()
  await next(page)
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(stepHeading(page, 'Everyday costs')).toBeVisible()
  await expect(
    group(page, 'Bus or transport').getByRole('radiogroup', { name: 'When', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await a11y.check('guided/error')
})

test('GB9 every step fits 320 wide with every box chosen, and no control is under 44 by 44', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await page.setViewportSize({ width: 320, height: 640 })
  await openGuided(page)
  const small = (): Promise<string[]> =>
    page.evaluate(() => {
      const wide = document.documentElement.scrollWidth > window.innerWidth
      const found: string[] = wide ? ['sideways scroll'] : []
      for (const element of document.querySelectorAll('button, input, select')) {
        if (element.getClientRects().length === 0) continue
        let target: Element = element
        if (element instanceof HTMLInputElement && (element.type === 'checkbox' || element.type === 'radio')) {
          target = element.labels?.[0] ?? element
        }
        const rect = target.getBoundingClientRect()
        if (rect.width < 44 || rect.height < 44)
          found.push(`${element.tagName} ${Math.round(rect.width)}x${Math.round(rect.height)}`)
      }
      return found
    })
  expect(await small()).toEqual([])
  await next(page)
  for (const label of ['Release card', 'Cash', 'Bank account']) await box(page, label).check()
  await press(page, 'Add a card fee')
  await expect(progress(page)).toBeVisible()
  await expect(stepHeading(page, 'What I have')).toBeVisible()
  expect(await small()).toEqual([])
  await next(page)
  for (const label of ['Food', 'Bus or transport', 'Phone', 'Rent or housing', 'Other bill'])
    await box(page, label).check()
  expect(await small()).toEqual([])
  await next(page)
  for (const label of ['Child support', 'Collection payment', 'Credit card bill']) await box(page, label).check()
  expect(await small()).toEqual([])
  await next(page)
  for (const label of ['Pay from a job', 'Social Security or disability', 'Unemployment', 'Other income']) {
    await box(page, label).check()
  }
  expect(await small()).toEqual([])
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeVisible()
  expect(await small()).toEqual([])
})

test('GB10 Next and Back put focus on the step heading, and the progress line is the one live region', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await next(page)
  await expect(stepHeading(page, 'What I have')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 2 of 6')
  await back(page)
  await expect(stepHeading(page, 'Taking stock')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 1 of 6')
  expect(await progress(page).evaluate((element) => element.tagName.toLowerCase())).toBe('output')
  await expect(page.locator('main output')).toHaveCount(1)
  for (let step = 2; step <= 6; step += 1) {
    await next(page)
    await expect(progress(page)).toHaveText(`Step ${step} of 6`)
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused()
  }
})

test('GB11 with work in the session, Work on my money opens Enter and not the guided start', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await setClock(page)
  await page.goto('/')
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await typeDanaThroughEnter(page)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
})

async function typeDanaThroughEnter(page: Page): Promise<void> {
  await amountIn(page, 'Cash').fill('140')
  await amountIn(page, 'Money on my release card').fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await addCost(page, entryCounter(), {
    label: 'Food',
    amount: '6',
    when: 'Every day',
    first: DAY_1,
    permitted: 'Cash or card',
  })
}

test('GB12 by keyboard alone: Space chooses a box, the fields can be typed in, and Enter presses Next', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await pressTab(page)
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(stepHeading(page, 'What I have')).toBeFocused()
  const boxes: string[] = []
  for (let presses = 0; presses < 12; presses += 1) {
    await pressTab(page)
    const name = await page.evaluate(() => {
      const active = document.activeElement
      return active instanceof HTMLInputElement ? (active.labels?.[0]?.textContent ?? '').trim() : ''
    })
    boxes.push(name)
    if (name.startsWith('Release card')) break
  }
  expect(boxes.at(-1)?.startsWith('Release card')).toBe(true)
  const ring = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement ?? document.body)
    return { style: style.outlineStyle, width: style.outlineWidth }
  })
  expect(ring).toEqual({ style: 'solid', width: '3px' })
  await page.keyboard.press('Space')
  await expect(box(page, 'Release card')).toBeChecked()
  await pressTab(page)
  await page.keyboard.type('140')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('140')
})

test("GB13 an unanswered cost stops the finish on its own step, with Enter's words, and answering it lets it finish", async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start and its error')
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await box(page, 'Food').check()
  await next(page)
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'A few questions first')).toBeVisible()
  await expect(stepHeading(page, 'Everyday costs')).toBeVisible()
  await expect(
    page.getByText('Step 3 needs a change before your money picture can show.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('2 things to fix. Nothing was saved yet.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the day, or choose No date yet.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose how this can be paid.', { exact: true })).toBeVisible()
  await expect(progress(page)).toHaveText('Step 3 of 6')
  await expect(
    group(page, 'Food').getByRole('radiogroup', { name: 'When', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await fillCost(page, 'Food', { amount: '6', when: 'No date yet', way: 'Cash only' })
  await next(page)
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
})

test('GB14 a draft left in Enter is dropped when the guided start creates the session', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await press(page, 'Skip to entering my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await amountIn(page, 'Cash').fill('55')
  await page.goBack()
  await expect(heading(page, 'A few questions first')).toBeVisible()
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await next(page)
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(amountIn(page, 'Cash')).toHaveValue('$40')
})

test('GB15 Renee-like answers reach the PRD figures after No card', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start and GB17 the picture')
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '150')
  await next(page)
  await box(page, 'Food').check()
  await fillCost(page, 'Food', { amount: '10', when: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await box(page, 'Credit card bill').check()
  await group(page, 'Credit card bill')
    .getByRole('group', { name: 'Minimum payment', exact: true })
    .getByLabel('Amount in dollars')
    .fill('40')
  await group(page, 'Credit card bill')
    .getByLabel('Due day', { exact: true })
    .selectOption({ label: 'Day 9, Wed Dec 9' })
  await group(page, 'Credit card bill')
    .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
    .getByRole('radio', { name: 'Cash only', exact: true })
    .check()
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 9, Wed Dec 9')).toHaveAccessibleName(
    /^Day 9, Wed Dec 9, money left \$20(, one-off cost: Credit card bill −\$40)?$/,
  )
  await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(`Day 13, Sun Dec 13, money left ${MINUS}$20 short`)
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(`Day 14, Mon Dec 14, money left ${MINUS}$30 short`)
  await expect(rowOf(page, 'First short day: Day 12, Sat Dec 12')).toContainText(`${MINUS}$10 short`)
})

test('GB16 two income boxes: the line under them, and the one expected first on step 6', async ({ page, a11y }) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await toStep(page, 5, 'Income')
  await box(page, 'Pay from a job').check()
  await fillIncome(page, 'Pay from a job', { expected: 'Day 13, Sun Dec 13', amount: '70' })
  await expect(
    page.getByText('This site keeps one expected income, the one expected first. The others are not counted.'),
  ).toHaveCount(0)
  await box(page, 'Social Security or disability').check()
  await fillIncome(page, 'Social Security or disability', { expected: 'Day 8, Tue Dec 8', amount: '120' })
  await expect(
    page.getByText('This site keeps one expected income, the one expected first. The others are not counted.', {
      exact: true,
    }),
  ).toBeVisible()
  await next(page)
  const items = page.getByRole('listitem')
  await expect(items.filter({ hasText: /^Income: \$120, expected Day 8, Tue Dec 8,/ })).toHaveCount(1)
  await expect(items.filter({ hasText: /^Not counted: Pay from a job$/ })).toHaveCount(1)
})

/** Row GB17's journey: $100 cash, Food $10 every day from Day 1, and an income box expected and usable on a day. */
async function answerRing(
  page: Page,
  income: { legend: string; amount: string | null; expected: string; typedDate?: string },
): Promise<void> {
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await box(page, 'Food').check()
  await fillCost(page, 'Food', { amount: '10', when: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await next(page)
  const { legend, amount, expected, typedDate } = income
  await box(page, legend).check()
  await fillIncome(page, legend, {
    expected,
    amount: amount ?? undefined,
    usable: typedDate === undefined ? expected : undefined,
    how: 'Cash',
  })
  if (typedDate !== undefined) await group(page, legend).getByLabel('Date I expect it', { exact: true }).fill(typedDate)
  if (amount === null) {
    await group(page, legend)
      .getByRole('group', { name: 'Amount', exact: true })
      .getByRole('checkbox', { name: "I don't know" })
      .check()
  }
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const JOB = 'Pay from a job'
const DAY_13 = 'Day 13, Sun Dec 13'

test('GB17 the ring: Day 13 only, its key, its panel line and no figure changed', async ({ page, a11y }) => {
  test.slow()
  await answerRing(page, { legend: JOB, amount: '50', expected: DAY_13 })
  // The release card is not answered, so each figure leaves the card out and the name says so.
  await expect(day(page, 'Day 11, Fri Dec 11')).toHaveAccessibleName(
    new RegExp(`^Day 11, Fri Dec 11, money left ${MINUS}\\$10 short.*, first short day$`),
  )
  await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(
    new RegExp(
      `^Day 13, Sun Dec 13, money left ${MINUS}\\$30 short.*, pay expected, not counted, back on track if my income arrives$`,
    ),
  )
  await expect(page.locator('main').getByRole('button', { name: /back on track if my income arrives$/ })).toHaveCount(1)
  await expect(key(page)).toHaveText([
    'First short day',
    'Short',
    'Pay expected, not counted',
    'One-off cost',
    'Back on track if my income arrives',
  ])
  expect(await ringOf(page, 'Day 13, Sun Dec 13')).toEqual({
    width: '3px',
    style: 'solid',
    colour: 'rgb(49, 94, 72)',
    round: true,
    after: 'none',
  })
  expect((await ringOf(page, 'Day 14, Mon Dec 14')).width).toBe('0px')
  await day(page, 'Day 13, Sun Dec 13').click()
  const open = page.locator('[data-day-panel]')
  await expect(open).toContainText('If my income arrives: $20')
  await expect(open).toContainText(`${MINUS}$30 short`)
  // The circled date takes no room from the figure: no cell clips its content at 360 or at 320.
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 740 })
    const clipped = await page.evaluate(
      () =>
        [...document.querySelectorAll('[data-cell-inner]')].filter(
          (cell) => cell.scrollHeight > cell.clientHeight + 1 || cell.scrollWidth > cell.clientWidth + 1,
        ).length,
    )
    expect(clipped, `${width} wide`).toBe(0)
  }
  await a11y.check('picture/filled')
  const lead = await page.locator('main').innerText()
  expect(lead).toContain(`Money left at the end of Day 14, Mon Dec 14`)
  await expect(day(page, 'Day 14, Mon Dec 14')).not.toHaveAccessibleName(/back on track/)
})

const NO_RING: [string, string, Parameters<typeof answerRing>[1]][] = [
  [
    'GB18a',
    'an amount of $20, which does not carry the money back to zero',
    { legend: JOB, amount: '20', expected: DAY_13 },
  ],
  ['GB18b', "an amount I don't know", { legend: JOB, amount: null, expected: DAY_13 }],
  [
    'GB18c',
    'Social Security expected on a date after the plan',
    { legend: 'Social Security or disability', amount: '50', expected: 'Another date', typedDate: '2026-12-20' },
  ],
]
for (const [row, fault, income] of NO_RING) {
  test(`${row} ${fault}: no ring, no key entry, no panel line`, async ({ page, a11y }) => {
    a11y.notApplicable('GB17 checks the picture with the ring')
    await answerRing(page, income)
    await expect(page.locator('main').getByRole('button', { name: /back on track/ })).toHaveCount(0)
    await expect(key(page)).not.toContainText(['Back on track if my income arrives'])
    await day(page, 'Day 13, Sun Dec 13').click()
    await expect(page.locator('[data-day-panel]')).not.toContainText('If my income arrives')
    await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(
      new RegExp(`^Day 14, Mon Dec 14, money left ${MINUS}\\$40 short`),
    )
    await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(
      new RegExp(`^Day 13, Sun Dec 13, money left ${MINUS}\\$30 short`),
    )
  })
}

test('GB19 a cost that needs a bank is listed on step 6 as unresolved, with the note beside the bank choice', async ({
  page,
  a11y,
}) => {
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '100')
  await box(page, 'Bank account').check()
  await next(page)
  await box(page, 'Rent or housing').check()
  await fillCost(page, 'Rent or housing', {
    amount: '20',
    when: 'One day',
    day: 'Day 3, Thu Dec 3',
    way: 'Needs a bank or another way',
  })
  await expect(page.getByText('Choose this for a bill paid from my bank account.', { exact: true })).toBeVisible()
  await next(page)
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await expect(
    page.getByRole('listitem').filter({
      hasText: /^Rent or housing: \$20; One day: Day 3, Thu Dec 3; Can be paid by: Needs a bank or another way/,
    }),
  ).toHaveCount(1)
  await a11y.check('guided/unresolved')
})

test('GB20 an Enter draft that was typed and not reviewed opens Enter again, not the guided start', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await press(page, 'Skip to entering my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await amountIn(page, 'Cash').fill('55')
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('55')
})

test('GB21 after the finish nothing stays in the guided start: an emptied session opens it empty', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GB8 checks the guided start')
  await openGuided(page)
  await next(page)
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await next(page)
  await next(page)
  await box(page, 'Pay from a job').check()
  await fillIncome(page, 'Pay from a job', { amount: '412.77' })
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await next(page)
  await expect(box(page, 'Cash')).not.toBeChecked()
  await next(page)
  await next(page)
  await next(page)
  await expect(box(page, 'Pay from a job')).not.toBeChecked()
  await box(page, 'Pay from a job').check()
  await expect(
    group(page, 'Pay from a job').getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars'),
  ).toHaveValue('')
})
