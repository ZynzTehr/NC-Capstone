// e2e/guest-review-fixes.spec.ts
// Browser suite guest-review-fixes: ticket 12, stage fixes-A. The layout and accessibility faults of the 2026-12-08 review walk
// (reports review-12 and review-24), one row each, in Chromium and WebKit, on the built `out/` folder under the privacy guard.
// The clock is Day 1, Tue Dec 1, 2026 at noon and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, expectPicture, heading, openAt } from './support/a11y-states.ts'
import { aboutDialog, openAbout } from './support/about-dialog.ts'
import { entryCounter } from './support/entry-count.ts'
import { pressTab } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import {
  calendarDayButtons,
  expandListDay,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { readPng } from './support/png-pixels.ts'
import { DAY_1 as FIRST_DAY, addCost, press, typeBalances } from './support/typed-dana.ts'
import { DOCK_NAME, dock, panel } from './support/wren.ts'

const DAY_1 = '2026-12-01'

async function loadDana(page: Page): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Sets the root text size, as the review walk did, so 200 percent text is read at any viewport. */
const setTextSize = (page: Page, percent: number) =>
  page.evaluate((size) => {
    document.documentElement.style.fontSize = `${size}%`
  }, percent)

const noSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

// ----------------------------------------------------------------------------------------------------------------- RA1

test.describe('RA1 review-12 F-01: About and limits at 320 by 640 with 200 percent text', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('RA1a the title is on lines of whole words above Close, Close is at least 44 by 44, and the text shows and scrolls', async ({
    page,
    a11y,
  }) => {
    await openAt(page, DAY_1)
    await setTextSize(page, 200)
    await openAbout(page)
    const dialog = aboutDialog(page)
    const close = dialog.getByRole('button', { name: 'Close', exact: true })
    const read = await page.evaluate(() => {
      const h2 = document.querySelector('dialog[open] h2')
      const button = [...document.querySelectorAll('dialog[open] button')].find((b) => b.textContent === 'Close')
      const text = document.querySelector('dialog[open] section[aria-label="About and limits, the text"]')
      if (h2 === null || button === undefined || text === null) throw new Error('the dialog parts are missing')
      const range = document.createRange()
      range.selectNodeContents(h2)
      const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
      const words = (h2.textContent ?? '').split(' ').length
      const box = h2.getBoundingClientRect()
      return {
        lines,
        words,
        titleWidth: box.width,
        titleBottom: box.bottom,
        closeTop: button.getBoundingClientRect().top,
        bodyHeight: text.getBoundingClientRect().height,
        scrolls: text.scrollHeight > text.clientHeight,
        windowHeight: innerHeight,
      }
    })
    // Whole words: no more lines than the title has words, and a line is wide enough for a word of the title.
    expect(read.lines, 'lines of the title').toBeLessThanOrEqual(read.words)
    expect(read.titleWidth, 'width of the title').toBeGreaterThanOrEqual(150)
    // Title above Close.
    expect(read.closeTop, 'Close sits under the title').toBeGreaterThanOrEqual(read.titleBottom - 1)
    const closeBox = await close.boundingBox()
    expect(closeBox?.width ?? 0).toBeGreaterThanOrEqual(44)
    expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44)
    // The text has room: a third of the window or more, and it scrolls.
    expect(read.bodyHeight, 'the text shows').toBeGreaterThanOrEqual(read.windowHeight / 3)
    expect(read.scrolls).toBe(true)
    expect(await noSideways(page)).toBe(0)
    a11y.notApplicable('RA1a measures the head and the body of the dialog that the accessibility suite checks')
  })

  test('RA1b at 100 percent text and 390 wide the head still has the title and Close on one row', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openAt(page, DAY_1)
    await openAbout(page)
    const dialog = aboutDialog(page)
    const title = await dialog.getByRole('heading', { name: 'About and limits', exact: true }).boundingBox()
    const close = await dialog.getByRole('button', { name: 'Close', exact: true }).boundingBox()
    expect(close?.y ?? 0, 'Close beside the title').toBeLessThan((title?.y ?? 0) + (title?.height ?? 0))
    a11y.notApplicable('RA1b reads two boxes')
  })
})

// ----------------------------------------------------------------------------------------------------------------- RA2

test.describe('RA2 review-12 F-02: choosing a day in the daily plan shows its full breakdown receipt', () => {
  for (const [width, height] of [
    [390, 844],
    [320, 640],
    [768, 1024],
    [1280, 900],
  ] as const) {
    test(`RA2a at ${width}: choosing Sat Dec 5 updates the day receipt cleanly with zero sideways scroll`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height })
      await loadDana(page)
      await openDailyPlan(page, width < 768 ? 'list' : 'calendar')
      if (width < 768) {
        const dayPanel = await expandListDay(page, 'Sat Dec 5')
        await expect(dayPanel).toBeVisible()
        await expect(dayPanel).toContainText('Family contribution')
        await expect(dayPanel).toContainText('$53 left')
      } else {
        await calendarDayButtons(page)
          .filter({ hasText: /^Sat Dec 5\b/ })
          .click()
        const receipt = page.locator('[data-day-panel]')
        await expect(receipt).toBeVisible()
        await expect(receipt).toContainText('Saturday, Dec 5')
        await expect(receipt).toContainText('Family contribution')
        await expect(receipt).toContainText('$53 left')
      }
      expect(await noSideways(page)).toBe(0)
      a11y.notApplicable('RA2a reads the day receipt that the accessibility suite checks')
    })
  }
})

// ----------------------------------------------------------------------------------------------------------------- RA3

/** Types a balance and one cost on the Enter screen and opens the picture: the day figures run to four and five digits. */
async function typeBigFigures(page: Page, cash: string, cost: Parameters<typeof addCost>[2]): Promise<void> {
  await openAt(page, DAY_1)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, cost)
  await submitEnter(page)
}

const rent = (amount: string) => ({ label: 'Rent', amount, day: 'Day 3, Thu Dec 3', permitted: 'Cash only' }) as const

test.describe('RA3 four and five digit figures stay legible with zero sideways scroll on phones', () => {
  for (const width of [390, 320]) {
    test(`RA3d at ${width}: $1,000+, five-digit balances, and large shortfalls stay inside the screen with no overflow`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      const food = { label: 'Food', amount: '10', when: 'Every day', first: FIRST_DAY, permitted: 'Cash only' } as const
      for (const { name, cash, cost } of [
        { name: '$1,000 and more', cash: '1250', cost: food },
        { name: 'five digits', cash: '12400', cost: food },
        { name: 'four digit negative', cash: '100', cost: rent('1200') },
        { name: 'three digit negative', cash: '100', cost: rent('700') },
      ]) {
        await typeBigFigures(page, cash, cost)
        await openDailyPlan(page, 'list')
        await expect(page.locator('#full-daily-plan')).toContainText('Dec 14')
        expect(await noSideways(page), name).toBe(0)
        await page.goto('about:blank')
      }
      a11y.notApplicable('RA3d measures the boxes of the picture that the accessibility suite checks')
    })
  }
})

// ----------------------------------------------------------------------------------------------------------------- RA4

/** The mean brightness (0 to 255) of a 2 pixel wide strip of a screenshot of one box, `inset` pixels in from its left or right edge. */
async function stripBrightness(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
  at: 'left' | 'right',
  inset: number,
): Promise<number> {
  const clip = {
    x: at === 'left' ? box.x + inset : box.x + box.width - inset - 2,
    y: box.y,
    width: 2,
    height: box.height,
  }
  const pixels = readPng(await page.screenshot({ clip }))
  let total = 0
  let count = 0
  for (let y = 0; y < pixels.height; y += 1) {
    for (let x = 0; x < pixels.width; x += 1) {
      const [r, g, b] = pixels.at(x, y)
      total += (r + g + b) / 3
      count += 1
    }
  }
  return total / count
}

test.describe('RA4 review-12 F-05, review-24 F1: the week sheet preview on a phone shows that its wide parts scroll', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('RA4a the calendar and the lines to copy are named regions a keyboard can reach, shaded at the edge that has more behind it', async ({
    page,
    a11y,
  }, info) => {
    // A screenshot in WebKit makes the browser report a stylesheet message to the guard (the walk found the same), so the pixels are
    // read in Chromium; RA4c reads the shade's style in both.
    test.skip(info.project.name === 'webkit', 'a WebKit screenshot trips the privacy guard with a stylesheet message')
    await loadDana(page)
    await openWeekSheet(page)
    for (const name of ['Money left at the end of each day', 'To continue on the website, the lines to copy']) {
      const region = page.getByRole('region', { name })
      await region.evaluate((element) => element.scrollIntoView({ block: 'start' }))
      expect(await region.getAttribute('tabindex'), `${name} is a tab stop`).toBe('0')
      const wide = await region.evaluate((element) => element.scrollWidth - element.clientWidth)
      expect(wide, `${name} scrolls sideways here`).toBeGreaterThan(40)
      const box = await region.boundingBox()
      if (box === null) throw new Error('no box')
      // A strip along the top of the region: the caption row has no text at its right end.
      const band = { x: box.x, y: box.y + 1, width: box.width, height: 8 }
      // Not scrolled: more to the right, nothing to the left.
      const rightAtStart = await stripBrightness(page, band, 'right', 1)
      const rightInside = await stripBrightness(page, band, 'right', 40)
      expect(rightInside - rightAtStart, `${name}: the right edge is shaded at the start`).toBeGreaterThan(6)
      const leftAtStart = await stripBrightness(page, band, 'left', 1)
      expect(leftAtStart, `${name}: the left edge is not shaded at the start`).toBeGreaterThan(rightAtStart + 6)
      // Scrolled to the end: the shade is at the left edge.
      await region.evaluate((element) => {
        element.scrollLeft = element.scrollWidth
      })
      const leftAtEnd = await stripBrightness(page, band, 'left', 1)
      const leftInside = await stripBrightness(page, band, 'left', 40)
      expect(leftInside - leftAtEnd, `${name}: the left edge is shaded at the end`).toBeGreaterThan(6)
      const rightAtEnd = await stripBrightness(page, band, 'right', 1)
      expect(rightAtEnd, `${name}: the right edge is not shaded at the end`).toBeGreaterThan(leftAtEnd + 6)
    }
    a11y.notApplicable('RA4a reads pixels at the edge of a region')
  })

  test('RA4c in both browsers the two wide parts carry the shade, and a part that does not scroll is covered', async ({
    page,
    a11y,
  }) => {
    await loadDana(page)
    await openWeekSheet(page)
    for (const name of ['Money left at the end of each day', 'To continue on the website, the lines to copy']) {
      const region = page.getByRole('region', { name })
      const image = await region.evaluate((element) => getComputedStyle(element).backgroundImage)
      expect(image.match(/gradient/g)?.length, `${name}: shade and covers`).toBe(4)
    }
    a11y.notApplicable('RA4c reads a style')
  })

  test('RA4b the printed paper is not changed: no shade in print and no scroll box', async ({ page, a11y }) => {
    await loadDana(page)
    await openWeekSheet(page)
    await page.emulateMedia({ media: 'print' })
    const found = await page.evaluate(() =>
      [...document.querySelectorAll('[data-sheet-strip]')]
        .map((strip) => strip.parentElement)
        .flatMap((sheet) => [...(sheet?.querySelectorAll('section[tabindex="0"]') ?? [])])
        .map((region) => {
          const style = getComputedStyle(region)
          return { overflowX: style.overflowX, image: style.backgroundImage }
        }),
    )
    expect(found.length).toBeGreaterThan(0)
    for (const region of found) {
      expect(region.overflowX).toBe('visible')
      expect(region.image).toBe('none')
    }
    a11y.notApplicable('RA4b reads the print style')
  })
})

// ----------------------------------------------------------------------------------------------------------------- RA5

type Box = { left: number; right: number; top: number; bottom: number }

/** The box of the open panel, or of the dock when the panel is shut, or null. */
async function wrenBox(page: Page): Promise<Box | null> {
  return page.evaluate(() => {
    const open = document.querySelector('[data-wren="panel"]')
    const corner = document.querySelector('[data-wren="dock"]')
    const drawn =
      open instanceof HTMLElement && !open.hidden
        ? open
        : corner instanceof HTMLElement && !corner.hidden
          ? corner
          : null
    if (drawn === null) return null
    const rect = drawn.getBoundingClientRect()
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
  })
}

/** The focused element's box and name, and whether it is one of Wren's own parts. */
async function focusedBox(page: Page): Promise<(Box & { name: string; inWren: boolean }) | null> {
  return page.evaluate(() => {
    const at = document.activeElement
    if (at === null || at === document.body) return null
    const rect = at.getBoundingClientRect()
    return {
      name: at.getAttribute('aria-label') ?? (at.textContent ?? '').trim().slice(0, 30),
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      inWren: at.closest('[data-wren]') !== null,
    }
  })
}

const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

test.describe('RA5 review-12 F-06, review-24 F7: Wren is never over the control that has focus, and Escape closes the panel', () => {
  for (const [width, height] of [
    [1024, 768],
    [1280, 800],
    [1366, 768],
  ] as const) {
    test(`RA5a at ${width} by ${height}: with the dock drawn, no control that takes focus from the keyboard is under it`, async ({
      page,
      a11y,
    }, info) => {
      test.skip(info.project.name === 'webkit', 'WebKit moves focus between fields only')
      await page.setViewportSize({ width, height })
      await loadDana(page)
      await expect(dock(page)).toBeVisible()
      for (let step = 0; step < 50; step += 1) {
        await pressTab(page)
        await page.waitForTimeout(300)
        const at = await focusedBox(page)
        const near = await wrenBox(page)
        if (at === null || near === null || at.inWren) continue
        expect(overlaps(at, near), `Tab ${step + 1} (${at.name}) is under the dock`).toBe(false)
      }
      a11y.notApplicable('RA5a walks the focus order that the accessibility suite checks')
    })
  }

  test('RA5b at 1280 by 800 with the panel open, no control that takes focus from the keyboard is under it', async ({
    page,
    a11y,
  }, info) => {
    test.skip(info.project.name === 'webkit', 'WebKit moves focus between fields only')
    await page.setViewportSize({ width: 1280, height: 800 })
    await loadDana(page)
    await dock(page).focus()
    await page.keyboard.press('Enter')
    await expect(panel(page)).toBeVisible()
    for (let step = 0; step < 50; step += 1) {
      await pressTab(page)
      await page.waitForTimeout(300)
      const at = await focusedBox(page)
      const near = await wrenBox(page)
      if (at === null || near === null || at.inWren) continue
      expect(overlaps(at, near), `Tab ${step + 1} (${at.name}) is under the open panel`).toBe(false)
    }
    a11y.notApplicable('RA5b walks the focus order')
  })

  test('RA5c Escape closes the open panel wherever focus is on the page, and leaves focus where it was', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await loadDana(page)
    await dock(page).click()
    await expect(panel(page)).toBeVisible()
    const where = page.getByRole('button', { name: 'Save or print', exact: true })
    await where.focus()
    await expect(where).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await expect(where).toBeFocused()
    await expect(dock(page)).toBeVisible()
    a11y.notApplicable('RA5c presses one key')
  })

  test('RA5d Escape in the Motion dialog closes that dialog and leaves the panel open', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await loadDana(page)
    await dock(page).click()
    await expect(panel(page)).toBeVisible()
    const motionBtn = page.locator('footer').getByRole('button', { name: /^Motion: / })
    await motionBtn.focus()
    await page.keyboard.press('Enter')
    const motion = page.getByRole('dialog', { name: 'Motion', exact: true })
    await expect(motion).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(motion).toBeHidden()
    await expect(panel(page)).toBeVisible()
    a11y.notApplicable('RA5d presses one key')
  })

  test("RA5e the dock's name is unchanged", async ({ page, a11y }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await loadDana(page)
    await expect(page.getByRole('button', { name: DOCK_NAME, exact: true })).toBeVisible()
    a11y.notApplicable('RA5e reads a name')
  })
})

// ----------------------------------------------------------------------------------------------------------------- RA6

test.describe('RA6 review-24 F2: the phone header', () => {
  for (const width of [320, 360, 390, 430]) {
    test(`RA6a at ${width}: GuideHeader controls and Ask Wren stay compact, 44 by 44 or more, with no sideways scroll`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await loadDana(page)
      await openWeekSheet(page)
      const read = await page.evaluate(() => {
        const controls = [...document.querySelectorAll('[data-guide-header] button, [data-wren="bar"]')].filter(
          (el) => el.getBoundingClientRect().width > 0,
        )
        const boxes = controls.map((control) => {
          const rect = control.getBoundingClientRect()
          return {
            name: control.getAttribute('aria-label') ?? (control.textContent ?? '').trim(),
            top: Math.round(rect.top),
            width: rect.width,
            height: rect.height,
          }
        })
        const header = document.querySelector('[data-guide-header]')
        return { boxes, headerBottom: header?.getBoundingClientRect().bottom ?? 0 }
      })
      expect(read.boxes.length).toBeGreaterThanOrEqual(2)
      const rows = new Set(read.boxes.map((box) => box.top))
      expect(rows.size, `rows of controls: ${JSON.stringify(read.boxes)}`).toBeLessThanOrEqual(2)
      for (const box of read.boxes) {
        expect(box.width, `${box.name} wide`).toBeGreaterThanOrEqual(44)
        expect(box.height, `${box.name} tall`).toBeGreaterThanOrEqual(44)
      }
      expect(read.headerBottom, 'the header').toBeLessThanOrEqual(160)
      expect(await noSideways(page)).toBe(0)
      a11y.notApplicable('RA6a measures boxes')
    })
  }

  test('RA6b the page order is the Tab order: GuideHeader controls, then Ask Wren last', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await loadDana(page)
    await openWeekSheet(page)
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('[data-guide-header] button, [data-wren="bar"]')]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((control) => control.getAttribute('aria-label') ?? (control.textContent ?? '').trim()),
    )
    expect(names.at(-1)).toBe(DOCK_NAME)
    expect(names.length).toBeGreaterThanOrEqual(2)
    a11y.notApplicable('RA6b reads the order of the page')
  })
})
