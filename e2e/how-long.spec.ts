// e2e/how-long.spec.ts
// Browser suite how-long: rows L1 to L9 of ticket 36, the result "How long my money lasts". Every row runs at
// 360 by 740 with the clock fixed at 2026-12-01 noon and window.print stubbed. Row L5 is the seeded journey that
// stays in e2e/privacy-guard.spec.ts, unchanged, so it has no test here. Rows EU14 and EU15 of ticket 38 follow them:
// a partial answer opens with the note, and no cost listed is said in place of the 180 days.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { DAY_1, addCost, amountIn, press, typeBalances } from './support/typed-dana.ts'
import type { CostSpec } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const HEADING = 'How long my money lasts'
const NOTE =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect is not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'
const V1 =
  'My money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.'
const V4 =
  'If the costs I entered keep going after the plan, my money covers them for 30 days from the day I counted it, through Wed Dec 30, 2026.'
const V6 =
  'If the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.'
const V11 = 'No figure yet, so how long my money lasts cannot be worked out.'
const HINT = 'Choose 21 days when pay is delayed.'
const UNSURE = "I'm not sure. Show me how long my money will last"
const UNSURE_LINE =
  'The plan is set to 14 days. After Review, the money picture shows how long this money covers the costs I entered, up to 180 days.'
// $1,000 cash and Food $10 a day from Day 1: 1,000 - 10N is $0 at N = 100 and -$10 at N = 101. December has 31 days,
// so Dec 31 is Day 31, Jan 31 is Day 62, Feb 28 is Day 90 and Mar 10 is Day 100, a Wednesday. Counted on Day 1.
const V100 =
  'If the costs I entered keep going after the plan, my money covers them for 100 days from the day I counted it, through Wed Mar 10, 2027.'
const FOOD_LINE = 'Food: $10, each day through Sat May 29, 2027'
const CLOSING = 'These figures cover the listed costs only. They are not an all-clear.'
const PARTIAL = 'These figures leave something out.'
const NO_COSTS = 'No costs are listed, so how long my money lasts cannot be worked out.'
const CARD_LINE = 'does not include: card money, access not confirmed'
const LEAD_PARTIAL = 'No short day shows yet. These figures leave something out.'
// $100 cash counted and Food $6 a day from Day 1: 100 - 6 x 16 = $4 on Day 16, Wed Dec 16, and -$2 on Day 17.
const EU2 =
  'If the costs I entered keep going after the plan, my money covers them for 16 days from the day I counted it, through Wed Dec 16, 2026.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const region = (page: Page) => page.getByRole('region', { name: HEADING, exact: true })

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

/** $cash with no card and one daily cost, Food $10 each day from Day 1, Cash only, then the money picture. */
async function typeFood(page: Page, cash: string, label = 'Food', card: string | null = null): Promise<void> {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, cash, card)
  await addCost(page, counter, { label, amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** $100 cash and $200 on a card whose access is "I don't know", so only the $100 counts. Then the costs, then the money picture. */
async function typeUnknownCard(page: Page, costs: CostSpec[]): Promise<void> {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await counter.fill(amountIn(page, 'Cash'), '100')
  await counter.fill(amountIn(page, 'Money on my release card'), '200')
  await counter.check(
    page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
  )
  for (const cost of costs) await addCost(page, counter, cost)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The row "How long my money lasts" of the sheet now on the preview. */
async function sheetRow(page: Page) {
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const gap = page.locator('section[aria-labelledby="sheet-firstGap"]')
  return { gap, row: gap.getByText(HEADING, { exact: true }).locator('xpath=ancestor::tr[1]') }
}

test('L1 Dana: the result sits after the lead and repeats no figure', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const how = region(page)
  await expect(how).toContainText(V1)
  await expect(page.getByText('First short day: Day 11, Fri Dec 11')).toHaveCount(1)
  expect(await how.innerText()).not.toContain('$')
  await expect(page.getByText('No short day')).toHaveCount(0)
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved).toBeVisible()
  const lead = await page.getByText('First short day: Day 11, Fri Dec 11').boundingBox()
  const mine = await how.boundingBox()
  const next = await unresolved.boundingBox()
  expect(lead?.y).toBeLessThan(mine?.y ?? 0)
  expect(mine?.y).toBeLessThan(next?.y ?? 0)
  await a11y.check('picture/fictional')
})

test('L2 short only after the plan: the lead stays and the region says when', async ({ page, a11y }) => {
  await typeFood(page, '300')
  const main = page.locator('main')
  await expect(main).toContainText('$160')
  await expect(main.getByText('No short day in this plan for the costs listed.')).toBeVisible()
  const how = region(page)
  await expect(how.getByText(V4, { exact: true })).toBeVisible()
  const after = how.getByText('First short day after the plan: Thu Dec 31, 2026', { exact: true }).locator('..')
  await expect(after).toContainText(`${MINUS}$10 short`)
  await expect(how.getByRole('listitem').filter({ hasText: FOOD_LINE })).toHaveCount(1)
  await expect(how.getByText('Daily costs carried past the plan end', { exact: true })).toBeVisible()
  await expect(how.getByText(NOTE, { exact: true })).toBeVisible()
  await a11y.check('picture/filled')
})

test('L3 not short on any of the 180 days', async ({ page, a11y }) => {
  await typeFood(page, '1800')
  const how = region(page)
  await expect(how.getByText(V6, { exact: true })).toBeVisible()
  await expect(how.getByText('First short day after the plan')).toHaveCount(0)
  await a11y.check('picture/filled')
})

test('L4 the sheet prints the same sentence, the rows, the carried block and the note', async ({ page, a11y }) => {
  await typeFood(page, '300')
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const gap = page.locator('section[aria-labelledby="sheet-firstGap"]')
  const how = gap.getByText(HEADING, { exact: true }).locator('xpath=ancestor::tr[1]')
  await expect(how).toContainText(V4)
  await expect(gap.getByText('First short day after the plan', { exact: true })).toBeVisible()
  await expect(gap.getByText('Daily costs carried past the plan end', { exact: true })).toBeVisible()
  await expect(gap).toContainText('$10, each day through Sat May 29, 2027')
  await expect(gap.getByText(NOTE, { exact: true })).toBeVisible()
  await a11y.check('sheet/filled')
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    const path = 'artifacts/how-long/l4-beyond-plan.pdf'
    mkdirSync('artifacts/how-long', { recursive: true })
    writeFileSync(path, pdf)
    expect(statSync(path).size).toBeGreaterThan(0)
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
    test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${pages}` })
    expect(pages).toBeLessThanOrEqual(5)
  }
})

test('L6 a long label wraps inside the region and adds no control', async ({ page, a11y }) => {
  const label = 'Abcdefghij'.repeat(6)
  await typeFood(page, '300', label)
  const how = region(page)
  await expect(
    how.getByRole('listitem').filter({ hasText: `${label}: $10, each day through Sat May 29, 2027` }),
  ).toHaveCount(1)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  const box = await how.boundingBox()
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360)
  await expect(how.locator('button, a, input, select, textarea')).toHaveCount(0)
  await expect(page.locator('main').getByRole('button')).toHaveText([
    'My week sheet',
    'Print a blank week sheet',
    'Change my money and costs',
    'Back to start',
  ])
  await a11y.check('picture/filled')
})

test('L7 the plan length hint is its accessible description', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const group = page.getByRole('radiogroup', { name: 'How long is this plan?' })
  await expect(group).toHaveAccessibleDescription(HINT)
  await expect(group.getByRole('radio')).toHaveCount(3)
  const hint = page.getByText(HINT, { exact: true })
  await expect(hint.locator('button, a, input, select, textarea')).toHaveCount(0)
  // One Tab stop: from the checked radio, Tab and Shift+Tab both leave the group.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  const inside = () => group.evaluate((el) => el.contains(document.activeElement))
  for (const key of webkit ? ['Alt+Tab', 'Alt+Shift+Tab'] : ['Tab', 'Shift+Tab']) {
    await group.getByRole('radio', { checked: true }).focus()
    await page.keyboard.press(key)
    expect(await inside()).toBe(false)
  }
  await a11y.check('enter/filled')
})

test('L8 Back from the week sheet shows the same region', async ({ page, a11y }) => {
  await typeFood(page, '300')
  const before = await region(page).innerText()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
  expect(await region(page).innerText()).toBe(before)
  await a11y.check('picture/filled')
})

test('L9 no figure yet: one paragraph and nothing else', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await counter.check(
    page.getByRole('group', { name: 'Cash', exact: true }).getByRole('checkbox', { name: "I don't know" }),
  )
  await counter.check(page.getByRole('checkbox', { name: 'No card', exact: true }))
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const how = region(page)
  await expect(how.getByRole('heading', { name: HEADING })).toBeVisible()
  await expect(how.locator('p')).toHaveText([V11])
  await expect(how.locator('ul, li, table')).toHaveCount(0)
  expect(await how.innerText()).not.toContain('$')
  await expect(page.getByText(CLOSING, { exact: true })).toBeVisible()
  await a11y.check('picture/partial')
})

test('L10 cash runs short first: the section says so first, on screen and on the sheet', async ({ page, a11y }) => {
  // Cash $20, card $2,000 available, Food $10 a day from cash: cash is -$10 on Day 3, combined is $220 on Day 180.
  await typeFood(page, '20', 'Food', '2000')
  const first =
    'Cash runs short first on Day 3, Thu Dec 3, shown above. Counting cash and card together, if the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.'
  await expect(region(page).locator('p').first()).toHaveText(first)
  await expect(page.locator('main')).toContainText(`Cash runs short first: Day 3, Thu Dec 3`)
  await a11y.check('picture/filled')
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(first)
  await a11y.check('sheet/filled')
})

test('L11 the third choice is in the group and reachable by arrow keys', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const group = page.getByRole('radiogroup', { name: 'How long is this plan?' })
  await expect(group.getByRole('radio', { name: '14 days', exact: true })).toBeChecked()
  await expect(group.getByRole('radio', { name: UNSURE, exact: true })).toHaveCount(1)
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
  await group.getByRole('radio', { name: '14 days', exact: true }).focus()
  await page.keyboard.press('ArrowDown')
  await expect(group.getByRole('radio', { name: '21 days', exact: true })).toBeChecked()
  await page.keyboard.press('ArrowDown')
  await expect(group.getByRole('radio', { name: UNSURE, exact: true })).toBeChecked()
  await expect(group.getByRole('radio', { name: UNSURE, exact: true })).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(group.getByRole('radio', { name: '21 days', exact: true })).toBeChecked()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
  await a11y.check('enter/filled')
})

test('L12 the third choice shows its line, the 14-day end and the answer in days', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const group = page.getByRole('radiogroup', { name: 'How long is this plan?' })
  await group.getByRole('radio', { name: UNSURE, exact: true }).check()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
  await a11y.check('enter/filled')
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(region(page)).toContainText(V100)
  await expect(region(page).getByText('First short day after the plan: Thu Mar 11, 2027')).toBeVisible()
  await a11y.check('picture/filled')
  await page.goBack()
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(group.getByRole('radio', { name: UNSURE, exact: true })).toBeChecked()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
})

test('L13 the line is part of the description of the group, and only while it shows', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const group = page.getByRole('radiogroup', { name: 'How long is this plan?' })
  await expect(group).toHaveAccessibleDescription(HINT)
  await group.getByRole('radio', { name: UNSURE, exact: true }).check()
  await expect(group).toHaveAccessibleDescription(`${HINT} ${UNSURE_LINE}`)
  await group.getByRole('radio', { name: '14 days', exact: true }).check()
  await expect(group).toHaveAccessibleDescription(HINT)
  await a11y.check('enter/filled')
})

test('L14 the third choice does not follow an example load', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const group = page.getByRole('radiogroup', { name: 'How long is this plan?' })
  await group.getByRole('radio', { name: UNSURE, exact: true }).check()
  await page.goBack()
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(group.getByRole('radio', { name: '14 days', exact: true })).toBeChecked()
  await expect(group.getByRole('radio', { name: UNSURE, exact: true })).not.toBeChecked()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
  await a11y.check('enter/filled')
})

test('EU14 partial with no cost listed: the note, its line, then the no-costs sentence', async ({ page, a11y }) => {
  await typeUnknownCard(page, [])
  const main = page.locator('main')
  const end = main.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..')
  await expect(end).toContainText('$100')
  await expect(end).toContainText(CARD_LINE)
  await expect(main.getByText(LEAD_PARTIAL, { exact: true })).toBeVisible()
  const how = region(page)
  await expect(how.locator('p')).toHaveText([PARTIAL, NO_COSTS])
  await expect(how.locator('p, li')).toHaveText([PARTIAL, CARD_LINE, NO_COSTS])
  const said = await how.innerText()
  // In lower case, so an answer that begins "My money covers" is caught too.
  expect(said.toLowerCase()).not.toContain('my money covers')
  expect(said.toLowerCase()).not.toContain('not short on any')
  expect(said).not.toContain(NOTE)
  await a11y.check('picture/partial')
  const { gap, row } = await sheetRow(page)
  await expect(row).toContainText(`${PARTIAL} (${CARD_LINE}) ${NO_COSTS}`)
  await expect(gap.getByText('Daily costs carried past the plan end', { exact: true })).toHaveCount(0)
  await expect(gap.getByText(NOTE, { exact: true })).toHaveCount(0)
  await a11y.check('sheet/partial')
})

test('EU15 partial and short after the plan: the note opens the section and the sheet row', async ({ page, a11y }) => {
  await typeUnknownCard(page, [{ label: 'Food', amount: '6', when: 'Every day', first: DAY_1, permitted: 'Cash only' }])
  const how = region(page)
  await expect(how.locator('p')).toHaveText([PARTIAL, EU2, 'Daily costs carried past the plan end', NOTE])
  const after = how.getByText('First short day after the plan: Thu Dec 17, 2026', { exact: true }).locator('..')
  await expect(after).toContainText(`${MINUS}$2 short`)
  await expect(after).toContainText(CARD_LINE)
  await a11y.check('picture/partial')
  const { row } = await sheetRow(page)
  await expect(row).toContainText(`${PARTIAL} ${EU2}`)
})
