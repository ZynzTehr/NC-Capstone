// e2e/picked-motion.spec.ts
// Browser suite picked-motion: the rows of ticket 61, stage 3c (the owner's pick U5 B of 2026-12-08: the first short day's
// ring starts when its day has faded in and is on screen), in Chromium and WebKit, on the built `out/` folder under the privacy
// guard. Rows BD5-U5a to BD5-U5g are the stage's own; MO2, MO3, MO7 (b), MO8 and MO9 are the ticket's motion rows for this
// motion. Playwright asks for reduced motion by default, so a row about the drawing opts in with `reducedMotion: 'no-preference'`
// and chooses Full with `pinMotion`. Dana's picture is the one that has a first short day (Day 11, Fri Dec 11). The clock is
// 2026-12-01 09:00 and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { chooseMotion, pinMotion } from './support/motion.ts'
import { pressTab } from './support/keyboard.ts'
import { press } from './support/typed-dana.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const screens = (page: Page) => page.getByRole('navigation', { name: 'Screens' })
const FIRST_SHORT = /^Day 11, Fri Dec 11/u

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Start, the chosen level (`null` leaves the device's own setting, which is reduced motion in these suites), then Dana. */
async function danaAt(page: Page, level: 'full' | 'light' | 'still' | null): Promise<void> {
  await openStart(page)
  if (level === 'full') await pinMotion(page, 'full')
  if (level === 'light') await chooseMotion(page, 'Light')
  if (level === 'still') await chooseMotion(page, 'Still')
  await loadDana(page)
}

/** The cell of the first short day: the only month cell that holds the pencil ring. */
const ringCell = (page: Page) => page.locator('table[data-month-grid] td', { has: page.locator('svg') })

type RingState = {
  cells: number
  watch: boolean
  seen: boolean
  offset: number
  animations: { name: string; duration: number; delay: number; start: number; end: number; playState: string }[]
  /** The cell's own fade-in: its start (null while its first frame is still to come) and its end, counted from that start. */
  ink: { start: number | null; endTime: number } | null
}

/** What the first short day's cell and ring are doing now. Times are on the document's timeline, in milliseconds. */
function ringOf(page: Page): Promise<RingState> {
  return page.evaluate(() => {
    const cells = [...document.querySelectorAll('table[data-month-grid] td')].filter((td) => td.querySelector('svg'))
    const cell = cells[0]
    const path = cell?.querySelector('path')
    if (cell === undefined || path === null || path === undefined) {
      return { cells: cells.length, watch: false, seen: false, offset: Number.NaN, animations: [], ink: null }
    }
    const inked = cell.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName.includes('ink-in'))
    return {
      cells: cells.length,
      watch: cell.hasAttribute('data-ring-watch'),
      seen: cell.hasAttribute('data-ring-seen'),
      offset: Number.parseFloat(getComputedStyle(path).strokeDashoffset),
      animations: path.getAnimations().map((animation) => ({
        name: animation instanceof CSSAnimation ? animation.animationName : '',
        duration: Number(animation.effect?.getTiming().duration),
        delay: Number(animation.effect?.getTiming().delay),
        playState: animation.playState,
        start: Number(animation.startTime ?? Number.NaN),
        end: Number(animation.startTime ?? Number.NaN) + Number(animation.effect?.getComputedTiming().endTime),
      })),
      ink:
        inked === undefined
          ? null
          : {
              start: inked.startTime === null ? null : Number(inked.startTime),
              endTime: Number(inked.effect?.getComputedTiming().endTime),
            },
    }
  })
}

const ringDrawn = async (page: Page): Promise<boolean> => (await ringOf(page)).animations.length > 0

/** The things the page may not write: the address, the history entry, the title and both storages. */
const traces = (page: Page) =>
  page.evaluate(() => ({
    href: location.href,
    state: JSON.stringify(history.state),
    title: document.title,
    local: localStorage.length,
    session: sessionStorage.length,
  }))

const bringIntoView = (page: Page) =>
  ringCell(page).evaluate((cell) => cell.scrollIntoView({ block: 'center', behavior: 'instant' }))

/** Row MO3: with the ring started, every animation held at its first frame, each day button on screen is what is at its centre. */
async function expectDaysPressableOnFirstFrame(page: Page): Promise<void> {
  await expect.poll(() => ringDrawn(page)).toBe(true)
  const hits = await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.pause()
      animation.currentTime = 0
    }
    const buttons = [...document.querySelectorAll<HTMLElement>('table[data-month-grid] td button')]
    return buttons
      .map((button) => {
        const box = button.getBoundingClientRect()
        const x = box.left + box.width / 2
        const y = box.top + box.height / 2
        if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return null
        const hit = document.elementFromPoint(x, y)
        return { name: button.textContent?.slice(0, 20) ?? '', ok: hit !== null && button.contains(hit) }
      })
      .filter((entry) => entry !== null)
  })
  expect(hits.length).toBeGreaterThan(3)
  expect(hits.filter((hit) => !hit.ok)).toEqual([])
}

test.describe('the ring on a phone', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } })

  test('BD5-U5a the ring does not draw below the fold: it is held undrawn until its day is on screen', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD5-U5a reads the animations; PL1 checks the picture')
    await danaAt(page, 'full')
    const first = await ringOf(page)
    expect(first.cells).toBe(1)
    expect(first.watch).toBe(true)
    expect(first.seen).toBe(false)
    expect(first.offset).toBe(1)
    expect(first.animations).toEqual([])
    await page.waitForTimeout(1200)
    const later = await ringOf(page)
    expect(later.seen).toBe(false)
    expect(later.offset).toBe(1)
    expect(later.animations).toEqual([])
  })

  test('MO7 (b) in print the ring is complete even while it is still held undrawn on screen', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MO7 reads the picture under print emulation; PL1 checks the picture')
    await danaAt(page, 'full')
    const held = await ringOf(page)
    expect(held.watch).toBe(true)
    expect(held.seen).toBe(false)
    expect(held.offset).toBe(1)
    await page.emulateMedia({ media: 'print' })
    const printed = await ringOf(page)
    expect(printed.watch).toBe(true)
    expect(printed.offset).toBe(0)
    expect(
      await page.evaluate(() => {
        const path = document.querySelector('table[data-month-grid] td svg path')
        return path === null ? null : getComputedStyle(path).animationName
      }),
    ).toBe('none')
    await page.emulateMedia({ media: 'screen' })
    expect((await ringOf(page)).offset).toBe(1)
  })

  test('BD5-U5b the ring draws once its day is scrolled into view, over 330 ms, and stays drawn', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD5-U5b reads the animations; PL1 checks the picture')
    await danaAt(page, 'full')
    const before = await traces(page)
    await bringIntoView(page)
    await expect.poll(() => ringDrawn(page)).toBe(true)
    const drawing = await ringOf(page)
    expect(drawing.seen).toBe(true)
    expect(drawing.animations).toHaveLength(1)
    expect(drawing.animations[0]).toMatchObject({ name: expect.stringMatching(/ring-draw/u), duration: 330 })
    await expect
      .poll(async () => (await ringOf(page)).animations.every((animation) => animation.playState === 'finished'))
      .toBe(true)
    expect((await ringOf(page)).offset).toBe(0)
    // BD5-U5f: nothing was written anywhere (the guard has watched the console all along).
    expect(await traces(page)).toEqual(before)
  })

  test('BD5-U5e the one observer is disconnected after the ring starts, and when the person leaves the picture first', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD5-U5e reads the observers; PL1 checks the picture')
    await page.addInitScript(() => {
      type Log = { target: Element; disconnected: number }[]
      const log: Log = []
      const Real = window.IntersectionObserver
      window.IntersectionObserver = class extends Real {
        #mine: Log[number] | null = null
        override observe(target: Element): void {
          if (target instanceof HTMLTableCellElement) {
            this.#mine = { target, disconnected: 0 }
            log.push(this.#mine)
          }
          super.observe(target)
        }
        override disconnect(): void {
          if (this.#mine !== null) this.#mine.disconnected += 1
          super.disconnect()
        }
      }
      Object.assign(window, { cellObservers: log })
    })
    const seen = () =>
      page.evaluate(() => {
        const log: unknown = Reflect.get(window, 'cellObservers')
        return Array.isArray(log) ? log.map((entry: { disconnected: number }) => entry.disconnected) : []
      })
    await danaAt(page, 'full')
    // Exactly one observer is waiting for the cell (Dana has one month, so there is no measure-only copy), and it has not been disconnected.
    await expect.poll(async () => (await seen()).length).toBe(1)
    const waiting = await seen()
    expect(waiting.every((count) => count === 0)).toBe(true)
    await bringIntoView(page)
    await expect.poll(() => ringDrawn(page)).toBe(true)
    await expect.poll(async () => (await seen()).every((count) => count >= 1)).toBe(true)
    // Back on a fresh picture, never scrolled: leaving the screen disconnects the observer that is still waiting.
    await screens(page).getByRole('button', { name: 'Enter', exact: true }).click()
    await expect(ringCell(page)).toHaveCount(0)
    await expect.poll(async () => (await seen()).every((count) => count >= 1)).toBe(true)
    await screens(page).getByRole('button', { name: 'Calendar', exact: true }).click()
    await expect(ringCell(page)).toHaveCount(1)
    await expect.poll(async () => (await seen()).length).toBe(2)
    const reopened = await seen()
    expect(reopened.at(-1)).toBe(0)
    await screens(page).getByRole('button', { name: 'Week sheet', exact: true }).click()
    await expect(ringCell(page)).toHaveCount(0)
    await expect.poll(async () => (await seen()).at(-1)).toBeGreaterThanOrEqual(1)
  })

  test('BD5-U5g Light and Still: the ring is there at once with no drawing, whether or not its day was scrolled to', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD5-U5g reads the animations; PL1 checks the picture')
    await danaAt(page, 'light')
    const light = await ringOf(page)
    expect(light.offset).toBe(0)
    expect(light.animations).toEqual([])
    const names = await page.evaluate(() =>
      document.getAnimations().map((a) => (a instanceof CSSAnimation ? a.animationName : '')),
    )
    expect(names.join(' ')).toMatch(/grid-fade/u)
    expect(names.join(' ')).not.toMatch(/ring-draw/u)
    await danaAt(page, 'still')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'still')
    const still = await ringOf(page)
    expect(still.offset).toBe(0)
    expect(still.animations).toEqual([])
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })

  test('MO9 with reduced motion the picture has no animation and the ring is complete', async ({ page, a11y }) => {
    a11y.notApplicable('MO9 reads the animations; PL1 checks the picture')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await danaAt(page, null)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    const ring = await ringOf(page)
    expect(ring.offset).toBe(0)
    expect(ring.animations).toEqual([])
  })

  test('BD5-U5d with no observer in the browser the ring is simply there, complete', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-U5d reads the ring; PL1 checks the picture')
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'IntersectionObserver')
    })
    await danaAt(page, 'full')
    const ring = await ringOf(page)
    expect(ring.watch).toBe(false)
    expect(ring.offset).toBe(0)
    expect(ring.animations).toEqual([])
    await bringIntoView(page)
    await page.waitForTimeout(300)
    expect((await ringOf(page)).animations).toEqual([])
  })

  test('MO3 on the first frame of the drawing the days can still be pressed: each button is what is at its centre', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MO3 reads the first frame; PL1 checks the picture')
    await danaAt(page, 'full')
    await bringIntoView(page)
    await expectDaysPressableOnFirstFrame(page)
  })
})

test.describe('the ring on a desktop', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 900 } })

  test('BD5-U5c the day is on screen: the ring draws only after its own day has faded in', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-U5c reads the animations; PL1 checks the picture')
    await danaAt(page, 'full')
    await expect.poll(async () => Number.isFinite((await ringOf(page)).animations[0]?.start)).toBe(true)
    const ring = await ringOf(page)
    expect(ring.animations).toHaveLength(1)
    expect(ring.animations[0]).toMatchObject({ name: expect.stringMatching(/ring-draw/u), duration: 330 })
    expect(ring.ink).not.toBeNull()
    // Its start (start time plus delay) is no earlier than the end of the cell's own ink-in. Both began on the same frame, so a
    // fade-in whose first frame is still to come is counted from the ring's own start.
    const first = ring.animations[0]
    const inkStart = ring.ink?.start ?? first?.start ?? Number.NaN
    expect((first?.start ?? 0) + (first?.delay ?? 0)).toBeGreaterThanOrEqual(
      inkStart + (ring.ink?.endTime ?? Number.POSITIVE_INFINITY) - 1,
    )
    await expect
      .poll(async () => (await ringOf(page)).animations.every((animation) => animation.playState === 'finished'))
      .toBe(true)
    expect((await ringOf(page)).offset).toBe(0)
  })

  test('BD5-U5d with no observer in the browser the ring is simply there, complete', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-U5d reads the ring; PL1 checks the picture')
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'IntersectionObserver')
    })
    await danaAt(page, 'full')
    const ring = await ringOf(page)
    expect(ring.watch).toBe(false)
    expect(ring.offset).toBe(0)
    expect(ring.animations).toEqual([])
  })

  test('MO3 on the first frame of the drawing the days can still be pressed: each button is what is at its centre', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MO3 reads the first frame; PL1 checks the picture')
    await danaAt(page, 'full')
    await expectDaysPressableOnFirstFrame(page)
  })

  test('MO2 a day chosen shows its final figure at once, not after the drawing', async ({ page, a11y }) => {
    a11y.notApplicable('MO2 reads a figure; PL1 checks the picture')
    await danaAt(page, 'full')
    // The figure is read in the same call as the click, one microtask later (React flushes a click's update there; a
    // synchronous read right after click() finds the panel still empty), and a frame callback asked for before the click
    // must not have run yet: so the figure was there before any frame, and the ring's drawing held nothing back.
    const final = await page.evaluate(async () => {
      let frames = 0
      requestAnimationFrame(() => {
        frames += 1
      })
      const button = [...document.querySelectorAll<HTMLButtonElement>('table[data-month-grid] td button')].find((b) =>
        b.textContent?.startsWith('Day 5, Sat Dec 5'),
      )
      button?.click()
      await Promise.resolve()
      return { text: document.querySelector('[data-day-panel]')?.textContent ?? null, frames }
    })
    expect(final.frames).toBe(0)
    expect(final.text ?? '').toContain('Money leftover$53')
  })

  test('MO7 (b) in print the ring is complete and nothing animates', async ({ page, a11y }) => {
    a11y.notApplicable('MO7 reads the picture under print emulation; PL1 checks the picture')
    await danaAt(page, 'full')
    await page.emulateMedia({ media: 'print' })
    const ring = await ringOf(page)
    expect(ring.offset).toBe(0)
    expect(
      await page.evaluate(() => {
        const path = document.querySelector('table[data-month-grid] td svg path')
        return path === null ? null : getComputedStyle(path).animationName
      }),
    ).toBe('none')
  })

  test('MO8 the same keys reach the same control at Full and under reduced motion, with the focus ring drawn', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MO8 reads the focus; PL1 checks the picture')
    const reached: string[] = []
    for (const level of ['full', null] as const) {
      if (level === null) await page.emulateMedia({ reducedMotion: 'reduce' })
      await danaAt(page, level)
      let name = ''
      for (let tab = 0; tab < 30 && !/^button Day \d+/u.test(name); tab += 1) {
        await pressTab(page)
        name = await page.evaluate(
          () =>
            `${document.activeElement?.tagName.toLowerCase() ?? ''} ${(document.activeElement?.textContent ?? '').trim().slice(0, 12)}`,
        )
      }
      reached.push(name)
      const ringed = await page.evaluate(() => {
        const style = document.activeElement === null ? null : getComputedStyle(document.activeElement)
        return style !== null && (style.outlineStyle !== 'none' || style.boxShadow !== 'none')
      })
      expect(ringed, `${level ?? 'reduced'}: the focus ring is drawn`).toBe(true)
    }
    expect(reached[0]).toBe(reached[1])
    expect(reached[0]).toMatch(/Day \d+/u)
  })

  test('MO9 with reduced motion the picture has no animation and the ring is complete', async ({ page, a11y }) => {
    a11y.notApplicable('MO9 reads the animations; PL1 checks the picture')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await danaAt(page, null)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    const ring = await ringOf(page)
    expect(ring.offset).toBe(0)
    expect(ring.animations).toEqual([])
    expect(await page.getByRole('button', { name: FIRST_SHORT }).count()).toBe(1)
  })
})
