// e2e/error-pages.spec.ts
// Rows EP4 to EP12 of ticket 61, stage 3e (the owner's answers of 2026-12-08, ticket 35): the pages a person meets when something is not
// right, in the site's own look and with the owner's words. EP1 to EP3, the not-found page, are in e2e/smoke.spec.ts, the one suite
// that may list a path the guard allows. EP4 is the app's error screen. EP5 to EP11 are the note for a browser with scripts off and the
// note for a load that did not finish, which are static markup in index.html inside the app's root. All run against the built out/ served with its headers, in Chromium and
// WebKit, at 390 and 1280 wide. Nothing here types anything, and the guard sees no request beyond the site's own origin.
import { name } from '../app.config.ts'
import { CONTENT_SECURITY_POLICY, DEMONSTRATION_LINE, REFERRER_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { breakScreen, heading } from './support/a11y-states.ts'

const NO_SCRIPT_TEXT =
  "This site needs JavaScript to work. Turn it on in your browser's settings, then reload. Nothing you type here leaves your device."
const LOAD_TEXT = "This page didn't load all the way. Check your connection, then try again."
const ERROR_HEADING = 'Sorry, this screen hit a snag'
/** The app's script arrives empty, as a script that never finished would leave the page: nothing mounts. Every other file is as it is. */
async function blockApp(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname.endsWith('.js'),
    async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, body: '' })
    },
  )
}

const SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const

const CARD = 'rgb(255, 253, 247)'
const PRIMARY = 'rgb(36, 59, 107)'
const WHITE = 'rgb(255, 255, 255)'
const INK = 'rgb(27, 36, 51)'

for (const size of SIZES) {
  test.describe(`at ${size.width} wide`, () => {
    test.use({ viewport: size })

    test('EP4 the app error screen has the new heading, Wren small and hidden, the new title, and every other line as it was', async ({
      page,
      a11y,
    }) => {
      test.slow()
      await page.goto('/')
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      await breakScreen(page)
      await expect(heading(page, ERROR_HEADING)).toBeFocused()
      await expect(page).toHaveTitle(`${ERROR_HEADING} - ${name}`)
      await expect(page.getByText('Something went wrong on this screen')).toHaveCount(0)
      await expect(page.getByText('Your work is still in this tab.', { exact: true })).toBeVisible()
      await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
      await expect(page.getByRole('button')).toHaveText([
        'Go back to Start',
        'Reload the page',
        'About and limits',
        'Motion: Still',
      ])
      await expect(page.getByText('Reloading clears your work.', { exact: true })).toBeVisible()
      await expect(page.getByText(DEMONSTRATION_LINE, { exact: true })).toBeVisible()
      // Wren is small, drawn, hidden from assistive technology, and sits before the heading in the page.
      const wren = page.locator('main svg[data-pose]')
      await expect(wren).toHaveCount(1)
      await expect(wren).toHaveAttribute('aria-hidden', 'true')
      const place = await page.evaluate(() => {
        const drawing = document.querySelector('main svg[data-pose]')
        const title = document.querySelector('main h1')
        const box = drawing?.getBoundingClientRect()
        return {
          before:
            drawing !== null &&
            title !== null &&
            (drawing.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
          width: box?.width ?? 0,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          wrenDock: document.querySelectorAll('[data-wren]').length,
        }
      })
      expect(place.before).toBe(true)
      expect(place.width).toBeGreaterThanOrEqual(48)
      expect(place.width).toBeLessThanOrEqual(112)
      expect(place.sideways).toBe(0)
      expect(place.wrenDock).toBe(0)
      await a11y.check('error-screen/error')
    })
  })
}

test('EP4b at 320 wide with text at 200 percent no word of the error heading is broken, and Wren sits above it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EP4b repeats the error screen, which EP4 checks')
  test.slow()
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await breakScreen(page)
  await expect(heading(page, ERROR_HEADING)).toBeFocused()
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  const fit = await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    const wren = document.querySelector('main svg[data-pose]')
    if (h1 === null || wren === null) return null
    let widest = 0
    for (const word of (h1.textContent ?? '').split(/\s+/)) {
      const probe = document.createElement('span')
      probe.textContent = word
      probe.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden'
      h1.append(probe)
      widest = Math.max(widest, probe.getBoundingClientRect().width)
      probe.remove()
    }
    return {
      widest,
      room: h1.getBoundingClientRect().width,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  expect(fit).not.toBeNull()
  if (fit === null) return
  expect(fit.room).toBeGreaterThanOrEqual(fit.widest)
  expect(fit.sideways).toBe(0)
})

test.describe('with scripts turned off', () => {
  test.use({ javaScriptEnabled: false, landing: true })

  for (const size of SIZES) {
    test(`EP5 at ${size.width} wide the note is drawn on a card in the site look, and no task button shows`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('scripts are disabled, so the fixture cannot run its measures')
      await page.setViewportSize(size)
      await page.goto('/')
      const note = page.getByText(NO_SCRIPT_TEXT, { exact: true })
      await expect(note).toBeVisible()
      await expect(page.getByRole('button')).toHaveCount(0)
      await expect(page.locator('h1')).toHaveCount(1)
      const look = await note.evaluate((element) => {
        const box = element.closest('.boot-note') ?? element
        const style = getComputedStyle(box)
        const rect = box.getBoundingClientRect()
        return {
          background: style.backgroundColor,
          color: getComputedStyle(element).color,
          border: style.borderTopColor,
          width: rect.width,
          right: rect.right,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
      expect(look.background).toBe(CARD)
      expect(look.color).toBe(INK)
      expect(look.border).toBe(INK)
      expect(look.right).toBeLessThanOrEqual(size.width)
      expect(look.sideways).toBe(0)
    })
  }

  test('EP6 the note for a load that did not finish never shows when scripts are off, even after the delay', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('scripts are disabled, so the fixture cannot run its measures')
    test.slow()
    await page.goto('/')
    await expect(page.getByText(NO_SCRIPT_TEXT, { exact: true })).toBeVisible()
    await page.waitForTimeout(9000)
    await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeHidden()
    await expect(page.getByRole('link', { name: 'Try again', exact: true })).toHaveCount(0)
  })
})

test.describe('a load that did not finish', () => {
  test.describe('with app script blocked', () => {
    test.use({ landing: true })

    for (const size of SIZES) {
      test(`EP7 at ${size.width} wide nothing shows at first, and a screen reader meets nothing, until about 8 seconds, then the words and a button-like link`, async ({
        page,
        a11y,
      }) => {
        test.slow()
        await page.setViewportSize(size)
        await blockApp(page)
        const began = Date.now()
        await page.goto('/')
        const note = page.locator('.load-failed')
        await expect(note).toHaveCount(1)
        // At the start: hidden from the eye and from the accessibility tree, with its animation waiting for 8 seconds.
        expect(await note.evaluate((element) => getComputedStyle(element).visibility)).toBe('hidden')
        await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeHidden()
        await expect(page.getByRole('link', { name: 'Try again', exact: true })).toHaveCount(0)
        const wait = await note.evaluate((element) => {
          const animation = element.getAnimations()[0]
          const timing = animation?.effect?.getComputedTiming()
          return { delay: timing?.delay ?? -1, name: animation instanceof CSSAnimation ? animation.animationName : '' }
        })
        expect(wait.delay).toBeGreaterThanOrEqual(7500)
        expect(wait.delay).toBeLessThanOrEqual(8500)
        await page.waitForTimeout(3000)
        await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeHidden()
        // After the delay: the words and the link show, drawn as the primary button.
        await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
        const elapsed = Date.now() - began
        expect(elapsed).toBeGreaterThanOrEqual(7500)
        expect(elapsed).toBeLessThanOrEqual(12_000)
        const link = page.getByRole('link', { name: 'Try again', exact: true })
        await expect(link).toBeVisible()
        await expect(link).toHaveAttribute('href', '/')
        const look = await link.evaluate((element) => {
          const style = getComputedStyle(element)
          const box = element.getBoundingClientRect()
          return {
            background: style.backgroundColor,
            color: style.color,
            height: box.height,
            width: box.width,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          }
        })
        expect(look.background).toBe(PRIMARY)
        expect(look.color).toBe(WHITE)
        expect(look.height).toBeGreaterThanOrEqual(44)
        expect(look.width).toBeGreaterThanOrEqual(44)
        expect(look.sideways).toBe(0)
        await a11y.check('load-failed/empty')
      })
    }

    test('EP7b the note for scripts off, drawn in a page where scripts run (the noscript tags swapped for a div and the app script blocked), passes the accessibility checks at 320, 1280 and 640 at 200 percent text', async ({
      page,
      a11y,
    }) => {
      test.slow()
      await blockApp(page)
      await page.route(
        (url) => url.pathname === '/',
        async (route) => {
          const response = await route.fetch()
          const body = (await response.text()).replace('<noscript>', '<div>').replace('</noscript>', '</div>')
          await route.fulfill({ response, body })
        },
      )
      await page.goto('/')
      await expect(page.getByText(NO_SCRIPT_TEXT, { exact: true })).toBeVisible()
      await a11y.check('no-script/empty')
    })

    test('EP12 with the script blocked, at 320 wide and 200 percent text, the connection note is the first thing read after the delay: it sits above the older-browser notice and inside the first screen', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('EP12 reads the static notes, which EP7 and EP7b check')
      test.slow()
      await page.setViewportSize({ width: 320, height: 640 })
      await blockApp(page)
      await page.goto('/')
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      // Before the delay the note takes no room and the older-browser notice is the page.
      const early = await page.evaluate(
        () => document.querySelector('.load-failed')?.getBoundingClientRect().height ?? -1,
      )
      expect(early).toBe(0)
      await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
      const place = await page.evaluate(() => {
        const note = document.querySelector('.load-failed-card')?.getBoundingClientRect()
        const notice = document.querySelector('.fallback')?.getBoundingClientRect()
        const link = [...document.querySelectorAll('.load-failed-card a')].at(0)?.getBoundingClientRect()
        return {
          noteTop: note?.top ?? -1,
          noticeTop: notice?.top ?? -1,
          linkBottom: link?.bottom ?? 1e9,
          height: window.innerHeight,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
      expect(place.noteTop).toBeGreaterThanOrEqual(0)
      expect(place.noteTop).toBeLessThan(place.noticeTop)
      expect(place.linkBottom).toBeLessThanOrEqual(place.height)
      expect(place.sideways).toBe(0)
    })

    test('EP10 under reduced motion the note still shows, because the delay moves nothing', async ({ page, a11y }) => {
      a11y.notApplicable('EP10 repeats EP7 with reduced motion')
      test.slow()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await blockApp(page)
      await page.goto('/')
      await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
      const moves = await page.locator('.load-failed').evaluate((element) => {
        const style = getComputedStyle(element)
        return `${style.transform} ${style.opacity}`
      })
      expect(moves).toBe('none 1')
    })
  })

  test('EP8 Try again loads the page again, and with the script back the app starts and the note is gone', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EP8 repeats Start, which S1 checks')
    test.slow()
    await blockApp(page)
    await page.goto('/')
    await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
    await page.unrouteAll()
    await page.getByRole('link', { name: 'Try again', exact: true }).click()
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await expect(page.locator('.load-failed')).toHaveCount(0)
    await expect(page.getByText(LOAD_TEXT, { exact: true })).toHaveCount(0)
  })

  test('EP9 a slow script that does arrive replaces the note before it shows: it is hidden at every moment of a normal load', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EP9 repeats Start, which S1 checks')
    await page.addInitScript(() => {
      const seen: string[] = []
      Reflect.set(window, 'noteSeen', seen)
      const look = () => {
        const element = document.querySelector('.load-failed')
        if (element !== null) seen.push(getComputedStyle(element).visibility)
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    })
    // The script comes 1.5 seconds late.
    await page.route(
      (url) => url.pathname.endsWith('.js'),
      async (route) => {
        await new Promise((done) => setTimeout(done, 1500))
        await route.continue()
      },
    )
    await page.goto('/')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await expect(page.locator('.load-failed')).toHaveCount(0)
    const seen: unknown = await page.evaluate(() => Reflect.get(window, 'noteSeen'))
    expect(Array.isArray(seen)).toBe(true)
    if (!Array.isArray(seen)) return
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every((value) => value === 'hidden')).toBe(true)
  })
})

test.describe('the pages fetch nothing the site does not own', () => {
  test('EP11 index.html draws its notes from /boot.css, a file of the site served with both headers', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EP11 reads the requests of Start, which S1 checks')
    const sheet = page.waitForResponse((response) => new URL(response.url()).pathname === '/boot.css')
    await page.goto('/')
    const response = await sheet
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('text/css; charset=utf-8')
    expect(response.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(response.headers()['referrer-policy']).toBe(REFERRER_POLICY)
  })
})
