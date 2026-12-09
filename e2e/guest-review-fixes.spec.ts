// e2e/guest-review-fixes.spec.ts
// Browser suite guest-review-fixes: ticket 12, stage fixes-A. The layout and accessibility faults of the 2026-12-08 review walk
// (reports review-12 and review-24), one row each, in Chromium and WebKit, on the built `out/` folder under the privacy guard.
// The clock is Day 1, Tue Dec 1, 2026 at noon and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { heading, openAt } from './support/a11y-states.ts'
import { aboutDialog, openAbout } from './support/about-dialog.ts'
import { entryCounter } from './support/entry-count.ts'
import { pressTab } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { readPng } from './support/png-pixels.ts'
import { DAY_1 as FIRST_DAY, addCost, press, typeBalances } from './support/typed-dana.ts'
import { DOCK_NAME, dock, panel } from './support/wren.ts'

const DAY_1 = '2026-12-01'

const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })

async function loadDana(page: Page): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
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

test.describe('RA2 review-12 F-02: a chosen day shows its panel where the panel is not beside the calendar', () => {
  for (const [width, height] of [
    [390, 844],
    [320, 640],
    [768, 1024],
  ] as const) {
    test(`RA2a at ${width}: choosing Day 5 puts its panel in view with focus on its heading`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height })
      await loadDana(page)
      await day(page, 'Day 5, Sat Dec 5').click()
      const panelHeading = page.getByRole('heading', { level: 2, name: 'Day 5, Sat Dec 5', exact: true })
      await expect(panelHeading).toBeFocused()
      const box = await panelHeading.boundingBox()
      expect(box?.y ?? -1, 'the heading is below the top of the window').toBeGreaterThanOrEqual(0)
      expect((box?.y ?? 0) + (box?.height ?? 0), 'the heading is above the foot of the window').toBeLessThanOrEqual(
        height,
      )
      // The way back: the panel's own button is in view with it, and it returns to How long it lasts.
      const back = page.getByRole('button', { name: 'Back to how long it lasts', exact: true })
      await expect(back).toBeInViewport()
      await back.click()
      // The area is back on How long it lasts, and focus returns to the day's own button in the grid, which brings the
      // calendar back into view: the panel is a screen below the grid here, so focus on the heading down there would strand the person.
      const howLong = page.getByRole('heading', { level: 2, name: 'How long it lasts', exact: true })
      await expect(howLong).toBeVisible()
      await expect(day(page, 'Day 5, Sat Dec 5')).toBeFocused()
      await expect(day(page, 'Day 5, Sat Dec 5')).toBeInViewport()
      a11y.notApplicable('RA2a reads the place of a heading that the accessibility suite checks')
    })
  }

  test('RA2b at 1280 the panel is beside the calendar: choosing a day does not scroll or move focus off the day', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await loadDana(page)
    const before = await page.evaluate(() => scrollY)
    await day(page, 'Day 5, Sat Dec 5').click()
    const panelHeading = page.getByRole('heading', { level: 2, name: 'Day 5, Sat Dec 5', exact: true })
    await expect(panelHeading).toBeVisible()
    expect(await page.evaluate(() => scrollY)).toBe(before)
    await expect(panelHeading).not.toBeFocused()
    a11y.notApplicable('RA2b reads the scroll position')
  })

  test('RA2e at 1280 the way back keeps focus on the heading of How long it lasts, as before', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await loadDana(page)
    await day(page, 'Day 5, Sat Dec 5').click()
    await page.getByRole('button', { name: 'Back to how long it lasts', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'How long it lasts', exact: true })).toBeFocused()
    a11y.notApplicable('RA2e reads where focus is')
  })
})

test.describe('RA2 again: a second choice of the same day, and the keyboard', () => {
  test('RA2c at 390 choosing the day that is already chosen brings its panel up again, and a later press of Show as a list moves nothing', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await loadDana(page)
    await day(page, 'Day 5, Sat Dec 5').click()
    const panelHeading = page.getByRole('heading', { level: 2, name: 'Day 5, Sat Dec 5', exact: true })
    await expect(panelHeading).toBeFocused()
    // Two frames pass, as they do before a person's hand can move: the side column reads its new height after the first paint.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.evaluate(() => scrollTo(0, 0))
    await expect(panelHeading).not.toBeInViewport()
    // The same day again: the choice shows again, as it did the first time.
    await day(page, 'Day 5, Sat Dec 5').click()
    await expect(panelHeading).toBeFocused()
    await expect(panelHeading).toBeInViewport()
    // Nothing is left over: pressing the list toggle later neither scrolls nor takes focus from the toggle.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.evaluate(() => scrollTo(0, 0))
    const toggle = page.getByRole('button', { name: 'Show as a list', exact: true })
    await toggle.focus()
    const before = await page.evaluate(() => scrollY)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Show as a calendar', exact: true })).toBeFocused()
    expect(await page.evaluate(() => scrollY)).toBe(before)
    a11y.notApplicable('RA2c reads the place of a heading and where focus is')
  })

  test('RA2d at 360 Enter on a day puts focus on its panel heading and brings the heading into view', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await loadDana(page)
    await day(page, 'Day 5, Sat Dec 5').focus()
    await page.keyboard.press('Enter')
    const panelHeading = page.getByRole('heading', { level: 2, name: 'Day 5, Sat Dec 5', exact: true })
    await expect(panelHeading).toBeFocused()
    await expect(panelHeading).toBeInViewport()
    a11y.notApplicable('RA2d reads the place of a heading and where focus is')
  })
})

// ----------------------------------------------------------------------------------------------------------------- RA3

/** The pixel size of each figure drawn in a calendar cell, and how each one-off cost name is drawn. */
async function cellFacts(page: Page) {
  return page.evaluate(() => {
    const figures = [...document.querySelectorAll('table[data-month-grid] [data-projected-dagger] > span:first-child')]
    const names = [...document.querySelectorAll('table[data-month-grid] [data-cell-inner] span')].filter((span) =>
      /oneOffName/.test(span.getAttribute('class') ?? ''),
    )
    return {
      figureSizes: [...new Set(figures.map((figure) => parseFloat(getComputedStyle(figure).fontSize)))],
      names: names.map((name) => ({
        text: name.textContent ?? '',
        cutAcross: name.scrollWidth > name.clientWidth + 1,
        width: name.getBoundingClientRect().width,
      })),
    }
  })
}

/** Every part of every cell that reaches past its card by more than a pixel, as money-fit's FIT rows read it. */
async function partsPastTheirCard(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    for (const cell of document.querySelectorAll('table[data-month-grid] td')) {
      const box = cell.getBoundingClientRect()
      for (const part of cell.querySelectorAll('*')) {
        if (part.closest('svg') !== null || /_(sr|endBar)_/.test(part.getAttribute('class') ?? '')) continue
        if (part instanceof HTMLButtonElement) continue
        const rect = part.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        const past = Math.max(
          rect.right - box.right,
          box.left - rect.left,
          rect.bottom - box.bottom,
          box.top - rect.top,
        )
        if (past > 1) found.push(`${(part.textContent ?? '').slice(0, 30)} (${Math.round(past)}px)`)
      }
    }
    return found
  })
}

test.describe('RA3 review-12 F-03 and F-04, review-24 F3: the calendar cells on a phone', () => {
  for (const width of [390, 320]) {
    test(`RA3a at ${width}: the figures are 13 pixels, a cost name has the card's width, nothing reaches past its card and nothing scrolls sideways`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await loadDana(page)
      await expect(
        page.getByText('Showing as a list because the calendar does not fit at this text size.'),
      ).toHaveCount(0)
      const facts = await cellFacts(page)
      expect(facts.figureSizes, 'figure sizes in pixels').toEqual([13])
      // A cost's name stands over its amount with the card's whole width: Contact is whole, and a longer name is cut short with an
      // ellipsis after most of a card's width of letters, not one. The full line is in the day's name and in its panel, which the
      // next row reads in view.
      expect(facts.names.map((entry) => entry.text)).toEqual(['Contact', 'Family contribution'])
      const contact = facts.names.find((entry) => entry.text === 'Contact')
      expect(contact?.cutAcross, 'Contact is not cut').toBe(false)
      for (const entry of facts.names)
        expect(entry.width, `${entry.text} has the card's width`).toBeGreaterThanOrEqual(30)
      await expect(day(page, 'Day 5, Sat Dec 5')).toHaveAccessibleName(/one-off cost: Family contribution −\$60$/)
      expect(await partsPastTheirCard(page), 'parts past their card').toEqual([])
      expect(await noSideways(page)).toBe(0)
      a11y.notApplicable('RA3a reads sizes of the picture that the accessibility suite checks')
    })
  }

  test('RA3c at 390 a cut cost name is whole in the day panel that choosing the day brings into view', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await loadDana(page)
    await day(page, 'Day 5, Sat Dec 5').click()
    const line = page.getByText('Family contribution −$60 (cash)', { exact: true })
    await expect(line).toBeInViewport()
    a11y.notApplicable('RA3c reads the place of a line')
  })

  test('RA3b the figures of Dana at 1280 stay at their own size', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await loadDana(page)
    const sizes = (await cellFacts(page)).figureSizes
    expect(sizes.every((size) => size >= 14)).toBe(true)
    a11y.notApplicable('RA3b reads a size')
  })
})

/** Types a balance and one cost on the Enter screen and opens the picture: the day figures run to four and five digits. */
async function typeBigFigures(page: Page, cash: string, cost: Parameters<typeof addCost>[2]): Promise<void> {
  await openAt(page, DAY_1)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, cost)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const rent = (amount: string) => ({ label: 'Rent', amount, day: 'Day 3, Thu Dec 3', permitted: 'Cash only' }) as const

test.describe('RA3 again: four and five digit figures keep the calendar on a phone', () => {
  for (const width of [390, 320]) {
    test(`RA3d at ${width}: $1,000 and more a day, a four digit negative and a five digit balance stay in their cards and the calendar is not swapped for the list`, async ({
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
        await expect(
          page.getByText('Showing as a list because the calendar does not fit at this text size.'),
          `${name}: the calendar stays`,
        ).toHaveCount(0)
        await expect(day(page, 'Day 14')).toBeVisible()
        expect(await partsPastTheirCard(page), `${name}: parts past their card`).toEqual([])
        expect(await noSideways(page)).toBe(0)
        const sizes = (await cellFacts(page)).figureSizes
        expect(Math.min(...sizes), `${name}: no figure is under 9.75 pixels`).toBeGreaterThanOrEqual(9.75)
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
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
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
    await press(page, 'My week sheet')
    for (const name of ['Money left at the end of each day', 'To continue on the website, the lines to copy']) {
      const region = page.getByRole('region', { name })
      const image = await region.evaluate((element) => getComputedStyle(element).backgroundImage)
      expect(image.match(/gradient/g)?.length, `${name}: shade and covers`).toBe(4)
    }
    a11y.notApplicable('RA4c reads a style')
  })

  test('RA4b the printed paper is not changed: no shade in print and no scroll box', async ({ page, a11y }) => {
    await loadDana(page)
    await press(page, 'My week sheet')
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
    const where = page.getByRole('button', { name: 'Calendar', exact: true }).first()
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
    await page
      .locator('footer')
      .getByRole('button', { name: /^Motion: / })
      .click()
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
    test(`RA6a at ${width}: the tabs and Ask Wren are on two rows at most, each 44 by 44 or more, with no sideways scroll`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await loadDana(page)
      const read = await page.evaluate(() => {
        const controls = [...document.querySelectorAll('nav[aria-label="Screens"] button, [data-wren="bar"]')]
        const boxes = controls.map((control) => {
          const rect = control.getBoundingClientRect()
          return {
            name: control.getAttribute('aria-label') ?? (control.textContent ?? '').trim(),
            top: Math.round(rect.top),
            width: rect.width,
            height: rect.height,
          }
        })
        const header = document.querySelector('header')?.parentElement?.parentElement
        return { boxes, headerBottom: header?.getBoundingClientRect().bottom ?? 0 }
      })
      expect(read.boxes.length).toBeGreaterThanOrEqual(5)
      const rows = new Set(read.boxes.map((box) => box.top))
      expect(rows.size, `rows of controls: ${JSON.stringify(read.boxes)}`).toBeLessThanOrEqual(2)
      for (const box of read.boxes) {
        expect(box.width, `${box.name} wide`).toBeGreaterThanOrEqual(44)
        expect(box.height, `${box.name} tall`).toBeGreaterThanOrEqual(44)
      }
      // The logo row and two rows of controls: under 160 pixels, where it was 198.
      expect(read.headerBottom, 'the header').toBeLessThanOrEqual(160)
      expect(await noSideways(page)).toBe(0)
      a11y.notApplicable('RA6a measures boxes')
    })
  }

  test('RA6b the page order is the Tab order: the tabs, then Ask Wren last', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await loadDana(page)
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('nav[aria-label="Screens"] button, [data-wren="bar"]')].map(
        (control) => control.getAttribute('aria-label') ?? (control.textContent ?? '').trim(),
      ),
    )
    expect(names.at(-1)).toBe(DOCK_NAME)
    expect(names.length).toBeGreaterThanOrEqual(5)
    a11y.notApplicable('RA6b reads the order of the page')
  })
})
