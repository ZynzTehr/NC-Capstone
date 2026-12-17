// e2e/experience-review.spec.ts
// Browser suite experience-review: rows X1 to X7 of ticket 12, the guest paths read as one assembled experience.
// X1 walks the sixteen screens and states V1 to V16 and takes a PNG at 360 by 740 and at 1280 by 800 of each, with the values a
// reviewer reads (`artifacts/review/measurements.json`). The rows read as the site is now: the landing page is passed by the
// shared fixture, Start has two doors, a quiet row with Sign up, and the Wren helper; food help is by ZIP or county.
// The clock is fixed at 2026-12-02 and window.print is stubbed. A PDF is Chromium's: page.pdf is not in WebKit.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import { aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { pickOption, selectControl } from './support/entry-count.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { backToStart, openWeekSheet } from './support/picture-helpers.ts'

const REVIEW = 'artifacts/review'
const DIRECTORY = 'https://www.usa.gov/state-social-services'
const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const CALIFORNIA = 'California · CalFresh'
const ELSEWHERE = 'Somewhere else'

/** The review's own caps: the picture of each example at most 3 pages, the blank sheet 10, Dana's filled sheet 5 (the owner's cap since
 *  ticket 60, stage D, row RZ7 of `week-sheet`; the ticket's 4 predates the code's square). */
const PICTURE_PAGES = 3
const BLANK_PAGES = 10
const SHEET_PAGES = 5

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const press = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true }).click()
const foot = (page: Page) => page.locator('footer')
const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })
const countyList = (page: Page) => selectControl(page, 'Choose my county instead')
const letterPdf = (page: Page) => page.pdf({ format: 'Letter', preferCSSPageSize: true })

/** Fixes the clock and the print stub, opens Start and waits for it. */
async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

/** Presses an outside link and returns what the one request and the new tab showed (the body of guest-paths' own helper). */
async function handoff(page: Page, address: string) {
  const context = page.context()
  const seen: { url: string; method: string; referer: string | undefined }[] = []
  const pending: Promise<void>[] = []
  context.on('request', (request) => {
    if (request.url().split('?')[0] !== address.split('?')[0]) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), referer: headers['referer'] })
      }),
    )
  })
  const opened = context.waitForEvent('page')
  await page.locator(`main a[href="${address}"]`).click()
  const popup = await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  const opener = await popup.evaluate(() => window.opener as unknown)
  await popup.close()
  await page.bringToFront()
  return { seen, opener }
}

async function loadExample(page: Page, button: string): Promise<void> {
  await press(page, 'Try an example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await press(page, button)
  await expectPicture(page)
}

// ------------------------------------------------------------------------------------------------------ the measures

export type Measure = {
  line: string // V1 to V16
  width: number // 360 or 1280
  title: string // document.title
  h1: string
  focusIsH1: boolean
  strip: string // the text of the first header: the name of the app
  fictionalTag: string // the tag over a fictional example's screen, or ''
  foot: string // the text of the footer, or ''
  notice: string // the text of #demonstration-notice
  columnPx: number // the width of the header's parent
  overflowPx: number // documentElement.scrollWidth minus clientWidth
  smallestTextPx: number // the smallest font size among elements with their own text, screen media
  smallTexts: string[] // up to 5 such texts, 30 characters each
  h1Px: number
  h2Px: number | null
  bodyPx: number
  primaryCount: number // elements whose class contains "_primary_"
  primaryHeightPx: number | null
  primaryWidthPx: number | null
  mediaCount: number // img, svg, picture, video, canvas, iframe
  shadowCount: number // elements with a box-shadow other than none, while nothing has focus-visible
  motionCount: number // elements with a transition duration or an animation name other than 0s or none
  colours: string[] // every distinct computed text colour
  fills: string[] // every distinct computed background colour that is not transparent
  negatives: { text: string; bold: boolean; colour: string; px: number; rowText: string }[]
}

/** The values of the open screen. A value that cannot be taken is null, and the check that needs it stays unverified. The text
 *  values are textContent trimmed, never innerText, so the strip's capital letters are not applied. */
async function measure(page: Page, line: string, width: number): Promise<Measure> {
  const found = await page.evaluate(() => {
    // The helpers are methods of one object, so they travel into the page with the function.
    const lib = {
      text(node: Element | null): string {
        return (node?.textContent ?? '').trim()
      },
      visible(element: Element): boolean {
        if (!(element instanceof HTMLElement || element instanceof SVGElement)) return false
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
      },
      size(element: Element): number {
        return parseFloat(getComputedStyle(element).fontSize)
      },
      clear(value: string): boolean {
        return value === 'rgba(0, 0, 0, 0)' || value === 'transparent'
      },
    }
    const all = [...document.body.querySelectorAll('*')].filter(
      (element) => element.closest('.print-only') === null && lib.visible(element),
    )
    const own = all.filter((element) =>
      [...element.childNodes].some(
        (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
      ),
    )
    const sizes = own.map((element) => lib.size(element))
    const small = own.filter((element) => lib.size(element) < 16).map((element) => lib.text(element).slice(0, 30))
    const heading2 = document.querySelector('h2')
    const primaries = [...document.querySelectorAll('[class*="_primary_"]')].filter((element) => lib.visible(element))
    const firstPrimary = primaries[0]?.getBoundingClientRect() ?? null
    const header = document.querySelector('header')
    const column = header?.parentElement ?? null
    const negatives: Measure['negatives'] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement
      if (parent === null || !/−\$/.test(node.textContent ?? '') || !lib.visible(parent)) continue
      if (parent.closest('.print-only') !== null) continue
      const style = getComputedStyle(parent)
      negatives.push({
        text: (node.textContent ?? '').trim(),
        bold: Number(style.fontWeight) >= 600,
        colour: style.color,
        px: parseFloat(style.fontSize),
        rowText: lib.text(parent.parentElement),
      })
    }
    const active = document.activeElement
    return {
      title: document.title,
      h1: lib.text(document.querySelector('h1')),
      focusIsH1: active !== null && active === document.querySelector('h1'),
      strip: lib.text(header),
      fictionalTag: lib.text(document.querySelector('[data-fictional-tag]')),
      foot: lib.text(document.querySelector('footer')),
      notice: lib.text(document.querySelector('#demonstration-notice')),
      columnPx: column?.getBoundingClientRect().width ?? 0,
      overflowPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      smallestTextPx: sizes.length === 0 ? 0 : Math.min(...sizes),
      smallTexts: small.slice(0, 5),
      h1Px: lib.size(document.querySelector('h1') ?? document.body),
      h2Px: heading2 === null ? null : lib.size(heading2),
      bodyPx: lib.size(document.body),
      primaryCount: primaries.length,
      primaryHeightPx: firstPrimary?.height ?? null,
      primaryWidthPx: firstPrimary?.width ?? null,
      mediaCount: document.querySelectorAll('img, svg, picture, video, canvas, iframe').length,
      shadowCount: all.filter(
        (element) => !element.matches(':focus-visible') && getComputedStyle(element).boxShadow !== 'none',
      ).length,
      motionCount: all.filter((element) => {
        const style = getComputedStyle(element)
        const timed = style.transitionDuration.split(',').some((part) => part.trim() !== '0s')
        return timed || style.animationName.split(',').some((part) => part.trim() !== 'none')
      }).length,
      colours: [...new Set(own.map((element) => getComputedStyle(element).color))],
      fills: [
        ...new Set(
          all.map((element) => getComputedStyle(element).backgroundColor).filter((value) => !lib.clear(value)),
        ),
      ],
      negatives,
    }
  })
  return { line, width, ...found }
}

// -------------------------------------------------------------------------------------------------------- the walk

/** The review walk of ticket 12, as the site reads now. `visit` is called with 'V<n>' at each capture point, after the heading has
 *  focus (the dialog of V16 has its own). The walk ends on Renee's picture. */
async function walkReview(page: Page, visit: (line: string) => Promise<void>): Promise<void> {
  // 1. Start, then food help.
  await visit('V1')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await visit('V4')
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, ELSEWHERE)
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
  await visit('V5')
  await press(page, 'Choose a different place')
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, CALIFORNIA)
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
  await zipBox(page).pressSequentially('94401')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
  await visit('V6')
  await zipBox(page).fill('')
  await zipBox(page).pressSequentially('89019')
  await pickOption(countyList(page), 'Inyo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County' })).toBeVisible()
  await visit('V7')
  await press(page, 'Choose a different place')
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await press(page, 'All topics')
  await expect(heading(page, START_HEADING)).toBeFocused()
  // 2. The blank week sheet.
  await press(page, 'Blank worksheet')
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await visit('V11')
  await press(page, 'Print this sheet')
  await expect(page.getByText(AFTER_PRINT)).toBeVisible()
  await visit('V12')
  await press(page, 'Copy by hand instead')
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await visit('V13')
  await press(page, 'Back to the sheet')
  await expect(heading(page, 'Blank week sheet')).toBeVisible()
  await press(page, 'Back to start')
  await expect(heading(page, START_HEADING)).toBeFocused()
  // 3. About and limits is a dialog over Start.
  await openAbout(page)
  await visit('V16')
  await closeAbout(page)
  // 4. The fictional example.
  await press(page, 'Try an example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await visit('V3')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  await visit('V9')
  await backToStart(page)
  await visit('V2')
  // 5. An outside link opened from the example, and the new tab closed.
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, ELSEWHERE)
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
  await handoff(page, DIRECTORY)
  await visit('V8')
  // 6. Clear my work.
  await press(page, 'Choose a different place')
  await press(page, 'All topics')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await visit('V14')
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await visit('V15')
  await press(page, 'Back to start')
  await expect(heading(page, START_HEADING)).toBeFocused()
  // 7. Renee.
  await loadExample(page, "Load Renee's example")
  await visit('V10')
}

function savePdf(file: string, bytes: Buffer): void {
  mkdirSync(REVIEW, { recursive: true })
  writeFileSync(`${REVIEW}/${file}`, bytes)
  expect(statSync(`${REVIEW}/${file}`).size).toBeGreaterThan(0)
}

// ------------------------------------------------------------------------------------------------------------- rows

test.describe('experience review at 360 by 740', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('X1 the review walk takes a capture and the measures of V1 to V16 at 360 and at 1280, and About and limits passes the checks', async ({
    page,
    browserName,
    a11y,
  }) => {
    test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
    test.setTimeout(240_000)
    mkdirSync(REVIEW, { recursive: true })
    const measures: Measure[] = []
    await openStart(page)
    await walkReview(page, async (line) => {
      for (const width of [360, 1280]) {
        await page.setViewportSize({ width, height: width === 360 ? 740 : 800 })
        measures.push(await measure(page, line, width))
        const file = `${REVIEW}/${line}-${width}.png`
        await page.screenshot({ path: file, fullPage: true })
        expect(statSync(file).size, file).toBeGreaterThan(0)
      }
      await page.setViewportSize({ width: 360, height: 740 })
      // Row X1 names about/empty on V16. The dialog is open over Start and holds the focus.
      if (line === 'V16') {
        await expect(aboutDialog(page)).toBeVisible()
        await a11y.check('about/empty')
      }
    })
    writeFileSync(`${REVIEW}/measurements.json`, `${JSON.stringify(measures, null, 2)}\n`)
    expect(statSync(`${REVIEW}/measurements.json`).size).toBeGreaterThan(0)
    expect(measures.map((one) => `${one.line}-${one.width}`)).toHaveLength(32)
  })

  test('X2 nothing visible moves while the page first loads: the layout shifts before any tap add up to under 0.01', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('X2 repeats Start, which G10 checks')
    test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
    await page.addInitScript(() => {
      Reflect.set(window, 'shifted', 0)
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const value: unknown = Reflect.get(entry, 'value')
          if (typeof value === 'number' && Reflect.get(entry, 'hadRecentInput') === false)
            Reflect.set(window, 'shifted', Number(Reflect.get(window, 'shifted')) + value)
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await page.waitForTimeout(1000)
    const shifted = await page.evaluate(() => Number(Reflect.get(window, 'shifted')))
    expect(shifted).toBeLessThan(0.01)
  })

  test("X3 the picture of Dana's example, the picture of Renee's and Dana's week sheet print with FICTIONAL on every page, inside the caps", async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('X3 repeats screens that X6 checks')
    test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
    test.setTimeout(120_000)
    await openStart(page)
    await loadExample(page, "Load John's example")
    const dana = await letterPdf(page)
    savePdf('picture-dana.pdf', dana)
    const danaPages = pdfPageTexts(dana).map(squash)
    expect(danaPages.length, 'pages of the picture of Dana').toBeLessThanOrEqual(PICTURE_PAGES)
    for (const [index, text] of danaPages.entries()) {
      expect(text.startsWith('FICTIONAL'), `Dana's picture, page ${index + 1} starts with FICTIONAL`).toBe(true)
      expect(text.split('FICTIONAL').length - 1, `Dana's picture, page ${index + 1} holds the word once`).toBe(1)
    }
    await openWeekSheet(page)
    await expect(page.locator('[data-sheet-strip]')).toBeVisible()
    const sheet = await letterPdf(page)
    savePdf('week-sheet-dana.pdf', sheet)
    const sheetPages = pdfPageTexts(sheet).map(squash)
    expect(sheetPages.length, "pages of Dana's week sheet").toBeLessThanOrEqual(SHEET_PAGES)
    for (const [index, text] of sheetPages.entries()) {
      expect(text, `Dana's week sheet, page ${index + 1}`).toContain('FICTIONAL')
    }
    // Renee's example replaces Dana's with no question (row F12 of fictional-example).
    await press(page, 'Back to my money picture')
    await expectPicture(page)
    await backToStart(page)
    await loadExample(page, "Load Renee's example")
    const renee = await letterPdf(page)
    savePdf('picture-renee.pdf', renee)
    const reneePages = pdfPageTexts(renee).map(squash)
    expect(reneePages.length, 'pages of the picture of Renee').toBeLessThanOrEqual(PICTURE_PAGES)
    for (const [index, text] of reneePages.entries()) {
      expect(text.startsWith('FICTIONAL'), `Renee's picture, page ${index + 1} starts with FICTIONAL`).toBe(true)
      expect(text.split('FICTIONAL').length - 1, `Renee's picture, page ${index + 1} holds the word once`).toBe(1)
    }
  })

  test('X4 the blank week sheet prints on 10 pages with no FICTIONAL, with an example loaded and after Clear my work', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('X4 repeats screens that G10 checks')
    test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
    test.setTimeout(120_000)
    await openStart(page)
    await loadExample(page, "Load Dana's example")
    await backToStart(page)
    await press(page, 'Blank worksheet')
    await expect(heading(page, 'Blank week sheet')).toBeFocused()
    const withExample = await letterPdf(page)
    savePdf('blank-with-example.pdf', withExample)
    const first = pdfPageTexts(withExample)
    expect(first).toHaveLength(BLANK_PAGES)
    for (const [index, text] of first.entries()) expect(text, `page ${index + 1}`).not.toContain('FICTIONAL')
    await foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await press(page, 'Back to start')
    await press(page, 'Blank worksheet')
    await expect(heading(page, 'Blank week sheet')).toBeFocused()
    const afterClear = await letterPdf(page)
    savePdf('blank-after-clear.pdf', afterClear)
    const second = pdfPageTexts(afterClear)
    expect(second).toHaveLength(BLANK_PAGES)
    for (const [index, text] of second.entries()) expect(text, `page ${index + 1}`).not.toContain('FICTIONAL')
  })

  test('X5 the whole walk makes only same-origin static GET requests: lazy route chunks under /assets/, zero fetch/xhr, one document', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('X5 repeats screens that G10 checks')
    test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
    test.setTimeout(240_000)
    const seen: { type: string; method: string; url: string }[] = []
    page.on('request', (request) =>
      seen.push({ type: request.resourceType(), method: request.method(), url: request.url() }),
    )
    await openStart(page)
    await page.waitForLoadState('load')
    const atFirstLoad = seen.length
    await walkReview(page, async () => {})
    // ADR 0005 Decision 3: route-level React.lazy chunks load on demand from static /assets/ files only, with zero query params.
    const origin = new URL(page.url()).origin
    const later = seen.slice(atFirstLoad).filter((request) => ['script', 'stylesheet'].includes(request.type))
    for (const request of later) {
      expect(request.url.startsWith(`${origin}/assets/`), request.url).toBe(true)
      expect(request.url.includes('?'), request.url).toBe(false)
    }
    // The outside request of V8 is made by the new tab and is not in this list.
    for (const request of seen) {
      expect(request.method, request.url).toBe('GET')
      expect(request.url.startsWith(`${origin}/`), request.url).toBe(true)
      expect(request.url.includes('?'), request.url).toBe(false)
      expect(
        ['document', 'script', 'stylesheet', 'image', 'font', 'media'],
        `${request.type} ${request.url}`,
      ).toContain(request.type)
    }
    expect(seen.filter((request) => request.type === 'document')).toHaveLength(1)
    expect(seen.filter((request) => request.type === 'fetch' || request.type === 'xhr')).toHaveLength(0)
  })

  test("X6 on Dana's picture the printed line sits in a table header that every printed page repeats, the main region is plain blocks on screen, the line is hidden, and the heading is focused", async ({
    page,
    a11y,
  }) => {
    await openStart(page)
    await loadExample(page, "Load Dana's example")
    // The mechanism that repeats the word on a printed page is a real table header, which every engine that prints a table repeats;
    // the PDF row X3 can only run in Chromium, so this reads the structure in both engines.
    const header = page.locator('table[role="presentation"] > thead .print-only')
    await expect(header).toHaveCount(1)
    await expect(header).toHaveText('FICTIONAL')
    await expect(page.locator('table[role="presentation"] > tbody main')).toHaveCount(1)
    await expect(page.locator('.print-only')).toHaveCount(1)
    await expect(header).toBeHidden()
    const display = await page.locator('main').evaluate((element) => getComputedStyle(element).display)
    expect(display).toBe('block')
    await a11y.check('picture/fictional')
  })

  test('X7 on the Clear screen of a fictional session, Clear my work now leaves focus on the heading of the empty screen', async ({
    page,
    a11y,
  }) => {
    await openStart(page)
    await loadExample(page, "Load Dana's example")
    await foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await expect(heading(page, 'Clear my work')).toBeFocused()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await expect(page).toHaveTitle(`No work is held on this page - ${name}`)
    await a11y.check('clear/empty')
  })
})
