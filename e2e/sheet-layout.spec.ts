// e2e/sheet-layout.spec.ts
// Browser suite sheet-layout: rows SL1 to SL8 of ticket 55, stage E, the sheet preview in the redesign mockup's look.
// Ticket 56, stage D: My week sheet is one screen. From 64em its ticks and actions sit in a column of 18.75rem beside a desk
// that holds the white paper, and the sheet on it is drawn smaller so a whole week fits; below 64em the column comes first
// and the desk under it, and a week scrolls inside its named scroll area. The blank sheet and the route cards keep the
// preview screen of ticket 55, with its own two steps. The page order, the screen order and the Tab order are the same at
// every width, and on paper there is no desk, no shadow and no white box: the printed sheet is the one it was. The clock is
// fixed at 2026-12-01 noon and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { openWeekSheet } from './support/picture-helpers.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const desk = (page: Page) => page.locator('[data-desk]')
const paper = (page: Page) => page.locator('[data-sheet-strip]').locator('..')
const controls = (page: Page) => page.locator('[data-sheet-controls]')

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openDanaPreview(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  await openWeekSheet(page)
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('SL1 from 64em the controls are a column beside the desk, under the heading, and the paper is white on the desk', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDanaPreview(page)
  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    const [title, column, table, sheet] = await Promise.all(
      [heading(page, 'My week sheet'), controls(page), desk(page), paper(page)].map(boxOf),
    )
    if (title === undefined || column === undefined || table === undefined || sheet === undefined)
      throw new Error('a part is missing')
    expect(column.y, `${width}: the controls are under the heading`).toBeGreaterThan(title.y + title.height - 1)
    expect(Math.abs(column.y - table.y), `${width}: the desk starts level with the controls`).toBeLessThanOrEqual(1)
    expect(table.x, `${width}: the desk is right of the controls`).toBeGreaterThanOrEqual(column.x + column.width + 32)
    expect(Math.abs(column.width - 300), `${width}: the controls are 18.75rem`).toBeLessThanOrEqual(1)
    // The sheet sits inside the desk with room on both sides. (The paper's own 47.5rem cap is never reached inside the
    // 72rem column, so it is not asserted here.)
    expect(sheet.x).toBeGreaterThan(table.x)
    expect(sheet.x + sheet.width).toBeLessThan(table.x + table.width)
    expect(await sideways(page)).toBe(0)
  }
  const look = await paper(page).evaluate((element) => {
    const table = element.closest('[data-desk]')
    // The white paper is the box that holds the sheet, inside the desk.
    const style = getComputedStyle(element.parentElement ?? element)
    return {
      paper: style.backgroundColor,
      shadow: style.boxShadow,
      desk: table === null ? '' : getComputedStyle(table).backgroundColor,
    }
  })
  expect(look.paper).toBe('rgb(255, 255, 255)')
  expect(look.desk).toBe('rgb(217, 211, 194)')
  expect(look.shadow).not.toBe('none')
  await a11y.check('week-sheet/fictional')
})

test('SL2 below 64em the controls come first and the desk under them, with no sideways scroll', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL2 measures the layout; SL1 checks the preview')
  await page.setViewportSize({ width: 390, height: 844 })
  await openDanaPreview(page)
  for (const width of [1023, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const [column, table, sheet] = await Promise.all([controls(page), desk(page), paper(page)].map(boxOf))
    if (column === undefined || table === undefined || sheet === undefined) throw new Error('a part is missing')
    expect(table.y, `${width}: the desk is under the controls`).toBeGreaterThan(column.y + column.height - 1)
    expect(Math.abs(table.x - column.x), `${width}: one column`).toBeLessThanOrEqual(1)
    expect(sheet.x).toBeGreaterThan(table.x)
    expect(await sideways(page), `${width}: no sideways scroll`).toBe(0)
  }
})

test('SL3 the Tab order is the page order at 1280 and 390: the controls, then the parts of the paper that scroll', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL3 walks the stops; SL1 checks the preview')
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await openDanaPreview(page)
    const walked = (await walkStops(page)).map((stop) => stop.name)
    expect(walked, `${width}`).toEqual(await domStops(page))
    // The six ticks come first, then the buttons beside the paper in the order of the screen.
    const at = walked.indexOf('Print this sheet')
    expect(at, `${width}: the ticks come before Print`).toBeGreaterThanOrEqual(5)
    expect(walked.slice(at, at + 8), `${width}`).toEqual([
      'Print this sheet',
      'Save options',
      'Back to my money picture',
      'Change my money and costs',
      'Use a blank handwriting sheet',
      'Record what happened',
      'Copy by hand instead',
      'Back to start',
    ])
  }
})

test('SL4 on paper there is no desk, no shadow and no white box round the sheet, and the controls are gone', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL4 reads print media; SL1 checks the preview')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDanaPreview(page)
  await page.emulateMedia({ media: 'print' })
  const look = await paper(page).evaluate((element) => {
    const table = element.closest('[data-desk]')
    const holder = element.parentElement
    const d = table === null ? null : getComputedStyle(table)
    const h = holder === null ? null : getComputedStyle(holder)
    return {
      deskFill: d?.backgroundColor,
      deskImage: d?.backgroundImage,
      deskPadding: d?.paddingLeft,
      holderShadow: h?.boxShadow,
      holderPadding: h?.paddingLeft,
      holderFill: h?.backgroundColor,
      sheetShadow: getComputedStyle(element).boxShadow,
    }
  })
  expect(['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)']).toContain(look.deskFill)
  expect(look.deskImage).toBe('none')
  expect(look.deskPadding).toBe('0px')
  expect(look.holderShadow).toBe('none')
  expect(look.holderPadding).toBe('0px')
  expect(['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)']).toContain(look.holderFill)
  expect(look.sheetShadow).toBe('none')
  await expect(controls(page)).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
})

test('SL5 the blank sheet takes the same desk and column, and the sheet stays the parent of its strip', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL5 measures the layout; the blank sheet is checked in blank-print')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openStart(page)
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  const [column, table] = await Promise.all([controls(page), desk(page)].map(boxOf))
  if (column === undefined || table === undefined) throw new Error('a part is missing')
  expect(table.x).toBeGreaterThanOrEqual(column.x + column.width + 32)
  await expect(desk(page).locator('[data-sheet-strip]')).toHaveCount(1)
  expect(await sideways(page)).toBe(0)
})

test('SL6 the controls keep one line each, in page order, and the print button fills the column from 64em', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL6 measures the controls; SL1 checks the preview')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDanaPreview(page)
  const column = await boxOf(controls(page))
  const print = await boxOf(page.getByRole('button', { name: 'Print this sheet', exact: true }))
  expect(Math.abs(print.width - column.width)).toBeLessThanOrEqual(1)
  const boxes = await controls(page)
    .getByRole('button')
    .evaluateAll((elements) =>
      elements.map((element) => {
        const { top, bottom, height } = element.getBoundingClientRect()
        return { top, bottom, height }
      }),
    )
  for (const [index, box] of boxes.entries()) {
    const next = boxes[index + 1]
    if (next !== undefined) expect(next.top).toBeGreaterThanOrEqual(box.bottom)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
})

/** The parts of the sheet that must show whole: each column head of the calendar or of the blank sheet's day table, and
 *  each short day's cell, measured against the white paper, with the scroll area's own sideways overflow. */
const fitOf = (page: Page) =>
  page.evaluate(() => {
    const strip = document.querySelector('[data-sheet-strip]')
    const white = strip?.parentElement?.parentElement
    if (white === null || white === undefined) throw new Error('no paper')
    const edge = white.getBoundingClientRect()
    const scrollers = [...document.querySelectorAll('main section[aria-label][tabindex="0"]')].filter((element) =>
      /^(Money left at the end of each day|Day by day)/.test(element.getAttribute('aria-label') ?? ''),
    )
    const outside: string[] = []
    for (const scroller of scrollers) {
      for (const part of scroller.querySelectorAll('th, td[data-cell-short]')) {
        const { left, right } = part.getBoundingClientRect()
        if (left < edge.left - 0.5 || right > edge.right + 0.5)
          outside.push(`${(part.textContent ?? '').trim().slice(0, 20)} ${left.toFixed(1)}-${right.toFixed(1)}`)
      }
    }
    return {
      scrollers: scrollers.length,
      heads: scrollers.reduce((count, scroller) => count + scroller.querySelectorAll('th').length, 0),
      shortCells: scrollers.reduce(
        (count, scroller) => count + scroller.querySelectorAll('td[data-cell-short]').length,
        0,
      ),
      overflow: scrollers.map((scroller) => scroller.scrollWidth - scroller.clientWidth),
      outside,
    }
  })

test('SL7 from 64em to 80em the controls are beside the desk, one per line, and the desk holds a paper a week wide', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL7 measures the layout; SL1 checks the preview')
  await page.setViewportSize({ width: 1024, height: 800 })
  await openDanaPreview(page)
  for (const width of [1024, 1279]) {
    await page.setViewportSize({ width, height: 800 })
    const [column, table] = await Promise.all([controls(page), desk(page)].map(boxOf))
    if (column === undefined || table === undefined) throw new Error('a part is missing')
    expect(table.x, `${width}: the desk is right of the controls`).toBeGreaterThanOrEqual(column.x + column.width + 32)
    expect(Math.abs(table.y - column.y), `${width}: level`).toBeLessThanOrEqual(1)
    const boxes = await controls(page)
      .getByRole('button')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom } = element.getBoundingClientRect()
          return { top, bottom }
        }),
      )
    for (const [index, box] of boxes.entries()) {
      const next = boxes[index + 1]
      if (next !== undefined) expect(next.top, `${width}: one control a line`).toBeGreaterThanOrEqual(box.bottom)
    }
    expect(await sideways(page), `${width}`).toBe(0)
  }
})

test('SL8 from 64em a whole week shows on the paper, for Dana and the blank sheet, and below 64em the week scrolls', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL8 measures the paper; SL1 checks the preview and blank-print the blank sheet')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDanaPreview(page)
  for (const sheet of ['Dana', 'blank']) {
    if (sheet === 'blank') {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.getByRole('button', { name: 'Use a blank handwriting sheet', exact: true }).click()
      await expect(heading(page, 'Blank week sheet')).toBeFocused()
    }
    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const fit = await fitOf(page)
      expect(fit.scrollers, `${sheet} at ${width}`).toBe(1)
      expect(fit.heads, `${sheet} at ${width}: the column heads`).toBeGreaterThanOrEqual(sheet === 'Dana' ? 7 : 5)
      if (sheet === 'Dana') expect(fit.shortCells, `${sheet} at ${width}: the short days`).toBe(14)
      expect(fit.outside, `${sheet} at ${width}: parts outside the paper`).toEqual([])
      expect(fit.overflow, `${sheet} at ${width}: the week does not scroll`).toEqual([0])
    }
    await page.setViewportSize({ width: 360, height: 800 })
    const narrow = await fitOf(page)
    expect(narrow.overflow[0] ?? 0, `${sheet} at 360: the week scrolls in its own area`).toBeGreaterThan(0)
  }
})

test('SL9 each tick is a bold title over a 15 pixel soft description tied to its box, and the side column sticks only while it fits', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL9 measures the ticks; SL1 checks the screen')
  await page.setViewportSize({ width: 1280, height: 900 })
  await openDanaPreview(page)
  const group = page.getByRole('group', { name: 'What prints on my sheet' })
  const title = group.getByText('Assets', { exact: true })
  expect(await title.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
  const words = group.getByText('Counted money, and the day it was counted.', { exact: true })
  const look = await words.evaluate((element) => {
    const style = getComputedStyle(element)
    return { size: style.fontSize, color: style.color }
  })
  expect(look.size).toBe('15px')
  expect(look.color).toBe('rgb(72, 81, 100)')
  // The description describes the box and is no part of its name.
  const box = group.getByRole('checkbox', { name: 'Assets', exact: true })
  await expect(box).toHaveAccessibleDescription('Counted money, and the day it was counted.')
  // A row is padded 12 pixels, and a description never starts above the bottom of its title, wrapped or not.
  const row = group.locator('small').first().locator('..')
  expect(await row.evaluate((element) => getComputedStyle(element).paddingTop)).toBe('12px')
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const clash = await group.evaluate((element) =>
      [...element.querySelectorAll('small')].flatMap((description) => {
        const label = description.previousElementSibling
        if (label === null) return []
        const gap = description.getBoundingClientRect().top - label.getBoundingClientRect().bottom
        return gap < 0 ? [`${description.textContent}: ${gap}`] : []
      }),
    )
    expect(clash, `${width}: a description starts inside its title`).toEqual([])
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  // The side column is marked, and it is sticky only while it is no taller than the window.
  const column = page.locator('[data-side-column]')
  await expect(column).toHaveCount(1)
  const fits = await column.evaluate((element) => element.getBoundingClientRect().height <= window.innerHeight)
  const position = await column.evaluate((element) => getComputedStyle(element).position)
  expect(position).toBe(fits ? 'sticky' : 'relative')
  const tallHeight = await column.evaluate((element) =>
    Math.max(1700, Math.ceil(element.getBoundingClientRect().height) + 260),
  )
  await page.setViewportSize({ width: 1280, height: tallHeight })
  await expect(column).toHaveCSS('position', 'sticky')
  // Below 64em the ticks come first and are not sticky.
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(column).toHaveCSS('position', 'static')
})

test('SL10 the fictional stamp sits on the paper on screen at 1280, 1024 and 390, clear of the words of the strip, and is not on paper', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SL10 measures the stamp; K1 of week-sheet checks the words')
  await page.setViewportSize({ width: 1280, height: 900 })
  await openDanaPreview(page)
  for (const width of [1280, 1024, 390]) {
    await page.setViewportSize({ width, height: 900 })
    const stamp = page.locator('[data-paper-stamp]')
    await expect(stamp).toBeVisible()
    await expect(stamp).toHaveText('FICTIONAL: DANA')
    await expect(stamp).toHaveAttribute('aria-hidden', 'true')
    const [mark, sheet] = await Promise.all([boxOf(stamp), boxOf(paper(page))])
    expect(mark.x + mark.width, `${width}: inside the paper`).toBeLessThanOrEqual(sheet.x + sheet.width + 2)
    // The stamp and the words of the strip do not overlap. The strip is a full-width block, so its words are measured
    // with a range over its text and not the block's own box.
    const covered = await page.locator('[data-sheet-strip]').evaluate((strip, box) => {
      const range = document.createRange()
      range.selectNodeContents(strip)
      return [...range.getClientRects()].some(
        (line) =>
          box.y < line.bottom && box.y + box.height > line.top && box.x < line.right && box.x + box.width > line.left,
      )
    }, mark)
    expect(covered, `${width}: the stamp covers the strip's words`).toBe(false)
  }
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-paper-stamp]')).toBeHidden()
})
