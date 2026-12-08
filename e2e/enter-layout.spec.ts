// e2e/enter-layout.spec.ts
// Browser suite enter-layout: rows EL1 to EL12 of ticket 55, stage D, Enter in the redesign mockup's layout. From 64em
// Enter is two columns: the stage cards on the left and Assets so far beside them, which comes first in the page. Below
// 64em the same parts stack in the same page order. The three stage cards keep every section's level 2 heading, with the
// stage numbers hidden from assistive technology. "Also note down" is a native fold that holds the time counted, the
// expected pay and the withdrawals. The money boxes take a $ and their ticks are pills, and Card access is a segmented
// control: all of them the same native controls with the same names. The clock is fixed at 2026-12-01 noon.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { pinMotion } from './support/motion.ts'
import { NOTE_DOWN, noteDownFold, openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const amountIn = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
const sideColumn = (page: Page) => page.locator('[data-side-column]')
const position = (page: Page) => sideColumn(page).evaluate((element) => getComputedStyle(element).position)
const scrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

/** Dana's fictional example, opened on Enter from the money picture. */
async function openDana(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

/** True when each locator's element comes after the one before it in the page. */
async function inPageOrder(locators: Locator[]): Promise<boolean> {
  for (let index = 1; index < locators.length; index += 1) {
    const before = locators[index - 1]
    const after = await locators[index]?.elementHandle()
    if (before === undefined || after === undefined || after === null) return false
    const follows = await before.evaluate(
      (element, later) => (element.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      after,
    )
    if (!follows) return false
  }
  return true
}

/** Assets so far, then the three stage cards' first sections, then Review: the page order every width keeps. */
const parts = (page: Page): Locator[] => [
  page.locator('#enter-assets-card'),
  region(page, 'Plan dates'),
  region(page, 'Money I have now'),
  region(page, 'Costs I need to cover'),
  page.getByRole('button', { name: 'Review my money picture', exact: true }),
]

const STAGE_HEADINGS = [
  'Assets so far',
  'Plan dates',
  'Money I have now',
  'Bank accounts',
  'Pay I expect',
  'Cash I took out of the card',
  'Costs I need to cover',
]

test('EL1 at 1280 and 1024 the stage cards are on the left and Assets so far beside them, first in the page', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDana(page)
  expect(await inPageOrder(parts(page))).toBe(true)
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    const [card, plan, money, costs, review] = await Promise.all(parts(page).map(boxOf))
    if (card === undefined || plan === undefined || money === undefined || costs === undefined || review === undefined)
      throw new Error('a part is missing')
    // The side column is 340 pixels, at least 40 pixels right of the main column, and starts level with Plan dates.
    expect(card.x, `${width}: the card is right of the stages`).toBeGreaterThanOrEqual(plan.x + plan.width + 32)
    expect(Math.abs(card.width - 340), `${width}: the side is 21.25rem`).toBeLessThanOrEqual(1)
    expect(Math.abs(card.y - plan.y), `${width}: the side starts level with the first stage`).toBeLessThanOrEqual(32)
    for (const below of [money, costs, review]) expect(Math.abs(below.x - plan.x)).toBeLessThanOrEqual(32)
    expect(money.y).toBeGreaterThan(plan.y + plan.height - 1)
    expect(costs.y).toBeGreaterThan(money.y + money.height - 1)
    expect(review.y).toBeGreaterThan(costs.y + costs.height - 1)
    expect(await scrollsSideways(page)).toBe(0)
  }
  await a11y.check('enter/filled')
})

test('EL2 below 64em the parts stack in page order, with no sideways scroll at 320', async ({ page, a11y }) => {
  a11y.notApplicable('EL2 measures the layout; B1 and EL1 check the entry screen')
  await page.setViewportSize({ width: 1023, height: 800 })
  await openDana(page)
  for (const width of [1023, 640, 360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    // Below 40rem the card is shut behind its strip, so the strip stands for it.
    const first =
      width <= 640 ? page.locator('[aria-controls="enter-assets-card"]') : page.locator('#enter-assets-card')
    const boxes = await Promise.all([first, ...parts(page).slice(1)].map(boxOf))
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index]?.y ?? 0, `${width}: part ${index} is below part ${index - 1}`).toBeGreaterThan(
        boxes[index - 1]?.y ?? 0,
      )
    }
    expect(await scrollsSideways(page), `${width}: no sideways scroll`).toBe(0)
  }
  await openNoteDown(page)
  await page.setViewportSize({ width: 320, height: 800 })
  expect(await scrollsSideways(page), '320 with the fold open: no sideways scroll').toBe(0)
})

test('EL3 three stage cards, every section a level 2 heading, and the stage numbers hidden from assistive technology', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL3 reads the headings; B1 checks the empty entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  await openNoteDown(page)
  await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText(STAGE_HEADINGS)
  await expect(page.locator('main').getByRole('heading', { level: 3 })).toHaveCount(0)
  // Each number sits beside the heading of its card's first section, and is not read.
  for (const [num, name] of [
    ['1', 'Plan dates'],
    ['2', 'Money I have now'],
    ['3', 'Costs I need to cover'],
  ] as const) {
    const mark = region(page, name).locator('[aria-hidden="true"]').first()
    await expect(mark).toHaveText(num)
    const [number, title] = [await boxOf(mark), await boxOf(page.getByRole('heading', { level: 2, name }))]
    expect(number.x + number.width).toBeLessThanOrEqual(title.x)
    expect(Math.abs(number.y - title.y)).toBeLessThanOrEqual(12)
  }
  // Bank accounts shares the second card with Money I have now; Plan dates and Costs I need to cover have cards of their
  // own.
  const sameCard = async (one: string, other: string): Promise<boolean> =>
    region(page, one).evaluate(
      (element, next) => element.parentElement !== null && element.parentElement === next?.parentElement,
      await region(page, other).elementHandle(),
    )
  expect(await sameCard('Bank accounts', 'Money I have now')).toBe(true)
  expect(await sameCard('Plan dates', 'Money I have now')).toBe(false)
  expect(await sameCard('Costs I need to cover', 'Money I have now')).toBe(false)
})

test('EL4 Also note down is shut on an empty screen and holds the time counted, the expected pay and the withdrawals', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openEntry(page)
  const fold = noteDownFold(page)
  await expect(fold).not.toHaveAttribute('open')
  await expect(fold.locator('summary')).toHaveText(NOTE_DOWN)
  await expect(fold.locator('summary small')).toHaveText('optional')
  // The three are in the fold, out of sight and out of the Tab order while it is shut.
  for (const id of ['time', 'add-pay', 'add-withdrawal']) {
    const inner = fold.locator(`[id="${id}"]`)
    await expect(inner).toHaveCount(1)
    await expect(inner).toBeHidden()
  }
  // It follows "Money I have now" and "Bank accounts", inside the second card.
  expect(await inPageOrder([region(page, 'Bank accounts'), fold, region(page, 'Costs I need to cover')])).toBe(true)
  await openNoteDown(page)
  await expect(page.getByLabel('Time I counted it (optional)', { exact: true })).toBeVisible()
  await expect(region(page, 'Pay I expect')).toBeVisible()
  await expect(region(page, 'Cash I took out of the card')).toBeVisible()
  await a11y.check('enter/empty')
})

test('EL5 Also note down opens on arrival when it holds an answer, and on Review when a field in it has an error', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL5 reads the fold; B20 checks the error screen')
  // Dana's example holds expected pay: the fold is open on arrival.
  await openDana(page)
  await expect(noteDownFold(page)).toHaveAttribute('open', '')
  // A fresh screen, a withdrawal on the count day with its question unanswered, and the fold shut by its summary.
  await openEntry(page)
  await amountIn(page, 'Cash').fill('140')
  await amountIn(page, 'Money on my release card').fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'Day 1, Tue Dec 1' })
  await amountIn(page, 'Cash I received').fill('100')
  await noteDownFold(page).locator('summary').click()
  await expect(noteDownFold(page)).not.toHaveAttribute('open')
  await press(page, 'Review my money picture')
  await expect(page.getByText('1 thing to fix. Nothing was saved yet.')).toBeVisible()
  await expect(noteDownFold(page)).toHaveAttribute('open', '')
  await expect(page.getByRole('radio', { name: 'Yes, already included', exact: true })).toBeFocused()
  // An error outside the fold leaves it as the person left it.
  await openEntry(page)
  await amountIn(page, 'Cash').fill('abc')
  await press(page, 'Review my money picture')
  await expect(amountIn(page, 'Cash')).toBeFocused()
  await expect(noteDownFold(page)).not.toHaveAttribute('open')
})

test('EL6 with the keyboard the fold opens and shuts on Enter, and Tab order equals page order at 1280 and 360', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL6 walks the stops; K1 and B12 check the stops by name')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  const wide = await walkStops(page)
  expect(wide.map((stop) => stop.name)).toEqual(await domStops(page))
  expect(wide.filter((stop) => !stop.ring)).toEqual([])
  expect(wide.map((stop) => stop.name)).toContain(NOTE_DOWN)
  await noteDownFold(page).locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(noteDownFold(page)).toHaveAttribute('open', '')
  const opened = (await walkStops(page)).map((stop) => stop.name)
  expect(opened).toEqual(await domStops(page))
  const at = opened.indexOf(NOTE_DOWN)
  expect(opened.slice(at, at + 4)).toEqual([
    NOTE_DOWN,
    'Time I counted it (optional)',
    'Add pay I expect',
    'Add a withdrawal',
  ])
  await page.setViewportSize({ width: 360, height: 740 })
  const narrow = (await walkStops(page)).map((stop) => stop.name)
  // Below 40rem the strip that opens Assets so far is the one stop more; the rest are the same, in the same order.
  expect(narrow[0]).toMatch(/^Assets so far/)
  // At 360 the dock is not drawn (ticket 61, stage 3a, D3: Ask Wren is in the top bar, before the screen), so it is not the last stop.
  expect(narrow.slice(1)).toEqual(opened.filter((stop) => !stop.startsWith('Ask Wren')))
  await noteDownFold(page).locator('summary').focus()
  await page.keyboard.press('Space')
  await expect(noteDownFold(page)).not.toHaveAttribute('open')
})

test('EL7 the pills and the segmented control are the same native ticks and radios, with their names, keys and rings', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  // Card access: one radio group of three native radios that share a name; the arrow keys move and choose.
  const access = page.getByRole('radiogroup', { name: 'Card access', exact: true })
  await expect(access.getByRole('radio')).toHaveCount(3)
  const names = await access
    .getByRole('radio')
    .evaluateAll((radios) => radios.map((radio) => (radio instanceof HTMLInputElement ? radio.name : '')))
  expect(new Set(names).size).toBe(1)
  await access.getByRole('radio', { name: 'Available', exact: true }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await expect(access.getByRole('radio', { name: 'Not available', exact: true })).toBeChecked()
  await expect(access.getByRole('radio', { name: 'Not available', exact: true })).toBeFocused()
  // The three options share one row, as the mockup draws them, on a phone too.
  const row = await Promise.all(
    ['Available', 'Not available', "I don't know"].map((name) => boxOf(access.getByText(name, { exact: true }))),
  )
  expect(new Set(row.map((box) => Math.round(box.y))).size).toBe(1)
  // Each tick is still a native checkbox with its own name, shown and at least 24 pixels, with the focus ring on it.
  for (const [group, name] of [
    ['Cash', "Cash: I don't know"],
    ['Money on my release card', 'No card'],
  ] as const) {
    const tick = page.getByRole('group', { name: group, exact: true }).getByRole('checkbox', { name, exact: true })
    await expect(tick).toBeVisible()
    const shown = await tick.evaluate((element) => {
      const style = getComputedStyle(element)
      const box = element.getBoundingClientRect()
      return { opacity: style.opacity, width: box.width, height: box.height }
    })
    expect(shown).toEqual({ opacity: '1', width: 24, height: 24 })
    const pill = await boxOf(tick.locator('xpath=..'))
    expect(pill.height).toBeGreaterThanOrEqual(44)
    expect(pill.width).toBeGreaterThanOrEqual(44)
    await tick.focus()
    await page.keyboard.press('Space')
    await expect(tick).toBeChecked()
    expect(
      await tick.evaluate((element) => {
        const style = getComputedStyle(element)
        return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`
      }),
    ).toBe('solid 3px rgb(29, 78, 216)')
  }
  // No card hid Card access; Space on the focused tick gives it back.
  await page.keyboard.press('Space')
  // The $ is drawn before each box and not read: the box keeps its name.
  const cash = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
  await expect(cash).toHaveCount(1)
  const sign = page.getByRole('group', { name: 'Cash', exact: true }).getByText('$', { exact: true })
  await expect(sign).toHaveAttribute('aria-hidden', 'true')
  // Ticket 56, row E14: on a phone the three sit in one row of segments, and wrap only when they cannot fit.
  await page.setViewportSize({ width: 360, height: 740 })
  const phone = await Promise.all(
    ['Available', 'Not available', "I don't know"].map((name) => boxOf(access.getByText(name, { exact: true }))),
  )
  expect(new Set(phone.map((box) => Math.round(box.y))).size).toBe(1)
  expect(phone[1]?.x ?? 0).toBeGreaterThan(phone[0]?.x ?? 0)
  expect(phone[2]?.x ?? 0).toBeGreaterThan(phone[1]?.x ?? 0)
  await a11y.check('enter/filled')
})

test('EL8 at 1280 by 800 Assets so far stays in view as the form scrolls past, and not when it is taller than the window or below 64em', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL8 reads the position of the side column; EL1 checks the entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  await page.getByRole('button', { name: 'Review my money picture', exact: true }).scrollIntoViewIfNeeded()
  expect(Math.round((await boxOf(sideColumn(page))).y)).toBe(16)
  await expect(page.locator('#enter-assets-card')).toBeInViewport()
  const card = await boxOf(page.locator('#enter-assets-card'))
  await page.setViewportSize({ width: 1280, height: Math.floor(card.height) })
  await expect.poll(() => position(page)).not.toBe('sticky')
  for (const width of [1023, 360]) {
    await page.setViewportSize({ width, height: 2000 })
    await expect.poll(() => position(page), `${width} wide`).not.toBe('sticky')
  }
})

/** The animation of the Usable total's figure in Assets so far. */
const totalAnimation = (page: Page) =>
  page
    .locator('#enter-assets-card')
    .getByText('Usable total', { exact: true })
    .locator('xpath=following-sibling::span')
    .evaluate((element) => getComputedStyle(element).animationName)

test('EL9 with reduced motion no figure of Assets so far flashes', async ({ page, a11y }) => {
  a11y.notApplicable('EL9 reads the animations; B1 checks the entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  await amountIn(page, 'Cash').fill('140')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await amountIn(page, 'Cash').fill('150')
  await expect(page.locator('#enter-assets-card')).toContainText('$150')
  expect(await totalAnimation(page)).toBe('none')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('EL10 a figure of Assets so far flashes when it changes, and not when the screen opens', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EL10 reads the animations; EL1 checks the entry screen')
    await openDana(page)
    await pinMotion(page, 'full')
    await expect(page.locator('#enter-assets-card')).toContainText('Usable total')
    expect(await totalAnimation(page)).toBe('none')
    await amountIn(page, 'Cash').fill('150')
    await expect(page.locator('#enter-assets-card')).not.toContainText('$178')
    expect(await totalAnimation(page)).toMatch(/flash/)
  })
})

test('EL11 with no errors the buttons sit close under the last stage card, and the summary takes its place when it fills', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL11 measures the gap; B20 checks the error screen')
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 })
    await openEntry(page)
    const costsCard = region(page, 'Costs I need to cover').locator('xpath=..')
    const reviewButton = page.getByRole('button', { name: 'Review my money picture', exact: true })
    const [card, button] = [await boxOf(costsCard), await boxOf(reviewButton)]
    const gap = button.y - (card.y + card.height)
    expect(gap, `${width}: the gap under the last card`).toBeGreaterThanOrEqual(16)
    expect(gap, `${width}: the gap under the last card`).toBeLessThanOrEqual(32)
    await amountIn(page, 'Cash').fill('abc')
    await press(page, 'Review my money picture')
    const summary = page.locator('main output').filter({ hasText: /to fix. Nothing was saved yet./ })
    // Review moved focus and scrolled the page, so the card is measured again. Ticket 56, row E24: the summary sits inside the
    // costs card, under its heading and above its costs, and the buttons stay under the card.
    const [after, filled, moved, title] = [
      await boxOf(costsCard),
      await boxOf(summary),
      await boxOf(reviewButton),
      await boxOf(region(page, 'Costs I need to cover').getByRole('heading', { level: 2 })),
    ]
    expect(filled.y, `${width}: the summary is under the heading of the costs card`).toBeGreaterThanOrEqual(
      title.y + title.height,
    )
    expect(filled.y + filled.height, `${width}: the summary is inside the card`).toBeLessThanOrEqual(
      after.y + after.height,
    )
    expect(moved.y, `${width}: the buttons are under the card`).toBeGreaterThanOrEqual(after.y + after.height)
  }
})

/** The computed look of the fold summary's sign: its two strokes, drawn as borders so forced colours keep them. */
const foldSign = (page: Page) =>
  noteDownFold(page)
    .locator('summary')
    .evaluate((summary) => {
      const across = getComputedStyle(summary, '::before')
      const down = getComputedStyle(summary, '::after')
      return {
        across: across.borderTopStyle !== 'none' && across.borderTopWidth !== '0px',
        down: down.display !== 'none' && down.borderLeftStyle !== 'none' && down.borderLeftWidth !== '0px',
        images: `${across.backgroundImage} ${down.backgroundImage}`,
      }
    })

test('EL12 the fold shows a plus while shut and a minus while open, drawn with borders that forced colours keep', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL12 reads the fold sign; EL4 checks the entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.emulateMedia({ forcedColors: 'active' })
  await openEntry(page)
  expect(await foldSign(page)).toEqual({ across: true, down: true, images: 'none none' })
  await openNoteDown(page)
  expect(await foldSign(page)).toEqual({ across: true, down: false, images: 'none none' })
  await expect(noteDownFold(page).locator('summary')).toHaveText(NOTE_DOWN)
})
