// e2e/picked-motion.spec.ts
// Browser suite picked-motion: motion invariants for the Spending Plan daily plan and day details (MO2, MO3, MO7, MO8,
// MO9 and privacy trace checks) at phone and desktop sizes, in Chromium and WebKit, on the built `out/` folder under the
// privacy guard. The clock is 2026-12-01 09:00 and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture, heading } from './support/a11y-states.ts'
import { pressTab } from './support/keyboard.ts'
import { chooseMotion, pinMotion } from './support/motion.ts'
import { openDailyPlan } from './support/picture-helpers.ts'
import { press } from './support/typed-dana.ts'

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Start, the chosen level (`null` leaves the device's own setting, which is reduced motion in these suites), then Dana. */
async function danaAt(page: Page, level: 'full' | 'light' | 'still' | null): Promise<void> {
  await openStart(page)
  if (level === 'full') await pinMotion(page, 'full')
  if (level === 'light') await chooseMotion(page, 'Light')
  if (level === 'still') await chooseMotion(page, 'Still')
  await loadDana(page)
}

/** The things the page may not write: the address, the history entry, the title and both storages. */
const traces = (page: Page) =>
  page.evaluate(() => ({
    href: location.href,
    state: JSON.stringify(history.state),
    title: document.title,
    local: localStorage.length,
    session: sessionStorage.length,
  }))

/** Row MO3: on the first frame of opening the daily plan, every visible day button is directly pressable. */
async function expectDaysPressableOnFirstFrame(page: Page): Promise<void> {
  const hits = await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.pause()
      animation.currentTime = 0
    }
    const buttons = [...document.querySelectorAll<HTMLElement>('#full-daily-plan button[aria-pressed]')].filter(
      (b) => !/^(Without pay|With pay|List|Calendar)/u.test(b.textContent?.trim() ?? ''),
    )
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
  expect(hits.length).toBeGreaterThan(2)
  expect(hits.filter((hit) => !hit.ok)).toEqual([])
}

test.describe('Spending Plan motion on a phone', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } })

  test('BD5-U5b opening the daily plan and selecting days writes no traces and shows figures immediately', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('reads motion and privacy traces; PL1 checks the picture')
    await danaAt(page, 'full')
    const before = await traces(page)
    await openDailyPlan(page, 'list')
    await page.locator('#full-daily-plan button[aria-pressed]', { hasText: /Fri Dec 11/ }).click()
    await expect(page.locator('[data-day-panel]')).toContainText('$7 short')
    expect(await traces(page)).toEqual(before)
  })

  test('MO7 (b) in print nothing moves on the Spending Plan with daily plan open', async ({ page, a11y }) => {
    a11y.notApplicable('MO7 reads the picture under print emulation; PL1 checks the picture')
    await danaAt(page, 'full')
    await openDailyPlan(page, 'list')
    await page.emulateMedia({ media: 'print' })
    const moving = await page.evaluate(() => ({
      styled: [...document.querySelectorAll('*')].filter((el) => {
        const s = getComputedStyle(el)
        return s.animationName !== 'none' || s.transitionDuration.split(', ').some((t) => t !== '0s')
      }).length,
      unfinished: document.getAnimations().filter((a) => a.playState !== 'finished').length,
    }))
    expect(moving).toEqual({ styled: 0, unfinished: 0 })
  })

  test('BD5-U5g Light keeps fades opacity-only and Still has zero animations', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-U5g reads the animations; PL1 checks the picture')
    await danaAt(page, 'light')
    const lightNames = await page.evaluate(() =>
      document.getAnimations().map((a) => (a instanceof CSSAnimation ? a.animationName : a.id)),
    )
    for (const name of lightNames) expect(name).not.toMatch(/screen-in|ring-draw/u)
    await danaAt(page, 'still')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'still')
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })

  test('MO9 with reduced motion the picture has no animation', async ({ page, a11y }) => {
    a11y.notApplicable('MO9 reads the animations; PL1 checks the picture')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await danaAt(page, null)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })

  test('MO3 on the first frame the visible day buttons can be pressed', async ({ page, a11y }) => {
    a11y.notApplicable('MO3 reads the first frame; PL1 checks the picture')
    await danaAt(page, 'full')
    await openDailyPlan(page, 'list')
    await page.locator('#full-daily-plan').scrollIntoViewIfNeeded()
    await expectDaysPressableOnFirstFrame(page)
  })
})

test.describe('Spending Plan motion on a desktop', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 900 } })

  test('MO3 on the first frame the calendar day buttons can be pressed', async ({ page, a11y }) => {
    a11y.notApplicable('MO3 reads the first frame; PL1 checks the picture')
    await danaAt(page, 'full')
    await openDailyPlan(page, 'calendar')
    await page.locator('#full-daily-plan').scrollIntoViewIfNeeded()
    await expectDaysPressableOnFirstFrame(page)
  })

  test('MO2 a day chosen shows its final figure at once, before any animation frame', async ({ page, a11y }) => {
    a11y.notApplicable('MO2 reads a figure; PL1 checks the picture')
    await danaAt(page, 'full')
    await openDailyPlan(page, 'calendar')
    const final = await page.evaluate(async () => {
      let frames = 0
      requestAnimationFrame(() => {
        frames += 1
      })
      const button = [...document.querySelectorAll<HTMLButtonElement>('#full-daily-plan button[aria-pressed]')].find(
        (b) => /Dec 5\b/u.test(b.textContent ?? ''),
      )
      button?.click()
      await Promise.resolve()
      return { text: document.querySelector('[data-day-panel]')?.textContent ?? null, frames }
    })
    expect(final.frames).toBe(0)
    expect(final.text ?? '').toContain('$53 left')
  })

  test('MO7 (b) in print nothing animates at desktop size', async ({ page, a11y }) => {
    a11y.notApplicable('MO7 reads the picture under print emulation; PL1 checks the picture')
    await danaAt(page, 'full')
    await openDailyPlan(page, 'calendar')
    await page.emulateMedia({ media: 'print' })
    const moving = await page.evaluate(() => ({
      styled: [...document.querySelectorAll('*')].filter((el) => {
        const s = getComputedStyle(el)
        return s.animationName !== 'none' || s.transitionDuration.split(', ').some((t) => t !== '0s')
      }).length,
      unfinished: document.getAnimations().filter((a) => a.playState !== 'finished').length,
    }))
    expect(moving).toEqual({ styled: 0, unfinished: 0 })
  })

  test('MO8 the same keys reach the same day control at Full and under reduced motion, with a focus ring drawn', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MO8 reads the focus; PL1 checks the picture')
    const reached: string[] = []
    for (const level of ['full', null] as const) {
      if (level === null) await page.emulateMedia({ reducedMotion: 'reduce' })
      await danaAt(page, level)
      await openDailyPlan(page, 'calendar')
      await page.locator('#full-daily-plan').focus()
      let name = ''
      for (let tab = 0; tab < 25 && !/^button .*Dec \d+/u.test(name); tab += 1) {
        await pressTab(page)
        name = await page.evaluate(
          () =>
            `${document.activeElement?.tagName.toLowerCase() ?? ''} ${(document.activeElement?.textContent ?? '').trim().slice(0, 24)}`,
        )
      }
      expect(name, String(level)).toMatch(/^button .*Dec \d+/u)
      const outline = await page.evaluate(() => {
        const style = document.activeElement === null ? null : getComputedStyle(document.activeElement)
        return style === null ? null : { style: style.outlineStyle, width: style.outlineWidth }
      })
      expect(outline, String(level)).toEqual({ style: 'solid', width: '3px' })
      reached.push(name)
    }
    expect(reached[0]).toBe(reached[1])
  })
})
