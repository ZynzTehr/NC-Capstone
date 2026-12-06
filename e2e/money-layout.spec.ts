// e2e/money-layout.spec.ts
// Browser suite money-layout: rows PL1 to PL11 of ticket 55, stage C, the money picture in the redesign mockup's layout.
// From 64em the picture is two columns: the lead and the calendar, then the Assets tray and How long it lasts beside
// them, then every other section under the calendar. Below 64em the same three parts stack in the same page order. The
// pencil ring marks the first short day on top of its hatch, double border and word short, round the figure from 64em
// and round the date below it, clear of every letter and of the chosen day's underline. The days ink in, the ring
// draws and a changed figure flashes, only for a person who has not asked for less motion. From 64em the side column
// stays in view while the page scrolls, only while it is no taller than the window. The clock is fixed at
// 2026-12-01 noon and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { unsureTick } from './support/plan-end.ts'
import { readPng } from './support/png-pixels.ts'
import { DAY_1, addCost, press, typeBalances } from './support/typed-dana.ts'
import {
  arrived,
  fillCost,
  fillIncome,
  next,
  openGuided,
  openOption,
  panel,
  stepHeading,
  typeAmount,
} from './support/typed-guided.ts'

type Locator = ReturnType<Page['locator']>

const CAPTION = 'Money left at the end of each day'
const PENCIL = 'rgb(179, 54, 27)'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const calendar = (page: Page) => page.getByRole('table', { name: `${CAPTION}, December 2026`, exact: true })
const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const lead = (page: Page) =>
  page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..')

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** $1,000 cash, no card, and Food $10 each day from Day 1: never short in the 14 days. */
async function typeNeverShort(page: Page): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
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

/** The parts of the picture in the page order every width keeps. */
const parts = (page: Page): Locator[] => [
  lead(page),
  region(page, CAPTION),
  region(page, 'Assets'),
  region(page, 'How long it lasts'),
  region(page, 'Payment method unresolved'),
  region(page, 'Food help you can ask for'),
  page.getByRole('button', { name: 'My week sheet', exact: true }),
]

test('PL1 Dana at 1280 and 1024: the lead and the calendar on the left, the Assets tray then How long it lasts beside them, and the rest under the calendar', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  expect(await inPageOrder(parts(page))).toBe(true)
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    const [top, card, tray, how, unresolved] = await Promise.all(parts(page).slice(0, 5).map(boxOf))
    if (top === undefined || card === undefined || tray === undefined || how === undefined || unresolved === undefined)
      throw new Error('a part is missing')
    // The side column is 340 pixels, 40 pixels to the right of the main column, and starts level with the lead.
    expect(tray.x, `${width}: the tray is right of the calendar`).toBeGreaterThanOrEqual(card.x + card.width + 32)
    expect(Math.abs(tray.width - 340), `${width}: the side is 21.25rem`).toBeLessThanOrEqual(1)
    expect(Math.abs(tray.y - top.y), `${width}: the side starts level with the lead`).toBeLessThanOrEqual(24)
    expect(how.y, `${width}: How long it lasts is under the tray`).toBeGreaterThan(tray.y + tray.height - 1)
    expect(Math.abs(how.x - tray.x)).toBeLessThanOrEqual(1)
    // The rest is in the main column, under the calendar.
    expect(Math.abs(unresolved.x - card.x), `${width}: the rest is in the main column`).toBeLessThanOrEqual(1)
    expect(unresolved.y).toBeGreaterThan(card.y + card.height - 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  }
  await a11y.check('picture/fictional')
})

test('PL2 below 64em the parts stack in page order, and the food help never comes above the lead', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await loadDana(page)
  for (const width of [1023, 390, 360]) {
    await page.setViewportSize({ width, height: 800 })
    const boxes = await Promise.all(parts(page).map(boxOf))
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index]?.y ?? 0, `${width}: part ${index} is below part ${index - 1}`).toBeGreaterThan(
        boxes[index - 1]?.y ?? 0,
      )
    }
    expect((await boxOf(page.locator('main'))).width, `${width}: the single column`).toBeLessThanOrEqual(36 * 16)
  }
  await a11y.check('picture/fictional')
})

test('PL3 Dana: the pencil ring is on the first short day only, hidden from assistive technology, with the hatch, the double border and the word short', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await loadDana(page)
  // The day draws a ring for the date and one for the figure, and shows one of them.
  await expect(calendar(page).locator('svg')).toHaveCount(2)
  await expect(calendar(page).locator('svg:visible')).toHaveCount(1)
  const first = day(page, 'Day 11, Fri Dec 11')
  await expect(first).toHaveAccessibleName(/first short day/)
  await expect(first.locator('svg')).toHaveCount(2)
  for (const svg of await first.locator('svg').all()) await expect(svg).toHaveAttribute('aria-hidden', 'true')
  await expect(first).toContainText('−$7 short')
  await expect(first.locator('path:visible')).toHaveCSS('stroke', PENCIL)
  const cell = first.locator('xpath=ancestor::td[1]')
  await expect(cell).toHaveCSS('border-top-style', 'double')
  expect(await cell.evaluate((element) => getComputedStyle(element).backgroundImage)).toContain(
    'repeating-linear-gradient',
  )
  // The ring is drawn inside the day's own button: it never widens the day or reaches into the next one.
  const ring = await boxOf(first.locator('svg:visible'))
  const box = await boxOf(first)
  expect(ring.x).toBeGreaterThanOrEqual(box.x)
  expect(ring.x + ring.width).toBeLessThanOrEqual(box.x + box.width)
  // The other short days keep their marks and have no ring.
  await expect(day(page, 'Day 12, Sat Dec 12').locator('svg')).toHaveCount(0)
  // The key's line for the first short day carries the ring too.
  const key = page.getByRole('list', { name: 'Key to the calendar' })
  await expect(key.getByRole('listitem').first()).toHaveText('First short day')
  await a11y.check('picture/filled')
})

/** The least distance, in pixels, from the centre line of the ring a day shows to any letter in that day, and to the
 *  chosen day's underline. A letter is measured as its ink from top to bottom, and as its whole advance across. */
async function ringClearance(button: Locator): Promise<{ least: number; letters: number; spread: number }> {
  return button.evaluate((element) => {
    const path = [...element.querySelectorAll('path')].find((found) => found.getClientRects().length > 0)
    if (path === undefined) throw new Error('no ring shows')
    const pen = document.createElement('canvas').getContext('2d')
    if (pen === null) throw new Error('no canvas')
    const boxes: { left: number; right: number; top: number; bottom: number }[] = []
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const parent = node.parentElement
      // Words for a screen reader only sit in a box one pixel wide.
      if (!(node instanceof Text) || parent === null || parent.getBoundingClientRect().width <= 1) continue
      const style = getComputedStyle(parent)
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      for (let index = 0; index < node.data.length; index += 1) {
        const letter = node.data[index] ?? ''
        if (letter.trim() === '') continue
        const range = document.createRange()
        range.setStart(node, index)
        range.setEnd(node, index + 1)
        const rect = range.getBoundingClientRect()
        const metrics = pen.measureText(letter)
        const baseline = rect.top + metrics.fontBoundingBoxAscent
        boxes.push({
          left: rect.left,
          right: rect.right,
          top: baseline - metrics.actualBoundingBoxAscent,
          bottom: baseline + metrics.actualBoundingBoxDescent,
        })
      }
    }
    const letters = boxes.length
    const date = element.querySelector('[data-cell-date]')
    if (date !== null && date.closest('td')?.className.includes('selected') === true) {
      const style = getComputedStyle(date)
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      // The date's words only: a ring drawn inside the date is not underlined.
      const words = [...date.childNodes].find((node) => node instanceof Text)
      if (words === undefined) throw new Error('the date has no words')
      const range = document.createRange()
      range.selectNodeContents(words)
      const rect = range.getBoundingClientRect()
      const top = rect.top + pen.measureText('0').fontBoundingBoxAscent + Number.parseFloat(style.textUnderlineOffset)
      boxes.push({
        left: rect.left,
        right: rect.right,
        top,
        bottom: top + Number.parseFloat(style.textDecorationThickness),
      })
    }
    const toScreen = path.getScreenCTM()
    if (toScreen === null) throw new Error('the ring is not drawn')
    const length = path.getTotalLength()
    let least = Number.POSITIVE_INFINITY
    let [minX, maxX] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]
    for (let step = 0; step <= 600; step += 1) {
      const point = path.getPointAtLength((length * step) / 600).matrixTransform(toScreen)
      minX = Math.min(minX, point.x)
      maxX = Math.max(maxX, point.x)
      for (const box of boxes) {
        const across = Math.max(box.left - point.x, 0, point.x - box.right)
        const down = Math.max(box.top - point.y, 0, point.y - box.bottom)
        least = Math.min(least, Math.hypot(across, down))
      }
    }
    // How much of the ring's own box the points sampled reach across: near all of it, or the sampling missed the loop.
    const spread = (maxX - minX) / (path.ownerSVGElement?.getBoundingClientRect().width ?? 1)
    return { least, letters, spread }
  })
}

/** The rows of a screenshot of the date where at least 70 percent of the pixels across the date are ink: an underline.
 *  Ink is dark and not the pencil red or the focus blue. WebKit adds a style sheet to the page to take a screenshot,
 *  which the page's security policy refuses and the privacy guard reports, so the rows run this in Chromium only; in
 *  WebKit they check where the underline sits. */
async function underlineRows(page: Page, button: Locator): Promise<number> {
  const date = await boxOf(button.locator('[data-cell-date]'))
  const clip = {
    x: Math.round(date.x),
    y: Math.round(date.y),
    width: Math.round(date.width),
    height: Math.round(date.height) + 6,
  }
  const pixels = readPng(await page.screenshot({ clip, caret: 'initial' }))
  let rows = 0
  for (let y = 0; y < pixels.height; y += 1) {
    let ink = 0
    for (let x = 0; x < pixels.width; x += 1) {
      const [red, green, blue] = pixels.at(x, y)
      if (red < 110 && green < 110 && blue < 140) ink += 1
    }
    if (ink >= pixels.width * 0.7) rows += 1
  }
  return rows
}

test('PL3b Dana at 320, 360, 1024 and 1280: the ring clears every letter of the first short day, and once chosen the day keeps its underline in sight', async ({
  page,
  a11y,
  browserName,
}) => {
  const painted = browserName !== 'webkit'
  a11y.notApplicable('PL3b reads the ring and the underline; PL3 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  const first = day(page, 'Day 11, Fri Dec 11')
  for (const width of [320, 360, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await first.scrollIntoViewIfNeeded()
    // Round the date below 64em, round the figure from 64em.
    const around = width < 1024 ? '[data-cell-date]' : '[data-cell-middle]'
    const ring = await boxOf(first.locator('svg:visible'))
    const part = await boxOf(first.locator(around))
    expect(ring.y, `${width}: the ring starts at the top of what it rings`).toBeLessThanOrEqual(part.y + 1)
    // Not chosen: no underline, and the ring clears every letter by more than half its 2.5 pixel line.
    if (painted) expect(await underlineRows(page, first), `${width}: no underline before the day is chosen`).toBe(0)
    const plain = await ringClearance(first)
    expect(plain.letters).toBeGreaterThanOrEqual(10)
    expect(plain.spread).toBeGreaterThan(0.9)
    expect(plain.least, `${width}: the ring clears the letters`).toBeGreaterThan(1.75)
    // Chosen: the underline under the date shows, and the ring clears it too.
    await first.click()
    await expect(region(page, 'Day 11, Fri Dec 11')).toBeVisible()
    if (painted) {
      expect(
        await underlineRows(page, first),
        `${width}: the chosen day's underline is painted`,
      ).toBeGreaterThanOrEqual(2)
    }
    expect((await ringClearance(first)).least, `${width}: the ring clears the underline`).toBeGreaterThan(1.75)
    await page.getByRole('button', { name: 'Back to how long it lasts', exact: true }).click()
  }
  // The other short days keep their underline in sight when chosen.
  for (const width of painted ? [360, 1280] : []) {
    await page.setViewportSize({ width, height: 800 })
    const other = day(page, 'Day 12, Sat Dec 12')
    await other.click()
    await expect(region(page, 'Day 12, Sat Dec 12')).toBeVisible()
    expect(await underlineRows(page, other), `${width}: Day 12's underline is painted`).toBeGreaterThanOrEqual(2)
    await page.getByRole('button', { name: 'Back to how long it lasts', exact: true }).click()
  }
})

/** Not sure, $550 cash, Food $10 a day in cash, and pay of $600 expected on Jan 26 and usable Jan 27: January's first
 *  short day is Jan 25, its figure carries the dagger, and the pay day after it carries the Pay tag. */
async function typePayInJanuary(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await openGuided(page)
  await unsureTick(page).check()
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '550')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  const job = panel(page, 'Pay from a job')
  await fillIncome(job, { expected: 'Another date', amount: '600', usable: 'Another date', how: 'Cash' })
  await job.getByLabel('Date I expect it', { exact: true }).fill('2027-01-26')
  await job.getByLabel('Date I can use it', { exact: true }).fill('2027-01-27')
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('PL3c a first short day with a dagger, beside the Pay day, at 360 and 1280: the ring clears every letter, chosen or not', async ({
  page,
  a11y,
  browserName,
}) => {
  a11y.notApplicable('PL3c reads the ring; PL3 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await typePayInJanuary(page)
  await page.locator('[data-month-bar]').getByRole('button', { name: 'Jan 2027', exact: true }).click()
  const first = page.getByRole('button', { name: /first short day/ })
  await expect(first).toHaveCount(1)
  await expect(first).toContainText('−$10 short')
  await expect(first).toContainText('†')
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await first.scrollIntoViewIfNeeded()
    expect((await ringClearance(first)).least, `${width}: the ring clears the letters`).toBeGreaterThan(1.75)
    await first.click()
    if (browserName !== 'webkit') {
      expect(
        await underlineRows(page, first),
        `${width}: the chosen day's underline is painted`,
      ).toBeGreaterThanOrEqual(2)
    }
    expect((await ringClearance(first)).least, `${width}: the ring clears the underline`).toBeGreaterThan(1.75)
    await page.getByRole('button', { name: 'Back to how long it lasts', exact: true }).click()
  }
})

/** $100 cash, Food $10 a day in cash, and pay of $50 expected and usable on Day 11: Day 11 is the first short day and,
 *  as the pay day, also the back-on-track day, so its date is the green ring's pill. */
async function typePayOnFirstShortDay(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await openGuided(page)
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    expected: 'Day 11, Fri Dec 11',
    amount: '50',
    usable: 'Day 11, Fri Dec 11',
    how: 'Cash',
  })
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The least distance, in pixels, from the centre line of the pencil ring a day shows to the outer edge of the green
 *  ring round its date: the date's border box with its rounded ends. Negative when the pencil runs inside it. */
async function greenRingClearance(button: Locator): Promise<number> {
  return button.evaluate((element) => {
    const path = [...element.querySelectorAll('path')].find((found) => found.getClientRects().length > 0)
    const date = element.querySelector('[data-cell-date]')
    if (path === undefined || date === null) throw new Error('no ring shows')
    const box = date.getBoundingClientRect()
    const radius = Math.min(
      Number.parseFloat(getComputedStyle(date).borderTopLeftRadius),
      box.width / 2,
      box.height / 2,
    )
    const toScreen = path.getScreenCTM()
    if (toScreen === null) throw new Error('the ring is not drawn')
    const length = path.getTotalLength()
    let least = Number.POSITIVE_INFINITY
    for (let step = 0; step <= 600; step += 1) {
      const point = path.getPointAtLength((length * step) / 600).matrixTransform(toScreen)
      const across = Math.abs(point.x - (box.left + box.width / 2)) - (box.width / 2 - radius)
      const down = Math.abs(point.y - (box.top + box.height / 2)) - (box.height / 2 - radius)
      const outside = Math.hypot(Math.max(across, 0), Math.max(down, 0)) + Math.min(Math.max(across, down), 0) - radius
      least = Math.min(least, outside)
    }
    return least
  })
}

test('PL3d a first short day that is also the back-on-track day, at 320, 360 and 1280: the pencil ring clears the green ring and every letter, chosen or not', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL3d reads the two rings; PL3 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await typePayOnFirstShortDay(page)
  const first = page.getByRole('button', { name: /first short day/ })
  await expect(first).toHaveCount(1)
  await expect(first).toHaveAccessibleName(/^Day 11, Fri Dec 11,.*back on track if my income arrives/)
  await expect(first).toContainText('−$10 short')
  await expect(first.locator('[data-cell-date]')).toHaveCSS('border-top-color', 'rgb(31, 107, 74)')
  for (const width of [320, 360, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await first.scrollIntoViewIfNeeded()
    await expect(first.locator('path:visible')).toHaveCount(1)
    if (width < 1024) {
      // Round the date: the pencil loop goes round the whole green ring.
      const ring = await boxOf(first.locator('svg:visible'))
      const date = await boxOf(first.locator('[data-cell-date]'))
      expect(ring.y, `${width}: the loop starts above the green ring`).toBeLessThan(date.y)
      expect(ring.y + ring.height, `${width}: the loop ends below the green ring`).toBeGreaterThan(date.y + date.height)
      expect(ring.x).toBeLessThan(date.x)
      expect(ring.x + ring.width).toBeGreaterThan(date.x + date.width)
      const cell = await boxOf(first)
      expect(ring.x, `${width}: the loop stays in the day`).toBeGreaterThanOrEqual(cell.x)
      expect(ring.x + ring.width).toBeLessThanOrEqual(cell.x + cell.width)
    }
    for (const chosen of [false, true]) {
      if (chosen) {
        await first.click()
        await expect(region(page, 'Day 11, Fri Dec 11')).toBeVisible()
      }
      const state = `${width}, ${chosen ? 'chosen' : 'not chosen'}`
      // More than half the 2.5 pixel pencil line clear of the green ring's 3 pixel edge, and of every letter.
      expect(await greenRingClearance(first), `${state}: the pencil clears the green ring`).toBeGreaterThan(1.75)
      const letters = await ringClearance(first)
      expect(letters.letters).toBeGreaterThanOrEqual(8)
      expect(letters.spread).toBeGreaterThan(0.9)
      expect(letters.least, `${state}: the pencil clears the letters`).toBeGreaterThan(1.75)
    }
    await page.getByRole('button', { name: 'Back to how long it lasts', exact: true }).click()
  }
})

test('PL4 never short: no day carries the ring', async ({ page, a11y }) => {
  await typeNeverShort(page)
  await expect(calendar(page)).toBeVisible()
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  await expect(calendar(page).locator('svg')).toHaveCount(0)
  await expect(calendar(page).getByRole('button', { name: /first short day/ })).toHaveCount(0)
  await a11y.check('picture/filled')
})

test('PL5 with reduced motion nothing on the picture moves: no day inks in, no ring draws and no figure flashes', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL5 reads the animations; PL1 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  await expect(calendar(page)).toBeVisible()
  await day(page, 'Day 5, Sat Dec 5').click()
  await day(page, 'Day 11, Fri Dec 11').click()
  await expect(region(page, 'Day 11, Fri Dec 11')).toBeVisible()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('PL6 the days ink in when the grid appears, at most 42 days apart, and the ring draws round the first short day', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PL6 reads the animations; PL1 checks the picture')
    await loadDana(page)
    const names = await calendar(page).evaluate((table) =>
      [...table.querySelectorAll('tbody td')].map((cell) =>
        cell.getAnimations().map((animation) => (animation instanceof CSSAnimation ? animation.animationName : '')),
      ),
    )
    expect(names).toHaveLength(21)
    for (const found of names) expect(found.join(' ')).toMatch(/ink-in/)
    // Six weeks of seven days at most: the last day waits 5 weeks of 98 milliseconds and 6 days of 14.
    const delays = await calendar(page).evaluate((table) =>
      [...table.querySelectorAll('tbody td')].map((cell) => Number.parseFloat(getComputedStyle(cell).animationDelay)),
    )
    expect(Math.max(...delays)).toBeLessThanOrEqual(0.574)
    const ring = day(page, 'Day 11, Fri Dec 11').locator('path:visible')
    expect(
      await ring.evaluate((path) =>
        path.getAnimations().map((a) => (a instanceof CSSAnimation ? a.animationName : '')),
      ),
    ).toEqual([expect.stringMatching(/ring-draw/)])
    // Once drawn, choosing a day does not ink the days in again.
    await page.waitForTimeout(1200)
    await day(page, 'Day 5, Sat Dec 5').click()
    expect(
      await calendar(page).evaluate((table) =>
        table.getAnimations({ subtree: true }).filter((animation) => animation.playState !== 'finished'),
      ),
    ).toHaveLength(0)
  })

  test('PL7 a figure of the chosen day flashes when another day takes its place, and not when the first day opens', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PL7 reads the animations; PL1 checks the picture')
    await loadDana(page)
    await page.waitForTimeout(1200)
    const leftover = page.locator('[data-day-panel] dd').last().locator('strong')
    const flashes = async (): Promise<string[]> =>
      leftover.evaluate((element) =>
        element.getAnimations().map((animation) => (animation instanceof CSSAnimation ? animation.animationName : '')),
      )
    await day(page, 'Day 5, Sat Dec 5').click()
    await expect(leftover).toHaveText('$53')
    expect(await flashes()).toEqual([])
    await day(page, 'Day 11, Fri Dec 11').click()
    await expect(leftover).toHaveText('−$7 short')
    expect(await flashes()).toEqual([expect.stringMatching(/flash/)])
  })
})

test('PL8 the ways on keep their order: My week sheet, the blank sheet, then the four links', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL8 reads the order of the buttons; PL1 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  await expect(page.locator('[data-picture-actions] button')).toHaveText([
    'My week sheet',
    'Print a blank week sheet',
    'Update from today',
    'Record what happened',
    'Change my money and costs',
    'Back to start',
  ])
  const sheet = await boxOf(page.getByRole('button', { name: 'My week sheet', exact: true }))
  const blank = await boxOf(page.getByRole('button', { name: 'Print a blank week sheet', exact: true }))
  expect(blank.x).toBeGreaterThan(sheet.x + sheet.width)
})

const sideColumn = (page: Page) => page.locator('[data-side-column]')
const position = (page: Page) => sideColumn(page).evaluate((element) => getComputedStyle(element).position)

test('PL9 at 1280 by 800 the side column stays in view as the rest of the picture scrolls past', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  await page.getByRole('button', { name: 'My week sheet', exact: true }).scrollIntoViewIfNeeded()
  const side = await boxOf(sideColumn(page))
  expect(Math.round(side.y)).toBe(16)
  expect(side.y + side.height).toBeLessThanOrEqual(800)
  await expect(region(page, 'How long it lasts')).toBeInViewport()
  await a11y.check('picture/fictional')
})

test('PL10 the side column does not stick when it is taller than the window, or below 64em', async ({ page, a11y }) => {
  a11y.notApplicable('PL10 reads the position of the side column; PL9 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  // A short window: the side no longer fits, so it scrolls with the page and every part of it can be reached.
  await page.setViewportSize({ width: 1280, height: 420 })
  await expect.poll(() => position(page)).not.toBe('sticky')
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect.poll(() => position(page)).toBe('sticky')
  // A chosen day's panel makes the side taller: in a window it does not fit, the side scrolls with the page.
  await page.setViewportSize({ width: 1280, height: 600 })
  await day(page, 'Day 11, Fri Dec 11').click()
  await expect(region(page, 'Day 11, Fri Dec 11')).toBeVisible()
  const tall = await boxOf(sideColumn(page))
  expect(tall.height).toBeGreaterThan(600 - 32)
  await expect.poll(() => position(page)).not.toBe('sticky')
  for (const width of [1023, 360]) {
    await page.setViewportSize({ width, height: 2000 })
    await expect.poll(() => position(page), `${width} wide`).not.toBe('sticky')
  }
})

test('PL11 opening Total costs in the stuck side, far down the page, keeps the fold in sight once the side stops sticking', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL11 reads where the fold lands; PL9 checks the picture')
  // At 1280 by 700 the closed side fits the window, and the side with Total costs open does not.
  await page.setViewportSize({ width: 1280, height: 700 })
  await loadDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  await region(page, 'Food help you can ask for').evaluate((element) => element.scrollIntoView({ block: 'start' }))
  expect(Math.round((await boxOf(sideColumn(page))).y)).toBe(16)
  const summary = page.locator('[data-side-column] summary')
  await expect(summary).toHaveText(/^Total costs/)
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(summary.locator('..')).toHaveAttribute('open', '')
  await expect.poll(() => position(page)).not.toBe('sticky')
  await expect(summary).toBeFocused()
  await expect(summary).toBeInViewport()
})

test('PL11b opening Total costs with a pointer click that does not focus it, as in Safari, keeps the fold in sight once the side stops sticking', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL11b reads where the fold lands; PL9 checks the picture')
  await page.setViewportSize({ width: 1280, height: 700 })
  await loadDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  await region(page, 'Food help you can ask for').evaluate((element) => element.scrollIntoView({ block: 'start' }))
  expect(Math.round((await boxOf(sideColumn(page))).y)).toBe(16)
  const summary = page.locator('[data-side-column] summary')
  await expect(summary).toHaveText(/^Total costs/)
  // Safari, and Firefox on macOS, do not focus a summary on a mouse click. Focus is put on the page itself, and the press
  // of the mouse is kept from moving it, so focus is outside the side in every browser.
  await summary.evaluate((element) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    element.addEventListener('mousedown', (event) => event.preventDefault(), { once: true })
  })
  await summary.click()
  await expect(summary.locator('..')).toHaveAttribute('open', '')
  await expect(summary).not.toBeFocused()
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
  await expect.poll(() => position(page)).not.toBe('sticky')
  await expect(summary).toBeInViewport()
})

test('PL11d a window made shorter after acting in the side does not pull the page back to that control', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL11d reads the scroll position; PL9 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  // The person last acted on Total costs, which stays closed, then read on down the page by scrolling alone.
  const summary = page.locator('[data-side-column] summary')
  await summary.focus()
  await region(page, 'Food help you can ask for').evaluate((element) => element.scrollIntoView({ block: 'start' }))
  const scrolled = await page.evaluate(() => window.scrollY)
  expect(scrolled).toBeGreaterThan(200)
  // The window gets shorter than the side, as with a resize or a zoom. The side stops sticking because the room shrank,
  // not because the side grew, so the page stays where the person was reading.
  await page.setViewportSize({ width: 1280, height: 500 })
  await expect.poll(() => position(page)).not.toBe('sticky')
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
})

test('PL11c choosing a day in the calendar while the side is stuck, with focus left in the side, keeps the page and the chosen day where they were', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL11c reads where the chosen day lands; PL9 checks the picture')
  // At 1280 by 700 the side with How long it lasts fits the window, and the side with the day's panel does not.
  await page.setViewportSize({ width: 1280, height: 700 })
  await loadDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  // Focus is left on Total costs, as after using it from the keyboard, and Day 11 is at the top of the window, so Total
  // costs' own place in the page is above the window.
  const summary = page.locator('[data-side-column] summary')
  await summary.focus()
  const first = day(page, 'Day 11, Fri Dec 11')
  await first.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  expect(Math.round((await boxOf(sideColumn(page))).y)).toBe(16)
  const before = await boxOf(first)
  const scrolled = await page.evaluate(() => window.scrollY)
  // As in Safari, the click does not focus the day, so focus stays on Total costs.
  await first.evaluate((element) => {
    element.addEventListener('mousedown', (event) => event.preventDefault(), { once: true })
  })
  await first.click()
  await expect(region(page, 'Day 11, Fri Dec 11')).toBeVisible()
  await expect(summary).toBeFocused()
  await expect.poll(() => position(page)).not.toBe('sticky')
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
  expect(Math.round((await boxOf(first)).y)).toBe(Math.round(before.y))
  await expect(first).toBeInViewport({ ratio: 1 })
})
