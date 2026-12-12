// e2e/support/money-journey.ts
// Helpers of the browser suite money-journey (ticket 24). Every name a person reads is typed here as the site shows it
// now (the week sheet is one screen with the paper beside its ticks, and the request words of ticket 17 are the owner's of
// 2026-12-08). Card bill controls are driven directly by role and label in the spec.
import { mkdirSync, writeFileSync } from 'node:fs'
import { name } from '../../app.config.ts'
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import type { EntryCounter } from './entry-count.ts'
import { openEnter } from './open-enter.ts'
import { pdfPageTexts, squash } from './pdf-text.ts'
import { addCost, press, typeBalances } from './typed-dana.ts'
import { saveRecord, CARD_RECORD, HELP_RECORD } from './typed-record.ts'

export const REQUESTS_BOX = 'Requests and their terms'
export const MINUS = '−' // U+2212
export const FAMILY = 'Family contribution'
export const DAY_1 = 'Day 1, Tue Dec 1'

/** The init script: counts calls of window.print instead of printing. */
export const PRINT_STUB = (): void => {
  Reflect.set(window, 'printCalls', 0)
  window.print = () => {
    Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
  }
}

/** Fixes the clock at 2026-12-01 noon, stubs window.print, opens the site and waits for the Start heading. */
export async function openStart(page: Page): Promise<void> {
  await page.addInitScript(PRINT_STUB)
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'What do you need today?' })).toBeVisible()
}

export const printCalls = (page: Page): Promise<number> =>
  page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

/** The level 1 heading is focused, the title is `<title> - <name>` and the address is the origin alone. */
export async function arrived(page: Page, heading: string, title: string): Promise<void> {
  await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeFocused()
  await expect(page).toHaveTitle(`${title} - ${name}`)
  const at = new URL(page.url())
  expect(`${at.pathname}${at.search}${at.hash}`).toBe('/')
}

/** Renee: cash 150, No card, Essentials, Credit card minimum from the card's issuer. */
export async function typeRenee(page: Page, c: EntryCounter): Promise<void> {
  await typeBalances(page, c, '150', null)
  await addCost(page, c, essentials())
  await addCost(page, c, cardMinimum())
}

/** The Both person: cash 200, No card, Essentials, Family contribution, Credit card minimum. */
export async function typeBoth(page: Page, c: EntryCounter): Promise<void> {
  await typeBalances(page, c, '200', null)
  await addCost(page, c, essentials())
  await addCost(page, c, {
    label: FAMILY,
    amount: '60',
    day: 'Day 5, Sat Dec 5',
    permitted: 'Cash only',
  })
  await addCost(page, c, cardMinimum())
}

const essentials = () =>
  ({ label: 'Essentials', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' }) as const
const cardMinimum = () =>
  ({
    label: 'Credit card minimum',
    amount: '40',
    day: 'Day 9, Wed Dec 9',
    permitted: 'Cash only',
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
  }) as const

/** Opens Enter from Start, types the person and presses Review my money picture. */
export async function reviewTyped(page: Page, type: (page: Page, c: EntryCounter) => Promise<void>, c: EntryCounter) {
  await openEnter(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Enter money and costs' })).toBeFocused()
  await type(page, c)
}

export type Pdf = { count: number; pages: string[] }

/** Writes the Letter PDF of the open page under artifacts/money-journey/ in Chromium. Null in any other browser, which has no
 *  page.pdf. */
export async function writePdf(page: Page, file: string): Promise<Pdf | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  // page.pdf draws the footer of a page scrolled down on no page at all, as review-24 saw; the paper is read from the top.
  await page.evaluate(() => window.scrollTo(0, 0))
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/money-journey', { recursive: true })
  writeFileSync(`artifacts/money-journey/${file}`, pdf)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  return { count, pages: pdfPageTexts(pdf).map(squash) }
}

/** Every match of a money figure, in order. */
export const moneyTokens = (text: string): string[] => text.match(/−?\$\d[\d,]*(\.\d\d)?/g) ?? []

/** The text of every `[data-sheet-section]` element in page order, joined by a line break. */
export const previewText = (page: Page): Promise<string> =>
  page
    .locator('[data-sheet-section]')
    .evaluateAll((all) => all.map((element) => (element instanceof HTMLElement ? element.innerText : '')).join('\n'))

/** Passes when the number of `$` characters is the same and each figure of the preview is found, in order, in the PDF. */
export function sameFigures(preview: string, pdfPages: string[]): void {
  const pdf = pdfPages.join('')
  expect(pdf.split('$').length - 1, 'the number of dollar signs in the PDF').toBe(preview.split('$').length - 1)
  let from = 0
  for (const token of moneyTokens(preview)) {
    const at = pdf.indexOf(squash(token), from)
    if (at === -1) throw new Error(`the figure ${token} of the preview is not in the PDF after position ${from}`)
    from = at + squash(token).length
  }
}

/** Every element of the sheet that is not black on white, and every picture. The square of the code is the one drawing the
 *  paper may hold (ticket 60, rows RQ5 and RQ6: black or the darkest token on white): its paper rectangle must be filled
 *  exactly white, its modules exactly the token ink `--ink` (resolved from the page) or exactly black, fully opaque, and
 *  nothing in it stroked. No element of the sheet may be see-through, so a faint grey cannot pass. */
export async function printMediaProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const sheet = document.querySelector('[data-sheet-strip]')?.parentElement
    if (sheet === null || sheet === undefined) return ['no sheet on the page']
    const found: string[] = []
    const white = 'rgb(255, 255, 255)'
    const black = 'rgb(0, 0, 0)'
    // The token ink as a computed colour: its hex from the page's own custom property, written as the browser writes a fill.
    const hex = /^#([0-9a-f]{6})$/i.exec(
      getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(),
    )?.[1]
    const tokenInk =
      hex === undefined
        ? 'the --ink token is not a six digit hex colour'
        : `rgb(${[0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`
    for (const element of [sheet, ...sheet.querySelectorAll('*')]) {
      const tag = element.tagName.toLowerCase()
      const style = getComputedStyle(element)
      const inSquare = element.closest('[class*="codeSquare"]') !== null
      if (style.opacity !== '1') found.push(`${tag} opacity ${style.opacity}`)
      if (element.closest('svg') !== null && tag !== 'svg') {
        if (!inSquare || tag === 'title') continue
        if (tag === 'rect') {
          if (style.fill !== white) found.push(`square rect fill ${style.fill}, wanted ${white}`)
        } else if (tag === 'path') {
          if (style.fill !== tokenInk && style.fill !== black)
            found.push(`square path fill ${style.fill}, wanted ${tokenInk} (the token ink) or ${black}`)
        } else found.push(`${tag} inside the square`)
        if (tag === 'rect' || tag === 'path') {
          if (style.fillOpacity !== '1') found.push(`square ${tag} fill-opacity ${style.fillOpacity}`)
        }
        if (style.stroke !== 'none') found.push(`square ${tag} stroke ${style.stroke}`)
        continue
      }
      const drawn = ['img', 'svg', 'canvas', 'video'].includes(tag)
      if (drawn && !inSquare) found.push(`${tag} is a picture`)
      if (drawn && tag !== 'svg') continue
      if (tag !== 'svg' && style.color !== black) found.push(`${tag} colour ${style.color}`)
      if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== white) {
        found.push(`${tag} background ${style.backgroundColor}`)
      }
    }
    return found
  })
}

/** Proves `printMediaProblems` bites on the square: for each change the rows do not allow (a lighter dark, a translucent
 *  fill, `fill-opacity`, `opacity` on the path or on the svg) the check must name a problem, and the page is put back so
 *  the check is clean again. The changes are made through the style object, which the page's policy allows. */
export async function expectSquareCheckBites(page: Page): Promise<void> {
  const changes: [string, string, string][] = [
    ['path', 'fill', '#243b6b'],
    ['path', 'fill', 'rgba(27, 36, 51, 0.3)'],
    ['path', 'fill-opacity', '0.3'],
    ['path', 'opacity', '0.3'],
    ['svg', 'opacity', '0.3'],
  ]
  for (const [tag, property, value] of changes) {
    const target = page.locator(`[data-sheet-section] [data-qr-square]${tag === 'path' ? ' path' : ''}`).first()
    await target.evaluate((element, [css, to]) => element.style.setProperty(css ?? '', to ?? ''), [property, value])
    try {
      expect(await printMediaProblems(page), `${tag} ${property} ${value}`).not.toEqual([])
    } finally {
      await target.evaluate((element, css) => element.style.removeProperty(css ?? ''), property)
    }
  }
  expect(await printMediaProblems(page)).toEqual([])
}

/** From the money picture: the help record, then the card record, ending on the picture. */
export async function addTwoRecords(page: Page): Promise<void> {
  await press(page, 'Record what happened')
  await expect(page.getByRole('heading', { level: 1, name: 'Record what happened' })).toBeFocused()
  await saveRecord(page, HELP_RECORD, 1)
  await saveRecord(page, CARD_RECORD, 2)
  await expect(page.getByText('Record 1: California, Online', { exact: true })).toBeVisible()
  await expect(page.getByText('Record 2: Card balance return', { exact: true })).toBeVisible()
  await press(page, 'Back to my money picture')
  await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
}

/** Ticks or unticks one box of the group `What prints on my sheet`. */
export async function tickBox(page: Page, label: string, on: boolean): Promise<void> {
  const box = page
    .getByRole('group', { name: 'What prints on my sheet' })
    .getByRole('checkbox', { name: label, exact: true })
  if (on) await box.check()
  else await box.uncheck()
}

/** The labels of the boxes of the group `What prints on my sheet`, in page order. */
export const boxLabels = (page: Page): Promise<string[]> =>
  page
    .getByRole('group', { name: 'What prints on my sheet' })
    .getByRole('checkbox')
    .evaluateAll((all) =>
      all.map((box) => (box instanceof HTMLInputElement ? (box.labels?.[0]?.textContent ?? '').trim() : '')),
    )

/** A picture of the sheet under print media at Letter width (816 by 1056 px), from the top: one continuous screen render of the
 *  print layout. It is neither a screen at the width the test runs at nor a page of the PDF (the footer is fixed on the
 *  screen, and the PDF breaks pages by itself). Saved under artifacts/money-journey/. */
export async function shotOfPrintMedia(page: Page, file: string): Promise<void> {
  // WebKit's screenshot injects an inline stylesheet, which the page's own policy refuses and the privacy guard reports.
  if (page.context().browser()?.browserType().name() !== 'chromium') return
  const size = page.viewportSize()
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  try {
    await page.evaluate(() => window.scrollTo(0, 0))
    mkdirSync('artifacts/money-journey', { recursive: true })
    await page.screenshot({ path: `artifacts/money-journey/${file}` })
  } finally {
    await page.emulateMedia({ media: null })
    if (size !== null) await page.setViewportSize(size)
  }
}

/** The words of the td and th cells inside [data-sheet-section] that a line break splits inside a word. A hyphen, slash
 *  or middle dot is a valid browser wrap point (matching audit-defects.spec.ts), so each word piece is read between them. */
export async function brokenWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const broken: string[] = []
    for (const cell of document.querySelectorAll('[data-sheet-section] td, [data-sheet-section] th')) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = node.textContent ?? ''
        for (const match of text.matchAll(/[^\s\-–—/·]+/g)) {
          const start = match.index
          const range = document.createRange()
          range.setStart(node, start)
          range.setEnd(node, start + match[0].length)
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
          if (tops.size > 1) broken.push(match[0])
        }
      }
    }
    return broken
  })
}
