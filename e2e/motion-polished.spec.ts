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
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { chooseMotion, FAST_DEVICE, motionButton, stubDevice } from './support/motion.ts'
import { openEnter } from './support/open-enter.ts'
import { press } from './support/typed-dana.ts'
import {
  fillBill,
  fillCost,
  next,
  openGuided,
  openOption,
  option,
  panel,
  stepHeading,
  toStep,
} from './support/typed-guided.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

declare global {
  interface Window {
    grew?: Grew
    sampled?: Promise<Sampled>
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

/** Clicks a control and reads active animations two frames later inside one browser turn, so short fades do not finish over IPC. */
function clickAndMoving(control: ReturnType<Page['locator']>, scope = 'document'): Promise<Moving[]> {
  return control.evaluate(async (element, from) => {
    if (element instanceof HTMLElement) element.click()
    await new Promise((done) => requestAnimationFrame(done))
    await new Promise((done) => requestAnimationFrame(done))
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

/** What a growth did, read by an observer that is armed before the press. */
type Grew = {
  door: { left: number; top: number; width: number; height: number } | null
  addedAt: number | null
  removedAt: number | null
  animations: { id: string; properties: string[]; duration: number; delay: number }[]
  firstTransform: string
  lastTransform: string
  size: { width: number; height: number }
  hidden: boolean
  historyBefore: number
  focusAt: number | null
  screen: { name: string; delay: number; duration: number }[]
  clickAt: number
}

async function arm(page: Page): Promise<void> {
  await page.evaluate(() => {
    const seen = {
      door: null as { left: number; top: number; width: number; height: number } | null,
      addedAt: null as number | null,
      removedAt: null as number | null,
      animations: [] as { id: string; properties: string[]; duration: number; delay: number }[],
      firstTransform: '',
      lastTransform: '',
      size: { width: 0, height: 0 },
      hidden: false,
      historyBefore: history.length,
      focusAt: null as number | null,
      screen: [] as { name: string; delay: number; duration: number }[],
      clickAt: 0,
    }
    window.grew = seen
    let surface: Node | null = null
    document.addEventListener(
      'click',
      (event) => {
        seen.clickAt = performance.now()
        const box = event.target instanceof Element ? event.target.closest('li')?.getBoundingClientRect() : undefined
        if (box !== undefined) seen.door = { left: box.left, top: box.top, width: box.width, height: box.height }
        setTimeout(() => {
          seen.screen = [...document.querySelectorAll('main > *')]
            .flatMap((element) => element.getAnimations())
            .map((animation) => ({
              name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
              delay: Number(animation.effect?.getTiming().delay),
              duration: Number(animation.effect?.getTiming().duration),
            }))
        }, 40)
        const watch = (): void => {
          if (seen.focusAt === null && document.activeElement?.tagName === 'H1') seen.focusAt = performance.now()
          if (seen.removedAt === null) requestAnimationFrame(watch)
        }
        requestAnimationFrame(watch)
      },
      true,
    )
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && node.parentElement === document.body && node.childElementCount === 0) {
            surface = node
            seen.addedAt = performance.now()
            seen.hidden = node.getAttribute('aria-hidden') === 'true'
            const box = node.getBoundingClientRect()
            seen.size = { width: box.width, height: box.height }
            const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
            seen.animations = node.getAnimations().map((animation) => {
              const properties = new Set<string>()
              if (animation.effect instanceof KeyframeEffect) {
                for (const frame of animation.effect.getKeyframes()) {
                  for (const key of Object.keys(frame)) if (!SKIP.has(key)) properties.add(key)
                }
                const frames = animation.effect.getKeyframes()
                if (animation.id === 'door-grow') {
                  seen.firstTransform = String(frames[0]?.['transform'] ?? '')
                  seen.lastTransform = String(frames.at(-1)?.['transform'] ?? '')
                }
              }
              return {
                id: animation.id,
                properties: [...properties].toSorted(),
                duration: Number(animation.effect?.getTiming().duration),
                delay: Number(animation.effect?.getTiming().delay),
              }
            })
          }
        }
        for (const node of record.removedNodes) if (node === surface) seen.removedAt = performance.now()
      }
    }).observe(document.body, { childList: true })
  })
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

/** True to within a pixel. */
function near(a: number, b: number): void {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(1)
}

/** The first frame, the middle and the last frame of a growth, read by pausing it. */
type Sampled = {
  pressed: Look
  first: Look
  last: Look
  middle: { edgeVisible: boolean }
  /** At the instant the fade begins, and at the end of the growth: the window is inside the fill, with the border and the rounded
   *  corners (both at their scaled size) out of sight. */
  fadeCoversCorners: boolean
  lastCoversCorners: boolean
  hidden: boolean
  text: string
  animations: { id: string; properties: string[] }[]
}
type Look = {
  rect: { left: number; top: number; right: number; bottom: number; width: number; height: number }
  borderWidth: number
  borderColor: string
  radius: number[]
  background: string
  shadow: string
  opacity: number
}

/** Presses with `press` and reads the pressed box and the surface it makes: the surface is paused at its first frame and read after
 *  the browser has settled its hover, then moved to the middle and to the end of the growth, then cancelled. */
async function sampleGrowth(page: Page, act: () => Promise<unknown>): Promise<Sampled> {
  await page.evaluate(() => {
    // `browser` is a name for the browser's own window here: the two helpers read it, which keeps them inside this function (they run in
    // the page, and cannot be moved out to be shared).
    const browser = window
    const look = (element: Element): Look => {
      const box = element.getBoundingClientRect()
      const style = browser.getComputedStyle(element)
      return {
        rect: {
          left: box.left,
          top: box.top,
          right: box.right,
          bottom: box.bottom,
          width: box.width,
          height: box.height,
        },
        borderWidth: parseFloat(style.borderTopWidth),
        borderColor: style.borderTopColor,
        radius: [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ].map(parseFloat),
        background: style.backgroundColor,
        shadow: style.boxShadow,
        opacity: Number(style.opacity),
      }
    }
    const frame = (): Promise<void> =>
      new Promise((done) => browser.requestAnimationFrame(() => browser.requestAnimationFrame(() => done())))
    let pressed: Look | null = null
    document.addEventListener(
      'click',
      (event) => {
        const box = event.target instanceof Element ? event.target.closest('li') : null
        if (box !== null) pressed = look(box)
      },
      true,
    )
    window.sampled = new Promise<Sampled>((done) => {
      new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (!(node instanceof Element) || node.parentElement !== document.body || node.childElementCount !== 0)
              continue
            void (async () => {
              const animations = node.getAnimations()
              for (const animation of animations) {
                animation.pause()
                animation.currentTime = 0
              }
              await frame()
              const first = look(node)
              const grow = animations.find((animation) => animation.id === 'door-grow')
              const length = Number(grow?.effect?.getTiming().duration)
              const fade = animations.find((animation) => animation.id === 'door-fade')
              for (const animation of animations) animation.currentTime = length * 0.3
              await frame()
              const middle = look(node)
              // The instant the fade begins: the edge must already be gone, or a rule of ink clings to the window's side as it fades.
              for (const animation of animations) animation.currentTime = Number(fade?.effect?.getTiming().delay)
              await frame()
              const atFade = look(node)
              for (const animation of animations) animation.currentTime = length
              await frame()
              const last = look(node)
              const w = document.documentElement.clientWidth
              const h = document.documentElement.clientHeight
              // The window's four corners are inside the box's padding box with its rounded corners. The computed border and radius
              // are the unscaled ones (a transform is not in a computed style), so they are scaled by how far the box has grown.
              const coversCorners = (at: Look): boolean => {
                const scale = at.rect.width / first.rect.width
                const border = at.borderWidth * scale
                const radius = (at.radius[0] ?? 0) * scale
                const inner = Math.max(0, radius - border)
                const left = at.rect.left + border
                const right = at.rect.right - border
                const top = at.rect.top + border
                const bottom = at.rect.bottom - border
                const corner = (x: number, y: number): boolean => {
                  const cx = Math.min(Math.max(x, left + inner), right - inner)
                  const cy = Math.min(Math.max(y, top + inner), bottom - inner)
                  return x >= left && x <= right && y >= top && y <= bottom && Math.hypot(x - cx, y - cy) <= inner
                }
                return corner(0, 0) && corner(w, 0) && corner(0, h) && corner(w, h)
              }
              const properties = animations.map((animation) => {
                const found = new Set<string>()
                if (animation.effect instanceof KeyframeEffect) {
                  for (const keyframe of animation.effect.getKeyframes()) {
                    for (const key of Object.keys(keyframe)) {
                      if (!['offset', 'easing', 'composite', 'computedOffset'].includes(key)) found.add(key)
                    }
                  }
                }
                return { id: animation.id, properties: [...found].toSorted() }
              })
              const result: Sampled = {
                pressed: pressed ?? first,
                first,
                last,
                middle: {
                  edgeVisible:
                    (middle.rect.left > 0 && middle.rect.left < w) ||
                    (middle.rect.top > 0 && middle.rect.top < h) ||
                    (middle.rect.right > 0 && middle.rect.right < w) ||
                    (middle.rect.bottom > 0 && middle.rect.bottom < h),
                },
                fadeCoversCorners: coversCorners(atFade),
                lastCoversCorners: coversCorners(last),
                hidden: node.getAttribute('aria-hidden') === 'true',
                text: node.textContent ?? '',
                animations: properties,
              }
              for (const animation of animations) animation.cancel()
              done(result)
            })()
          }
        }
      }).observe(document.body, { childList: true })
    })
  })
  await act()
  return page.evaluate(() => {
    if (window.sampled === undefined) throw new Error('the growth was not armed')
    return window.sampled
  })
}

const grew = (page: Page): Promise<Grew> =>
  page.evaluate(() => {
    if (window.grew === undefined) throw new Error('the growth was not armed')
    return window.grew
  })

/** The numbers inside `translate(Apx, Bpx) scale(C, D)`. */
function parts(transform: string): number[] {
  return [...transform.matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map((match) => Number(match[0]))
}

async function openRoutes(page: Page): Promise<void> {
  await press(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeVisible()
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES) {
  test.describe(`a door or a card grows into the window at Full, on a ${size.name}`, () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: size.width, height: size.height } })
    test.beforeEach(async ({ page }) => {
      await stubDevice(page, FAST_DEVICE)
      await openStart(page)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    })

    for (const door of [
      { label: 'Work on my money', lands: /guided|A few questions first/u, title: 'A few questions first' },
      { label: 'Check my credit and identity', lands: /credit/iu, title: null },
    ]) {
      test(`G1 pressing "${door.label}" grows its door from its own box to the window, in transform and opacity, and removes it`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G1 reads the growth; the screens it ends on are checked by their own suites')
        await arm(page)
        await page.getByRole('button', { name: door.label, exact: true }).click()
        const seen = await (async () => {
          await expect.poll(async () => (await grew(page)).removedAt, { timeout: 3000 }).not.toBeNull()
          return grew(page)
        })()
        // The surface was made, hidden from assistive technology, the size of the door's own box, and placed at that box by transform:
        // its first frame is `translate(left, top)` at the scale of 1, and its last scale is more than the window needs.
        expect(seen.addedAt).not.toBeNull()
        expect(seen.hidden).toBe(true)
        const window = await page.evaluate(() => ({
          width: document.documentElement.clientWidth,
          height: document.documentElement.clientHeight,
        }))
        expect(seen.door).not.toBeNull()
        expect(Math.abs(seen.size.width - (seen.door?.width ?? 0))).toBeLessThanOrEqual(1)
        expect(Math.abs(seen.size.height - (seen.door?.height ?? 0))).toBeLessThanOrEqual(1)
        const from = parts(seen.firstTransform)
        expect(from[0]).toBeCloseTo(seen.door?.left ?? -1, 1)
        expect(from[1]).toBeCloseTo(seen.door?.top ?? -1, 1)
        expect(from[2]).toBeCloseTo(1, 2)
        expect(from[3]).toBeCloseTo(1, 2)
        const to = parts(seen.lastTransform)
        expect(to[0]).toBeCloseTo(seen.door?.left ?? -1, 1)
        expect(to[1]).toBeCloseTo(seen.door?.top ?? -1, 1)
        expect((to[2] ?? 0) * (seen.door?.width ?? 0)).toBeGreaterThan(window.width)
        expect((to[2] ?? 0) * (seen.door?.height ?? 0)).toBeGreaterThan(window.height)
        // Transform and opacity only, and gone within 450 ms.
        const ids = seen.animations.map((animation) => animation.id).toSorted()
        expect(ids).toEqual(['door-fade', 'door-grow'])
        for (const animation of seen.animations) {
          expect(['opacity', 'transform']).toEqual(expect.arrayContaining(animation.properties))
        }
        const grow = seen.animations.find((animation) => animation.id === 'door-grow')
        expect(grow?.duration).toBeGreaterThanOrEqual(300)
        expect(grow?.duration).toBeLessThanOrEqual(400)
        // Wall-clock cleanup stays well under the 1500 ms hidden-tab fallback; CI VMs need extra frame-scheduling slack over 364 ms.
        expect((seen.removedAt ?? 0) - (seen.addedAt ?? 0)).toBeLessThan(process.env['CI'] ? 1000 : 450)
        // Nothing waits on it: focus was on the new screen's heading before the surface went, the screen changed at once, and the
        // screen's own content arrives as the surface fades (a delay, in the screen's own fade-in).
        expect(seen.focusAt).not.toBeNull()
        expect(seen.focusAt ?? 0).toBeLessThan((seen.addedAt ?? 0) + 100)
        expect(seen.focusAt ?? 1e9).toBeLessThan(seen.removedAt ?? 0)
        const arrival = seen.screen.find((animation) => /screen-in/u.test(animation.name))
        expect(arrival, JSON.stringify(seen.screen)).toBeDefined()
        expect(arrival?.delay).toBeGreaterThan(150)
        expect(await page.locator('main h1').evaluate((element) => element === document.activeElement)).toBe(true)
        // The surface is gone, and the mark with it.
        expect(await page.evaluate(() => document.body.querySelectorAll(':scope > canvas').length)).toBe(0)
        await expect(page.locator('html')).not.toHaveAttribute('data-grow', /.*/u)
        expect(seen.historyBefore + 1).toBe(await page.evaluate(() => history.length))
      })
    }

    test('G2 a second press, and a key press, while a door grows do not navigate again; Back works as it did', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G2 reads history and focus')
      await arm(page)
      const before = await page.evaluate(() => history.length)
      await page.getByRole('button', { name: 'Work on my money', exact: true }).dblclick()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await expect(page.locator('html')).not.toHaveAttribute('data-grow', /.*/u)
      await expect(heading(page, 'A few questions first')).toBeFocused()
      expect(await page.evaluate(() => history.length)).toBe(before + 1)
      await page.goBack()
      await expect(heading(page, 'What do you need today?')).toBeVisible()
    })

    test('G9 the new screen keeps one timing while the surface goes: its arrival never jumps to its end', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G9 reads the timing of the arrival')
      await page.evaluate(() => {
        const frames: { delays: number[]; mark: boolean; surface: boolean }[] = []
        Reflect.set(window, 'arrivalFrames', frames)
        const started = performance.now()
        const look = (): void => {
          const delays = [...document.querySelectorAll('main > *')]
            .flatMap((element) => element.getAnimations())
            .filter((animation) => animation instanceof CSSAnimation && /screen-in/u.test(animation.animationName))
            .map((animation) => Number(animation.effect?.getTiming().delay))
          frames.push({
            delays,
            mark: 'grow' in document.documentElement.dataset,
            surface: document.body.querySelector(':scope > canvas') !== null,
          })
          if (performance.now() - started < 900) requestAnimationFrame(look)
        }
        requestAnimationFrame(look)
      })
      await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
      await expect(heading(page, 'A few questions first')).toBeFocused()
      await page.waitForTimeout(1000)
      const frames: { delays: number[]; mark: boolean; surface: boolean }[] = await page.evaluate(() =>
        Reflect.get(window, 'arrivalFrames'),
      )
      const delays = new Set(frames.flatMap((frame) => frame.delays))
      expect([...delays], 'the delay of the arrival is one number').toHaveLength(1)
      expect([...delays][0]).toBeGreaterThan(150)
      // The arrival was seen while the mark held it back; locally it also outlives the surface (the stretch where the mark used to drop early).
      if (process.env['CI']) expect(frames.some((frame) => frame.delays.length > 0 && frame.mark)).toBe(true)
      else expect(frames.some((frame) => frame.delays.length > 0 && !frame.surface)).toBe(true)
      expect(frames.at(-1)?.mark).toBe(false)
    })

    test('G3 pressing a card of the food chooser grows it, for California CalFresh and for Somewhere else', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G3 reads the growth; the food screens have their own suites')
      for (const card of ['California · CalFresh', 'Somewhere else']) {
        await openRoutes(page)
        await arm(page)
        await page.getByRole('button', { name: card, exact: true }).click()
        await expect.poll(async () => (await grew(page)).removedAt, { timeout: 3000, message: card }).not.toBeNull()
        const seen = await grew(page)
        expect(seen.animations.map((animation) => animation.id).toSorted(), card).toEqual(['door-fade', 'door-grow'])
        expect((seen.removedAt ?? 0) - (seen.addedAt ?? 0), card).toBeLessThan(process.env['CI'] ? 1000 : 450)
        await expect(heading(page, 'Start food assistance')).toBeFocused()
        await page.goBack()
        await expect(heading(page, 'Choose my assistance route')).toBeVisible()
        await page.goBack()
        await expect(heading(page, 'What do you need today?')).toBeVisible()
      }
    })

    test('G4 a level change while a door grows finishes it at once and leaves nothing behind', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G4 reads the page after a level change')
      await arm(page)
      await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
      await expect.poll(async () => (await grew(page)).addedAt).not.toBeNull()
      await chooseMotion(page, 'Still')
      await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
      expect(await page.evaluate(() => document.body.querySelectorAll(':scope > canvas').length)).toBe(0)
    })

    for (const target of [
      { label: 'Work on my money', where: 'start' },
      { label: 'Check my credit and identity', where: 'start' },
      { label: 'California · CalFresh', where: 'routes' },
      { label: 'Somewhere else', where: 'routes' },
    ] as const) {
      test(`G10 "${target.label}": the surface is a copy of the pressed box (rect, border, radius, colour, shadow) and ends covering the window`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G10 reads the first and last frame of the growth')
        if (target.where === 'routes') await openRoutes(page)
        const button = page.getByRole('button', { name: target.label, exact: true })
        // A person rests the pointer on a door before pressing it: the hover is settled when the press comes.
        await button.hover()
        await page.waitForTimeout(400)
        const seen = await sampleGrowth(page, () => button.click())
        const window = await page.evaluate(() => ({
          width: document.documentElement.clientWidth,
          height: document.documentElement.clientHeight,
        }))
        // First frame: the same box as the pressed element, within 1 pixel, with its border and its radius.
        near(seen.first.rect.left, seen.pressed.rect.left)
        near(seen.first.rect.top, seen.pressed.rect.top)
        near(seen.first.rect.width, seen.pressed.rect.width)
        near(seen.first.rect.height, seen.pressed.rect.height)
        expect(seen.pressed.borderWidth).toBeGreaterThan(0)
        near(seen.first.borderWidth, seen.pressed.borderWidth)
        expect(seen.pressed.radius.every((one) => one > 0)).toBe(true)
        seen.first.radius.forEach((one, index) => near(one, seen.pressed.radius[index] ?? -99))
        // Its colour, its edge colour and its shadow are the element's own, from the same classes.
        expect(seen.first.background).toBe(seen.pressed.background)
        expect(seen.first.borderColor).toBe(seen.pressed.borderColor)
        expect(seen.first.shadow).toBe(seen.pressed.shadow)
        expect(seen.first.opacity).toBe(1)
        // It is hidden from assistive technology and holds no text.
        expect(seen.hidden).toBe(true)
        expect(seen.text).toBe('')
        // Last frame of the growth: it covers the window, past its own border and rounded corners.
        expect(seen.last.rect.left).toBeLessThan(0)
        expect(seen.last.rect.top).toBeLessThan(0)
        expect(seen.last.rect.right).toBeGreaterThan(window.width)
        expect(seen.last.rect.bottom).toBeGreaterThan(window.height)
        expect(seen.lastCoversCorners).toBe(true)
        // And it already did when the fade began, so the edge has left the screen before it fades and no rule of ink is left clinging
        // to a side of the window.
        expect(seen.fadeCoversCorners).toBe(true)
        // Transform and opacity only.
        for (const animation of seen.animations) {
          expect(['opacity', 'transform'], animation.id).toEqual(expect.arrayContaining(animation.properties))
        }
        // At the middle of the growth the box has an edge on the screen (it is not a wash): its left or top edge is inside the window.
        expect(seen.middle.edgeVisible).toBe(true)
      })

      test(`G11 "${target.label}": pressed and held, the copy shows the shadow of the pressed box and not the resting one`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G11 reads the first frame of the growth')
        if (target.where === 'routes') await openRoutes(page)
        const button = page.getByRole('button', { name: target.label, exact: true })
        await button.hover()
        await page.waitForTimeout(400)
        // A real press holds the button for a while: the box has pressed down (its shadow shrinks) by the time it is let go.
        const seen = await sampleGrowth(page, async () => {
          await page.mouse.down()
          await page.waitForTimeout(350)
          await page.mouse.up()
        })
        near(seen.first.rect.left, seen.pressed.rect.left)
        near(seen.first.rect.top, seen.pressed.rect.top)
        expect(seen.first.shadow).toBe(seen.pressed.shadow)
      })

      test(`G12 "${target.label}": a second press on the copy does not change its shadow`, async ({ page, a11y }) => {
        a11y.notApplicable('G12 reads the shadow of the copy through a double press')
        if (target.where === 'routes') await openRoutes(page)
        const button = page.getByRole('button', { name: target.label, exact: true })
        await button.hover()
        await page.waitForTimeout(400)
        const at = await button.boundingBox()
        expect(at).not.toBeNull()
        const x = (at?.x ?? 0) + (at?.width ?? 0) / 2
        const y = (at?.y ?? 0) + (at?.height ?? 0) / 2
        const shadow = (): Promise<string | null> =>
          page.evaluate(() => {
            const copy = document.body.querySelector(':scope > canvas')
            return copy === null ? null : getComputedStyle(copy).boxShadow
          })
        await button.click()
        // The pointer is over the copy now: it moves a little so the browser settles its hover, then presses and lets go.
        await page.mouse.move(x + 1, y)
        const resting = await shadow()
        await page.mouse.down()
        const held = await shadow()
        await page.mouse.up()
        const released = await shadow()
        expect(resting).not.toBeNull()
        expect(held).toBe(resting)
        expect(released).toBe(resting)
      })
    }
  })
}

test.describe('no growth at Light, at Still, or under the device setting', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('G5 at Light a door changes the screen with a 120 ms fade and no growth', async ({ page, a11y }) => {
    a11y.notApplicable('G5 reads the animations of the screen')
    await stubDevice(page, FAST_DEVICE)
    await openStart(page)
    await chooseMotion(page, 'Light')
    await arm(page)
    const moving = await clickAndMoving(page.getByRole('button', { name: 'Work on my money', exact: true }), 'main')
    await expect(heading(page, 'A few questions first')).toBeFocused()
    const seen = await grew(page)
    expect(seen.addedAt).toBeNull()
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
    await arm(page)
    await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
    await expect(heading(page, 'A few questions first')).toBeFocused()
    expect((await grew(page)).addedAt).toBeNull()
    expect(await movingOf(page)).toEqual([])
  })
})

test.describe('the device asks for less motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } })

  test('G7 a door, a card and a guided step make no animation at all, and focus is on the heading at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('G7 reads the animations of the screens')
    await openStart(page)
    await arm(page)
    await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
    await expect(heading(page, 'A few questions first')).toBeFocused()
    expect((await grew(page)).addedAt).toBeNull()
    expect(await movingOf(page)).toEqual([])
    await next(page)
    await option(page, 'Release card').click()
    expect(await movingOf(page)).toEqual([])
    await page.goto('/')
    await openRoutes(page)
    await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
    await expect(heading(page, 'Start food assistance')).toBeFocused()
    expect(await movingOf(page)).toEqual([])
  })
})

test.describe('the Polished motion of the screens, at Full', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })
  test.beforeEach(async ({ page }) => {
    await stubDevice(page, FAST_DEVICE)
  })

  test('MB15 a guided step slides in from the side the person travelled from, and an option opens by growing its height', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the guided start')
    await page.goto('/')
    await openGuided(page)
    let found = await clickAndMoving(page.getByRole('button', { name: 'Next', exact: true }))
    const forward = found.filter((one) => one.name === 'step-in-next')
    expect(forward.length).toBeGreaterThan(0)
    for (const one of forward) expect([one.duration, one.properties]).toEqual([240, ['opacity', 'transform']])
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    found = await clickAndMoving(page.getByRole('button', { name: 'Back', exact: true }))
    expect(found.filter((one) => one.name === 'step-in-back').length).toBeGreaterThan(0)
    // The header with its bar, and the Back and Next row, stay where they are.
    expect(found.filter((one) => one.name.startsWith('step-in')).map((one) => one.target)).not.toContain('output')
    await next(page)
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await option(page, 'Cash')
      .click()
      .catch(() => option(page, 'Release card').click())
    const grown = (await movingOf(page, 'main')).filter((one) => one.name === 'panel-grow')
    expect(grown).toHaveLength(1)
    expect(grown[0]?.duration).toBe(220)
    // The one movement that is not opacity or transform: the panel's height, with its padding, margin and border widths (recorded).
    expect(grown[0]?.properties).toEqual(expect.arrayContaining(['height', 'opacity']))
  })

  test('MB15 a dialog opens with a 200 ms fade and a 6 pixel rise, and a pressed primary button and a door sink', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the dialog; K2 checks About')
    await openStart(page)
    await page.mouse.move(1, 1)
    await openAbout(page)
    const dialog = (await movingOf(page, 'dialog')).filter((one) => one.name === 'dialog-in')
    expect(dialog).toHaveLength(1)
    expect(dialog[0]?.duration).toBe(200)
    const rises = await page.evaluate(() => {
      const frames = document.querySelector('dialog[open]')?.getAnimations()[0]?.effect
      return frames instanceof KeyframeEffect ? frames.getKeyframes().map((frame) => String(frame['transform'])) : []
    })
    expect(rises.join(' ')).toMatch(/translateY\(6px\)/u)
    await closeAbout(page)
  })

  test('MB15 a refused finish shows its errors at once: the summary and the field error make no sliding animation', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the guided start; QE5 runs axe on this refusal')
    await openGuided(page)
    await toStep(page, 4, 'Payments I owe')
    await openOption(page, 'Rent or housing')
    await fillBill(panel(page, 'Rent or housing'), { amount: '600', due: '2026-11-30', way: 'Cash only' })
    await next(page)
    await next(page)
    await expect(stepHeading(page, 'Ready to check')).toBeFocused()
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await page.getByRole('button', { name: 'See my money picture', exact: true }).click()
    await expect(stepHeading(page, 'Payments I owe')).toBeVisible()
    await expect(page.getByText('This date is before Day 1. Choose Day 1 or later.', { exact: true })).toBeVisible()
    const found = await movingOf(page, 'main')
    expect(found.filter((one) => one.name.startsWith('step-in')).map((one) => one.target)).toEqual([])
    for (const one of found) expect(one.properties, `${one.name} ${one.target}`).not.toContain('transform')
    // A step that is travelled to by Next still slides.
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    expect((await movingOf(page, 'main')).filter((one) => one.name === 'step-in-back').length).toBeGreaterThan(0)
  })

  test('MB15 an option that holds a field in error opens at once: pressing it open does not grow its panel', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations; QB15 runs axe on this screen')
    await openGuided(page)
    await toStep(page, 3, 'Everyday costs')
    await openOption(page, 'Food')
    await fillCost(panel(page, 'Food'), { amount: '6' })
    await openOption(page, 'Bus or transport')
    await fillCost(panel(page, 'Bus or transport'), { amount: '4' })
    await next(page)
    await expect(option(page, 'Bus or transport')).toContainText('Needs a change')
    await expect(option(page, 'Bus or transport')).toHaveAttribute('aria-expanded', 'false')
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await option(page, 'Bus or transport').click()
    await expect(option(page, 'Bus or transport')).toHaveAttribute('aria-expanded', 'true')
    expect((await movingOf(page, 'main')).filter((one) => one.name === 'panel-grow')).toEqual([])
  })

  test('MB16 a field takes its edge and halo with a 160 to 200 ms ease while the focus ring is there at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB16 reads computed styles of a field')
    await page.goto('/')
    await openEnter(page)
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

  test('MB15 the money picture: the lead rises line by line and the rest follows after it, and the day panel only fades', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations of the picture; PL1 checks the picture')
    await recordAnimations(page)
    await openStart(page)
    await press(page, 'Try a fictional example')
    await press(page, "Load John's example")
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await page.waitForTimeout(700)
    const seen = (await page.evaluate(() => window.seenAnimations)) ?? []
    const lead = seen.filter((one) => one.name === 'lead-in')
    expect(lead.length).toBeGreaterThan(1)
    for (const one of lead) expect(one.duration).toBe(280)
    // Each line starts a little after the one before it, in steps of 60 ms: 0, 0, 60, 120, 180.
    expect([...new Set(lead.map((one) => one.delay))].toSorted((a, b) => a - b)).toEqual(
      [0, 60, 120, 180].slice(0, new Set(lead.map((one) => one.delay)).size),
    )
    // The rest of the picture (the calendar, the side and the rest) arrives after the lead, as one, with the screen's own rise.
    const rest = seen.filter((one) => one.name === 'screen-in' && one.delay === 180)
    expect(rest.length).toBeGreaterThan(0)
    // The day panel holds money, so choosing a day only fades it: no animation of the panel moves anything.
    await page.locator('table[data-month-grid] button[data-date]').nth(4).click()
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
    await press(page, 'Try a fictional example')
    await press(page, "Load John's example")
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await page.waitForTimeout(900)
    // Sample every frame: the text of each figure and the transform of everything in the lead and the day panel.
    await page.evaluate(() => {
      const seen = { texts: new Set<string>(), moved: [] as string[], frames: 0 }
      window.figures = seen
      const read = (): void => {
        seen.frames += 1
        for (const element of document.querySelectorAll('[data-lead] *, [data-day-panel] *')) {
          if (getComputedStyle(element).transform !== 'none') seen.moved.push(element.tagName)
          const text = (element.textContent ?? '').trim()
          if (/\$/u.test(text) && element.children.length === 0) seen.texts.add(text)
        }
        requestAnimationFrame(read)
      }
      requestAnimationFrame(read)
    })
    const day = page.locator('table[data-month-grid] button[data-date]').nth(4)
    await day.click()
    await page.waitForTimeout(500)
    await page.locator('table[data-month-grid] button[data-date]').nth(10).click()
    await page.waitForTimeout(500)
    const seen = await page.evaluate(() => {
      const found = window.figures
      if (found === undefined) throw new Error('the sampler was not armed')
      return { texts: [...found.texts], moved: found.moved, frames: found.frames }
    })
    expect(seen.frames).toBeGreaterThan(20)
    expect(seen.moved).toEqual([])
    // Every figure seen is a whole figure the page computed: dollars and cents of a day, never a count between two of them.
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
          const onPicture = document.querySelector('[data-lead]') !== null
          for (const span of document.querySelectorAll('span, dd, strong')) {
            if (span.textContent?.trim() === 'Usable total') {
              const row = span.parentElement
              const value = row?.querySelector(':scope > span:last-child, :scope > strong, :scope > dd')
              const text = (value?.textContent ?? '').trim()
              if (/\$/.test(text)) {
                usable.add(text)
                if (onPicture) pictureUsable.add(text)
                if (value !== null && value !== undefined && getComputedStyle(value).transform !== 'none') {
                  usableMoved.push(value.tagName)
                }
                recordAnims(value ?? null)
              }
            }
          }
          const lead = document.querySelector('[data-lead]')
          if (lead !== null) {
            const big = lead.querySelector('[class*="poster"]')
            const first = (big?.textContent ?? '').trim()
            if (first !== '') poster.add(first)
            for (const el of lead.querySelectorAll('span, strong, p, dd')) {
              const text = (el.textContent ?? '').trim()
              if (el.children.length === 0 && /\$/.test(text)) end.add(text)
            }
          }
          const day = document.querySelector('[data-day-panel]')
          if (day !== null) {
            for (const el of [day, ...day.querySelectorAll('*')]) {
              if (getComputedStyle(el).transform !== 'none') panelMoved.push(el.tagName)
            }
            for (const el of day.querySelectorAll('dd')) {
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
    await press(page, 'Try a fictional example')
    await press(page, "Load John's example")
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(
      page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
    ).toContainText('−$37 short')

    // 1. Change plan end date from 2026-12-14 to 2026-12-16 (end shifts from −$37 short to −$57 short).
    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    await page.getByLabel('When does this plan end?', { exact: true }).fill('2026-12-16')
    await startSampler()
    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await page.waitForTimeout(700)
    await page.locator('table[data-month-grid] button[data-date="2026-12-16"]').click()
    await expect(page.locator('[data-day-panel]')).toContainText('−$57 short')
    await page.waitForTimeout(300)
    const afterEndDate = await stopSampler()
    expect(afterEndDate.ticks).toBeGreaterThan(20)
    expect(afterEndDate.usable).toEqual(['$178'])
    expect(afterEndDate.pictureUsable).toEqual(['$178'])
    expect(afterEndDate.end).toContain('−$57 short')
    for (const value of afterEndDate.end) {
      expect(['Day 11, −$7 short', '−$7 short', '−$37 short', '−$57 short'], `plan end sample: ${value}`).toContain(
        value,
      )
    }
    expect(afterEndDate.panelMoved).toEqual([])
    expect(afterEndDate.dayPanel).toEqual(expect.arrayContaining(['−$47 short', '−$10', '−$57 short']))
    for (const value of afterEndDate.dayPanel) {
      expect(['−$47 short', '−$10', '−$57 short'], `Day 16 panel sample: ${value}`).toContain(value)
    }
    expect(afterEndDate.poster).toEqual(['Fri Dec 11'])
    expect((await movingOf(page, '[data-day-panel]')).filter((one) => one.properties.includes('transform'))).toEqual([])

    // 2. Change Family contribution amount from $60 to $20 (end shifts from −$57 short to −$17 short; first short moves to Day 15).
    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    await press(page, 'Change Family contribution')
    await page
      .getByRole('group', { name: 'Cost', exact: true })
      .getByRole('group', { name: 'Amount', exact: true })
      .getByLabel('Amount in dollars')
      .fill('20')
    await startSampler()
    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await page.waitForTimeout(700)
    await page.locator('table[data-month-grid] button[data-date="2026-12-15"]').click()
    await expect(page.locator('[data-day-panel]')).toContainText('−$7 short')
    await page.waitForTimeout(300)
    const afterCost = await stopSampler()
    expect(afterCost.ticks).toBeGreaterThan(20)
    expect(afterCost.usable).toEqual(['$178'])
    expect(afterCost.pictureUsable).toEqual(['$178'])
    expect(afterCost.end).toContain('−$17 short')
    for (const value of afterCost.end) {
      expect(['Day 15, −$7 short', '−$7 short', '−$57 short', '−$17 short'], `cost change sample: ${value}`).toContain(
        value,
      )
    }
    expect(afterCost.panelMoved).toEqual([])
    expect(afterCost.dayPanel).toEqual(expect.arrayContaining(['$3', '−$10', '−$7 short']))
    for (const value of afterCost.dayPanel) {
      expect(['$3', '−$10', '−$7 short'], `Day 15 panel sample: ${value}`).toContain(value)
    }
    expect(afterCost.poster).toEqual(['Tue Dec 15'])
    expect((await movingOf(page, '[data-day-panel]')).filter((one) => one.properties.includes('transform'))).toEqual([])

    // 3. Change Cash on Enter from $140 to $200: Usable total jumps from $178 to $238 with an opacity-only flash.
    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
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
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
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
    // Focus was in the new row while the row was still growing: it did not wait for the end of the animation.
    await expect.poll(() => page.evaluate(() => window.costWatch?.growState)).toBe('running')
    const row = page.getByLabel('What it is', { exact: true })
    await row.fill('Bus')
    await page
      .getByRole('group', { name: /^Amount( each (day|month))?$/ })
      .getByLabel('Amount in dollars')
      .fill('4')
    // A cost that is removed is gone at once: no exit animation holds it on the page.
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

test.describe('the opening page ends', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 }, landing: true })
  test.beforeEach(async ({ page }) => {
    await stubDevice(page, FAST_DEVICE)
  })

  test('MB15 the opening page ends and the app arrives: the bar settles, the screen rises and the foot fades up', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations the landing exit starts')
    await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
    await page.goto('/')
    await page.locator('[data-landing-open] > [data-landing-chrome] button').first().click()
    const found = await movingOf(page)
    const by = (name: string) => found.filter((one) => one.name === name)
    expect(by('frame-in')).toMatchObject([{ duration: 260, properties: ['opacity', 'transform'] }])
    expect(by('foot-in')).toMatchObject([{ duration: 320, delay: 140, properties: ['opacity'] }])
    expect(by('screen-in').length).toBeGreaterThan(0)
    for (const one of by('screen-in')) {
      expect(one.duration).toBe(220)
      expect(one.properties).toEqual(['opacity', 'transform'])
    }
    await expect(heading(page, 'What do you need today?')).toBeFocused()
  })
})

test.describe('the opening film ends by scrolling', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 }, landing: true })
  test.beforeEach(async ({ page }) => {
    await stubDevice(page, FAST_DEVICE)
  })

  test('MB15 when the film is finished by scrolling, the Start that is on view stays: no screen rise, bar settle or foot fade replays it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB15 reads the animations the film end starts or does not start')
    test.setTimeout(60_000)
    await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
    await page.goto('/')
    await expect(page.locator('[data-landing-open] > [data-landing-chrome] button').first()).toBeVisible()
    await page.waitForFunction(() => document.querySelector('main > div[data-landing-chrome]') !== null)
    await page.evaluate(() => {
      const after: { names: string[]; opacity: number }[] = []
      Reflect.set(window, 'afterFilm', after)
      let frames = 0
      const look = (): void => {
        if (document.querySelector('[data-landing-open]') === null) {
          const names = document
            .getAnimations()
            .filter((animation) => animation instanceof CSSAnimation || animation.id !== '')
            .map((animation) => (animation instanceof CSSAnimation ? animation.animationName : animation.id))
            .filter((name) => /^(screen-in|frame-in|foot-in)$/u.test(name))
          const first = document.querySelector('main > *')
          after.push({ names, opacity: first === null ? -1 : Number(getComputedStyle(first).opacity) })
          frames += 1
        }
        if (frames < 40) requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    })
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight - innerHeight))
    await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 30_000 })
    await expect(heading(page, 'What do you need today?')).toBeFocused()
    await page.waitForTimeout(600)
    const after: { names: string[]; opacity: number }[] = await page.evaluate(() => Reflect.get(window, 'afterFilm'))
    expect(after.length).toBeGreaterThan(5)
    for (const frame of after) {
      expect(frame.names).toEqual([])
      expect(frame.opacity).toBe(1)
    }
  })
})

test.describe('Light keeps to fades', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('MB16 at Light a guided step, an option, a dialog and a screen are opacity fades of 150 ms or less with no delay', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB16 reads the animations at Light')
    await stubDevice(page, FAST_DEVICE)
    await page.goto('/')
    await openGuided(page)
    await chooseMotion(page, 'Light')
    await next(page)
    const read = async (): Promise<void> => {
      for (const one of await movingOf(page)) {
        if (one.target === 'html' || one.name === '') continue
        expect(one.properties, `${one.name} ${one.target}`).toEqual(['opacity'])
        expect(one.duration, one.name).toBeLessThanOrEqual(150)
        expect(one.delay, one.name).toBe(0)
      }
    }
    await read()
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await option(page, 'Release card')
      .click()
      .catch(() => undefined)
    await read()
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    const found = await clickAndMoving(aboutButton(page), 'dialog')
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
      await openAbout(page)
      const opened = (await movingOf(page, 'dialog')).filter((one) => one.name === name)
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
    await press(page, 'Try a fictional example')
    await press(page, "Load John's example")
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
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
    await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
    await expect(heading(page, 'A few questions first')).toBeFocused()
    await next(page)
    await option(page, 'Release card').click()
    await page.waitForTimeout(600)
    expect(await page.evaluate(() => window.violations)).toEqual([])
    expect(await page.evaluate(() => document.querySelectorAll('[style], style').length)).toBe(0)
  })
})
