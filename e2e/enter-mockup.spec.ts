// e2e/enter-mockup.spec.ts
// Browser suite enter-mockup: rows EM1 to EM14 of ticket 56, stage C. Enter and the guided start as the redesign mockup draws
// them: the sizes and spacing of the stage cards, one money box with a sign, pills and segments, the fold's three items,
// short cost rows with a badge, "Change" and "Add a cost" opening a dashed box, Assets so far with its small calendar, and
// the day panel's "Add a cost on this day". Every check reads a computed style or a box, in Chromium and WebKit. The clock is
// fixed at 2026-12-01 noon.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { pressTab } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const INK = 'rgb(27, 36, 51)'
const CARD = 'rgb(255, 253, 247)'
const ROW_FILL = 'rgb(251, 246, 230)'
const ADD_FILL = 'rgb(255, 250, 240)'
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const costsCard = (page: Page) => region(page, 'Costs I need to cover')
const rows = (page: Page) => costsCard(page).getByRole('listitem')

/** WCAG relative luminance of an sRGB colour given as three numbers from 0 to 255. */
const luminance = (rgb: number[]): number => {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast ratio of two colours. */
const ratio = (a: number[], b: number[]): number => {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}
/** The computed values of the named properties, written in camel case: `paddingTop` reads `padding-top`. */
const style = (locator: Locator, ...names: string[]): Promise<Record<string, string>> =>
  locator.evaluate((element, wanted) => {
    const computed = getComputedStyle(element)
    return Object.fromEntries(
      wanted.map((name) => [name, computed.getPropertyValue(name.replaceAll(/[A-Z]/g, (m) => `-${m.toLowerCase()}`))]),
    )
  }, names)

async function openDana(page: Page, size = { width: 1280, height: 900 }): Promise<void> {
  await page.setViewportSize(size)
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

async function openBlank(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

test('EM1 the stage cards: 22 by 24 pixels of padding, 18 between, a 34 pixel number, 26 pixel headings, 16 pixel purpose lines', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const card = region(page, 'Plan dates').locator('xpath=..')
  expect(await style(card, 'paddingTop', 'paddingLeft', 'marginBottom')).toEqual({
    paddingTop: '22px',
    paddingLeft: '24px',
    marginBottom: '18px',
  })
  expect(await style(page.getByRole('heading', { level: 2, name: 'Plan dates' }), 'fontSize')).toEqual({
    fontSize: '26px',
  })
  const purpose = page.getByText('Which days the calendar covers.', { exact: true })
  expect(await style(purpose, 'fontSize', 'lineHeight', 'marginTop')).toEqual({
    fontSize: '16px',
    lineHeight: '24px',
    marginTop: '2px',
  })
  const number = region(page, 'Plan dates').locator('[aria-hidden="true"]').first()
  const circle = await boxOf(number)
  expect([circle.width, circle.height]).toEqual([34, 34])
  const intro = page.getByText(
    "Add the money I have now and the costs I need to cover. Not sure? Choose I don't know.",
    {
      exact: true,
    },
  )
  expect(await style(intro, 'fontSize')).toEqual({ fontSize: '18px' })
  const side = await boxOf(page.locator('#enter-assets-card'))
  const first = await boxOf(card)
  expect(Math.round(side.width)).toBe(340)
  expect(Math.round(side.x - (first.x + first.width))).toBe(40)
  await a11y.check('enter/filled')
})

test('EM2 a date box is as wide as its content and 52 pixels tall, a hint is 15 pixels, and the not-sure tick leads in bold', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EM1 checks the entry screen')
  await openDana(page)
  const start = await boxOf(page.getByLabel('Day 1: the day I counted this money'))
  // 52 pixels in Chromium; WebKit's own date box is a little taller.
  expect(start.height).toBeGreaterThanOrEqual(52)
  expect(start.height).toBeLessThanOrEqual(54)
  expect(start.width).toBeLessThan(220)
  expect(await style(page.getByText('Choose a later date when pay is delayed.', { exact: false }), 'fontSize')).toEqual(
    {
      fontSize: '15px',
    },
  )
  expect(await style(page.getByText("I'm not sure.", { exact: true }), 'fontWeight')).toEqual({ fontWeight: '700' })
  expect(await style(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true }), 'fontSize')).toEqual({
    fontSize: '15px',
  })
})

test('EM3 a money box is one 190 by 55 pixel box with a drawn sign and the figure alone in it, and its inner label is read and not drawn', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const cash = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
  const box = await boxOf(cash)
  expect([box.width, box.height]).toEqual([190, 55])
  expect(await style(cash, 'borderTopWidth', 'borderTopColor', 'fontSize', 'fontWeight')).toEqual({
    borderTopWidth: '2px',
    borderTopColor: INK,
    fontSize: '19px',
    fontWeight: '700',
  })
  // The sign is always drawn, so the saved $140 shows its figure only.
  await expect(cash).toHaveValue('140')
  const group = page.getByRole('group', { name: 'Cash', exact: true })
  const sign = group.getByText('$', { exact: true })
  await expect(sign).toHaveAttribute('aria-hidden', 'true')
  expect(await style(sign, 'fontSize', 'fontWeight')).toEqual({ fontSize: '17px', fontWeight: '700' })
  // The label "Amount in dollars" still names the box, and is hidden from the eye where the legend already names it.
  const label = group.locator('label', { hasText: 'Amount in dollars' })
  const hidden = await boxOf(label)
  expect(hidden.width).toBeLessThanOrEqual(1)
  await expect(cash).toHaveAccessibleName('Cash: Amount in dollars')
  await cash.fill('150')
  await expect(cash).toHaveValue('150')
  await a11y.check('enter/filled')
})

test('EM4 a pill is a native tick: ticked it is a solid Ink fill with its words in the card colour and the tick still drawn', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const tick = page.getByRole('checkbox', { name: 'No card', exact: true })
  const pill = tick.locator('xpath=..')
  expect(await style(pill, 'backgroundColor', 'borderTopWidth')).toEqual({
    backgroundColor: CARD,
    borderTopWidth: '2px',
  })
  await tick.check()
  expect(await style(pill, 'backgroundColor', 'color')).toEqual({ backgroundColor: INK, color: CARD })
  const drawn = await tick.evaluate((element) => {
    const box = element.getBoundingClientRect()
    return { width: box.width, height: box.height, opacity: getComputedStyle(element).opacity }
  })
  expect(drawn).toEqual({ width: 24, height: 24, opacity: '1' })
  expect((await boxOf(pill)).height).toBeGreaterThanOrEqual(44)
  await tick.uncheck()
  await a11y.check('enter/filled')
})

test('EM5 Card access is a segmented control: a 2 pixel Ink frame, 46 pixels tall, the chosen segment Ink, the radios hidden but kept; on a phone one row', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const group = page.getByRole('radiogroup', { name: 'Card access', exact: true })
  const frame = group.locator('xpath=./div[last()]')
  expect(await style(frame, 'borderTopWidth', 'borderTopColor', 'borderTopLeftRadius')).toEqual({
    borderTopWidth: '2px',
    borderTopColor: INK,
    borderTopLeftRadius: '12px',
  })
  const available = group.getByRole('radio', { name: 'Available', exact: true })
  const segment = available.locator('xpath=../..')
  expect(Math.round((await boxOf(segment)).height)).toBe(46)
  expect(await style(segment, 'backgroundColor', 'color')).toEqual({ backgroundColor: INK, color: CARD })
  expect(await style(available, 'opacity')).toEqual({ opacity: '0' })
  expect(await style(group.getByText('Available', { exact: true }), 'fontWeight', 'fontSize')).toEqual({
    fontWeight: '700',
    fontSize: '16px',
  })
  // The chosen segment is Ink, and its ring must be seen on it: the radio is not seen, so the ring is the segment's own. A
  // Field line sits inside the focus line, 3 to 1 or better against the Ink on both sides of it, and the focus line against
  // that Field line. Tab from the box before it lands on the chosen radio by keyboard, so the ring shows in Chromium and WebKit.
  await page.getByRole('checkbox', { name: 'No card', exact: true }).focus()
  await pressTab(page)
  await expect(page.getByRole('button', { name: 'What does card access mean?', exact: true })).toBeFocused()
  await pressTab(page)
  await expect(available).toBeFocused()
  await expect(available).toBeChecked()
  const ring = await segment.evaluate((element) => {
    const computed = getComputedStyle(element)
    return { outline: computed.outlineWidth, outlineColor: computed.outlineColor, shadow: computed.boxShadow }
  })
  expect(ring.outline).toBe('3px')
  expect(ring.outlineColor).toBe('rgb(29, 78, 216)')
  expect(ring.shadow).toContain('rgb(255, 255, 255)')
  expect(ring.shadow).toContain('inset')
  expect(ratio([255, 255, 255], [27, 36, 51])).toBeGreaterThanOrEqual(3)
  expect(ratio([29, 78, 216], [255, 255, 255])).toBeGreaterThanOrEqual(3)
  await group.getByRole('radio', { name: 'Not available', exact: true }).check()
  await expect(group.getByRole('radio', { name: 'Not available', exact: true })).toBeChecked()
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 })
    const parts = await Promise.all(
      ['Available', 'Not available', "I don't know"].map((name) => boxOf(group.getByText(name, { exact: true }))),
    )
    expect(new Set(parts.map((part) => Math.round(part.y))).size, `${width}: one row`).toBe(1)
    expect(parts[1]?.x ?? 0).toBeGreaterThan(parts[0]?.x ?? 0)
    expect(await style(group.getByText('Available', { exact: true }), 'fontSize'), `${width}`).toEqual({
      fontSize: '15px',
    })
  }
  await a11y.check('enter/filled')
})

test('EM6 Also add: a serif 18 pixel summary, and three items each with a serif 20 pixel title and a 15 pixel hint, the time box 190 pixels', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const summary = page.getByText('Also add', { exact: false }).first()
  expect(await style(summary, 'fontSize', 'fontWeight')).toEqual({ fontSize: '18px', fontWeight: '700' })
  const items = ['Pay I expect', 'Cash I took out of the card']
  for (const title of items) {
    const head = page.getByRole('heading', { level: 2, name: title, exact: true })
    expect(await style(head, 'fontSize', 'fontWeight')).toEqual({ fontSize: '20px', fontWeight: '700' })
  }
  const time = page.getByLabel('Time I counted it (optional)')
  expect(Math.round((await boxOf(time)).width)).toBe(190)
  expect(await style(page.locator('label', { hasText: 'Time I counted it (optional)' }), 'fontSize')).toEqual({
    fontSize: '20px',
  })
  expect(
    await style(page.getByText('Printed on your sheet so you know when you counted.', { exact: false }), 'fontSize'),
  ).toEqual({ fontSize: '15px' })
  expect(
    await style(page.getByText('Pay I expect counts from the day I can use it', { exact: false }), 'fontSize'),
  ).toEqual({
    fontSize: '15px',
  })
  expect(
    await style(page.getByRole('button', { name: 'Add a withdrawal', exact: true }), 'textDecorationLine'),
  ).toEqual({
    textDecorationLine: 'underline',
  })
  await a11y.check('enter/filled')
})

test('EM7 a cost row: its name, a short line, a badge when no pocket is chosen, Change and Remove 14 pixels apart and 44 tall, no rule above the first', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const food = rows(page).nth(0)
  const bus = rows(page).nth(1)
  await expect(food.getByText('$6 every day · Cash or card', { exact: true })).toBeVisible()
  const badge = food.locator('span').filter({ hasText: /^Paid from: not decided$/ })
  await expect(badge).toBeVisible()
  await expect(bus.getByText('$4 every day · Cash only', { exact: true })).toBeVisible()
  await expect(bus.locator('span').filter({ hasText: 'Paid from: not decided' })).toHaveCount(0)
  await expect(rows(page).nth(2).getByText('$15 on Day 1, Tue Dec 1 · Cash or card', { exact: true })).toBeVisible()
  expect(await style(food.locator('strong'), 'fontSize', 'fontWeight')).toEqual({ fontSize: '18px', fontWeight: '700' })
  // A border of 1.5 pixels is drawn at 1 pixel on a screen of one device pixel to a pixel.
  const badgeLook = await style(badge, 'fontSize', 'fontWeight', 'borderTopWidth', 'borderTopLeftRadius')
  expect({ ...badgeLook, borderTopWidth: Number.parseFloat(badgeLook.borderTopWidth ?? '0') >= 1 }).toEqual({
    fontSize: '14px',
    fontWeight: '700',
    borderTopWidth: true,
    borderTopLeftRadius: '4px',
  })
  expect(await style(food.getByText('$6 every day · Cash or card'), 'fontSize')).toEqual({ fontSize: '16px' })
  // The long line is the row's description: the short line drops the days, the pocket and the kind.
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAccessibleDescription(
    '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)',
  )
  const change = await boxOf(food.getByRole('button', { name: 'Change Food', exact: true }))
  const remove = await boxOf(food.getByRole('button', { name: 'Remove Food', exact: true }))
  expect(change.height).toBeGreaterThanOrEqual(44)
  expect(remove.height).toBeGreaterThanOrEqual(44)
  expect(Math.round(remove.x - (change.x + change.width))).toBe(14)
  expect(await style(food, 'borderTopWidth', 'borderBottomWidth')).toEqual({
    borderTopWidth: '0px',
    borderBottomWidth: '1px',
  })
  expect((await boxOf(food)).height).toBe(78)
  await a11y.check('enter/filled')
})

test('EM8 Change keeps the row, tints it with a 2 pixel Ink ring and opens its fields in a dashed box, in two columns from 64em and one below', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const food = rows(page).nth(0)
  await food.getByRole('button', { name: 'Change Food', exact: true }).click()
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAttribute('aria-expanded', 'true')
  await expect(food.locator('strong')).toHaveText('Food')
  expect(await style(food, 'backgroundColor', 'boxShadow')).toEqual({
    backgroundColor: ROW_FILL,
    boxShadow: `${INK} 0px 0px 0px 2px inset`,
  })
  const dashed = food.getByRole('group', { name: 'Cost', exact: true })
  expect(
    await style(dashed, 'borderTopStyle', 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'paddingTop'),
  ).toEqual({
    borderTopStyle: 'dashed',
    borderTopWidth: expect.stringMatching(/^1(\.5)?px$/),
    borderTopColor: INK,
    backgroundColor: ADD_FILL,
    paddingTop: '16px',
  })
  // Every field the app asks stays.
  for (const name of ['What it is', 'Amount each day'])
    await expect(dashed.getByText(name, { exact: false }).first()).toBeVisible()
  for (const legend of ['When', 'Can be paid by', 'Paid from', 'What kind of cost']) {
    await expect(dashed.getByRole('radiogroup', { name: legend, exact: true })).toBeVisible()
  }
  // Two columns from 64em. The name has a row of its own (EM17), so the amount starts on the row below it.
  const nameInput = dashed.getByLabel('What it is', { exact: true })
  const grid = nameInput.locator('xpath=../..')
  const columns = (await style(grid, 'gridTemplateColumns')).gridTemplateColumns ?? ''
  expect(columns.trim().split(/\s+/)).toHaveLength(2)
  const name = await boxOf(nameInput)
  const amount = await boxOf(dashed.getByRole('textbox', { name: /Amount each day/ }))
  expect(amount.y).toBeGreaterThan(name.y + name.height)
  await a11y.check('enter/filled')
  await page.setViewportSize({ width: 390, height: 844 })
  const phoneName = await boxOf(dashed.getByLabel('What it is', { exact: true }))
  const phoneAmount = await boxOf(dashed.getByRole('textbox', { name: /Amount each day/ }))
  expect(phoneAmount.y).toBeGreaterThan(phoneName.y + phoneName.height - 1)
  // Change again shuts it, and "Close this cost" keeps its words.
  await expect(dashed.getByRole('button', { name: 'Close this cost', exact: true })).toBeVisible()
  await food.getByRole('button', { name: 'Change Food', exact: true }).click()
  await expect(dashed).toHaveCount(0)
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toBeFocused()
})

test('EM9 Add a cost opens the dashed box alone with quick names that fill the Name box and nothing else', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  await press(page, 'Add a cost')
  const box = costsCard(page).getByRole('group', { name: 'Cost', exact: true })
  await expect(box).toBeVisible()
  expect(await style(box, 'borderTopStyle', 'backgroundColor')).toEqual({
    borderTopStyle: 'dashed',
    backgroundColor: ADD_FILL,
  })
  await expect(rows(page)).toHaveCount(5)
  await expect(costsCard(page).getByText('New cost', { exact: true })).toHaveCount(0)
  const names = ['Food', 'Bus or transport', 'Phone']
  for (const name of names) {
    const chip = box.getByRole('button', { name, exact: true })
    expect((await boxOf(chip)).height).toBeGreaterThanOrEqual(44)
  }
  // Rent or housing settles the kind of cost on the guided start, and a name alone cannot, so it is not a quick name here.
  await expect(box.getByRole('button', { name: 'Rent or housing', exact: true })).toHaveCount(0)
  const label = box.getByLabel('What it is', { exact: true })
  await expect(label).toBeFocused()
  await box.getByRole('button', { name: 'Bus or transport', exact: true }).click()
  await expect(label).toHaveValue('Bus or transport')
  // A name chooses nothing else: the day, the way of paying and the amount are still empty.
  await expect(box.getByRole('radio', { name: 'One day', exact: true })).toBeChecked()
  await expect(box.getByLabel('Day', { exact: true })).toHaveValue('none')
  await expect(box.getByRole('radio', { checked: true })).toHaveCount(2)
  await expect(box.getByRole('textbox', { name: /Amount/ })).toHaveValue('')
  await a11y.check('enter/filled')
  await page.setViewportSize({ width: 390, height: 844 })
  await a11y.check('enter/filled')
})

test('EM10 an empty cost that Add a cost opened leaves the usable total and the phone strip as the balances give them', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const card = page.locator('#enter-assets-card')
  await expect(card).toContainText('$178')
  await press(page, 'Add a cost')
  await expect(card).toContainText('$140')
  await expect(card).toContainText('$38')
  await expect(card).toContainText('$178')
  await expect(card).toContainText('Costs listed: 4')
  await expect(card).not.toContainText('no figure yet')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('[aria-controls="enter-assets-card"]')).toContainText('Usable total $178 · 4 costs')
  a11y.notApplicable('EM9 checks the screen with a cost being added')
})

test('EM11 Assets so far: a 22 pixel heading, the day counted, labels at 400, the card with its access, a 32 pixel total and a small calendar that is a picture only', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const card = page.locator('#enter-assets-card')
  expect(await style(card.getByRole('heading', { level: 2 }), 'fontSize')).toEqual({ fontSize: '22px' })
  await expect(card.getByText('Counted Tue Dec 1', { exact: true })).toBeVisible()
  expect(await style(card.getByText('Counted Tue Dec 1', { exact: true }), 'fontSize')).toEqual({ fontSize: '15px' })
  expect(await style(card.getByText('Cash', { exact: true }), 'fontWeight')).toEqual({ fontWeight: '400' })
  expect(await style(card.getByText('Usable total', { exact: true }), 'fontWeight')).toEqual({ fontWeight: '700' })
  await expect(card.getByText('Available', { exact: true })).toBeVisible()
  expect(await style(card.getByText('$178', { exact: true }), 'fontSize')).toEqual({ fontSize: '32px' })
  expect(await style(card.getByText('Costs listed: 4', { exact: true }), 'fontSize')).toEqual({ fontSize: '15px' })
  const small = card.locator('[aria-hidden="true"]', { hasText: 'December 2026' })
  await expect(small).toHaveCount(1)
  const days = small.getByText(/^(1|14)$/)
  const one = await boxOf(small.getByText('1', { exact: true }).first())
  expect(one.height).toBe(32)
  expect(await style(small.getByText('December 2026', { exact: true }), 'fontSize')).toEqual({ fontSize: '15px' })
  expect(
    await style(small.getByText('Filled: Day 1. Dot: a one-off cost. Bar: plan ends.', { exact: true }), 'fontSize'),
  ).toEqual({
    fontSize: '13px',
  })
  await expect(days).toHaveCount(2)
  // Each fact the picture shows is in words elsewhere on the page: Day 1, the plan end and each one-off cost's day.
  const main = page.locator('main')
  await expect(main.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
  await expect(main.getByLabel('Day 1: the day I counted this money')).toHaveValue('2026-12-01')
  await expect(rows(page).nth(2).getByText('$15 on Day 1, Tue Dec 1 · Cash or card', { exact: true })).toBeVisible()
  await expect(rows(page).nth(3).getByText('$60 on Day 5, Sat Dec 5 · Cash only', { exact: true })).toBeVisible()
  await a11y.check('enter/filled')
})

test('EM12 under I am not sure the small calendar has no bar and the key leaves it out', async ({ page, a11y }) => {
  await openDana(page)
  await page.getByRole('checkbox', { name: /I'm not sure\./ }).check()
  const card = page.locator('#enter-assets-card')
  await expect(card.getByText('Filled: Day 1. Dot: a one-off cost.', { exact: true })).toBeVisible()
  await expect(card.getByText(/Bar: plan ends/)).toHaveCount(0)
  a11y.notApplicable('EM11 checks the screen with the small calendar')
})

test('EM13 blank Enter: no calendar of costs, no counted line past Day 1, the same cards and a hint of the same size', async ({
  page,
  a11y,
}) => {
  await openBlank(page)
  const card = page.locator('#enter-assets-card')
  await expect(card.getByText('Nothing counted yet.', { exact: true })).toBeVisible()
  await expect(card.getByText('Costs listed: none yet', { exact: true })).toBeVisible()
  // The mockup keeps the rows with the words they hold, never a zero.
  await expect(card.getByText('not entered', { exact: true })).toHaveCount(2)
  await expect(card.getByText('no figure yet', { exact: true })).toBeVisible()
  await expect(card).not.toContainText('$0')
  await expect(costsCard(page).getByText('No costs listed yet.', { exact: true })).toBeVisible()
  expect(await style(card.getByText('no figure yet', { exact: true }), 'fontSize', 'fontWeight')).toEqual({
    fontSize: '17px',
    fontWeight: '600',
  })
  await expect(card.getByText('Filled: Day 1. Dot: a one-off cost. Bar: plan ends.')).toBeVisible()
  // A row that holds words has the same 9 pixel padding as one that holds a figure, so the rows sit about 44 pixels apart (the mockup's), not 57.
  const cash = await boxOf(card.getByText('Cash', { exact: true }))
  const cardLine = await boxOf(card.getByText('Card', { exact: true }))
  expect(Math.round(cardLine.y - cash.y)).toBeLessThanOrEqual(46)
  await expect(costsCard(page).getByText('Paid from: not decided')).toHaveCount(0)
  await expect(rows(page)).toHaveCount(0)
  expect(
    await style(page.getByRole('button', { name: 'Review my money picture', exact: true }), 'fontSize', 'minHeight'),
  ).toEqual({
    fontSize: '19px',
    minHeight: '56px',
  })
  await a11y.check('enter/empty')
})

test('EM14 on a phone the strip reads as before and its control says Show, then Hide', async ({ page, a11y }) => {
  await openDana(page, { width: 390, height: 844 })
  const strip = page.locator('[aria-controls="enter-assets-card"]')
  await expect(strip).toContainText('Usable total $178 · 4 costs')
  await expect(strip).toContainText('Show')
  await expect(strip).toHaveAttribute('aria-expanded', 'false')
  await strip.click()
  await expect(strip).toContainText('Hide')
  await expect(strip).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#enter-assets-card')).toBeVisible()
  expect(await style(strip.locator('xpath=..'), 'position')).toEqual({ position: 'static' })
  await a11y.check('enter/filled')
})

test('EM15 the day panel ends with a ghost button, Add a cost on this day, 48 pixels tall, at 1280 and 390', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  for (const size of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size)
    await page.getByRole('button', { name: /^Day 11, Fri Dec 11/ }).click()
    const panel = page.locator('[data-day-panel]')
    const button = panel.getByRole('button', { name: 'Add a cost on this day', exact: true })
    await expect(button).toBeVisible()
    const look = await style(button, 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'color')
    expect(look).toEqual({
      backgroundColor: 'rgba(0, 0, 0, 0)',
      borderTopColor: 'rgb(36, 59, 107)',
      borderTopWidth: '2px',
      color: 'rgb(36, 59, 107)',
    })
    const box = await boxOf(button)
    expect(box.height, `${size.width}`).toBeGreaterThanOrEqual(48)
    const last = await boxOf(panel)
    expect(box.y + box.height, `${size.width}: it is the last part of the panel`).toBeLessThanOrEqual(
      last.y + last.height + 1,
    )
  }
  await a11y.check('picture/fictional')
})

test('EM16 arriving from the money picture to choose cash or card opens that cost with the same tint and ring', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('button', { name: /^Day 11, Fri Dec 11/ }).click()
  await page
    .locator('[data-day-panel]')
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  const food = rows(page).nth(0)
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAttribute('aria-expanded', 'true')
  expect(await style(food, 'backgroundColor', 'boxShadow')).toEqual({
    backgroundColor: ROW_FILL,
    boxShadow: `${INK} 0px 0px 0px 2px inset`,
  })
  await expect(
    food.getByRole('radiogroup', { name: 'Paid from', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  a11y.notApplicable('EM8 checks the open row')
})

test('EM17 from 64em the name runs the width of the box with its hint on one line, and no box sits beside it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EM9 checks the same open box')
  await openDana(page)
  await press(page, 'Add a cost')
  const box = costsCard(page).getByRole('group', { name: 'Cost', exact: true })
  const name = box.getByLabel('What it is', { exact: true })
  const hint = box.getByText('A word or two, such as Food or Bus. No names or account numbers.', { exact: true })
  const amount = box.getByRole('textbox', { name: /Amount/ }).first()
  const field = name.locator('xpath=..')
  const grid = name.locator('xpath=../..')
  const [nameBox, hintBox, amountBox, fieldBox, gridBox] = await Promise.all([
    boxOf(name),
    boxOf(hint),
    boxOf(amount),
    boxOf(field),
    boxOf(grid),
  ])
  const lineHeight = Number.parseFloat((await style(hint, 'lineHeight')).lineHeight ?? '0')
  expect(hintBox.height).toBeLessThanOrEqual(lineHeight + 1)
  // The name's row is its own: its field spans both columns, and the amount starts below it.
  expect(Math.abs(fieldBox.width - gridBox.width)).toBeLessThanOrEqual(1)
  expect(amountBox.y).toBeGreaterThan(nameBox.y + nameBox.height)
})
