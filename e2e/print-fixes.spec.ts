// e2e/print-fixes.spec.ts
// Browser suite print-fixes: print and route-card pagination checks on the third-build Spending Plan,
// My week sheet, and California county route cards, under the privacy guard.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { expectPicture, heading, openAt } from './support/a11y-states.ts'
import { pickOption, selectControl } from './support/entry-count.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { openDailyPlan, openWeekSheet } from './support/picture-helpers.ts'
import { readPng } from './support/png-pixels.ts'
import { press } from './support/typed-dana.ts'

const DAY_1 = '2026-12-01'
const FOOD_DAY = '2026-12-03'

async function loadExample(page: Page, button: string): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try an example')
  await press(page, button)
  await expectPicture(page)
}

async function openCalifornia(page: Page): Promise<void> {
  await openAt(page, FOOD_DAY)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, 'California · CalFresh')
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
}

const letterPdf = (page: Page) => page.pdf({ format: 'Letter', preferCSSPageSize: true })
const WEEKDAYS = squash('Sun Mon Tue Wed Thu Fri Sat')

// ----------------------------------------------------------------------------------------------------------------- PF1

test.describe('PF1 the printed spending plan and week sheet stay readable and omit screen-only chrome', () => {
  for (const [person, button] of [
    ['John', "Load John's example"],
    ['Renee', "Load Renee's example"],
  ] as const) {
    test(`PF1a ${person}: week sheet keeps weekday row and calendar intact on paper`, async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('PF1a is about paper')
      test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
      await loadExample(page, button)
      await openWeekSheet(page)
      const pages = pdfPageTexts(await letterPdf(page)).map(squash)
      expect(pages.length, 'pages').toBeLessThanOrEqual(5)
      const withWeekdays = pages.filter((text) => text.includes(WEEKDAYS))
      expect(withWeekdays.length, 'pages that show the weekday row').toBeGreaterThanOrEqual(1)
    })
  }

  test('PF1b John: spending plan prints core figures cleanly without screen controls', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF1b is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await loadExample(page, "Load John's example")
    await openDailyPlan(page)
    const pages = pdfPageTexts(await letterPdf(page)).map(squash)
    expect(pages.length, 'pages').toBeLessThanOrEqual(4)
    const joined = pages.join('')
    expect(joined).toContain(squash('$178'))
    expect(joined).toContain(squash('Dec 11'))
    expect(joined).toContain(squash('$7 short'))
    for (const control of ['Update my plan', 'What if I buy it?', 'All topics', 'You’re not alone']) {
      expect(joined, control).not.toContain(squash(control))
    }
  })

  test('PF1c Food help section stays screen-only when printing the spending plan', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF1c is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await loadExample(page, "Load John's example")
    const text = pdfPageTexts(await letterPdf(page))
      .map(squash)
      .join('')
    expect(text).not.toContain(squash('Food help you can ask for'))
    expect(text).not.toContain(squash('Find food near you'))
  })

  test('PF1e John: expected pay stays visible on the printed spending plan', async ({ page, browserName, a11y }) => {
    a11y.notApplicable('PF1e is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await loadExample(page, "Load John's example")
    const pages = pdfPageTexts(await letterPdf(page)).map(squash)
    expect(pages.length, 'pages').toBeLessThanOrEqual(4)
    const joined = pages.join('')
    expect(joined).toContain(squash('Pay expected'))
    expect(joined).toContain(squash('Dec 15'))
  })
})

// ----------------------------------------------------------------------------------------------------------------- PF2

async function inkBehindWords(page: Page, rows: string): Promise<{ box: string; ink: number }[]> {
  await page.setViewportSize({ width: 720, height: 1000 })
  await page.emulateMedia({ media: 'print' })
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
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>('*')) {
      element.style.setProperty('color', 'transparent', 'important')
      element.style.setProperty('-webkit-text-fill-color', 'transparent', 'important')
      element.style.setProperty('text-shadow', 'none', 'important')
    }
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

test('PF2 week sheet calendar prints with clear ink behind short-day words on paper', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PF2 is about paper')
  test.skip(
    browserName !== 'chromium',
    "the probe paints the words clear through the CSSOM, which WebKit's policy check refuses",
  )
  await page.setViewportSize({ width: 1280, height: 900 })
  await loadExample(page, "Load John's example")
  await openWeekSheet(page)
  const found = await inkBehindWords(page, 'section[aria-label="Money left at the end of each day"] td')
  const worst = found.filter((entry) => entry.ink > 0.01)
  expect(worst, 'words with ink behind them').toEqual([])
})

// ----------------------------------------------------------------------------------------------------------------- PF3

test('PF3 review-12 F-10: the Inyo route card starts its ways to apply on page 1', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PF3 is about paper')
  test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
  await openCalifornia(page)
  await pickOption(selectControl(page, 'Choose my county instead'), 'Inyo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County', exact: true })).toBeVisible()
  await press(page, 'Print this route card')
  await expect(heading(page, 'Food assistance route: Inyo County, California · CalFresh')).toBeFocused()
  const pages = pdfPageTexts(await letterPdf(page)).map(squash)
  expect(pages[0] ?? '', 'page 1').toContain(squash('Ways to apply'))
  expect(pages[0] ?? '', 'page 1').toContain(squash('BenefitsCal'))
  expect(pages.length, 'pages').toBeLessThanOrEqual(4)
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
    await openCalifornia(page)
    await pickOption(selectControl(page, 'Choose my county instead'), county)
    await press(page, 'Print this route card')
    await expect(heading(page, `Food assistance route: ${county}, California · CalFresh`)).toBeFocused()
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
      expect(pages[first] ?? '', `${county}: ${way.first} ends where it starts`).toContain(squash(way.last))
    }
  }
})
