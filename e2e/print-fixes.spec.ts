// e2e/print-fixes.spec.ts
// Browser suite print-fixes: ticket 12, stage fixes-B. The print and feedback faults of the 2026-12-08 review walk (reports
// review-12 F-08, F-09, F-10 and F-12, and review-24 F5), one row each, on the built `out/` folder under the privacy guard.
// The clock is Day 1, Tue Dec 1, 2026 at noon and window.print is stubbed. A PDF is Chromium's: page.pdf is not in WebKit.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { heading, openAt } from './support/a11y-states.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { readPng } from './support/png-pixels.ts'
import { press } from './support/typed-dana.ts'
import { openRequest, typeSplit } from './support/typed-request.ts'

const DAY_1 = '2026-12-01'
const FOOD_DAY = '2026-12-03'

async function loadExample(page: Page, button: string): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try a fictional example')
  await press(page, button)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const letterPdf = (page: Page) => page.pdf({ format: 'Letter', preferCSSPageSize: true })

const WEEKDAYS = squash('Sun Mon Tue Wed Thu Fri Sat')

// ----------------------------------------------------------------------------------------------------------------- PF1

test.describe('PF1 review-12 F-08: the printed money picture keeps its calendar and its rows whole', () => {
  for (const [person, button] of [
    ['Dana', "Load Dana's example"],
    ['Renee', "Load Renee's example"],
  ] as const) {
    test(`PF1a ${person}: one weekday row, the calendar and its key on one page, at most 3 pages`, async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('PF1a is about paper')
      test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
      await loadExample(page, button)
      const pages = pdfPageTexts(await letterPdf(page)).map(squash)
      expect(pages.length, 'pages').toBeLessThanOrEqual(3)
      // A calendar split across two pages shows its weekday row on both, as the header of a table repeats.
      const withWeekdays = pages.filter((text) => text.includes(WEEKDAYS))
      expect(withWeekdays.length, 'pages that show the weekday row').toBe(1)
      // The month's name is with its grid, and the last day's tab and the key that follows are on the same page.
      const home = pages.findIndex((text) => text.includes(WEEKDAYS))
      expect(pages[home] ?? '', 'the page with the grid').toContain(squash('Plan ends'))
      expect(pages[home] ?? '', 'the page with the grid').toContain(squash('Short'))
      expect(pages[home] ?? '', 'the page with the grid').toMatch(
        /(?:January|February|March|April|May|June|July|August|September|October|November|December)20\d\d/,
      )
    })
  }

  test('PF1b Dana: each Cash and card row has its label, its figure and its note on one page', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF1b is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await loadExample(page, "Load Dana's example")
    const pages = pdfPageTexts(await letterPdf(page)).map(squash)
    for (const [label, figure] of [
      ['Cash at the end of Day 14, Mon Dec 14', '$24'],
      ['Card at the end of Day 14, Mon Dec 14', '$38'],
    ] as const) {
      const holder = pages.find((text) => text.includes(squash(label)))
      expect(holder, label).toBeDefined()
      expect(holder ?? '', `${label} with its figure`).toContain(`${figure}${squash('does not include')}`)
    }
  })

  test('PF1c the controls of the screen do not print on the picture (review-12 F-12)', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF1c is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await loadExample(page, "Load Dana's example")
    const text = pdfPageTexts(await letterPdf(page))
      .map(squash)
      .join('')
    for (const control of [
      'My week sheet',
      'Show as a list',
      'Start food assistance',
      'Print a blank week sheet',
      'Change my money and costs',
      'Back to start',
    ]) {
      expect(text, control).not.toContain(squash(control))
    }
    // The heading and the line of the Next step section point at a button that does not print, so they do not print either.
    for (const words of ['Next step', 'See the official ways to apply for food assistance.']) {
      expect(text, words).not.toContain(squash(words))
    }
    // Screen-only day prompt and collapsed costs disclosure stay off paper too (review-12).
    for (const words of ['Choose a day on the calendar to see its money and costs.', 'Total costs']) {
      expect(text, words).not.toContain(squash(words))
    }
  })

  test('PF1d Plan ends prints in black ink with no filled background and stays inside the cell border (review-12)', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF1d is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium reads the same computed styles as the PDF')
    await page.setViewportSize({ width: 1280, height: 900 })
    await loadExample(page, "Load Dana's example")
    await page.emulateMedia({ media: 'print' })
    const style = await page.evaluate(() => {
      const bar = document.querySelector('table[data-month-grid] [class*="endBar"]')
      if (bar === null) return null
      const computed = getComputedStyle(bar)
      return {
        text: (bar.textContent ?? '').trim(),
        color: computed.color,
        background: computed.backgroundColor,
        position: computed.position,
      }
    })
    expect(style).toEqual({
      text: 'Plan ends',
      color: 'rgb(0, 0, 0)',
      background: 'rgba(0, 0, 0, 0)',
      position: 'static',
    })
  })

  test('PF1e Dana: Expected pay keeps its heading and all bullets of an entry on one page (review-12)', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF1e is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await loadExample(page, "Load Dana's example")
    const pages = pdfPageTexts(await letterPdf(page)).map(squash)
    expect(pages.length, 'pages').toBeLessThanOrEqual(3)
    const payPage = pages.find((text) => text.includes(squash('Expected pay')))
    expect(payPage, 'page with Expected pay heading').toBeDefined()
    expect(payPage ?? '', 'Expected on stays with heading').toContain(squash('Expected on: Tue Dec 15, 2026'))
    expect(payPage ?? '', 'In the figures stays with heading').toContain(
      squash('In the figures: not counted, the amount is not known'),
    )
  })
})

// ----------------------------------------------------------------------------------------------------------------- PF2

/** The share of dark pixels inside each box of text, when every letter is painted transparent: only what is behind the words
 *  is left, so a hatch under a word shows as ink and a clear background shows as none. */
async function inkBehindWords(page: Page, rows: string): Promise<{ box: string; ink: number }[]> {
  // The page is laid out as a Letter sheet is, about 720 CSS pixels across, not as the screen it was opened on.
  await page.setViewportSize({ width: 720, height: 1000 })
  await page.emulateMedia({ media: 'print' })
  // The words are found first, with the colour they print in. A word printed white sits on a dark bar on purpose, and a word
  // that is clipped to a pixel is for a screen reader only; neither is read here.
  const boxes = await page.evaluate((selector) => {
    const found: { text: string; x: number; y: number; width: number; height: number }[] = []
    for (const row of document.querySelectorAll(selector)) {
      const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = (node.textContent ?? '').trim()
        const parent = node.parentElement
        if (text === '' || parent === null) continue
        let hidden = false
        for (let at: Element | null = parent; at !== null; at = at.parentElement) {
          const style = getComputedStyle(at)
          if (style.clipPath !== 'none' || style.display === 'none' || style.visibility === 'hidden') hidden = true
        }
        if (hidden) continue
        if (getComputedStyle(parent).color === 'rgb(255, 255, 255)') continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const rect of range.getClientRects()) {
          if (rect.width < 2 || rect.height < 2) continue
          found.push({
            text,
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: rect.width,
            height: rect.height,
          })
        }
      }
    }
    return found
  }, rows)
  expect(boxes.length, 'boxes of text found').toBeGreaterThan(0)
  // Every letter is then painted transparent, so only what is behind the words is left. The page's policy forbids a style
  // element, but setting a property on each element is allowed.
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>('*')) {
      element.style.setProperty('color', 'transparent', 'important')
      element.style.setProperty('-webkit-text-fill-color', 'transparent', 'important')
      element.style.setProperty('text-shadow', 'none', 'important')
    }
    // The pencil loop round the first short day is drawn on purpose across its words, and the owner accepted it, so it is not
    // ink behind a word here. The hatch is what this row reads.
    for (const loop of document.querySelectorAll<SVGElement>('svg'))
      loop.style.setProperty('display', 'none', 'important')
  })
  const pixels = readPng(await page.screenshot({ fullPage: true }))
  return boxes.map((box) => {
    let dark = 0
    let all = 0
    for (let y = Math.ceil(box.y); y < Math.floor(box.y + box.height); y += 1) {
      for (let x = Math.ceil(box.x); x < Math.floor(box.x + box.width); x += 1) {
        const [r, g, b] = pixels.at(x, y)
        all += 1
        if (0.299 * r + 0.587 * g + 0.114 * b < 150) dark += 1
      }
    }
    return { box: box.text, ink: all === 0 ? 0 : dark / all }
  })
}

test.describe('PF2 review-12 F-09: a short day is hatched beside its words, never under them, on paper', () => {
  test('PF2a the list of days: no hatch behind a word of a short row', async ({ page, browserName, a11y }) => {
    a11y.notApplicable('PF2a is about paper')
    test.skip(
      browserName !== 'chromium',
      "the probe paints the words clear through the CSSOM, which WebKit's policy check refuses",
    )
    await page.setViewportSize({ width: 390, height: 844 })
    await loadExample(page, "Load Dana's example")
    await press(page, 'Show as a list')
    await expect(page.getByRole('button', { name: 'Show as a calendar', exact: true })).toBeVisible()
    const shortRows = page.locator('table tr', { hasText: 'short' })
    expect(await shortRows.count(), 'short rows').toBeGreaterThanOrEqual(4)
    // The list is the one table the person can reach by role; the calendar's measuring copies are hidden from it.
    await page
      .getByRole('table', { name: 'Money left at the end of each day', exact: true })
      .evaluate((table) => table.setAttribute('data-probe', 'days'))
    const found = await inkBehindWords(page, 'table[data-probe] tbody tr')
    const worst = found.filter((entry) => entry.ink > 0.01)
    expect(worst, 'words with ink behind them').toEqual([])
  })

  test('PF2b the calendar: no hatch behind a word or a figure of a short day', async ({ page, browserName, a11y }) => {
    a11y.notApplicable('PF2b is about paper')
    test.skip(
      browserName !== 'chromium',
      "the probe paints the words clear through the CSSOM, which WebKit's policy check refuses",
    )
    await page.setViewportSize({ width: 1280, height: 900 })
    await loadExample(page, "Load Dana's example")
    await expect(page.getByRole('button', { name: 'Show as a list', exact: true })).toBeVisible()
    const found = await inkBehindWords(page, 'table[data-month-grid] td')
    const worst = found.filter((entry) => entry.ink > 0.01)
    expect(worst, 'words with ink behind them').toEqual([])
  })
})

test('PF2c the list that stands in for a calendar that does not fit prints without its screen sentence', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PF2c is about paper')
  test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
  await page.setViewportSize({ width: 640, height: 800 })
  await loadExample(page, "Load Dana's example")
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  const sentence = 'Showing as a list because the calendar does not fit at this text size.'
  await expect(page.getByText(sentence)).toBeVisible()
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  // The sentence is about this screen's text size, which means nothing on paper.
  const text = pdfPageTexts(await letterPdf(page))
    .map(squash)
    .join('')
  expect(text, 'the printed picture').toContain(squash('Money left at the end of each day'))
  expect(text, 'the printed picture').not.toContain(squash('does not fit at this text size'))
})

test('PF2d the key of the calendar draws a short day as the calendar does on paper', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PF2d is about paper')
  test.skip(browserName !== 'chromium', 'only Chromium reads the same computed styles as the PDF')
  await page.setViewportSize({ width: 1280, height: 900 })
  await loadExample(page, "Load Dana's example")
  await page.emulateMedia({ media: 'print' })
  const [keyShort, keyFirst, cell, cellFirst] = await page.evaluate(() => {
    const swatches = [...document.querySelectorAll('ul[aria-label="Key to the calendar"] li')]
    const cells = [...document.querySelectorAll('table[data-month-grid] td')]
    return [
      swatches.find((item) => item.textContent === 'Short')?.firstElementChild,
      swatches.find((item) => item.textContent === 'First short day')?.firstElementChild,
      cells.find((day) => (day.textContent ?? '').includes('short')),
      cells.find((day) => /firstShort/.test(day.className)),
    ].map((element) => (element ? getComputedStyle(element).backgroundSize : null))
  })
  expect(cell, 'a short day').toContain('100%')
  expect(keyShort, 'the key: short').toBe(cell)
  expect(keyFirst, 'the key: first short day').toBe(cellFirst)
})

// ----------------------------------------------------------------------------------------------------------------- PF3

test('PF3 review-12 F-10: the Inyo route card starts its ways to apply on page 1', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PF3 is about paper')
  test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
  await openAt(page, FOOD_DAY)
  await press(page, 'Start food assistance')
  await press(page, 'California · CalFresh')
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'Inyo County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County', exact: true })).toBeVisible()
  await press(page, 'Print this route card')
  await expect(heading(page, 'Food assistance route: Inyo County, California · CalFresh')).toBeFocused()
  const pages = pdfPageTexts(await letterPdf(page)).map(squash)
  // The first page holds the status lines and the start of the ways to apply, not three lines and a blank page.
  expect(pages[0] ?? '', 'page 1').toContain(squash('Ways to apply'))
  expect(pages[0] ?? '', 'page 1').toContain(squash('BenefitsCal'))
  // It printed on 4 pages before the fix, and no more now.
  expect(pages.length, 'pages').toBeLessThanOrEqual(4)
  // A way's name never ends a page (PF3b holds each way whole).
  await page.emulateMedia({ media: 'print' })
  const loose = await page.evaluate(() => {
    const names = [...document.querySelectorAll('[data-sheet-section] h3')]
    return names.filter((name) => getComputedStyle(name).breakAfter !== 'avoid').map((name) => name.textContent)
  })
  expect(loose, 'headings that may end a page').toEqual([])
})

test('PF3b review-12 F-10: a way to apply keeps its name, its lines and its address on one page', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PF3b is about paper')
  test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
  for (const county of ['Inyo County', 'Sonoma County']) {
    await openAt(page, FOOD_DAY)
    await press(page, 'Start food assistance')
    await press(page, 'California · CalFresh')
    await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: county })
    await press(page, 'Print this route card')
    await expect(heading(page, `Food assistance route: ${county}, California · CalFresh`)).toBeFocused()
    // Each way is a group: the name, its lines and the address of its source.
    const ways = await page.evaluate(() => {
      const groups: { first: string; last: string; grouped: boolean }[] = []
      for (const name of document.querySelectorAll('[aria-labelledby="sheet-ways"] h3')) {
        const group = name.closest('[data-sheet-way]')
        const text = (group?.textContent ?? name.textContent ?? '').trim()
        groups.push({ first: text.slice(0, 50), last: text.slice(-30), grouped: group !== null })
      }
      return groups
    })
    expect(ways.length, `${county}: ways`).toBeGreaterThan(0)
    expect(
      ways.filter((way) => !way.grouped).map((way) => way.first),
      `${county}: names with no group`,
    ).toEqual([])
    const pages = pdfPageTexts(await letterPdf(page)).map(squash)
    for (const way of ways) {
      const first = pages.findIndex((text) => text.includes(squash(way.first)))
      expect(first, `${county}: ${way.first} is printed`).toBeGreaterThanOrEqual(0)
      // The end of the way is on the page where it starts (an address may print again under the official sources).
      expect(pages[first] ?? '', `${county}: ${way.first} ends where it starts`).toContain(squash(way.last))
    }
  }
})

// ----------------------------------------------------------------------------------------------------------------- PF4

test.describe('PF4 review-24 F5: Remove this request shows that it worked', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('PF4a the message is focused and in the window, and the removed choices are cleared', async ({ page, a11y }) => {
    a11y.notApplicable('PF4a repeats the screen that request/filled checks')
    await loadExample(page, "Load Dana's example")
    await openRequest(page, 'Family contribution')
    await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
    await page.getByLabel('My request, in my own words', { exact: true }).fill('Please let me pay in two parts.')
    await press(page, 'Save without printing')
    await expect(page.locator('main output')).toHaveText('Saved.')
    await press(page, 'Remove this request')
    const message = page.locator('main output')
    await expect(message).toHaveText('The request was removed. The original terms are in place.')
    await expect(message).toBeFocused()
    const seen = await message.evaluate((element) => {
      const box = element.getBoundingClientRect()
      return box.top >= 0 && box.bottom <= window.innerHeight
    })
    expect(seen, 'the message is inside the window').toBe(true)
    // The choices of the removed request are gone from view: nothing is ticked.
    await expect(page.getByRole('radio', { name: 'A family member', exact: true })).not.toBeChecked()
    await expect(
      page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }),
    ).not.toBeChecked()
    await expect(page.getByRole('button', { name: 'Remove this request', exact: true })).toHaveCount(0)
    // What the person wrote is theirs and the removed request never held it, so it stays.
    await expect(page.getByLabel('My request, in my own words', { exact: true })).toHaveValue(
      'Please let me pay in two parts.',
    )
  })
})
