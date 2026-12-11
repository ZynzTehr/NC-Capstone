// e2e/landing.spec.ts
// Browser suite landing: the rows of ticket 59, stage A, that need no motion. `landing: true` stops the fixture from passing
// the opening page, so every test here meets it. Reduced motion is the config's default, which gives the still version.
import { existsSync } from 'node:fs'
import { name } from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../src/ui/shell/demonstration-line.ts'
import {
  COME_IN,
  DAY_ONE,
  DOOR_OPENS,
  FIRST_LINE,
  FREE,
  LIBRARY_LINE,
  NO_SIGN_UP,
  OPEN_LABEL,
  REGION_NAME,
  SKIP_LABEL,
  WELCOME_TITLE,
} from '../src/ui/landing/landing-words.ts'
import {
  APPROACH_PER_SECOND,
  RELEASE_PER_SECOND,
  STILL_ASPECT,
  WALK_AT,
  WALK_END,
  WALK_SECONDS,
  WORDS_HOLD_TO,
} from '../src/ui/landing/landing-film.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { coveringChrome } from './support/chrome-cover.ts'
import { pressTab } from './support/keyboard.ts'
import { FAST_DEVICE, stubDevice } from './support/motion.ts'
import { readPng } from './support/png-pixels.ts'

test.use({ landing: true })

type Box = { left: number; top: number; right: number; bottom: number }

/** True when the file of the opening page has been made: it is in the built folder. A film that has not been made is not asked for
 *  and its slot shows its plate (ticket 59, stage C), so the rows below expect what the folder holds. */
const made = (file: string): boolean => existsSync(`out/landing/${file}`)
/** The paths under /landing/ that a list of request paths holds, in order. */
// Each file once: a browser may read one film in more than one range request.
const landingPaths = (paths: string[]): string[] => [...new Set(paths.filter((path) => path.startsWith('/landing/')))]

const skip = (page: Page) => page.getByRole('button', { name: new RegExp(`^(${SKIP_LABEL}|${OPEN_LABEL})$`) })
const motionButton = (page: Page) => page.getByRole('button', { name: /^Motion: / })
const startHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'What do you need today?' })

/** Opens `/` and waits for the first act to be on the page. */
async function open(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.goto('/')
  await expect(skip(page)).toBeVisible()
}

const act = (page: Page, number: number) => page.locator(`[data-act="${number}"]`)
async function show(page: Page, number: number): Promise<void> {
  await act(page, number).scrollIntoViewIfNeeded()
  await page.evaluate((index) => document.querySelector(`[data-act="${index}"]`)?.scrollIntoView(), number)
}

/** The library's doors in the walk's first frame, the sidewalk, as shares of the picture's width and height (the centre of the arch and
 *  the leaves together). */
const DOORS_IN_FIRST_FRAME = { u: 0.869, v: 0.542 } as const

/** Where the library's doors are in the sidewalk still of act 2 right now, in the window's pixels, worked out from the picture's own
 *  box (transform included), its computed cut (`object-position`) and the way `cover` fills it. */
const sidewalkDoors = (page: Page): Promise<{ x: number; y: number }> =>
  page.evaluate(
    ([aspect, u, v]) => {
      const image = document.querySelector<HTMLElement>('[data-act="2"] [data-layer="base"]')
      if (image === null) return { x: Number.NaN, y: Number.NaN }
      const box = image.getBoundingClientRect()
      const scaleX = box.width / image.offsetWidth
      const scaleY = box.height / image.offsetHeight
      const [cutX = '50%', cutY = '50%'] = getComputedStyle(image).objectPosition.split(' ')
      const width = Math.max(image.offsetWidth, image.offsetHeight * (aspect ?? 1))
      const height = width / (aspect ?? 1)
      return {
        x: box.left + ((image.offsetWidth - width) * (parseFloat(cutX) / 100) + (u ?? 0) * width) * scaleX,
        y: box.top + ((image.offsetHeight - height) * (parseFloat(cutY) / 100) + (v ?? 0) * height) * scaleY,
      }
    },
    [STILL_ASPECT, DOORS_IN_FIRST_FRAME.u, DOORS_IN_FIRST_FRAME.v],
  )

/** Act 2 at a level that holds stills (Light, Still): the sidewalk at 1024 (the walk's first frame), the words at the top left over its
 *  open sky, and the library's doors in the picture's right half and inside the window. */
async function expectSidewalkAct(page: Page, width: number, height: number, level: string): Promise<void> {
  await show(page, 2)
  await page.waitForTimeout(400)
  const picture = await page.evaluate(() => {
    const images = [...document.querySelectorAll<HTMLImageElement>('[data-act="2"] img')]
    return images.map((image) => ({
      file: new URL(image.src).pathname,
      done: image.complete && image.naturalWidth > 0,
      opacity: Number(getComputedStyle(image).opacity),
    }))
  })
  expect(picture, level).toEqual([{ file: '/landing/library-walk-first-1024.webp', done: true, opacity: 1 }])
  const lines = await page.evaluate(() =>
    [...document.querySelectorAll('[data-act="2"] [data-part="text"] > *')].map((node) => {
      const { left, right, bottom } = node.getBoundingClientRect()
      return { heading: /^H[1-6]$/.test(node.tagName), left, right, bottom }
    }),
  )
  expect(lines.length, `${level} lines`).toBe(3)
  for (const line of lines) {
    expect(line.left, `${level} left`).toBeLessThan(width / 3)
    expect(line.right, `${level} inside the left half on a wide screen`).toBeLessThanOrEqual(
      width > 640 ? width / 2 : width,
    )
    if (line.heading)
      expect(line.bottom, `${level} the headings above the middle of the screen`).toBeLessThan(height * 0.5)
  }
  const doors = await sidewalkDoors(page)
  expect(doors.x, `${level} doors clear of the words' side`).toBeGreaterThan(width * 0.4)
  expect(doors.x, `${level} doors inside the window`).toBeLessThan(width * 0.95)
}

const channel = (value: number): number => {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = ([r = 0, g = 0, b = 0]: number[]): number =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

/** The lowest contrast ratio between a colour and every pixel sampled behind a box. A box with no pixel in the picture is 0,
 *  so a line that was never sampled fails. */
function worst(pixels: ReturnType<typeof readPng>, box: Box, colour: number[]): number {
  const text = luminance(colour)
  let lowest = Infinity
  const right = Math.min(pixels.width - 1, Math.floor(box.right))
  const bottom = Math.min(pixels.height - 1, Math.floor(box.bottom))
  for (let y = Math.max(0, Math.floor(box.top)); y <= bottom; y += 5) {
    for (let x = Math.max(0, Math.floor(box.left)); x <= right; x += 5) {
      const behind = luminance(pixels.at(x, y))
      const [light, dark] = text > behind ? [text, behind] : [behind, text]
      lowest = Math.min(lowest, (light + 0.05) / (dark + 0.05))
    }
  }
  return Number.isFinite(lowest) ? lowest : 0
}

test.describe('the still version', () => {
  test('LB1 Skip is on screen, first in the Tab order and works before the page chunk has arrived', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('the page chunk is held back, so this row checks the gate alone; LB4 checks the page')
    await page.route(/\/assets\/landing-[^/]+\.js$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000))
      await route.fallback()
    })
    await page.goto('/')
    await expect(skip(page)).toBeVisible({ timeout: 1000 })
    await expect(page.locator('[data-landing-open]')).toHaveCSS('background-color', 'rgb(15, 21, 34)')
    // The page chunk has not arrived: the gate's plate is all there is.
    await expect(page.getByRole('main', { name: REGION_NAME })).toHaveCount(0)
    await pressTab(page)
    await expect(skip(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(startHeading(page)).toBeFocused()
    await expect(page.locator('[data-landing-open]')).toHaveCount(0)
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })

  test('LB2 the title is the welcome title while open and the saved one after Skip; no entry, no address change', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 checks the page; this row reads the title, the history and the focus')
    // The length is read at the start of the document, before any script of the page has run.
    await page.addInitScript(() => Reflect.set(window, '__historyAtStart', history.length))
    await open(page)
    await expect(page).toHaveTitle(WELCOME_TITLE)
    expect(WELCOME_TITLE).toBe(`Welcome - ${name}`)
    const before = await page.evaluate(() => ({
      length: history.length,
      atStart: Number(Reflect.get(window, '__historyAtStart')),
      state: history.state as unknown,
    }))
    expect(before.length).toBe(before.atStart)
    expect(before.state).toMatchObject({ app: true, screen: 'start' })
    await skip(page).click()
    await expect(startHeading(page)).toBeFocused()
    await expect(page).toHaveTitle(`Start - ${name}`)
    const after = await page.evaluate(() => ({
      length: history.length,
      state: history.state as unknown,
      href: location.href,
      top: document.documentElement.scrollTop,
    }))
    expect(after.length).toBe(before.atStart)
    expect(after.state).toEqual(before.state)
    expect(after.href).toBe(new URL('/', page.url()).href)
    expect(after.top).toBe(0)
  })

  test('LB2b a Back press while the page is open leaves the welcome title in place, and Skip then shows the title of the screen', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 checks the page; this row reads the title after a Back press')
    await open(page)
    await skip(page).click()
    await expect(startHeading(page)).toBeFocused()
    await page.getByRole('button', { name: /^Work on my money/ }).click()
    await expect(page).toHaveTitle(new RegExp(` - ${name}$`))
    await page.reload()
    await expect(skip(page)).toBeVisible()
    await expect(page).toHaveTitle(WELCOME_TITLE)
    await expect(page.getByRole('main', { name: REGION_NAME })).toBeVisible()
    await page.goBack()
    await page.waitForTimeout(300)
    await expect(page).toHaveTitle(WELCOME_TITLE)
    await expect(skip(page)).toBeVisible()
    await skip(page).click()
    await expect(page.locator('[data-landing-open]')).toHaveCount(0)
    await expect(page).toHaveTitle(new RegExp(` - ${name}$`))
    await expect(page).not.toHaveTitle(WELCOME_TITLE)
  })

  test('LB16 the focus ring on Skip and on the Motion button keeps its white inner line in front of the shadow', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 runs the check; this row reads the ring that the focused button draws')
    await open(page)
    for (const button of [skip(page), motionButton(page)]) {
      await pressTab(page)
      await expect(button).toBeFocused()
      const ring = await button.evaluate((element) => {
        const style = getComputedStyle(element)
        return {
          shadow: style.boxShadow,
          outline: style.outlineStyle,
          width: style.outlineWidth,
          offset: style.outlineOffset,
        }
      })
      expect(ring.shadow).toMatch(/^rgb\(255, 255, 255\) 0px 0px 0px 2px/)
      expect(ring.outline).toBe('solid')
      expect(ring.width).toBe('3px')
      expect(ring.offset).toBe('2px')
    }
  })

  test('LB3 Tab stops at Skip, then the Motion button, then leaves the page; nothing in the app layer takes focus', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 checks the page; this row walks the Tab order')
    await open(page)
    const read = () =>
      page.evaluate(() => {
        const active = document.activeElement
        return {
          text: (active?.textContent ?? '').trim(),
          body: active === document.body || active === null,
          inert: active?.closest('[inert]') != null,
        }
      })
    await pressTab(page)
    expect((await read()).text).toBe(SKIP_LABEL)
    await pressTab(page)
    expect((await read()).text).toMatch(/^Motion: /)
    for (let press = 0; press < 3; press += 1) {
      await pressTab(page)
      const stop = await read()
      expect(stop.inert).toBe(false)
      expect(stop.text === SKIP_LABEL || stop.text.startsWith('Motion: ') || stop.body).toBe(true)
    }
  })

  test('LB4 still: three acts in order with the words as text, no video, no canvas, no motion chunk; the chip changes and only the button ends it', async ({
    page,
    a11y,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await open(page)
    await expect(page.locator('main[data-level="still"]')).toBeVisible()
    const texts = await page
      .locator('[data-act]')
      .evaluateAll((acts) =>
        acts.map((element) =>
          [...element.querySelectorAll('h1, h2, h3, p')]
            .map((node) => (node.textContent ?? '').trim())
            .filter((text) => text !== ''),
        ),
      )
    const foot = DEMONSTRATION_LINE
    expect(texts[0]).toEqual([DOOR_OPENS, FIRST_LINE, foot])
    expect(texts[1]).toEqual([FREE, NO_SIGN_UP, LIBRARY_LINE, foot])
    expect(texts[2]?.slice(0, 2)).toEqual([COME_IN, DAY_ONE])
    expect(texts[2]?.at(-1)).toBe(foot)
    await expect(page.locator('video')).toHaveCount(0)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(requests.filter((url) => /\.mp4|landing-motion/.test(url))).toEqual([])
    // Act 3's window is the page's own drawing: the app layer is never scaled.
    expect(await page.locator('[inert]').evaluate((layer) => getComputedStyle(layer).transform)).toBe('none')
    await expect(skip(page)).toHaveText(SKIP_LABEL)
    await show(page, 3)
    await expect(skip(page)).toHaveText(OPEN_LABEL)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.locator('[data-landing-open]')).toBeVisible()
    await expect(skip(page)).toHaveText(OPEN_LABEL)
    await a11y.check('landing/empty')
    await skip(page).click()
    await expect(page.locator('[data-landing-open]')).toHaveCount(0)
    await expect(startHeading(page)).toBeFocused()
  })

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`LM1 at Still, at ${width} wide, the page asks for the open door, the sidewalk and the font, all at 1024, and no film`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('LB4 runs the check; this row lists the requests')
      const requests: string[] = []
      page.on('request', (request) => requests.push(new URL(request.url()).pathname))
      await page.setViewportSize({ width, height })
      await open(page)
      await page.waitForLoadState('networkidle')
      expect(landingPaths(requests).toSorted()).toEqual(
        ['door-open-last-1024.webp', 'library-walk-first-1024.webp', 'anton-latin.woff2']
          .toSorted()
          .map((file) => `/landing/${file}`),
      )
      // Each picture is on its act, with no alternative text, and the act's plate stays under it.
      const pictures = await page.locator('[data-act] img').evaluateAll((images) =>
        images.map((image) => ({
          alt: image.getAttribute('alt'),
          done: image instanceof HTMLImageElement && image.complete,
        })),
      )
      expect(pictures).toEqual([
        { alt: '', done: true },
        { alt: '', done: true },
      ])
      // The poster type is Anton once the font file has arrived.
      await expect
        .poll(() =>
          page.evaluate(() => {
            let loaded = false
            document.fonts.forEach((face) => {
              if (face.family.includes('Anton') && face.status === 'loaded') loaded = true
            })
            return loaded
          }),
        )
        .toBe(true)
    })
  }

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [820, 1180],
  ] as const) {
    test(`LB27 at Still, at ${width} wide, act 2 is the sidewalk with its words at the top left over the open sky and the library’s doors in view`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('LB4 runs the check; this row reads the boxes of the act')
      await page.setViewportSize({ width, height })
      await open(page)
      await expect(page.locator('main[data-level="still"]')).toBeVisible()
      await expectSidewalkAct(page, width, height, `still ${width}`)
    })
  }

  test('LB6 at 390 by 844 nothing scrolls sideways, Skip is 44 by 44 or more and every heading is whole', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 runs the check; this row measures at 390 wide')
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page)
    for (const number of [1, 2, 3]) {
      await show(page, number)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
      const button = await skip(page).boundingBox()
      expect(button?.width).toBeGreaterThanOrEqual(44)
      expect(button?.height).toBeGreaterThanOrEqual(44)
      for (const box of await act(page, number)
        .locator('h1, h2, h3')
        .evaluateAll((nodes) =>
          nodes.map((node) => ({ left: node.getBoundingClientRect().left, right: node.getBoundingClientRect().right })),
        )) {
        expect(box.left).toBeGreaterThanOrEqual(0)
        expect(box.right).toBeLessThanOrEqual(390)
      }
    }
  })

  test('LB15 a print while the opening page is open prints nothing of it, and the app layer is in normal flow', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 runs the check; this row reads the print rules')
    await open(page)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-landing-open]')).toHaveCSS('display', 'none')
    const layer = page.locator('[inert]')
    await expect(layer).toHaveCSS('position', 'static')
    await expect(layer).toHaveCSS('visibility', 'visible')
    await expect(page.locator('main h1')).toHaveText('What do you need today?')
  })

  for (const [width, height, text] of [
    [640, 800, '200%'],
    [1280, 800, '100%'],
    [390, 844, '100%'],
  ] as const) {
    test(`LB21 the brand chip is clear of the buttons, or gone, at ${width} by ${height} with ${text} text`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('LB4 runs the check; this row measures the chip against the two buttons')
      await page.setViewportSize({ width, height })
      await open(page)
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = size
      }, text)
      const found = await page.evaluate(() => {
        const chip = document.querySelector('[data-landing-open] > div:first-child > span')
        const rects = [chip, ...document.querySelectorAll('[data-landing-chrome] button')].map((element) => {
          const { left, top, right, bottom } = element?.getBoundingClientRect() ?? new DOMRect()
          return { left, top, right, bottom }
        })
        return {
          shown: chip !== null && chip.getClientRects().length > 0,
          chip: rects[0] ?? null,
          buttons: rects.slice(1),
        }
      })
      expect(found.buttons.length).toBe(2)
      if (found.shown && found.chip !== null) {
        const chip = found.chip
        for (const button of found.buttons) {
          const apart =
            chip.right <= button.left ||
            button.right <= chip.left ||
            chip.bottom <= button.top ||
            button.bottom <= chip.top
          expect(apart, `the chip ${JSON.stringify(chip)} and a button ${JSON.stringify(button)}`).toBe(true)
        }
      }
    })
  }

  test('LB17 the main landmark is named, the headings are in order, the app layer is inert and out of the tree', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 runs the check; this row reads the accessibility tree')
    await open(page)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('main', { name: REGION_NAME })).toBeVisible()
    const headings = await page
      .getByRole('heading')
      .evaluateAll((nodes) => nodes.map((node) => [Number(node.tagName.slice(1)), (node.textContent ?? '').trim()]))
    expect(headings).toEqual([
      [1, DOOR_OPENS],
      [2, FREE],
      [3, NO_SIGN_UP],
      [2, COME_IN],
    ])
    const layer = page.locator('[inert]')
    await expect(layer).toHaveCount(1)
    await expect(layer).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('img:not([alt=""])')).toHaveCount(0)
    await expect(page.locator('video')).toHaveCount(0)
  })

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`LB18 text keeps its contrast over every plate at ${width} by ${height}`, async ({
      page,
      a11y,
      browserName,
    }) => {
      // Playwright's WebKit puts a style element in the page to take a screenshot, which the policy refuses and the guard
      // reports, so the pixels are read in Chromium only.
      test.skip(browserName === 'webkit', "WebKit's screenshot adds an inline style element that the policy blocks")
      a11y.notApplicable('LB4 runs the check; this row samples the pixels behind each line')
      await page.setViewportSize({ width, height })
      await open(page)
      for (const number of [1, 2, 3]) {
        await show(page, number)
        const texts = act(page, number).locator('h1, h2, h3, p')
        // Every line is brought to the middle of the window before it is sampled, so no line is judged off screen.
        const total = await texts.evaluateAll(
          (nodes) => nodes.filter((node) => !node.closest('[aria-hidden="true"]')).length,
        )
        expect(total).toBeGreaterThanOrEqual(3)
        for (let index = 0; index < total; index += 1) {
          const line = await texts.evaluateAll((nodes, which) => {
            const node = nodes.filter((candidate) => !candidate.closest('[aria-hidden="true"]'))[which]
            if (node === undefined) throw new Error('the line is gone')
            node.scrollIntoView({ block: 'center', behavior: 'instant' })
            const style = getComputedStyle(node)
            const match = /rgb\((\d+), (\d+), (\d+)\)/.exec(style.color)
            const box = node.getBoundingClientRect()
            return {
              tag: node.tagName.toLowerCase(),
              poster: style.fontFamily.includes('Anton') || style.fontFamily.includes('Impact'),
              colour: [Number(match?.[1]), Number(match?.[2]), Number(match?.[3])],
              box: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
            }
          }, index)
          expect(line.box.top, `act ${number} line ${index} top at ${width}`).toBeGreaterThanOrEqual(0)
          expect(line.box.bottom, `act ${number} line ${index} bottom at ${width}`).toBeLessThanOrEqual(height)
          // The text is made clear, so the screenshot holds only what lies behind it.
          await texts.evaluateAll((nodes) => {
            for (const node of nodes)
              if (node instanceof HTMLElement) node.style.setProperty('color', 'transparent', 'important')
          })
          const pixels = readPng(await page.screenshot())
          await texts.evaluateAll((nodes) => {
            for (const node of nodes) if (node instanceof HTMLElement) node.style.removeProperty('color')
          })
          const ratio = worst(pixels, line.box, line.colour)
          const needed = line.poster ? 3 : 4.5
          expect(ratio, `act ${number} ${line.tag} line ${index} at ${width}`).toBeGreaterThanOrEqual(needed)
        }
      }
    })
  }

  test('LB19 every fixed element is the opening page chrome, no chrome covers a control and Skip is never under another element', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 runs the check; this row reads the boxes at each act')
    await open(page)
    for (const number of [1, 2, 3]) {
      await show(page, number)
      const found = await page.evaluate(() => {
        const unmarked: string[] = []
        for (const element of document.querySelectorAll('*')) {
          const fixed = getComputedStyle(element).position === 'fixed'
          if (fixed && element.getClientRects().length > 0 && !element.matches('[data-landing-chrome]'))
            unmarked.push(element.tagName.toLowerCase())
        }
        const under: string[] = []
        for (const control of document.querySelectorAll('[data-landing-open] > [data-landing-chrome] button')) {
          const box = control.getBoundingClientRect()
          const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
          if (top === null || !control.contains(top)) under.push((control.textContent ?? '').trim())
        }
        return { unmarked, under }
      })
      expect(found.unmarked).toEqual([])
      expect(found.under).toEqual([])
      // Nothing of the page's chrome is in front of the centre of any button, with or without pointer events.
      expect(await page.evaluate(coveringChrome, true)).toEqual([])
    }
  })
})

/** Chooses a level in the Motion dialog that the opening page carries beside Skip. */
async function chooseOnLanding(page: Page, label: 'Full' | 'Light' | 'Still'): Promise<void> {
  await motionButton(page).click()
  const dialog = page.getByRole('dialog', { name: 'Motion', exact: true })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('radio', { name: label, exact: true }).check()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(motionButton(page)).toBeFocused()
}

test.describe('the light version', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('LB4 and LB20 Light: the same page, short opacity fades only, and no video, canvas, clip or motion chunk', async ({
    page,
    a11y,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await open(page)
    await chooseOnLanding(page, 'Light')
    // At Full the motion chunk is asked for as soon as the first act is on screen (stage B), so the requests that matter here
    // are the ones after Light is chosen. The Save-Data and slow-connection (3g) forms below prove zero requests from load.
    requests.length = 0
    await expect(page.locator('main[data-level="light"]')).toBeVisible()
    await page.waitForTimeout(500)
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
    await expect(page.locator('video')).toHaveCount(0)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(requests.filter((url) => /\.mp4|landing-motion/.test(url))).toEqual([])
    const fade = await act(page, 1).evaluate((element) => {
      const style = getComputedStyle(element)
      return { property: style.transitionProperty, duration: style.transitionDuration, delay: style.transitionDelay }
    })
    expect(fade).toEqual({ property: 'opacity', duration: '0.12s', delay: '0s' })
    await show(page, 3)
    await expect(act(page, 3)).toHaveAttribute('data-seen', '')
    await expect(skip(page)).toHaveText(OPEN_LABEL)
    await expect(act(page, 3)).toHaveCSS('opacity', '1')
    await a11y.check('landing/empty')
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.locator('[data-landing-open]')).toBeVisible()
    await skip(page).click()
    await expect(startHeading(page)).toBeFocused()
  })

  for (const hint of [
    { label: 'Save-Data on', device: { ...FAST_DEVICE, saveData: true } },
    { label: 'slow connection (3g)', device: { ...FAST_DEVICE, effectiveType: '3g' } },
  ] as const) {
    test(`LB20 ${hint.label}: with Full chosen, the opening page stays light with no video, canvas, clip or motion chunk from load`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('LB4 runs the check on the light landing; this row reads the network hint and requests')
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      await stubDevice(page, hint.device)
      await page.goto('/')
      await expect(skip(page)).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
      await expect(page.locator('main[data-level="light"]')).toBeVisible()
      await chooseOnLanding(page, 'Full')
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      await expect(page.locator('main[data-level="light"]')).toBeVisible()
      await page.waitForTimeout(500)
      await expect(page.locator('video')).toHaveCount(0)
      await expect(page.locator('canvas')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Stills only', exact: true })).toHaveCount(0)
      await show(page, 2)
      await show(page, 3)
      await expect(act(page, 3)).toHaveAttribute('data-seen', '')
      await expect(skip(page)).toHaveText(OPEN_LABEL)
      expect(requests.filter((url) => /\.mp4|landing-motion/u.test(url))).toEqual([])
      await skip(page).click()
      await expect(startHeading(page)).toBeFocused()
    })
  }

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`LB27 at Light, at ${width} wide, act 2 is the sidewalk with its words at the top left over the open sky and the library’s doors in view`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('LB4 runs the check; this row reads the boxes of the act')
      await page.setViewportSize({ width, height })
      await open(page)
      await chooseOnLanding(page, 'Light')
      await expect(page.locator('main[data-level="light"]')).toBeVisible()
      await expectSidewalkAct(page, width, height, `light ${width}`)
    })
  }

  test('LV8 the level only goes down within a visit: Light then Full leaves the page at light', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB4 runs the check')
    await open(page)
    await expect(page.locator('main[data-level="full"]')).toBeVisible()
    await chooseOnLanding(page, 'Light')
    await expect(page.locator('main[data-level="light"]')).toBeVisible()
    await chooseOnLanding(page, 'Full')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    await expect(page.locator('main[data-level="light"]')).toBeVisible()
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Stage B: the scroll film (ticket 59). Motion is on, so the level is Full and the motion chunk lifts the page into a stage.
// `p` is the scroll position as a share of the track, 0 at the top and 1 at the end, and the film follows it through a
// smoothing of about a second, so each stop waits for the picture to settle.

/** The page's stage, which carries the chrome mark only while the film runs. */
const stageOf = (page: Page) => page.locator('main > div[data-landing-chrome]')
const stillsOnly = (page: Page) => page.getByRole('button', { name: 'Stills only', exact: true })

/** Opens `/` at Full and waits for the film to start. */
async function openFilm(page: Page): Promise<void> {
  await open(page)
  await expect(stageOf(page)).toBeAttached()
}

/** Scrolls without touching the walk film, which plays on time. */
const scrollRaw = (page: Page, p: number): Promise<void> =>
  page.evaluate((share) => {
    const root = document.documentElement
    scrollTo(0, share * (root.scrollHeight - innerHeight))
  }, p)

/** Scrolls to `p` and, inside the walk's stretch of the track, holds the walk film at the second that stretch stands for (past it,
 *  plays it to its end), so the page stands where the scroll says, as it did when act 2 went by the scroll alone. The film plays on
 *  time, 13.67 s from the sidewalk to the room, so a row that stands at a place on the track seeks the film to the place, as a
 *  person who waited would have found it. A build whose browser cannot play the film is left to the scroll alone. */
async function scrollToProgress(page: Page, p: number): Promise<void> {
  await scrollRaw(page, p)
  if (p >= WALK_AT && made('library-walk-1080.mp4')) {
    await holdWalk(page, p >= WALK_END ? 'end' : ((p - WALK_AT) / (WALK_END - WALK_AT)) * WALK_SECONDS)
    // Past the walk the picture catches up with the scroll at the film's own pace (RELEASE_PER_SECOND a second), and the scroll's own
    // smoothing (about a second) has to arrive too.
    if (p > WALK_END) await page.waitForTimeout(((p - WALK_END) / RELEASE_PER_SECOND) * 1000 + 1500)
  }
}

/** Seeks act 2's film to `at` seconds and holds it there, or plays it out from just before its end. It waits up to four seconds for
 *  the film to have begun, and says whether it did: a browser that cannot play it, or a film that was refused, returns false. */
function holdWalk(page: Page, at: number | 'end'): Promise<boolean> {
  return page.evaluate(async (target) => {
    // The film has begun once it has a time (or has ended); the page then plays it on and the row takes hold of it. It is waited for
    // while it loads (up to twelve seconds); a film that has loaded and does not play (refused), or a page with no film element,
    // is given up on after about three.
    let readySince = -1
    for (let turn = 0; turn < 240; turn += 1) {
      const now = document.querySelector('[data-act="2"] video')
      if (now instanceof HTMLVideoElement && (now.currentTime > 0 || now.ended) && now.error === null) break
      if (now === null && turn > 60) return false
      if (now instanceof HTMLVideoElement && now.error !== null) return false
      if (now instanceof HTMLVideoElement && now.readyState >= 3) {
        if (readySince < 0) readySince = turn
        if (turn - readySince > 60) return false
      }
      if (turn === 239) return false
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    const film = document.querySelector('[data-act="2"] video')
    if (!(film instanceof HTMLVideoElement)) return false
    if (target === 'end') {
      if (film.ended) return true
      film.currentTime = Math.max(0, film.duration - 0.3)
      await film.play().catch(() => undefined)
      for (let turn = 0; turn < 120 && !film.ended; turn += 1) await new Promise((resolve) => setTimeout(resolve, 50))
      return film.ended
    }
    film.pause()
    film.currentTime = Math.max(0.02, target)
    await new Promise<void>((resolve) => {
      film.addEventListener('seeked', () => resolve(), { once: true })
      setTimeout(resolve, 3000)
    })
    return true
  }, at)
}

type Words = { opacity: number; boxes: Box[] }[]
type Seen = { words: Words; layer: { visible: boolean; opacity: number; width: number }; landing: boolean }

/** What the film shows now: each act's words with their strength and boxes, and the window. */
const seen = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const words = [...document.querySelectorAll('[data-act]')].map((section) => {
      const text = section.querySelector('[data-part="text"]')
      return {
        opacity: text === null ? 0 : Number(getComputedStyle(text).opacity),
        boxes: [...(text?.querySelectorAll('h1, h2, h3') ?? [])].map((heading) => {
          const { left, top, right, bottom } = heading.getBoundingClientRect()
          return { left, top, right, bottom }
        }),
      }
    })
    const layer = document.querySelector('[data-app-layer]')
    const box = layer?.getBoundingClientRect()
    return {
      words,
      layer: {
        visible: layer !== null && getComputedStyle(layer).visibility === 'visible',
        opacity: layer === null ? 0 : Number(getComputedStyle(layer).opacity),
        width: box?.width ?? 0,
      },
      landing: document.querySelector('[data-landing-open]') !== null,
    }
  })

const reach = (share: number): number => Math.min(share, WALK_AT)

/** Scrolls to `p` and waits until the picture has stopped moving. */
async function stopAt(page: Page, p: number): Promise<Seen> {
  // A move forward to before the walk film is followed at APPROACH_PER_SECOND, so the stop is not reached before that time is up.
  const from = await page.evaluate(() => {
    const root = document.documentElement
    return root.scrollTop / Math.max(1, root.scrollHeight - innerHeight)
  })
  const approach = Math.max(0, reach(p) - reach(from)) / APPROACH_PER_SECOND
  await scrollToProgress(page, p)
  await page.waitForTimeout(Math.max(0, approach * 1000 - 300))
  let last = ''
  let same = 0
  // The pictures too: a jump forward is followed at a limited pace before the film starts, and the words alone can hold still while
  // the door is still being walked into.
  const pictures = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-part="art"]')].map(
        (art) => `${art.style.opacity}${art.style.transform}`,
      ),
    )
  for (let turn = 0; turn < 80 && same < 4; turn += 1) {
    await page.waitForTimeout(120)
    const now = await seen(page)
    const signature = JSON.stringify([now.words.map((entry) => entry.opacity), now.layer, await pictures()])
    same = signature === last ? same + 1 : 0
    last = signature
  }
  return seen(page)
}

/** Runs the film from top to bottom and waits for the page to end by itself. */
async function runToTheApp(page: Page): Promise<void> {
  for (const p of [0.3, 0.6, 0.9]) await stopAt(page, p)
  await scrollToProgress(page, 1)
  await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 15_000 })
  await expect(startHeading(page)).toBeVisible()
}

/** The strengths of the light's CSS gradients, which are the light where the canvas is not: the glows and the rays. */
const cssLight = (page: Page): Promise<number[]> =>
  page.evaluate(() => {
    const light = document.querySelector('[data-part="light-canvas"]')?.parentElement
    return [...(light?.querySelectorAll(':scope > div') ?? [])].map((element) =>
      Number(getComputedStyle(element).opacity),
    )
  })

const filmOf = (page: Page, number: number) =>
  page.evaluate((index) => {
    const video = document.querySelector(`[data-act="${index}"] video`)
    if (!(video instanceof HTMLVideoElement)) return null
    return {
      paused: video.paused,
      ended: video.ended,
      time: video.currentTime,
      opacity: Number(getComputedStyle(video).opacity),
      failed: video.error !== null,
    }
  }, number)

/** How far act `number`'s second still (the open door, the reading room) is in over its first, as the film writes it. */
const nextIn = (page: Page, number: number) =>
  page.evaluate((index) => {
    const art = document.querySelector<HTMLElement>(`[data-act="${index}"] [data-part="art"]`)
    return art === null ? Number.NaN : Number(art.style.getPropertyValue('--next-in'))
  }, number)

/** What the stills of an act's picture show now, as the film writes it: the opacity and the scale of the act's picture as a whole and of
 *  each still in it (`base`, `mid`, `next`), and the source file of each, or null when the still is not on the page. */
type Still = { opacity: number; scale: number; file: string } | null
const layersOf = (page: Page, number: number) =>
  page.evaluate((index) => {
    const art = document.querySelector(`[data-act="${index}"] [data-part="art"]`)
    const read = (layer: string | null): Still => {
      const element = layer === null ? art : (art?.querySelector(`[data-layer="${layer}"]`) ?? null)
      if (element === null) return null
      const style = getComputedStyle(element)
      const matrix = /^matrix\(([^)]+)\)$/.exec(style.transform)
      const scale = matrix === null ? 1 : Number((matrix[1] ?? '1').split(',')[0])
      return {
        opacity: Number(style.opacity),
        scale,
        file: element instanceof HTMLImageElement ? new URL(element.src).pathname : '',
      }
    }
    return {
      art: read(null),
      base: read('base'),
      mid: read('mid'),
      next: read('next'),
    }
  }, number)

/** True when this browser plays H.264 in MP4, which the films are. A build that does not cannot show the film, and those rows
 *  skip there instead of failing on the browser. */
const playsH264 = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"') !== '')

/** The lines of act `index` (0 to 2) that lie outside the window or under a button, while the film shows it. */
const filmFaults = (page: Page, index: number): Promise<string[]> =>
  page.evaluate((number) => {
    const covers = [...document.querySelectorAll('[data-landing-open] > [data-landing-chrome] button')].map((button) =>
      button.getBoundingClientRect(),
    )
    const section = document.querySelectorAll('[data-act]')[number]
    const found: string[] = []
    for (const line of section?.querySelectorAll('h1, h2, h3, [data-part="text"] p, [data-part="foot"]') ?? []) {
      const box = line.getBoundingClientRect()
      if (box.top < 0 || box.bottom > innerHeight + 1 || box.left < 0 || box.right > innerWidth + 1)
        found.push(`${(line.textContent ?? '').slice(0, 20)} outside`)
      for (const cover of covers) {
        if (box.left < cover.right && box.right > cover.left && box.top < cover.bottom && box.bottom > cover.top)
          found.push(`${(line.textContent ?? '').slice(0, 20)} under a button`)
      }
    }
    return found
  }, index)

/** Every line whole and clear of the buttons: on the stacked page where the film does not run, and at each stop of the film where
 *  it does. Whether the film runs is the page's own call, made from the window and the text size. */
async function expectWholeEitherWay(page: Page, width: number, where: string): Promise<void> {
  if ((await stageOf(page).count()) === 0) {
    await expectStackedWhole(page, width, where)
    return
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(width)
  for (const [p, index] of [
    [0.17, 0],
    [0.39, 1],
    [0.83, 2],
  ] as const) {
    await stopAt(page, p)
    expect(await filmFaults(page, index), `${where} p ${p}`).toEqual([])
  }
}

const intersects = (a: Box, b: Box): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** Holds the motion chunk until the returned function is called. While it is held the film has not started, which is also what a
 *  chunk that fails to load leaves (the page's `Quiet` keeps the stacked page then). */
async function holdMotion(page: Page): Promise<() => void> {
  const latch: { go: () => void } = { go: () => undefined }
  const gate = new Promise<void>((resolve) => {
    latch.go = resolve
  })
  await page.route(/\/assets\/landing-motion-[^/]+\.js$/, async (route) => {
    await gate
    await route.fallback()
  })
  return () => latch.go()
}

/** Scrolls the stacked page to an act as a hand does (a wheel step as well), before the film exists. */
async function handToAct(page: Page, number: number): Promise<void> {
  await page.mouse.move(600, 400)
  await show(page, number)
  await page.mouse.wheel(0, 1)
  await page.waitForTimeout(300)
}
const handToAct2 = (page: Page): Promise<void> => handToAct(page, 2)

/** Every line of the stacked page is whole and reachable by scrolling, at this width. */
async function expectStackedWhole(page: Page, width: number, where: string): Promise<void> {
  await expect(stageOf(page), where).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(width)
  for (const number of [1, 2, 3]) {
    const lines = await act(page, number).evaluate((section) =>
      [...section.querySelectorAll('h1, h2, h3, [data-part="text"] p, [data-part="foot"]')].map((line) => {
        const style = getComputedStyle(line)
        return {
          right: line.getBoundingClientRect().right,
          shown: style.opacity === '1' && style.visibility === 'visible',
        }
      }),
    )
    expect(lines.length, where).toBeGreaterThan(2)
    for (const line of lines) {
      expect(line.right, where).toBeLessThanOrEqual(width + 1)
      expect(line.shown, where).toBe(true)
    }
  }
}

/** Runs in the page before its own script: the text size of 200 percent, as a browser setting is. */
function setTextSize200(): void {
  if (document.documentElement) document.documentElement.style.fontSize = '200%'
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.style.fontSize = '200%'
  })
}

/** The paths of the named files that are in the built folder. Both browsers ask for each film as soon as its act's files are due
 *  (measured in WebKit with the real films, 2026-12-07). */
const wide = (files: string[]): string[] => files.filter(made).map((file) => `/landing/${file}`)

test.describe('the film', () => {
  test.use({ reducedMotion: 'no-preference' })
  // Automatic is read from the device and from real frames, so a busy machine could lower it mid-row. The device is stood in for
  // (ticket 62, decision 15) and the level stays Full.
  test.beforeEach(async ({ page }) => {
    await stubDevice(page, FAST_DEVICE)
  })

  test('LB3 at Full Tab stops at Skip, then the Motion button, then Stills only, and nothing in the app layer takes focus', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LB5 runs the check; this row walks the Tab order')
    await openFilm(page)
    const text = () => page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    await pressTab(page)
    expect(await text()).toBe(SKIP_LABEL)
    await pressTab(page)
    expect(await text()).toMatch(/^Motion: /)
    await pressTab(page)
    expect(await text()).toBe('Stills only')
    await expect(stillsOnly(page)).toBeFocused()
    // No further stop of the landing: the next Tab leaves the page (to the browser, or round to the document's start), and it
    // never lands on a landing element or in the inert app layer, however many times it is pressed.
    for (let press = 0; press < 3; press += 1) {
      await pressTab(page)
      const where = await page.evaluate(() => {
        const element = document.activeElement
        if (element === null || element === document.body) return 'outside'
        if (element.closest('[inert]') !== null) return 'inert'
        if (element.closest('[data-act]') !== null) return `landing ${element.tagName.toLowerCase()}`
        return `gate ${(element.textContent ?? '').trim()}`
      })
      expect(where === 'inert' || where.startsWith('landing'), `Tab ${press + 4}: ${where}`).toBe(false)
    }
  })

  test('LB5 at 1280 by 800 each stop shows one act whole, no two acts share the screen, and the end hands over to Start', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    const expected = [
      [0, 0],
      [0.17, 0],
      [0.33, 1],
      [0.39, 1],
      [0.67, 2],
      [0.83, 2],
    ] as const
    for (const [p, index] of expected) {
      const now = await stopAt(page, p)
      const strong = now.words.flatMap((entry, at) => (entry.opacity > 0.02 ? [at] : []))
      expect(strong, `words on screen at p ${p}`).toEqual([index])
      expect(now.words[index]?.opacity, `act ${index + 1} whole at p ${p}`).toBeGreaterThan(0.99)
      for (const box of now.words[index]?.boxes ?? []) {
        expect(box.left, `p ${p}`).toBeGreaterThanOrEqual(0)
        expect(box.right, `p ${p}`).toBeLessThanOrEqual(1280)
        expect(box.top, `p ${p}`).toBeGreaterThanOrEqual(0)
        expect(box.bottom, `p ${p}`).toBeLessThanOrEqual(800)
      }
      const boxes = now.words.flatMap((entry) => (entry.opacity > 0.02 ? entry.boxes : []))
      for (const [at, first] of boxes.entries()) {
        for (const second of boxes.slice(at + 1)) expect(intersects(first, second), `p ${p}`).toBe(false)
      }
    }
    await a11y.check('landing/empty')
    await scrollToProgress(page, 1)
    await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 10_000 })
    await expect(startHeading(page)).toBeFocused()
  })

  test('LB5b halfway through every handover no two lines overlap and the stage is never empty', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the frames of the three handovers')
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openFilm(page)
      // One in-page loop reads a frame at a time while the smoothed picture travels through each stretch of the track.
      for (const [from, to] of [
        [0, 0.45],
        [0.45, 0.8],
        [0.8, 0.99],
      ] as const) {
        await stopAt(page, from)
        const faults = await page.evaluate(
          ([start, end]) =>
            new Promise<string[]>((resolve) => {
              const found: string[] = []
              let frames = 0
              let target: number = start ?? 0
              const root = document.documentElement
              const look = (): void => {
                frames += 1
                // The scroll moves a little each frame, as a hand on a wheel does, and the smoothed picture follows it, so every
                // value between the two ends is seen. After the last step the picture runs on for a while to settle.
                target = Math.min(end ?? 0, target + 0.003)
                scrollTo(0, target * (root.scrollHeight - innerHeight))
                const acts = [...document.querySelectorAll('[data-act]')]
                const shown = acts.map((section) => {
                  const text = section.querySelector('[data-part="text"]')
                  const art = section.querySelector('[data-part="art"]')
                  return {
                    words: text === null ? 0 : Number(getComputedStyle(text).opacity),
                    art: art === null ? 0 : Number(getComputedStyle(art).opacity),
                  }
                })
                const loud = shown.filter((entry) => entry.words > 0.02)
                if (loud.length > 1) found.push(`frame ${frames}: the words of ${loud.length} acts are on screen`)
                const layer = document.querySelector('[data-app-layer]')
                const window = layer === null ? 0 : Number(getComputedStyle(layer).opacity)
                const empty =
                  shown.reduce((sum, entry) => sum + entry.words, 0) <= 0.05 &&
                  shown.reduce((sum, entry) => sum + entry.art, 0) + window <= 0.04
                if (empty) found.push(`frame ${frames}: no words, no picture and no window`)
                const done = target >= (end ?? 0) && frames > ((end ?? 0) - (start ?? 0)) / 0.003 + 50
                if (done) resolve(found)
                else requestAnimationFrame(look)
              }
              requestAnimationFrame(look)
            }),
          [from, to],
        )
        // A few frames in the short join between two pictures may be near empty, never a run of them.
        expect(
          faults.filter((fault) => fault.includes('words of')),
          `${width} ${from} to ${to}`,
        ).toEqual([])
        expect(faults.length, `${width} ${from} to ${to}: ${faults.slice(0, 3).join('; ')}`).toBeLessThanOrEqual(6)
      }
      await page.reload()
    }
  })

  test('LB6 at 390 by 844 nothing scrolls sideways, Skip is 44 by 44 or more, the words are whole and the window starts at 90 percent', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row measures at 390 wide')
    await page.setViewportSize({ width: 390, height: 844 })
    await openFilm(page)
    for (const [p, index] of [
      [0, 0],
      [0.17, 0],
      [0.39, 1],
      [0.83, 2],
    ] as const) {
      const now = await stopAt(page, p)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `p ${p}`).toBe(390)
      const button = await skip(page).boundingBox()
      expect(button?.width).toBeGreaterThanOrEqual(44)
      expect(button?.height).toBeGreaterThanOrEqual(44)
      expect(now.words[index]?.opacity).toBeGreaterThan(0.99)
      for (const box of now.words[index]?.boxes ?? []) {
        expect(box.left, `p ${p}`).toBeGreaterThanOrEqual(0)
        expect(box.right, `p ${p}`).toBeLessThanOrEqual(390)
        expect(box.bottom, `p ${p}`).toBeLessThanOrEqual(844)
      }
      if (p === 0.83) expect(now.layer.width).toBeCloseTo(0.9 * 390, 0)
    }
  })

  test('LB7 at load the film asks for act 1’s files and the font and none of act 2’s; act 2’s come after act 1 passes 60 percent', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row lists the requests')
    const requests: string[] = []
    page.on('request', (request) => requests.push(new URL(request.url()).pathname))
    await openFilm(page)
    await page.waitForLoadState('networkidle')
    expect(requests.some((path) => /\/assets\/landing-motion-[^/]+\.js$/.test(path))).toBe(true)
    expect(requests.some((path) => /\/assets\/landing-[A-Za-z0-9_-]+\.js$/.test(path))).toBe(true)
    const first = ['door-open-first-2048.webp', 'door-open-1080.mp4', 'door-open-last-2048.webp', 'anton-latin.woff2']
    expect(landingPaths(requests).toSorted()).toEqual(wide(first).toSorted())
    // The picture of act 1 is on screen, from the manifest.
    await expect(page.locator('[data-act="1"] img').first()).toHaveJSProperty('complete', true)
    // Below 60 percent of act 1 (a share of 0.2 of the track) no file of act 2 is asked for.
    requests.length = 0
    await stopAt(page, 0.15)
    await page.waitForLoadState('networkidle')
    expect(landingPaths(requests)).toEqual([])
    // Past it, act 2's files: the walk's first frame, its film and its last frame (the reading room), and the dust.
    await stopAt(page, 0.25)
    await page.waitForLoadState('networkidle')
    const second = [
      'library-walk-first-2048.webp',
      'library-walk-1080.mp4',
      'library-walk-last-2048.webp',
      'dust-1080.mp4',
    ]
    expect(landingPaths(requests).toSorted()).toEqual(wide(second).toSorted())
    // Every path is a file of the built export, with no query.
    for (const path of landingPaths(requests)) expect(made(path.replace('/landing/', ''))).toBe(true)
    // Going back up asks for nothing more.
    requests.length = 0
    await stopAt(page, 0)
    await page.waitForLoadState('networkidle')
    expect(landingPaths(requests)).toEqual([])
  })

  test('LB8 a full scroll down and back raises no policy violation, console message or page error', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; the privacy guard reads the whole scroll')
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await openFilm(page)
    for (const p of [0.2, 0.5, 0.9, 0.3, 0]) await stopAt(page, p)
    expect(errors).toEqual([])
  })

  test('LB9 the last frame of the film is the first frame of the app: Start’s heading is where Skip puts it', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row compares two boxes')
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openFilm(page)
      await stopAt(page, 0.97)
      await scrollToProgress(page, 1)
      await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 10_000 })
      const afterFilm = await startHeading(page).boundingBox()
      await page.reload()
      await expect(skip(page)).toBeVisible()
      await skip(page).click()
      await expect(page.locator('[data-landing-open]')).toHaveCount(0)
      // Skip starts the app's arrival, which rises Start from 8 pixels low: the box is read once it has arrived. The film's own end
      // starts none (the app was already on view), so its box is the resting one at once.
      await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
      const afterSkip = await startHeading(page).boundingBox()
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(afterFilm?.[key] ?? Number.NaN, `${width} ${key}`).toBeCloseTo(afterSkip?.[key] ?? Number.NaN, 0)
      }
    }
  })

  test('LB10 a jump to the end and back flashes nothing: no pure white frame, at most three opposing changes a second, and no cut', async ({
    page,
    a11y,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', "WebKit's screenshot adds an inline style element that the policy blocks")
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads frames')
    // 1024 by 600: the film does not run on a window as small as 640 by 300 (row LB6b), which is a stacked page.
    await page.setViewportSize({ width: 1024, height: 600 })
    const mean = async (): Promise<number> => {
      const pixels = readPng(await page.screenshot())
      let sum = 0
      let count = 0
      let white = 0
      for (let y = 0; y < pixels.height; y += 8) {
        for (let x = 0; x < pixels.width; x += 8) {
          const colour = pixels.at(x, y)
          sum += luminance(colour)
          count += 1
          if (colour.every((value) => value >= 253)) white += 1
        }
      }
      expect(white / count, 'a pure white frame').toBeLessThan(0.98)
      return sum / count
    }
    for (const [stay, label] of [
      [false, 'a jump to the end and straight back'],
      [true, 'a jump to the end'],
    ] as const) {
      await openFilm(page)
      const frames: { at: number; value: number }[] = []
      const started = Date.now()
      await scrollToProgress(page, 1)
      let back = false
      while (Date.now() - started < 3500) {
        if (!stay && !back && Date.now() - started > 300) {
          await scrollToProgress(page, 0)
          back = true
        }
        frames.push({ at: Date.now() - started, value: await mean() })
        if (frames.length > 3 && (await page.locator('[data-landing-open]').count()) === 0) break
      }
      let changes = 0
      let direction = 0
      const times: number[] = []
      let biggest = 0
      for (const [index, frame] of frames.entries()) {
        const before = frames[index - 1]
        if (before === undefined) continue
        const step = frame.value - before.value
        biggest = Math.max(biggest, Math.abs(step))
        if (Math.abs(step) >= 0.1) {
          const sign = Math.sign(step)
          if (direction !== 0 && sign !== direction) times.push(frame.at)
          direction = sign
        }
      }
      for (const time of times)
        changes = Math.max(changes, times.filter((other) => other >= time && other < time + 1000).length)
      expect(changes, `${label}: opposing changes in one second`).toBeLessThanOrEqual(3)
      // The dark scene never cuts to the cream app in one frame: the largest step is well under the whole range.
      expect(biggest, `${label}: the largest step between two frames`).toBeLessThan(0.6)
      if (stay) await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 10_000 })
      else await page.reload()
    }
  })

  test('LB11 Stills only at act 2 makes the page the stills at once, keeps the act in view and moves focus to its heading', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await stopAt(page, 0.5)
    await stillsOnly(page).click()
    await expect(page.locator('main[data-level="still"]')).toBeVisible()
    await expect(page.locator('video')).toHaveCount(0)
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(stillsOnly(page)).toHaveCount(0)
    await expect(stageOf(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 2, name: FREE })).toBeFocused()
    const top = await act(page, 2).evaluate((element) => element.getBoundingClientRect().top)
    expect(Math.abs(top)).toBeLessThan(2)
    await expect(page.locator('[data-landing-open]')).toBeVisible()
    // At this window's own size nothing of the page's chrome is in front of the focused heading (WCAG 2.4.11).
    expect(await page.evaluate(coveringChrome, false)).toEqual([])
    // The check below resizes the window and does not scroll again, so a heading that is focused would be read where the old
    // scroll position leaves it, under the buttons. The focus move is what this row is about, and it has been read.
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    })
    await a11y.check('landing/empty')
  })

  test('LB12 a device that asks for less motion tears the film down at once, and asking again for motion raises nothing', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row follows the setting')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await stopAt(page, 0.3)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('main[data-level="still"]')).toBeVisible()
    await expect(stageOf(page)).toHaveCount(0)
    // The track is gone: the stacked page is about three screens tall.
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(800 * 4.5)
    await expect(page.locator('[data-app-layer]')).not.toHaveAttribute('data-landing-chrome', '')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    await page.waitForTimeout(400)
    await expect(page.locator('main[data-level="still"]')).toBeVisible()
    await expect(stageOf(page)).toHaveCount(0)
    await expect(stillsOnly(page)).toHaveCount(0)
    const fade = await act(page, 1).evaluate((element) => getComputedStyle(element).transitionDuration)
    expect(fade).toBe('0s')
  })

  test('LB12b focus on Stills only when the device asks for less motion moves to the heading of the act in view', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row follows focus')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await stopAt(page, 0.5)
    await stillsOnly(page).focus()
    await expect(stillsOnly(page)).toBeFocused()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(stillsOnly(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 2, name: FREE })).toBeFocused()
    const top = await act(page, 2).evaluate((element) => element.getBoundingClientRect().top)
    expect(Math.abs(top)).toBeLessThan(2)
  })

  test('LB11b Stills only before the film has started keeps the act in view and focuses its heading', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row presses the button early')
    await page.setViewportSize({ width: 1280, height: 800 })
    await holdMotion(page)
    await open(page)
    await expect(stageOf(page)).toHaveCount(0)
    await handToAct2(page)
    await stillsOnly(page).click()
    await expect(page.locator('main[data-level="still"]')).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: FREE })).toBeFocused()
    const top = await act(page, 2).evaluate((element) => element.getBoundingClientRect().top)
    expect(Math.abs(top)).toBeLessThan(40)
  })

  for (const number of [2, 3] as const) {
    test(`LB11c a motion chunk that arrives after the person has scrolled to act ${number} starts the film at that act, not at act 1, and the earlier acts stay in reach`, async ({
      page,
      a11y,
    }) => {
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row delays the chunk')
      await page.setViewportSize({ width: 1280, height: 800 })
      const index = number - 1
      const release = await holdMotion(page)
      await open(page)
      await handToAct(page, number)
      await expect(stageOf(page)).toHaveCount(0)
      release()
      await expect(stageOf(page)).toBeAttached()
      // The film is at the act's stop and not past it: the words of the act are whole, no other act's words show, the button
      // still reads Skip, the brand chip is whole, and at act 2 the window has not come in.
      const settled = async (): Promise<void> => {
        const now = await seen(page)
        expect(now.words[index]?.opacity, `act ${number} words`).toBeGreaterThan(0.99)
        for (const other of [0, 1, 2].filter((entry) => entry !== index)) {
          expect(now.words[other]?.opacity, `act ${other + 1} words at act ${number}`).toBeLessThan(0.02)
        }
        await expect(page.getByRole('button', { name: SKIP_LABEL, exact: true })).toBeVisible()
        expect(await page.locator('[data-landing-brand]').evaluate((chip) => getComputedStyle(chip).opacity)).toBe('1')
        if (number === 2) expect(now.layer.visible, 'no window at act 2').toBe(false)
      }
      await settled()
      // It stays there: the smoothed picture does not run back to act 1 and forward again, or on past the act.
      await page.waitForTimeout(1500)
      await settled()
      // The earlier acts can still be reached: the top of the page shows act 1.
      const top = await stopAt(page, 0)
      expect(top.words[0]?.opacity, `act 1 words after the top, started at act ${number}`).toBeGreaterThan(0.99)
      expect(top.words[index]?.opacity).toBeLessThan(0.02)
    })
  }

  test('LB6b a window too short for an act (a phone on its side, 640 by 300) keeps the stacked page, whole', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row measures what the film cannot hold')
    for (const [width, height] of [
      [844, 390],
      [640, 300],
    ] as const) {
      await page.setViewportSize({ width, height })
      await open(page)
      await page.waitForTimeout(1500)
      await expectStackedWhole(page, width, `${width}x${height}`)
      await page.reload()
    }
  })

  test('LB6f where the film does not run, the stacked Full page holds no film, no dust and no canvas, and shows each act’s last still', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads what the stacked page loads and shows')
    await page.setViewportSize({ width: 844, height: 390 })
    await open(page)
    await page.waitForTimeout(1500)
    await expect(page.locator('main[data-level="full"]')).toBeVisible()
    await expect(stageOf(page)).toHaveCount(0)
    await act(page, 2).scrollIntoViewIfNeeded()
    await page.waitForLoadState('networkidle')
    await expect(page.locator('video')).toHaveCount(0)
    await expect(page.locator('canvas')).toHaveCount(0)
    // The sidewalk is the picture of act 2 here, as it is at the other levels: the walk and the reading room are the film's, and are not
    // drawn or asked for on the stacked page.
    const pictures = page.locator('[data-act="2"] [data-part="art"] img')
    await expect(pictures).toHaveCount(1)
    await expect(pictures.first()).toHaveJSProperty('complete', true)
    expect(await pictures.first().evaluate((element) => getComputedStyle(element).opacity)).toBe('1')
    expect(
      await pictures.first().evaluate((element) => new URL(element.getAttribute('src') ?? '', location.href).pathname),
    ).toMatch(/^\/landing\/library-walk-first-/)
  })

  test('LB6d at 200 percent text every line is whole, in the film where it runs and on the stacked page where it does not, at 390 by 844 and 1280 by 800', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row measures at 200 percent')
    // The text size is set before the page's own script runs, as a browser setting is.
    await page.addInitScript(setTextSize200)
    for (const [width, height] of [
      [390, 844],
      [1280, 800],
    ] as const) {
      await page.setViewportSize({ width, height })
      await open(page)
      await page.waitForTimeout(1500)
      await expectWholeEitherWay(page, width, `${width}x${height} at 200% text`)
      await page.reload()
    }
  })

  test('LB6e a window made too small while the film runs ends it and hands back the act in view', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row resizes the window')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await stopAt(page, 0.5)
    await page.setViewportSize({ width: 640, height: 300 })
    await expect(stageOf(page)).toHaveCount(0)
    await expect(page.locator('main[data-level="full"]')).toBeVisible()
    await expect
      .poll(async () => Math.abs(await act(page, 2).evaluate((element) => element.getBoundingClientRect().top)))
      .toBeLessThan(2)
  })

  test('LB6c where the film runs, every line of every act and its demonstration line is whole inside the window and clear of the buttons', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(150_000)
    a11y.notApplicable('LB5 runs the check; this row measures the lines')
    for (const [width, height] of [
      [1366, 768],
      [1024, 600],
      [360, 640],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openFilm(page)
      for (const [p, index] of [
        [0.17, 0],
        [0.39, 1],
        [0.83, 2],
      ] as const) {
        await stopAt(page, p)
        const faults = await filmFaults(page, index)
        expect(faults, `${width}x${height} p ${p}`).toEqual([])
      }
      await page.reload()
    }
  })

  test('LB5c while the window grows the demonstration line is never under it and no word of act 3 is under it', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(150_000)
    a11y.notApplicable('LB5 runs the check; this row reads the frames of the growth')
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openFilm(page)
      for (const p of [0.83, 0.86, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98]) {
        await stopAt(page, p)
        const faults = await page.evaluate(() => {
          const frame = document.querySelector('[data-part="frame"]')
          const layer = document.querySelector('[data-app-layer]')
          const third = document.querySelector('[data-act="3"]')
          if (frame === null || layer === null || third === null) return ['missing']
          const around = frame.getBoundingClientRect()
          // The window and its plaster rim (the rim is 0.5rem wide).
          const rim = 8
          const hole = {
            left: around.left - rim,
            right: around.right + rim,
            top: around.top - rim,
            bottom: around.bottom + rim,
          }
          const showing =
            getComputedStyle(layer).visibility === 'visible' && Number(getComputedStyle(layer).opacity) > 0.01
          const found: string[] = []
          const lines = [
            ...third.querySelectorAll('[data-part="text"] h1, [data-part="text"] h2, [data-part="text"] p'),
            ...third.querySelectorAll('[data-part="foot"]'),
          ]
          for (const line of lines) {
            const strength = Number(
              getComputedStyle(line.closest('[data-part="text"], [data-part="foot"]') ?? line).opacity,
            )
            if (strength <= 0.02 || !showing) continue
            const box = line.getBoundingClientRect()
            if (box.left < hole.right && box.right > hole.left && box.top < hole.bottom && box.bottom > hole.top)
              found.push(
                `${(line.textContent ?? '').slice(0, 24)} at strength ${strength.toFixed(2)} is under the window`,
              )
          }
          return found
        })
        expect(faults, `${width}x${height} p ${p}`).toEqual([])
      }
      await page.reload()
    }
  })

  test('LB5d while the window grows one demonstration line is whole, on screen, readable and clear of the buttons on every frame', async ({
    page,
    a11y,
    browserName,
  }) => {
    test.setTimeout(240_000)
    a11y.notApplicable('LB5 runs the check; this row reads the frames of the growth')
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openFilm(page)
      // From before the window starts to grow (0.84), through the hand-over of the line, to the last frame before the film ends.
      for (const p of [0.84, 0.848, 0.855, 0.862, 0.87, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98, 0.995]) {
        await stopAt(page, p)
        const lines = await page.evaluate(() => {
          const covers = [...document.querySelectorAll('[data-landing-open] > [data-landing-chrome] button')].map(
            (button) => button.getBoundingClientRect(),
          )
          return ['[data-act="3"] [data-part="foot"]', '[data-part="pinned-foot"]'].flatMap((selector) => {
            const line = document.querySelector(selector)
            if (line === null) return []
            const style = getComputedStyle(line)
            const { left, top, right, bottom } = line.getBoundingClientRect()
            // The words' own box, so the pill's rounded corners and padding are not sampled as "behind" the text.
            const words = document.createRange()
            words.selectNodeContents(line)
            const inner = words.getBoundingClientRect()
            return [
              {
                selector,
                text: line.textContent ?? '',
                strength: style.visibility === 'visible' && style.display !== 'none' ? Number(style.opacity) : 0,
                box: { left: inner.left, top: inner.top, right: inner.right, bottom: inner.bottom },
                inside: top >= 0 && bottom <= innerHeight + 1 && left >= 0 && right <= innerWidth + 1,
                covers: covers.some((c) => left < c.right && right > c.left && top < c.bottom && bottom > c.top),
              },
            ]
          })
        })
        const where = `${width}x${height} p ${p}`
        // The two copies hand over to each other, so their strengths always make one whole line.
        const total = lines.reduce((sum, line) => sum + line.strength, 0)
        expect(total, `${where}: ${JSON.stringify(lines.map((l) => [l.selector, l.strength]))}`).toBeGreaterThan(0.99)
        // WebKit's screenshot adds an inline style element that the policy blocks, so its pixels are read in Chromium only; the
        // strengths, the places and the buttons are checked in both.
        const visible = lines.filter((entry) => entry.strength > 0.5)
        for (const line of visible) {
          expect(line.text, where).toBe(DEMONSTRATION_LINE)
          expect(line.inside, `${where} ${line.selector} is on screen`).toBe(true)
          expect(line.covers, `${where} ${line.selector} is clear of the buttons`).toBe(false)
        }
        if (browserName === 'webkit') continue
        // The words are made clear, so the screenshot holds only what lies behind them.
        const copies = page.locator('[data-act="3"] [data-part="foot"], [data-part="pinned-foot"]')
        await copies.evaluateAll((nodes) => {
          for (const node of nodes)
            if (node instanceof HTMLElement) node.style.setProperty('color', 'transparent', 'important')
        })
        const pixels = readPng(await page.screenshot())
        await copies.evaluateAll((nodes) => {
          for (const node of nodes) if (node instanceof HTMLElement) node.style.removeProperty('color')
        })
        for (const line of visible) {
          expect(worst(pixels, line.box, [244, 239, 228]), `${where} ${line.selector} contrast`).toBeGreaterThanOrEqual(
            4.5,
          )
        }
      }
      await page.reload()
    }
  })

  test('LB16 by keyboard Skip, the Motion button and Stills only are reachable, Space and Page Down move the film, and the rings are drawn', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row drives the page by keyboard')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    for (const button of [skip(page), motionButton(page), stillsOnly(page)]) {
      await pressTab(page)
      await expect(button).toBeFocused()
      const ring = await button.evaluate((element) => {
        const style = getComputedStyle(element)
        return { shadow: style.boxShadow, outline: style.outlineStyle, width: style.outlineWidth }
      })
      expect(ring.shadow).toMatch(/^rgb\(255, 255, 255\) 0px 0px 0px 2px/)
      expect(ring.outline).toBe('solid')
      expect(ring.width).toBe('3px')
    }
    // One more Tab leaves the page, as a keyboard user does it, so the keys scroll the page and Space presses no button.
    await pressTab(page)
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
    const before = await page.evaluate(() => document.documentElement.scrollTop)
    await page.keyboard.press('PageDown')
    await page.waitForTimeout(300)
    const afterPageDown = await page.evaluate(() => document.documentElement.scrollTop)
    expect(afterPageDown).toBeGreaterThan(before)
    await page.keyboard.press('Space')
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => document.documentElement.scrollTop)).toBeGreaterThan(afterPageDown)
    // Back at the buttons, Enter on Stills only operates it. The act on screen when it is pressed is the act that keeps the place.
    await page.waitForTimeout(1500)
    const shownAct = await page.evaluate(() => {
      const strengths = [...document.querySelectorAll('[data-act] [data-part="text"]')].map((text) =>
        Number(getComputedStyle(text).opacity),
      )
      return strengths.indexOf(Math.max(...strengths)) + 1
    })
    await stillsOnly(page).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('main[data-level="still"]')).toBeVisible()
    // Focus is on the heading of the act that is in view: the act whose top is at the top of the window.
    const where = await page.evaluate(() => {
      const heading = document.activeElement
      const section = heading?.closest('[data-act]')
      return {
        tag: heading?.tagName ?? '',
        top: section === null || section === undefined ? Infinity : section.getBoundingClientRect().top,
        first: heading === section?.querySelector('h1, h2'),
        act: Number(section?.getAttribute('data-act')),
      }
    })
    expect(['H1', 'H2']).toContain(where.tag)
    expect(where.first).toBe(true)
    expect(where.act).toBe(shownAct)
    expect(Math.abs(where.top)).toBeLessThan(2)
  })

  test('LB2c Skip at any point of the film ends it: Start has focus, the title is back and the film leaves nothing on the page', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads what the film leaves behind')
    await page.setViewportSize({ width: 1280, height: 800 })
    await open(page)
    await expect(page).toHaveTitle(WELCOME_TITLE)
    // The page's own inline styles before the film runs, for the comparison below.
    const marked = () => page.evaluate(() => document.querySelectorAll('[style]').length)
    await skip(page).click()
    await expect(page.locator('[data-landing-open]')).toHaveCount(0)
    const plain = await marked()
    await page.reload()
    await expect(stageOf(page)).toBeAttached()
    await stopAt(page, 0.9)
    await expect(skip(page)).toHaveText(OPEN_LABEL)
    await skip(page).click()
    await expect(page.locator('[data-landing-open]')).toHaveCount(0)
    await expect(startHeading(page)).toBeFocused()
    await expect(page).toHaveTitle(new RegExp(` - ${name}$`))
    await expect(page).not.toHaveTitle(WELCOME_TITLE)
    expect(await marked()).toBe(plain)
    expect(await page.evaluate(() => document.querySelectorAll('[data-landing-chrome], [data-app-layer]').length)).toBe(
      0,
    )
    expect(await page.evaluate(() => document.documentElement.scrollTop)).toBe(0)
  })

  test('LB15b a print while the film runs prints nothing of it, and the app layer is in normal flow, whole and clear', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the print rules at the middle of the film')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await stopAt(page, 0.9)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-landing-open]')).toHaveCSS('display', 'none')
    const layer = page.locator('[data-app-layer]')
    await expect(layer).toHaveCSS('position', 'static')
    await expect(layer).toHaveCSS('visibility', 'visible')
    await expect(layer).toHaveCSS('opacity', '1')
    await expect(layer).toHaveCSS('transform', 'none')
    await expect(layer.locator('main h1')).toHaveText('What do you need today?')
  })

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`LB18 at Full text keeps its contrast over every plate at ${width} by ${height}`, async ({
      page,
      a11y,
      browserName,
    }) => {
      test.skip(browserName === 'webkit', "WebKit's screenshot adds an inline style element that the policy blocks")
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row samples the pixels behind each line')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      // The stops of ticket 59's film, and with the owner's pictures in, the last whole-words frame on each side of every handover
      // (act 2's words stand over the sidewalk until the camera comes up to the doors, at WORDS_HOLD_TO, and act 3's come after the room):
      // the words are full and the picture is as near as it comes to the one it is handing over to.
      for (const [p, number] of [
        [0, 1],
        [0.17, 1],
        [0.235, 1],
        [0.33, 2],
        [0.37, 2],
        [WORDS_HOLD_TO, 2],
        [0.66, 3],
        [0.83, 3],
      ] as const) {
        await stopAt(page, p)
        // The words of the act and its demonstration line; the drawing of Start in act 3 is out of the way at Full.
        const lines = act(page, number).locator('[data-part="text"] > *, [data-part="foot"]')
        const total = await lines.count()
        expect(total).toBeGreaterThanOrEqual(3)
        for (let index = 0; index < total; index += 1) {
          const line = await lines.nth(index).evaluate((node) => {
            const style = getComputedStyle(node)
            const match = /rgb\((\d+), (\d+), (\d+)\)/.exec(style.color)
            const box = node.getBoundingClientRect()
            return {
              tag: node.tagName.toLowerCase(),
              poster: style.fontFamily.includes('Anton') || style.fontFamily.includes('Impact'),
              colour: [Number(match?.[1]), Number(match?.[2]), Number(match?.[3])],
              box: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
            }
          })
          // The text is made clear, so the screenshot holds only what lies behind it.
          await lines.evaluateAll((nodes) => {
            for (const node of nodes)
              if (node instanceof HTMLElement) node.style.setProperty('color', 'transparent', 'important')
          })
          const pixels = readPng(await page.screenshot())
          await lines.evaluateAll((nodes) => {
            for (const node of nodes) if (node instanceof HTMLElement) node.style.removeProperty('color')
          })
          const ratio = worst(pixels, line.box, line.colour)
          expect(ratio, `act ${number} ${line.tag} line ${index} at p ${p}, ${width}`).toBeGreaterThanOrEqual(
            line.poster ? 3 : 4.5,
          )
        }
      }
    })
  }

  test('LB13 with no WebGL the light is the CSS gradients, nothing is logged and the film still runs to the app', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the light and the console')
    await page.addInitScript(() => {
      const original: unknown = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext')?.value
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        configurable: true,
        writable: true,
        value: function getContext(this: HTMLCanvasElement, type: string, ...rest: unknown[]): unknown {
          if (type.includes('webgl')) return null
          return typeof original === 'function' ? Reflect.apply(original, this, [type, ...rest]) : null
        },
      })
    })
    await openFilm(page)
    await stopAt(page, 0.5)
    // The canvas is in the page with nothing drawn on it, and the gradients show.
    await expect(page.locator('[data-part="light-canvas"]')).toHaveCount(1)
    expect(Math.max(...(await cssLight(page)))).toBeGreaterThan(0.05)
    await runToTheApp(page)
  })

  test('LB13b a WebGL context lost mid-scroll hands the light to the CSS gradients, with no console message and no stop', async ({
    page,
    browserName,
    a11y,
  }) => {
    test.skip(browserName !== 'chromium', 'WEBGL_lose_context is read in Chromium only')
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the light and the console')
    await openFilm(page)
    await stopAt(page, 0.4)
    // While the canvas draws the light, the gradients are off.
    expect(Math.max(...(await cssLight(page)))).toBe(0)
    await page.evaluate(() => {
      const canvas = document.querySelector('[data-part="light-canvas"]')
      if (!(canvas instanceof HTMLCanvasElement)) throw new Error('no canvas')
      canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
    })
    await stopAt(page, 0.5)
    expect(Math.max(...(await cssLight(page)))).toBeGreaterThan(0.05)
    await runToTheApp(page)
  })

  // The films of acts 1 and 2 (G2, G5). They are in the folder now (2026-12-07), so these rows run. A row skips only if a build
  // lacks the file, and runs when the file is there.
  test('LB7b the film of act 1 starts about half a second after the page shows, plays once and holds its last frame', async ({
    page,
    browserName,
    a11y,
  }) => {
    test.skip(!made('door-open-1080.mp4'), 'the film of the door opening has not been made yet')
    test.skip(browserName !== 'chromium', 'a film is read in Chromium only')
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the film')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    test.skip(!(await playsH264(page)), 'this browser build does not play H.264')
    // The poster is the first still of the act until the film plays.
    expect(await filmOf(page, 1)).toMatchObject({ paused: true })
    await expect.poll(async () => (await filmOf(page, 1))?.paused, { timeout: 5000 }).toBe(false)
    await expect.poll(async () => (await filmOf(page, 1))?.opacity).toBe(1)
    await expect.poll(async () => (await filmOf(page, 1))?.ended, { timeout: 20_000 }).toBe(true)
    // It holds its last frame: it does not play again and is still shown, and the open door's still lies over it.
    await page.waitForTimeout(500)
    expect(await filmOf(page, 1)).toMatchObject({ paused: true, ended: true, opacity: 1 })
    await expect(page.locator('[data-act="1"] video')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('[data-act="1"] video')).toHaveJSProperty('muted', true)
    await expect(page.locator('[data-act="1"] video')).toHaveJSProperty('controls', false)
  })

  test('LB7c the walk film starts when the sidewalk is on screen and the light is off it, plays on time, and goes back to its poster when the person scrolls above it', async ({
    page,
    a11y,
  }) => {
    test.skip(!made('library-walk-1080.mp4'), 'the walk film has not been made yet')
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the film')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    test.skip(!(await playsH264(page)), 'this browser build does not play H.264')
    await stopAt(page, 0.3)
    await page.waitForLoadState('networkidle')
    expect(await filmOf(page, 2)).toMatchObject({ paused: true, opacity: 0 })
    // Until the film starts the sidewalk's first frame is the poster, at every point up to the start, and the room is not in.
    for (const p of [0.34, WALK_AT - 0.03]) {
      await stopAt(page, p)
      expect(await filmOf(page, 2), `p ${p}`).toMatchObject({ paused: true })
      expect(await nextIn(page, 2), `p ${p}`).toBe(0)
    }
    await scrollRaw(page, WALK_AT + 0.02)
    await expect.poll(async () => (await filmOf(page, 2))?.paused, { timeout: 8000 }).toBe(false)
    await expect.poll(async () => (await filmOf(page, 2))?.opacity).toBe(1)
    // It plays on time whatever the scroll does: a second later it is a second in.
    const first = (await filmOf(page, 2))?.time ?? 0
    await page.waitForTimeout(1000)
    expect((await filmOf(page, 2))?.time ?? 0).toBeGreaterThan(first + 0.5)
    await stopAt(page, 0.1)
    await expect.poll(async () => (await filmOf(page, 2))?.paused).toBe(true)
    expect(await filmOf(page, 2)).toMatchObject({ time: 0, opacity: 0 })
  })

  test('LB7d scrolling back above act 2 before its film has started does not end the film for the visit', async ({
    page,
    a11y,
  }) => {
    test.skip(!made('library-walk-1080.mp4'), 'the walk film has not been made yet')
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the film')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    test.skip(!(await playsH264(page)), 'this browser build does not play H.264')
    // Past the start and back at once, before the film has had time to buffer, then past it again.
    await stopAt(page, 0.3)
    await scrollRaw(page, 0.45)
    await page.waitForTimeout(300)
    await stopAt(page, 0.1)
    await expect.poll(async () => (await filmOf(page, 2))?.paused).toBe(true)
    await scrollRaw(page, 0.45)
    await expect.poll(async () => (await filmOf(page, 2))?.paused, { timeout: 8000 }).toBe(false)
    await expect.poll(async () => (await filmOf(page, 2))?.opacity).toBe(1)
  })

  test.describe('a film that cannot be had', () => {
    test.skip(!made('door-open-1080.mp4'), 'the film of the door opening has not been made yet')
    test('LB14b a film the browser will not play (NotAllowedError) leaves the poster and raises no error', async ({
      page,
      browserName,
      a11y,
    }) => {
      test.skip(browserName !== 'chromium', 'a film is read in Chromium only')
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row reads the poster')
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.addInitScript(() => {
        Object.defineProperty(HTMLMediaElement.prototype, 'play', {
          configurable: true,
          writable: true,
          value: (): Promise<void> => Promise.reject(new DOMException('refused', 'NotAllowedError')),
        })
      })
      await page.setViewportSize({ width: 1280, height: 800 })
      await openFilm(page)
      await page.waitForTimeout(1500)
      expect(await filmOf(page, 1)).toMatchObject({ paused: true, opacity: 0 })
      await runToTheApp(page)
      expect(errors).toEqual([])
    })
  })

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`LB22 act 1 is the door opening, and the way out of it is a walk into the light: the open door grows toward the viewer at ${width} wide, the words go, and the sidewalk comes in through the light`, async ({
      page,
      a11y,
    }) => {
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row reads the zoom')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      const size = width > 640 ? '2048' : '1024'
      // The picture of act 1 is the door as first seen, and the open door over it once the film has played.
      const rest = await layersOf(page, 1)
      expect(rest.base?.file).toBe(`/landing/door-open-first-${size}.webp`)
      expect(rest.next?.file).toBe(`/landing/door-open-last-${size}.webp`)
      expect(rest.art?.scale).toBe(1)
      // Before the walk the door is at its own size.
      await stopAt(page, 0.1)
      expect((await layersOf(page, 1)).art?.scale).toBe(1)
      // The walk speeds up toward the light: each stop is larger than the one before, and the last is several times the first.
      const scales: number[] = []
      for (const p of [0.2, 0.24, 0.28, 0.31]) {
        await stopAt(page, p)
        scales.push((await layersOf(page, 1)).art?.scale ?? 0)
      }
      for (const [index, scale] of scales.entries())
        expect(scale, `stop ${index}`).toBeGreaterThan(index === 0 ? 1 : (scales[index - 1] ?? 0))
      expect(scales.at(-1) ?? 0).toBeGreaterThan(3)
      // Act 1's words are gone before the doorway fills the screen, and the sidewalk is in by the end of the walk.
      const late = await stopAt(page, 0.31)
      expect(late.words[0]?.opacity).toBe(0)
      await stopAt(page, 0.33)
      const sidewalk = await layersOf(page, 2)
      expect(sidewalk.art?.opacity).toBeGreaterThan(0.95)
      expect(sidewalk.base?.file).toBe(`/landing/library-walk-first-${size}.webp`)
    })

    test(`LB23 act 2 is the sidewalk with the library off to the side: its words stand at the top left over the open sky at ${width} wide, and the page does not move the picture`, async ({
      page,
      a11y,
    }) => {
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row reads the boxes of the words')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      // 3.8 seconds into the walk, where the words are still whole (they hold to 4.2 s).
      const now = await stopAt(page, 0.42)
      expect(now.words[1]?.opacity).toBeGreaterThan(0.99)
      const boxes = now.words[1]?.boxes ?? []
      expect(boxes.length).toBe(2)
      for (const box of boxes) {
        // The top left: the words start in the left third of the screen and end above its middle line.
        expect(box.left, 'left').toBeLessThan(width / 3)
        expect(box.right, 'inside the left half on a wide screen').toBeLessThanOrEqual(width > 640 ? width / 2 : width)
        expect(box.bottom, 'above the middle of the screen').toBeLessThan(height * 0.5)
      }
      // The sidewalk is whole and nothing moves it: the film does the camera work, and the page scales nothing and draws no second
      // still over it while the film plays.
      const layers = await layersOf(page, 2)
      expect(layers.base).toMatchObject({ opacity: 1, scale: 1 })
      expect(layers.mid).toBeNull()
      expect(layers.next?.opacity ?? 0).toBe(0)
    })

    test(`LB24 act 2 is one walk at ${width} wide: the film runs from the sidewalk to the reading room, whose last frame is the picture of come in, and nothing else is asked for`, async ({
      page,
      a11y,
    }) => {
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row reads the pictures of the walk')
      const requests: string[] = []
      page.on('request', (request) => requests.push(new URL(request.url()).pathname))
      await page.setViewportSize({ width, height })
      await openFilm(page)
      const size = width > 640 ? '2048' : '1024'
      // The film's words give way as the camera comes up to the doors: whole at the start, gone before the doors open.
      const early = await stopAt(page, WALK_AT + 0.02)
      expect(early.words[1]?.opacity).toBeGreaterThan(0.99)
      const late = await stopAt(page, WORDS_HOLD_TO + 0.05)
      expect(late.words[1]?.opacity).toBeLessThan(0.1)
      // The page never draws over the film: the picture is not scaled, whatever the stop.
      expect((await layersOf(page, 2)).base?.scale).toBe(1)
      // The film ends on the reading room, and the page holds that frame as the picture of the next screen.
      await stopAt(page, 0.6)
      const room = await layersOf(page, 2)
      expect(room.next).toMatchObject({ opacity: 1, scale: 1, file: `/landing/library-walk-last-${size}.webp` })
      expect(requests.filter((path) => /library-(open|doors|room)|suburb/.test(path))).toEqual([])
      // Scrolling back up takes the walk back to the sidewalk and its poster.
      await stopAt(page, 0.3)
      const back = await layersOf(page, 2)
      expect(back.next?.opacity ?? 0).toBe(0)
    })

    test(`LB30 at ${width} wide the acts come in order, and the page never runs ahead of the walk: no window and no come-in words until the film has ended`, async ({
      page,
      a11y,
    }) => {
      test.skip(!made('library-walk-1080.mp4'), 'the walk film has not been made yet')
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row reads the order of the frames')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      // A hand that scrolls straight to the end: the smoothed picture runs through the acts, and the walk plays on time.
      const sample = (
        scroll: boolean,
        long: number,
      ): Promise<{ order: number[]; ahead: string[]; ended: boolean; seconds: number }> =>
        page.evaluate(
          ({ moving, length }) =>
            new Promise<{ order: number[]; ahead: string[]; ended: boolean; seconds: number }>((resolve) => {
              const order: number[] = []
              const ahead: string[] = []
              const started = performance.now()
              const look = (): void => {
                const video = document.querySelector('[data-act="2"] video')
                const playing = video instanceof HTMLVideoElement && video.currentTime > 0 && !video.ended
                const words = [...document.querySelectorAll('[data-act] [data-part="text"]')].map((text) =>
                  Number(getComputedStyle(text).opacity),
                )
                const index = words.findIndex((value) => value > 0.5)
                if (index >= 0 && order.at(-1) !== index) order.push(index)
                const layer = document.querySelector('[data-app-layer]')
                const window = layer === null ? 0 : Number(getComputedStyle(layer).opacity)
                if (playing && (window > 0.01 || (words[2] ?? 0) > 0.02))
                  ahead.push(`window ${window} words ${words[2]}`)
                if (performance.now() - started > length) {
                  resolve({
                    order,
                    ahead,
                    ended: video instanceof HTMLVideoElement && video.ended,
                    seconds: video instanceof HTMLVideoElement ? video.currentTime : 0,
                  })
                } else requestAnimationFrame(look)
              }
              if (moving) {
                // A hand that waits a moment, then goes straight for the end.
                setTimeout(() => scrollTo(0, 0.95 * (document.documentElement.scrollHeight - innerHeight)), 300)
              }
              requestAnimationFrame(look)
            }),
          { moving: scroll, length: long },
        )
      const first = await sample(true, 3500)
      expect(first.ahead, 'the page ran ahead of the film').toEqual([])
      expect(first.order, `the order before the film ended: ${JSON.stringify(first)}`).toEqual([0, 1])
      // Once the film has played out, the page goes on to act 3 and to the end, and the order is act 1, act 2, act 3.
      const [after] = await Promise.all([sample(false, 2500), holdWalk(page, 'end')])
      expect([...first.order, ...after.order.filter((index) => index > 1)], JSON.stringify(after)).toEqual([0, 1, 2])
      await scrollRaw(page, 1)
      await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 15_000 })
      await expect(startHeading(page)).toBeVisible()
    })

    test(`LB31 at ${width} wide no frame between the light and the sidewalk shows neither: a picture is whole at every frame, and the frames are never dark`, async ({
      page,
      browserName,
      a11y,
    }) => {
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row reads the frames of the handover')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      await stopAt(page, 0.2)
      const faults = await page.evaluate(
        () =>
          new Promise<string[]>((resolve) => {
            const found: string[] = []
            let target = 0.2
            const root = document.documentElement
            const look = (): void => {
              target = Math.min(0.4, target + 0.002)
              scrollTo(0, target * (root.scrollHeight - innerHeight))
              const [one, two] = ['1', '2'].map((number) => {
                const art = document.querySelector(`[data-act="${number}"] [data-part="art"]`)
                return art === null ? 0 : Number(getComputedStyle(art).opacity)
              })
              if (!((one ?? 0) >= 0.99 || (two ?? 0) >= 0.99)) found.push(`door ${one} sidewalk ${two}`)
              if (target >= 0.4) setTimeout(() => resolve(found), 1500)
              else requestAnimationFrame(look)
            }
            requestAnimationFrame(look)
          }),
      )
      expect(faults.length, faults.slice(0, 3).join('; ')).toBe(0)
      // The pixels: the screenshot is read at stops across the handover (Chromium; WebKit's screenshot adds a style element the
      // policy blocks), and none of them is the dark of an empty plate.
      if (browserName === 'webkit') return
      for (const p of [0.26, 0.28, 0.3, 0.31, 0.32, 0.33, 0.34, 0.36]) {
        await stopAt(page, p)
        const pixels = readPng(await page.screenshot())
        let sum = 0
        let count = 0
        for (let y = 0; y < pixels.height; y += 9) {
          for (let x = 0; x < pixels.width; x += 9) {
            sum += luminance(pixels.at(x, y))
            count += 1
          }
        }
        expect(sum / count, `the mean luminance at p ${p}`).toBeGreaterThan(0.08)
      }
    })

    test(`LB32 at ${width} wide the film’s first frame is the poster and its last frame is the come-in picture, so each join shows no jump`, async ({
      page,
      a11y,
    }) => {
      test.skip(!made('library-walk-1080.mp4'), 'the walk film has not been made yet')
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row compares pictures')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      test.skip(!(await playsH264(page)), 'this browser build does not play H.264')
      // The mean difference between the film's frame and a still, both drawn at 48 by 27, as a share of 255.
      const gap = (still: 'base' | 'next') =>
        page.evaluate((layer) => {
          const video = document.querySelector('[data-act="2"] video')
          const image = document.querySelector(`[data-act="2"] [data-layer="${layer}"]`)
          if (!(video instanceof HTMLVideoElement) || !(image instanceof HTMLImageElement)) return Number.NaN
          const [a = new Uint8ClampedArray(), b = new Uint8ClampedArray()] = [video, image].map((source) => {
            const canvas = document.createElement('canvas')
            canvas.width = 48
            canvas.height = 27
            const context = canvas.getContext('2d')
            context?.drawImage(source, 0, 0, 48, 27)
            return context?.getImageData(0, 0, 48, 27).data ?? new Uint8ClampedArray()
          })
          let total = 0
          for (let index = 0; index < a.length; index += 4) {
            total += Math.abs((a[index] ?? 0) - (b[index] ?? 0))
            total += Math.abs((a[index + 1] ?? 0) - (b[index + 1] ?? 0))
            total += Math.abs((a[index + 2] ?? 0) - (b[index + 2] ?? 0))
          }
          return total / ((a.length / 4) * 3 * 255)
        }, still)
      await scrollRaw(page, WALK_AT + 0.02)
      expect(await holdWalk(page, 0.02)).toBe(true)
      // Two joins that are the same picture differ a little (the still and the film are each compressed once, 5 to 6 percent of the
      // range at 48 by 27), and two different scenes differ a great deal: the first frame against the room is the yardstick.
      const joinFirst = await gap('base')
      const scenes = await gap('next')
      expect(scenes, 'the sidewalk against the room').toBeGreaterThan(0.2)
      expect(joinFirst, 'the first frame against the poster').toBeLessThan(0.1)
      expect(await holdWalk(page, 'end')).toBe(true)
      expect(await gap('next'), 'the last frame against the come-in picture').toBeLessThan(0.1)
      // And the page shows that picture once the film has ended.
      await stopAt(page, 0.6)
      expect((await layersOf(page, 2)).next?.opacity).toBe(1)
    })

    test(`LB33 at ${width} wide the words of act 2 keep their contrast over the sidewalk while the film plays`, async ({
      page,
      browserName,
      a11y,
    }) => {
      test.skip(!made('library-walk-1080.mp4'), 'the walk film has not been made yet')
      test.setTimeout(90_000)
      a11y.notApplicable('LB5 runs the check; this row samples the pixels behind each line')
      await page.setViewportSize({ width, height })
      await openFilm(page)
      test.skip(!(await playsH264(page)), 'this browser build does not play H.264')
      await scrollRaw(page, WALK_AT + 0.02)
      // The first seconds of the film, where the words stand: the sky is open at the top left.
      for (const seconds of [0.1, 1, 2, 3, 4]) {
        expect(await holdWalk(page, seconds)).toBe(true)
        await page.waitForTimeout(250)
        // In both browsers: act 2's words are whole, at the top left, over the sidewalk's sky.
        const now = await seen(page)
        expect(now.words[1]?.opacity, `words at ${seconds} s, ${width}`).toBeGreaterThan(0.99)
        for (const box of now.words[1]?.boxes ?? []) {
          expect(box.left, `${seconds} s`).toBeLessThan(width / 3)
          expect(box.bottom, `${seconds} s`).toBeLessThan(height * 0.5)
        }
        // The pixels are read in Chromium only: WebKit's screenshot adds a style element that the policy blocks.
        if (browserName === 'webkit') continue
        const lines = act(page, 2).locator('[data-part="text"] > *, [data-part="foot"]')
        const total = await lines.count()
        expect(total).toBeGreaterThanOrEqual(3)
        for (let index = 0; index < total; index += 1) {
          const line = await lines.nth(index).evaluate((node) => {
            const style = getComputedStyle(node)
            const match = /rgb\((\d+), (\d+), (\d+)\)/.exec(style.color)
            const box = node.getBoundingClientRect()
            return {
              poster: style.fontFamily.includes('Anton') || style.fontFamily.includes('Impact'),
              colour: [Number(match?.[1]), Number(match?.[2]), Number(match?.[3])],
              box: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
            }
          })
          await lines.evaluateAll((nodes) => {
            for (const node of nodes)
              if (node instanceof HTMLElement) node.style.setProperty('color', 'transparent', 'important')
          })
          const pixels = readPng(await page.screenshot())
          await lines.evaluateAll((nodes) => {
            for (const node of nodes) if (node instanceof HTMLElement) node.style.removeProperty('color')
          })
          expect(
            worst(pixels, line.box, line.colour),
            `line ${index} at ${seconds} s, ${width}`,
          ).toBeGreaterThanOrEqual(line.poster ? 3 : 4.5)
        }
      }
      // The film's frame has four rows of black at its top and bottom for its first eight seconds; the page lays the film so they lie
      // outside the picture, and no black line shows along the top edge (the middle of it, clear of the buttons).
      for (const seconds of [0.1, 2, 5, 7, 8]) {
        if (browserName === 'webkit') break
        expect(await holdWalk(page, seconds)).toBe(true)
        await page.waitForTimeout(250)
        const pixels = readPng(await page.screenshot())
        for (let y = 0; y < 3; y += 1) {
          let sum = 0
          let count = 0
          for (let x = Math.floor(width * 0.4); x < width * 0.6; x += 4) {
            sum += luminance(pixels.at(x, y))
            count += 1
          }
          expect(sum / count, `row ${y} at ${seconds} s, ${width}`).toBeGreaterThan(0.04)
        }
      }
    })
  }

  test('LB26 a person who scrolls while the film of the door is still opening is shown the open door before the walk into the light begins', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the pictures of act 1')
    // A film that plays and never ends, in any browser: the film is "playing", as it is for its first five seconds.
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        setTimeout(() => this.dispatchEvent(new Event('playing')), 0)
        return Promise.resolve()
      }
    })
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await expect.poll(async () => (await filmOf(page, 1))?.opacity, { timeout: 5000 }).toBe(1)
    // While the film plays and the scroll is early, the open door's still is out and the film shows.
    await stopAt(page, 0.05)
    expect(await nextIn(page, 1)).toBe(0)
    // Just before the walk it comes in over the film, and from the walk's start it is whole, so the walk is into the light.
    await stopAt(page, 0.2)
    expect(await nextIn(page, 1)).toBe(1)
    expect((await layersOf(page, 1)).art?.scale).toBeGreaterThan(1)
    await stopAt(page, 0.1)
    expect(await nextIn(page, 1)).toBe(0)
  })

  test('LB19 at Full every fixed element is the opening page chrome and no control is under another element', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('LB5 runs the check; this row reads the boxes at each stop')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    for (const p of [0, 0.5, 0.83, 0.93]) {
      await stopAt(page, p)
      const found = await page.evaluate(() => {
        const unmarked: string[] = []
        for (const element of document.querySelectorAll('*')) {
          const fixed = getComputedStyle(element).position === 'fixed'
          if (fixed && element.getClientRects().length > 0 && !element.matches('[data-landing-chrome]'))
            unmarked.push(element.tagName.toLowerCase())
        }
        const under: string[] = []
        for (const control of document.querySelectorAll('[data-landing-open] > [data-landing-chrome] button')) {
          const box = control.getBoundingClientRect()
          const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
          if (top === null || !control.contains(top)) under.push((control.textContent ?? '').trim())
        }
        return { unmarked, under }
      })
      expect(found.unmarked, `p ${p}`).toEqual([])
      expect(found.under, `p ${p}`).toEqual([])
      expect(await page.evaluate(coveringChrome, true), `p ${p}`).toEqual([])
    }
    await pressTab(page)
    await expect(skip(page)).toBeFocused()
    await a11y.check('landing/empty')
  })

  test('LB30 the handoff by a scroll leaves no ring on the app heading, and by the keyboard the ring shows', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(120_000)
    a11y.notApplicable('LB5 runs the check; this row reads the ring on the heading after the handoff')
    await page.setViewportSize({ width: 1280, height: 800 })
    const ring = () =>
      startHeading(page).evaluate((heading) => {
        const style = getComputedStyle(heading)
        return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) }
      })
    await openFilm(page)
    await runToTheApp(page)
    await expect(startHeading(page)).toBeFocused()
    expect((await ring()).style).toBe('none')
    // By the keyboard (Skip pressed with Enter) the heading has its ring, as before.
    await page.reload()
    await expect(stageOf(page)).toBeAttached()
    await pressTab(page)
    await expect(skip(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-landing-open]')).toHaveCount(0)
    await expect(startHeading(page)).toBeFocused()
    const keyed = await ring()
    expect(keyed.style).toBe('solid')
    expect(keyed.width).toBeGreaterThan(0)
    // By a click on Skip it has none.
    await page.reload()
    await expect(stageOf(page)).toBeAttached()
    await skip(page).click()
    await expect(startHeading(page)).toBeFocused()
    expect((await ring()).style).toBe('none')
  })

  test('LB31 a jump from the top to the bottom just after load still shows the open door and the walk into the light before the sidewalk', async ({
    page,
    a11y,
  }) => {
    test.setTimeout(60_000)
    a11y.notApplicable('LB5 runs the check; this row samples the film after a jump')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    await page.waitForTimeout(1500)
    await scrollRaw(page, 1)
    const samples: { t: number; sidewalk: number; door: number }[] = []
    const start = Date.now()
    while (Date.now() - start < 3000) {
      samples.push(
        await page.evaluate((t) => {
          const door = document.querySelector<HTMLElement>('[data-act="1"] [data-part="art"]')
          const sidewalk = document.querySelector<HTMLElement>('[data-act="2"] [data-part="art"]')
          const scale = /scale\(([\d.]+)\)/.exec(door?.style.transform ?? '')?.[1] ?? '1'
          return { t, sidewalk: Number(sidewalk?.style.opacity ?? 0), door: Number(scale) }
        }, Date.now() - start),
      )
      await page.waitForTimeout(100)
    }
    // The sidewalk is not there at once, and the door has been through its zoom by the time it is.
    const cut = samples.find((sample) => sample.sidewalk > 0.5)
    expect(cut, 'the sidewalk comes in').toBeDefined()
    expect(cut?.t ?? 0).toBeGreaterThan(900)
    expect(
      Math.max(...samples.filter((sample) => sample.sidewalk < 0.05).map((sample) => sample.door)),
    ).toBeGreaterThan(4)
    expect(samples[0]?.sidewalk ?? 1).toBeLessThan(0.05)
  })

  test('LB32 a person who reads on slowly and is still above the room when the walk film ends sees the room hand over on the next scroll', async ({
    page,
    a11y,
  }) => {
    test.skip(!made('library-walk-1080.mp4'), 'the walk film has not been made')
    test.setTimeout(120_000)
    a11y.notApplicable('LB5 runs the check; this row reads act 3 coming in')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openFilm(page)
    // The film plays on its own clock from the sidewalk to the room while the person stays at 0.40.
    await scrollRaw(page, 0.4)
    await expect
      .poll(
        () => page.evaluate(() => document.querySelector<HTMLVideoElement>('[data-act="2"] video')?.ended ?? false),
        {
          timeout: 40_000,
        },
      )
      .toBe(true)
    await page.waitForTimeout(1500)
    const plate = () =>
      page.evaluate(() =>
        Number.parseFloat(
          getComputedStyle(document.querySelector('[data-act="3"]') ?? document.body).getPropertyValue('--plate-in'),
        ),
      )
    expect(await plate()).toBe(0)
    // Five percent of the track on, the film has ended behind the scroll, and act 3's plate is on its way in (before, the room held
    // still until about 0.58).
    await scrollRaw(page, 0.45)
    await page.waitForTimeout(3500)
    expect(await plate()).toBeGreaterThan(0.05)
  })
})
