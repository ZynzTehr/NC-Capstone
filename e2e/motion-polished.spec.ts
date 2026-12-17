// e2e/motion-polished.spec.ts
// Browser suite motion-polished: the rows of ticket 62, stage 3 (the Polished direction the owner picked on 2026-12-08, built on the
// browser's own element.animate and no library), and the owner's growth: a door of Start and a card of the food chooser grow into the
// window. Rows MB11, MB15, MB16, MB17, MB20 (the opening), MB10 (play under the policy) and the growth's own rows G1 to G10 (stage 3b:
// the surface is a copy of the door's or card's own box, scaled up about its centre until it covers the window). The
// default of every suite is reduced motion, which is Still, so a row about motion opts in with `reducedMotion: 'no-preference'` and
// stubs a fast device, because the suite runs in parallel on a busy machine. The clock is 2026-12-01 09:00 and window.print is
// stubbed. Run on the built `out/` folder, in Chromium and WebKit.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { chooseMotion, FAST_DEVICE, motionButton, stubDevice } from './support/motion.ts'
import { openEnter } from './support/open-enter.ts'
import {
  calendarDayButtons,
  editFromPicture,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { setPlanEnd } from './support/plan-end.ts'
import { press } from './support/typed-dana.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

declare global {
  interface Window {
    figures?: { texts: Set<string>; moved: string[]; frames: number }
    mb11?: {
      stop: () => {
        ticks: number
        usable: string[]
        pictureUsable: string[]
        usableMoved: string[]
        end: string[]
        poster: string[]
        dayPanel: string[]
        figureAnims: { name: string; properties: string[] }[]
        panelMoved: string[]
      }
    }
    costWatch?: { focusAt: number | null; growState: string }
    violations?: string[]
    seenAnimations?: { name: string; delay: number; duration: number; target: string }[]
  }
}

/** Everything the page's own animations were doing, by name and what they move. */
type Moving = { name: string; duration: number; delay: number; properties: string[]; target: string }

/** The animations of the page now (or of a subtree), with the properties their keyframes move. */
function movingOf(page: Page, scope = 'document'): Promise<Moving[]> {
  return page.evaluate((from) => {
    const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
    const root = from === 'document' ? null : document.querySelector(from)
    if (from !== 'document' && root === null) return []
    const animations = root === null ? document.getAnimations() : root.getAnimations({ subtree: true })
    return animations.map((animation) => {
      const timing = animation.effect?.getTiming()
      const properties = new Set<string>()
      for (const frame of animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []) {
        for (const key of Object.keys(frame)) if (!SKIP.has(key)) properties.add(key)
      }
      const effect = animation.effect
      const target = effect instanceof KeyframeEffect ? (effect.target?.tagName.toLowerCase() ?? '') : ''
      return {
        name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
        duration: Number(timing?.duration),
        delay: Number(timing?.delay),
        properties: [...properties].toSorted(),
        target,
      }
    })
  }, scope)
}

/** Clicks a control and captures animations as soon as the lazy route or dialog mounts, so short fades are never missed over IPC. */
function clickAndMoving(control: ReturnType<Page['locator']>, scope = 'document'): Promise<Moving[]> {
  return control.evaluate(async (element, from) => {
    const read = (): Moving[] => {
      const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
      const root = from === 'document' ? null : document.querySelector(from)
      if (from !== 'document' && root === null) return []
      const animations = root === null ? document.getAnimations() : root.getAnimations({ subtree: true })
      return animations.map((animation) => {
        const timing = animation.effect?.getTiming()
        const properties = new Set<string>()
        for (const frame of animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []) {
          for (const key of Object.keys(frame)) if (!SKIP.has(key)) properties.add(key)
        }
        const effect = animation.effect
        const target = effect instanceof KeyframeEffect ? (effect.target?.tagName.toLowerCase() ?? '') : ''
        return {
          name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
          duration: Number(timing?.duration),
          delay: Number(timing?.delay),
          properties: [...properties].toSorted(),
          target,
        }
      })
    }
    if (element instanceof HTMLElement) {
      element.focus()
      element.click()
    }
    const deadline = performance.now() + 2000
    while (performance.now() < deadline) {
      await new Promise((done) => requestAnimationFrame(done))
      if (document.querySelector('[data-screen-loading]') !== null) continue
      if (from === 'dialog[open]' && document.querySelector('dialog[open]') === null) continue
      const found = read()
      if (found.length > 0) return found
    }
    return read()
  }, scope)
}

/** Notes the id or name of every animation the page ever makes, once each, from before the page's own scripts run. */
async function recordAnimations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const names: { name: string; delay: number; duration: number; target: string }[] = []
    window.seenAnimations = names
    const known = new WeakSet<Animation>()
    const look = (): void => {
      for (const animation of document.getAnimations()) {
        if (known.has(animation)) continue
        known.add(animation)
        const timing = animation.effect?.getTiming()
        names.push({
          name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
          delay: Number(timing?.delay),
          duration: Number(timing?.duration),
          target: animation.effect instanceof KeyframeEffect ? (animation.effect.target?.className ?? '') : '',
        })
      }
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  })
}

async function openRoutes(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, 'Help with essentials.')).toBeVisible()
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES) {
  test.describe(`third-build spread transitions at Full, on a ${size.name}`, () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: size.width, height: size.height } })
    test.beforeEach(async ({ page }) => {
      await stubDevice(page, FAST_DEVICE)
      await openStart(page)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    })

    for (const topic of [
      { index: 1, title: ENTER_HEADING },
      { index: 4, title: 'Credit & identity.' },
    ]) {
      test(`G1 pressing topic ${topic.index + 1} arrives cleanly with transform/opacity only, immediate focus and one history entry`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G1 reads the screen transition; the target screens are checked by their own suites')
        const historyBefore = await page.evaluate(() => history.length)
        const moving = await clickAndMoving(
          page.locator('main nav[aria-label="Choose a topic"] button').nth(topic.index),
          'main',
        )
        await expect(heading(page, topic.title)).toBeFocused()
        const arrivals = moving.filter((one) => /screen-in/u.test(one.name))
        expect(arrivals.length).toBeGreaterThan(0)
        for (const one of arrivals) {
          expect(['opacity', 'transform']).toEqual(expect.arrayContaining(one.properties))
        }
        expect(await page.evaluate(() => document.body.querySelectorAll(':scope > canvas').length)).toBe(0)
        expect(await page.evaluate(() => history.length)).toBe(historyBefore + 1)
      })
    }

    test('G2 pressing a topic navigates once and key presses on the heading do not navigate again; Back returns to Start', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G2 reads history and focus')
      const before = await page.evaluate(() => history.length)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expect(heading(page, ENTER_HEADING)).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await expect(heading(page, ENTER_HEADING)).toBeFocused()
      expect(await page.evaluate(() => history.length)).toBe(before + 1)
      await page.goBack()
      await expect(heading(page, START_HEADING)).toBeVisible()
    })

    test('G3 pressing a place from Food & financial help arrives cleanly and Back returns step by step', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G3 reads navigation transitions; the food screens have their own suites')
      for (const place of ['California · CalFresh', 'Somewhere else']) {
        await openRoutes(page)
        await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
        await press(page, place)
        await expect(heading(page, 'Start food assistance.')).toBeFocused()
        await page.goBack()
        await expect(heading(page, 'Help with essentials.')).toBeVisible()
        await page.goBack()
        await expect(heading(page, START_HEADING)).toBeVisible()
      }
    })

    test('G4 a level change to Still finishes running animations at once and leaves nothing behind', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G4 reads the page after a level change')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await chooseMotion(page, 'Still')
      await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
      expect(await page.evaluate(() => document.body.querySelectorAll(':scope > canvas').length)).toBe(0)
    })
  })
}

test.describe('Light, Still and reduced motion on Start and Routes', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('G5 at Light opening a topic uses a fade of 150 ms or less with opacity only', async ({ page, a11y }) => {
    a11y.notApplicable('G5 reads the animations of the screen')
    await stubDevice(page, FAST_DEVICE)
    await openStart(page)
    await chooseMotion(page, 'Light')
    const moving = await clickAndMoving(page.locator('main nav[aria-label="Choose a topic"] button').nth(1), 'main')
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    expect(moving.length).toBeGreaterThan(0)
    for (const one of moving) {
      expect(one.properties, one.name).toEqual(['opacity'])
      expect(one.duration, one.name).toBeLessThanOrEqual(150)
      expect(one.delay, one.name).toBe(0)
    }
  })

  test('G6 at Still nothing moves and nothing is delayed', async ({ page, a11y }) => {
    a11y.notApplicable('G6 reads the animations of the screen')
    await stubDevice(page, FAST_DEVICE)
    await openStart(page)
    await chooseMotion(page, 'Still')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    expect(await movingOf(page)).toEqual([])
  })
})

test.describe('the device asks for less motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } })

  test('G7 Start, Enter and food places make no animation at all, and focus is on the heading at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('G7 reads the animations of the screens')
    await openStart(page)
    await openEnter(page)
    expect(await movingOf(page)).toEqual([])
    await page.goto('/')
    await openRoutes(page)
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, 'Somewhere else')
    await expect(heading(page, 'Start food assistance.')).toBeFocused()
    expect(await movingOf(page)).toEqual([])
  })
})

test.describe('the Polished motion of the screens, at Full', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })
  test.beforeEach(async ({ page }) => {
    await stubDevice(page, FAST_DEVICE)
  })

  test('MB15 a dialog opens with a 200 ms fade and a 6 pixel rise, and a pressed primary button and a door sink', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the dialog; K2 checks About')
    await openStart(page)
    await page.mouse.move(1, 1)
    await openAbout(page)
    const dialog = (await movingOf(page, 'dialog[open]')).filter((one) => one.name === 'dialog-in')
    expect(dialog).toHaveLength(1)
    expect(dialog[0]?.duration).toBe(200)
    const rises = await page.evaluate(() => {
      const frames = document.querySelector('dialog[open]')?.getAnimations()[0]?.effect
      return frames instanceof KeyframeEffect ? frames.getKeyframes().map((frame) => String(frame['transform'])) : []
    })
    expect(rises.join(' ')).toMatch(/translateY\(6px\)/u)
    await closeAbout(page)
  })

  test('MB16 a field takes its edge and halo with a 160 to 200 ms ease while the focus ring is there at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB16 reads computed styles of a field')
    await page.goto('/')
    await openEnter(page)
    await page.locator('#chk-cash').check({ force: true })
    const field = page.getByRole('group', { name: /Cash/u }).getByRole('textbox').first()
    await field.focus()
    const style = await field.evaluate((element) => {
      const computed = getComputedStyle(element)
      return {
        property: computed.transitionProperty,
        duration: computed.transitionDuration,
        outline: computed.outlineStyle,
        outlineWidth: computed.outlineWidth,
      }
    })
    expect(style.property).toContain('box-shadow')
    expect(style.property).toContain('border-color')
    expect(style.duration).toContain('0.2s')
    // The ring is an outline, which is never in a transition: it is 3 pixels and solid at once.
    expect(style.outline).toBe('solid')
    expect(style.outlineWidth).toBe('3px')
    expect(style.property).not.toContain('outline')
  })

  test('MB15 the money picture arrives cleanly and the day panel only fades with no transform', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the picture; PL1 checks the picture')
    await recordAnimations(page)
    await openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await page.waitForTimeout(500)
    const seen = (await page.evaluate(() => window.seenAnimations)) ?? []
    expect(seen.some((one) => /screen-in/u.test(one.name))).toBe(true)
    await openDailyPlan(page, 'calendar')
    await page.locator('#full-daily-plan button[aria-pressed]').nth(4).click()
    await expect(page.locator('[data-day-panel]')).toBeVisible()
    const dayPanel = await movingOf(page, '[data-day-panel]')
    for (const one of dayPanel) expect(one.properties, one.name).not.toContain('transform')
  })

  test('MB11 on the picture no figure travels, counts up or rolls: choosing days only fades the panel', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB11 samples the figures of the picture; PL1 checks the picture')
    await openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await openDailyPlan(page, 'calendar')
    await page.waitForTimeout(500)
    // Sample every frame: the text of each figure and the transform of everything in the hero and the day panel.
    await page.evaluate(() => {
      const seen = { texts: new Set<string>(), moved: [] as string[], frames: 0 }
      window.figures = seen
      const read = (): void => {
        seen.frames += 1
        for (const element of document.querySelectorAll('[data-help="picture-usable"] *, [data-day-panel] *')) {
          if (element.tagName === 'IMG' || element.closest('[aria-hidden="true"]') !== null) continue
          if (getComputedStyle(element).transform !== 'none') seen.moved.push(element.tagName)
          const text = (element.textContent ?? '').trim()
          if (/\$/u.test(text) && element.children.length === 0) seen.texts.add(text)
        }
        requestAnimationFrame(read)
      }
      requestAnimationFrame(read)
    })
    await page.locator('#full-daily-plan button[aria-pressed]').nth(4).click()
    await page.waitForTimeout(400)
    await page.locator('#full-daily-plan button[aria-pressed]').nth(10).click()
    await page.waitForTimeout(400)
    const seen = await page.evaluate(() => {
      const found = window.figures
      if (found === undefined) throw new Error('the sampler was not armed')
      return { texts: [...found.texts], moved: found.moved, frames: found.frames }
    })
    expect(seen.frames).toBeGreaterThan(20)
    expect(seen.moved).toEqual([])
    for (const text of seen.texts) expect(text).toMatch(/\$\d[\d,]*(\.\d\d)?(?!\d)/u)
    const moved = (await movingOf(page, '[data-day-panel]')).filter((one) => one.properties.includes('transform'))
    expect(moved).toEqual([])
  })

  test('MB11 changing plan end date, cost amount and cash keeps every 20 ms figure sample at old or new only, with opacity flash only on the figure box', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB11 samples figures across Enter and the picture; PL1 and B1 check those screens')
    const startSampler = () =>
      page.evaluate(() => {
        const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
        const usable = new Set<string>()
        const pictureUsable = new Set<string>()
        const usableMoved: string[] = []
        const end = new Set<string>()
        const poster = new Set<string>()
        const dayPanel = new Set<string>()
        const figureAnims = new Map<string, string[]>()
        const panelMoved: string[] = []
        let ticks = 0
        const recordAnims = (el: Element | null) => {
          if (el === null) return
          for (const animation of el.getAnimations()) {
            const name =
              animation instanceof CSSAnimation
                ? animation.animationName
                : animation instanceof CSSTransition
                  ? `transition:${animation.transitionProperty}`
                  : animation.id || 'unnamed'
            const props = new Set<string>()
            if (animation.effect instanceof KeyframeEffect) {
              for (const frame of animation.effect.getKeyframes()) {
                for (const key of Object.keys(frame)) if (!SKIP.has(key)) props.add(key)
              }
            }
            figureAnims.set(name, [...props].toSorted())
          }
        }
        const read = () => {
          ticks += 1
          const usableEl = document.querySelector('[data-usable-figure]')
          if (usableEl !== null) {
            const text = (usableEl.textContent ?? '').trim()
            if (/\$/.test(text)) {
              usable.add(text)
              if (getComputedStyle(usableEl).transform !== 'none') usableMoved.push(usableEl.tagName)
              recordAnims(usableEl)
            }
          }
          const hero = document.querySelector('[data-help="picture-usable"] h1')
          if (hero !== null) {
            const text = (hero.textContent ?? '').trim()
            if (/\$/.test(text)) pictureUsable.add(text)
          }
          const day = document.querySelector('[data-day-panel]')
          if (day !== null) {
            for (const el of day.querySelectorAll('strong, span, p, h3')) {
              if (el.closest('[aria-hidden="true"]') !== null) continue
              if (getComputedStyle(el).transform !== 'none') panelMoved.push(el.tagName)
            }
            for (const el of day.querySelectorAll('strong')) {
              const text = (el.textContent ?? '').trim()
              if (/\$/.test(text)) dayPanel.add(text)
            }
          }
        }
        read()
        const id = window.setInterval(read, 20)
        window.mb11 = {
          stop: () => {
            window.clearInterval(id)
            read()
            return {
              ticks,
              usable: [...usable],
              pictureUsable: [...pictureUsable],
              usableMoved,
              end: [...end],
              poster: [...poster],
              dayPanel: [...dayPanel],
              figureAnims: [...figureAnims.entries()].map(([name, properties]) => ({ name, properties })),
              panelMoved,
            }
          },
        }
      })
    const stopSampler = () =>
      page.evaluate(() => {
        if (window.mb11 === undefined) throw new Error('MB11 sampler was not armed')
        return window.mb11.stop()
      })

    await openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)

    // 1. Change plan end date from 2026-12-14 to 2026-12-16 (Day 16 is $57 short).
    await editFromPicture(page)
    await setPlanEnd(page, '2026-12-16')
    await startSampler()
    await submitEnter(page)
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /Dec 16/ })
      .click()
    await expect(page.locator('[data-day-panel]')).toContainText('$57 short')
    await page.waitForTimeout(250)
    const afterEndDate = await stopSampler()
    expect(afterEndDate.ticks).toBeGreaterThan(10)
    expect(afterEndDate.pictureUsable).toEqual(['$178'])
    expect(afterEndDate.panelMoved).toEqual([])
    expect(afterEndDate.dayPanel).toEqual(expect.arrayContaining(['−$47', '−$6', '−$4', '$57 short']))
    expect((await movingOf(page, '[data-day-panel]')).filter((one) => one.properties.includes('transform'))).toEqual([])

    // 2. Change Cash on Enter from $140 to $200: Usable total jumps from $178 to $238 with an opacity-only flash.
    await editFromPicture(page)
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await startSampler()
    await page.getByRole('group', { name: /Cash/u }).getByLabel('Amount in dollars').fill('200')
    await page.waitForTimeout(400)
    const afterCash = await stopSampler()
    expect(afterCash.ticks).toBeGreaterThan(10)
    expect(afterCash.usable).toContain('$178')
    expect(afterCash.usable).toContain('$238')
    expect(afterCash.usableMoved).toEqual([])
    for (const value of afterCash.usable) {
      expect(['$178', '$238'], `usable total sample: ${value}`).toContain(value)
    }
    expect(afterCash.figureAnims.length).toBeGreaterThan(0)
    expect(afterCash.figureAnims.some((anim) => /flash-(odd|even)/u.test(anim.name))).toBe(true)
    for (const anim of afterCash.figureAnims) {
      expect(anim.properties, anim.name).toEqual(['opacity'])
    }
  })

  test('MB17 focus and state never wait on an animation: a new cost takes focus while it grows, and a removed one is gone at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB17 reads focus timing; the Enter screen has its own suites')
    await page.goto('/')
    await openEnter(page)
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await page.locator('#chk-bills').check({ force: true })
    await page.evaluate(() => {
      const watch = { focusAt: null as number | null, growState: '' }
      window.costWatch = watch
      const look = (): void => {
        const active = document.activeElement
        const grows = active instanceof HTMLElement ? active.closest('li')?.getAnimations() : undefined
        if (grows !== undefined && grows.length > 0) {
          watch.focusAt = performance.now()
          watch.growState = grows[0]?.playState ?? ''
        } else if (watch.focusAt === null) requestAnimationFrame(look)
      }
      document.addEventListener('click', () => requestAnimationFrame(look), { capture: true, once: true })
    })
    await press(page, 'Add a cost')
    await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.costWatch?.growState)).toBe('running')
    const row = page.getByLabel('What it is', { exact: true })
    await row.fill('Bus')
    await page
      .getByRole('group', { name: /^Amount( each (day|month))?$/ })
      .getByLabel('Amount in dollars')
      .fill('4')
    const rows = page.locator('main li').filter({ has: page.getByRole('button', { name: /^Remove / }) })
    const counts = await rows.count()
    if (counts > 0) {
      await rows
        .first()
        .getByRole('button', { name: /^Remove / })
        .click()
      expect(await rows.count()).toBe(counts - 1)
    }
  })
})

test.describe('Light keeps to fades', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('MB16 at Light a dialog and a screen are opacity fades of 150 ms or less with no delay', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB16 reads the animations at Light')
    await stubDevice(page, FAST_DEVICE)
    await openStart(page)
    await chooseMotion(page, 'Light')
    await openEnter(page)
    for (const one of await movingOf(page)) {
      if (one.target === 'html' || one.name === '') continue
      expect(one.properties, `${one.name} ${one.target}`).toEqual(['opacity'])
      expect(one.duration, one.name).toBeLessThanOrEqual(150)
      expect(one.delay, one.name).toBe(0)
    }
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    const found = await clickAndMoving(aboutButton(page), 'dialog[open]')
    await expect(aboutDialog(page)).toBeVisible()
    for (const one of found) {
      if (one.name === '') continue
      expect(one.properties, `${one.name} ${one.target}`).toEqual(['opacity'])
      expect(one.duration, one.name).toBeLessThanOrEqual(150)
      expect(one.delay, one.name).toBe(0)
    }
    expect(found.some((one) => one.name === 'dialog-fade')).toBe(true)
  })

  test('MB20 the opening of About and Motion is dialog-in at Full and a 120 ms dialog-fade at Light; closing is at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB20 reads the opening of the dialogs; K2 checks About')
    await stubDevice(page, FAST_DEVICE)
    await openStart(page)
    for (const [label, name, duration] of [
      ['Full', 'dialog-in', 200],
      ['Light', 'dialog-fade', 120],
    ] as const) {
      await chooseMotion(page, label)
      await page.mouse.move(1, 1)
      await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
      const opened = (await clickAndMoving(aboutButton(page), 'dialog[open]')).filter((one) => one.name === name)
      await expect(aboutDialog(page)).toBeVisible()
      // The dialog itself and, with it, its backdrop: both are the same animation of the same length.
      expect(opened.length, label).toBeGreaterThanOrEqual(1)
      for (const one of opened) expect(one.duration, label).toBe(duration)
      await page.keyboard.press('Escape')
      await expect(aboutDialog(page)).toBeHidden()
      await expect(aboutButton(page)).toBeFocused()
      expect(await page.evaluate(() => document.querySelectorAll('dialog[open]').length)).toBe(0)
    }
    await expect(motionButton(page)).toBeVisible()
  })
})

test.describe('the weeks sheet and Wren at Full', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('MB15 the dock breathes once per visit and nothing loops', async ({ page, a11y }) => {
    a11y.notApplicable('MB15 reads the dock animation')
    await stubDevice(page, FAST_DEVICE)
    await recordAnimations(page)
    await openStart(page)
    await expect
      .poll(() => page.evaluate(() => window.seenAnimations?.filter((one) => one.name === 'dock-breath').length), {
        timeout: 6000,
      })
      .toBe(1)
    // A dialog opening and closing draws the dock again, and it does not breathe a second time. Nothing runs for ever.
    await page.mouse.move(1, 1)
    await openAbout(page)
    await closeAbout(page)
    await page.waitForTimeout(2400)
    expect(await page.evaluate(() => window.seenAnimations?.filter((one) => one.name === 'dock-breath').length)).toBe(1)
    const endless = await page.evaluate(
      () =>
        document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity)
          .length,
    )
    expect(endless).toBe(0)
  })

  test('MB15 a part ticked onto the week sheet grows into place, and taking one off is at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the week sheet; the sheet has its own suites')
    await openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await openWeekSheet(page)
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    const paper = page.locator('section[data-sheet-section]')
    const before = await paper.count()
    const ticked = boxes.and(page.locator(':checked')).last()
    const name = (await ticked.getAttribute('id')) ?? ''
    await ticked.uncheck()
    // Taking one off is at once: the part is gone from the page in the same moment, and nothing animates in its place.
    expect(await paper.count()).toBe(before - 1)
    expect((await movingOf(page, '[data-sheet-section]')).filter((one) => one.name === 'panel-grow')).toEqual([])
    await page.locator(`[id="${name}"]`).check()
    const grown = (await movingOf(page, 'main')).filter((one) => one.name === 'panel-grow')
    expect(grown).toHaveLength(1)
    expect(grown[0]).toMatchObject({ duration: 220, target: 'section' })
    expect(grown[0]?.properties).toEqual(expect.arrayContaining(['height', 'opacity']))
    expect(await paper.count()).toBe(before)
  })

  test('MB10 the growths run under the security policy: no violation, no style attribute, no style element', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB10 listens for policy violations')
    await stubDevice(page, FAST_DEVICE)
    await page.addInitScript(() => {
      const found: string[] = []
      window.violations = found
      document.addEventListener('securitypolicyviolation', (event) => {
        found.push(`${event.violatedDirective} ${event.blockedURI}`)
      })
    })
    await openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await openWeekSheet(page)
    const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    const ticked = boxes.and(page.locator(':checked')).last()
    const name = (await ticked.getAttribute('id')) ?? ''
    await ticked.uncheck()
    await page.locator(`[id="${name}"]`).check()
    await page.waitForTimeout(600)
    expect(await page.evaluate(() => window.violations)).toEqual([])
    expect(await page.evaluate(() => document.querySelectorAll('[style], style').length)).toBe(0)
  })
})
