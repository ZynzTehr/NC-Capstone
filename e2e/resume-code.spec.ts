// e2e/resume-code.spec.ts
// Browser suite resume-code (ticket 60, stages B to D): the code card on the money picture, "Use my code" in Continue my work,
// the words and the square on the week sheet, "Scan a code" with a camera the test supplies, and the privacy rows, under the
// privacy guard and the accessibility fixture, with the clock fixed at 2026-12-01 noon and window.print stubbed. The words of Dana's and Renee's codes are the golden literals of
// src/packages/domain/resume-code.test.ts (the 18-word form of 2026-12-07: lines of six, the last line short).
import { name } from '../app.config.ts'
import { compactOf } from '../src/packages/domain/resume-code.ts'
import { RESUME_WORDS } from '../src/packages/domain/resume-words.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { FAST_DEVICE, stubDevice } from './support/motion.ts'
import { openEnter } from './support/open-enter.ts'
import { closeAbout, openAbout } from './support/about-dialog.ts'
import { costBox, press, typeBalances, typeDana } from './support/typed-dana.ts'

test.use({ viewport: { width: 1280, height: 800 } })

const DANA =
  'basalt balloon oregano lodge bloom kale aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
const JOHN =
  'bedroll moss oregano lodge bloom wildcat aviary juniper brush croquet banana goat briskly swallow drawer axle agate kernel bagel monocle kiln cookie arctic saddle local doorway sieve banana abalone elixir'
const RENEE = 'barbell bucket oregano lovebird jonquil mesa castle dugout cobalt moth abalone jonquil'
/** Dana's values with no fictional mark: a person's own numbers that equal Dana's. */
const OWN =
  'basalt acacia oregano lodge bloom bundle aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
/** Dana's code with its version bits set to 0 and every check word made right again. */
const EARLIER =
  'alder balloon oregano lodge bloom dingo aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
/** Dana's count on Day 7 with no cost marked paid, so the costs from before Day 7 are asked about. */
const DAY7_UNPAID =
  'beeswax balloon oriole hallway airy leek gust chowder secure anew pickle canvas drawer omelet marsh filbert aroma carrot bottle drawer lookout silk dogwood lintel valid sheep build kiln closet boot abalone gypsum'

const MINUS = '−'
const ORIGIN = 'http://127.0.0.1:4173/'

const linesOf = (text: string): string[] => {
  const each = text.split(' ')
  const lines: string[] = []
  for (let at = 0; at < each.length; at += 6) lines.push(each.slice(at, at + 6).join(' '))
  return lines
}
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const card = (page: Page) => page.locator('[data-code-card]')
const cardWords = (page: Page) => page.locator('[data-code-words]')
const wordBox = (page: Page) => page.getByLabel('Line 1, word 1', { exact: true })
const gridInputs = (page: Page) => page.locator('[data-code-grid] input')
const gridWords = async (page: Page): Promise<string> =>
  (
    await gridInputs(page).evaluateAll((all) =>
      all.map((el) => (el instanceof HTMLInputElement ? el.value.trim() : '')),
    )
  )
    .filter((word) => word !== '')
    .join(' ')
const figures = (page: Page) => page.locator('dl')

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.print = () => undefined
  })
}

async function openStart(page: Page, clock = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(clock))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadExample(page: Page, who: 'Dana' | 'John' | 'Renee' = 'John'): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, `Load ${who}'s example`)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function openContinue(page: Page): Promise<void> {
  await press(page, 'Continue my work')
  await expect(heading(page, 'Continue my work')).toBeFocused()
}

/** The text of every line of the card, as the person reads it: the line's label, then its words. */
const cardLines = (page: Page) => cardWords(page).locator('li')

async function words(page: Page): Promise<string[]> {
  return cardLines(page).evaluateAll((all) =>
    all.map((el) =>
      [...el.querySelectorAll('span')]
        .slice(1)
        .map((span) => span.textContent.trim())
        .join(' '),
    ),
  )
}

// ---------------------------------------------------------------- the card

test('RS1 RS2 RS7 RS11: Dana on the money picture has the card, with her words line for line, marked as an example', async ({
  page,
  a11y,
}) => {
  await loadExample(page)
  const inCard = card(page)
  await expect(inCard.getByRole('heading', { level: 2, name: 'Keep my place' })).toBeVisible()
  await expect(
    inCard.getByText(
      'These words hold the numbers I entered, so I can continue on another day. This site keeps nothing.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await expect(inCard.getByText('30 words in 5 lines', { exact: true })).toBeVisible()
  await expect(cardWords(page)).toHaveAttribute('aria-label', 'My words')
  await expect(cardLines(page)).toHaveCount(5)
  expect(await words(page)).toEqual(linesOf(JOHN))
  for (let line = 1; line <= 5; line += 1) await expect(cardLines(page).nth(line - 1)).toContainText(`Line ${line}`)
  await expect(
    inCard.getByText(
      'To copy the words, tap or click them to select them all, then use copy on my device. Or write them down.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    inCard.getByText(
      'Anyone who sees these words or this square can read the numbers in them. They are not a password.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    inCard.getByText('If I change a number, the words change too. I copy or print them again.', { exact: true }),
  ).toBeVisible()
  await expect(
    inCard.getByText("Fictional example: these words hold an example's numbers.", { exact: true }),
  ).toBeVisible()
  await expect(inCard.getByRole('button', { name: 'Put them on my week sheet', exact: true })).toBeVisible()
  await a11y.check('picture/fictional')
})

test("RS2 RS7: Renee's card, and a person's own numbers carry no example note", async ({ page, a11y }) => {
  await loadExample(page, 'Renee')
  expect(await words(page)).toEqual(linesOf(RENEE))
  await expect(card(page).getByText('12 words in 2 lines', { exact: true })).toBeVisible()
  await expect(card(page).getByText("Fictional example: these words hold an example's numbers.")).toBeVisible()
  a11y.notApplicable('the card is checked on the example picture')
})

test('RS3 RS7: a changed cost changes the words, and own numbers show no example note', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeDana(page, counter)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(card(page).getByRole('heading', { level: 2, name: 'Keep my place' })).toBeVisible()
  await expect(card(page).getByText('Fictional example', { exact: false })).toHaveCount(0)
  const first = await words(page)
  expect(first.length).toBeGreaterThanOrEqual(2)
  await a11y.check('picture/filled')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  // A cost is edited: the Bus costs $5 a day, not $4.
  await press(page, 'Change Bus')
  await costBox(page)
    .getByRole('group', { name: /^Amount/ })
    .getByLabel('Amount in dollars')
    .fill('5')
  await press(page, 'Close this cost')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const second = await words(page)
  expect(second).not.toEqual(first)
})

test('RS4 RS5: no card on Start, Enter, Update, About or the sheet screen, and none with no plan', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await expect(card(page)).toHaveCount(0)
  await press(page, 'Work on my money')
  await expect(page.getByRole('button', { name: 'Skip the questions and enter my money', exact: true })).toBeVisible()
  await expect(card(page)).toHaveCount(0)
  await openAbout(page)
  await expect(card(page)).toHaveCount(0)
  // About names the libraries behind the square (R60), under a level 3 heading that reuses the card's name.
  await expect(
    page.getByText(
      'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await closeAbout(page)
  await press(page, 'Skip the questions and enter my money')
  await expect(card(page)).toHaveCount(0)
  await typeDana(page, entryCounter())
  await expect(card(page)).toHaveCount(0)
  await press(page, 'Review my money picture')
  await expect(card(page)).toBeVisible()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(card(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to my money picture', exact: true }).click()
  await press(page, 'Update from today')
  await expect(card(page)).toHaveCount(0)
  a11y.notApplicable('the card is checked on the example picture')
})

test('RS6: numbers that cannot be coded say so in the place of the words, and the picture stands', async ({
  page,
  a11y,
}) => {
  // The plan starts on the day of the count. A date before 2026-01-01 cannot be coded.
  await openStart(page, '2025-12-31T12:00:00')
  await openEnter(page)
  await typeBalances(page, entryCounter(), '50', '20')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const inCard = card(page)
  await expect(inCard.getByRole('heading', { level: 2, name: 'Keep my place' })).toBeVisible()
  await expect(
    inCard.getByText('These numbers do not fit in a code. My week sheet still prints them.', { exact: true }),
  ).toBeVisible()
  await expect(cardWords(page)).toHaveCount(0)
  // No words, so no sentence about "these words" either.
  await expect(inCard.getByText('These words hold the numbers I entered', { exact: false })).toHaveCount(0)
  await expect(inCard.getByText('Anyone who sees these words', { exact: false })).toHaveCount(0)
  await expect(inCard.getByText('If I change a number, the words change too.', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'Next step' })).toBeVisible()
  await a11y.check('picture/partial')
})

test('RS8: one tap on the words selects every word, and the clipboard is never touched', async ({ page, a11y }) => {
  await page.addInitScript(() => {
    Reflect.set(window, 'clipboardReads', 0)
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      get() {
        Reflect.set(window, 'clipboardReads', Number(Reflect.get(window, 'clipboardReads')) + 1)
        return undefined
      },
    })
  })
  await loadExample(page)
  await cardWords(page).scrollIntoViewIfNeeded()
  await cardWords(page).locator('li').first().click()
  const selected = await page.evaluate(() => document.getSelection()?.toString() ?? '')
  const picked = selected.split(/[^A-Za-z]+/).filter((word) => word !== '' && word !== 'Line')
  expect(picked).toEqual(JOHN.split(' '))
  expect(await page.evaluate(() => Number(Reflect.get(window, 'clipboardReads')))).toBe(0)
  a11y.notApplicable('the card is checked on the example picture')
})

test('RS9: Put them on my week sheet opens the sheet with the code ticked and on the paper', async ({ page, a11y }) => {
  await loadExample(page)
  await press(page, 'Put them on my week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  const box = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
  await expect(box).toBeChecked()
  await expect(
    page.getByText('My words and a square, made from the same values as the return values.', { exact: false }),
  ).toBeVisible()
  const section = page.locator('section[aria-labelledby="sheet-resumeCode"]')
  await expect(section.getByRole('heading', { level: 2, name: 'My code to continue later' })).toBeVisible()
  await expect(section).toContainText('30 words in 5 lines')
  const text = (await section.locator('[data-sheet-code] li').allInnerTexts()).map((line) =>
    line
      .replace(/^\d+\s+/, '')
      .trim()
      .split(/\s+/)
      .join(' '),
  )
  expect(text).toEqual(linesOf(JOHN))
  await box.uncheck()
  await expect(section).toHaveCount(0)
  await a11y.check('week-sheet/fictional')
})

test('RZ5: the copy-by-hand view holds the heading, the lines as Line n: words, and the three notes', async ({
  page,
  a11y,
}) => {
  await loadExample(page)
  await press(page, 'Put them on my week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await press(page, 'Copy by hand instead')
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  const text = (await page.locator('main pre').textContent()) ?? ''
  const rows = text.split('\n')
  const at = rows.indexOf('My code to continue later')
  expect(at).toBeGreaterThan(0)
  expect(rows.slice(at, at + 7)).toEqual([
    'My code to continue later',
    '30 words in 5 lines',
    ...linesOf(JOHN).map((line, index) => `Line ${index + 1}: ${line}`),
  ])
  // Copy by hand draws no square, so its notes are R16 and R18, which speak of the words only; the printed sheet keeps R16d, R18d.
  expect(rows[at + 7]).toBe(
    'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.',
  )
  expect(rows[at + 9]).toBe('Keep this sheet private. Anyone who sees these words can read the numbers in them.')
  expect(rows.slice(at).join('\n')).not.toMatch(/square|camera|scan/i)
  // The square has no place in plain text: neither its text nor its caption is there.
  expect(text).not.toContain(compactOf(DANA.split(' ')))
  expect(text).not.toContain('The same code as a square')
  await a11y.check('copy/fictional')
})

/** For each line of a block of words: the words in each row, the number of labels, and the words that split across rows. */
async function shapeOf(
  page: Page,
  block: string,
): Promise<{ rows: number[]; labels: number; split: number; widest: number; narrowest: number }[]> {
  return page.locator(block).evaluate((list) =>
    [...list.querySelectorAll(':scope > li')].map((line) => {
      const spans = [...line.querySelectorAll(':scope > span')]
      const wordsOnly = spans.slice(1)
      const tops = new Map<number, number>()
      let split = 0
      let widest = 0
      let narrowest = Infinity
      for (const word of wordsOnly) {
        const box = word.getBoundingClientRect()
        tops.set(Math.round(box.top), (tops.get(Math.round(box.top)) ?? 0) + 1)
        const range = document.createRange()
        range.selectNodeContents(word)
        if (range.getClientRects().length > 1) split += 1
        widest = Math.max(widest, Math.max(...[...range.getClientRects()].map((rect) => rect.width)))
        narrowest = Math.min(narrowest, box.width)
      }
      return {
        rows: [...tops.entries()].toSorted((a, b) => a[0] - b[0]).map(([, count]) => count),
        labels: spans.length - wordsOnly.length,
        split,
        widest,
        narrowest,
      }
    }),
  )
}

/** The serifs the --serif stack names and the faces it can fall to, each tried as the only face. */
const SERIFS = [
  "'Iowan Old Style'",
  "'Palatino Linotype'",
  'Palatino',
  "'Book Antiqua'",
  'Georgia',
  "'Times New Roman'",
  'serif',
]
const useSerif = async (page: Page, face: string): Promise<void> => {
  await page.evaluate((found) => document.documentElement.style.setProperty('--serif', found), face)
}
/** Puts the six widest words of the whole list, as the face now in use sets them, into every line of a block, so a row proves
 *  that no word of any code splits and not only the words of Dana's. The page is only measured and not read afterwards. */
async function fillWidest(page: Page, block: string): Promise<string[]> {
  return page.locator(block).evaluate(
    (list, listed) => {
      const lines = [...list.querySelectorAll(':scope > li')]
      const sample = lines[0]?.querySelectorAll(':scope > span')[1]
      if (sample === undefined) return []
      const style = getComputedStyle(sample)
      const context = document.createElement('canvas').getContext('2d')
      if (context === null) return []
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const widest = listed
        .map((word) => ({ word, width: context.measureText(word).width }))
        .toSorted((a, b) => b.width - a.width)
        .slice(0, 6)
        .map((entry) => entry.word)
      for (const line of lines) {
        ;[...line.querySelectorAll(':scope > span')].slice(1).forEach((span, at) => {
          span.textContent = widest[at] ?? ''
        })
      }
      return widest
    },
    [...RESUME_WORDS],
  )
}

test.describe('the shape of a line of six words', () => {
  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } })
    test('RL1: below 40em a line is three rows of two words with its label once, and no word splits in any serif', async ({
      page,
      a11y,
    }) => {
      await loadExample(page)
      for (const face of SERIFS) {
        await useSerif(page, face)
        expect(await fillWidest(page, '[data-code-words]'), face).toHaveLength(6)
        const lines = await shapeOf(page, '[data-code-words]')
        expect(lines, face).toHaveLength(5)
        for (const line of lines) {
          expect(line.rows, face).toEqual([2, 2, 2])
          expect(line.labels, face).toBe(1)
          expect(line.split, face).toBe(0)
          expect(line.widest, face).toBeLessThanOrEqual(line.narrowest)
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      a11y.notApplicable('the card is checked on the example picture')
    })

    test('RL2: the sheet on a phone has the same three rows of two, with its number once', async ({ page, a11y }) => {
      await loadExample(page)
      await press(page, 'Put them on my week sheet')
      await expect(heading(page, 'My week sheet')).toBeFocused()
      for (const face of SERIFS) {
        await useSerif(page, face)
        expect(await fillWidest(page, '[data-sheet-code]'), face).toHaveLength(6)
        for (const line of await shapeOf(page, '[data-sheet-code]')) {
          expect(line.rows, face).toEqual([2, 2, 2])
          expect(line.labels, face).toBe(1)
          expect(line.split, face).toBe(0)
        }
      }
      a11y.notApplicable('K1 checks the sheet screen')
    })
  })

  test.describe('on a wide screen', () => {
    test.use({ viewport: { width: 1280, height: 800 } })
    test('RL3: a line is one row of six words, and no word splits in any serif the stack can fall back to', async ({
      page,
      a11y,
    }) => {
      await loadExample(page)
      for (const face of SERIFS) {
        await useSerif(page, face)
        expect(await fillWidest(page, '[data-code-words]'), face).toHaveLength(6)
        for (const line of await shapeOf(page, '[data-code-words]')) {
          expect(line.rows, face).toEqual([6])
          expect(line.labels, face).toBe(1)
          expect(line.split, face).toBe(0)
          expect(line.widest, face).toBeLessThanOrEqual(line.narrowest)
        }
      }
      a11y.notApplicable('the card is checked on the example picture')
    })

    test('RL4: on paper a line of the sheet is one row of six words and none splits', async ({ page, a11y }) => {
      await loadExample(page)
      await press(page, 'Put them on my week sheet')
      await expect(heading(page, 'My week sheet')).toBeFocused()
      await page.emulateMedia({ media: 'print' })
      await page.setViewportSize({ width: 720, height: 960 })
      expect(await fillWidest(page, '[data-sheet-code]')).toHaveLength(6)
      const lines = await shapeOf(page, '[data-sheet-code]')
      expect(lines).toHaveLength(5)
      for (const line of lines) {
        expect(line.rows).toEqual([6])
        expect(line.split).toBe(0)
      }
      a11y.notApplicable('K1 checks the sheet screen')
    })
  })

  test.describe('in a narrow column on a wide screen', () => {
    test.use({ viewport: { width: 900, height: 800 } })
    test('RL5: where the block is too narrow for six words a line is two rows of three, and no word splits', async ({
      page,
      a11y,
    }) => {
      await loadExample(page)
      for (const face of SERIFS) {
        await useSerif(page, face)
        expect(await fillWidest(page, '[data-code-words]'), face).toHaveLength(6)
        for (const line of await shapeOf(page, '[data-code-words]')) {
          expect(line.rows, face).toEqual([3, 3])
          expect(line.split, face).toBe(0)
          expect(line.widest, face).toBeLessThanOrEqual(line.narrowest)
        }
      }
      a11y.notApplicable('the card is checked on the example picture')
    })
  })
})

test.describe('motion', () => {
  test('RS10: with reduced motion the words appear with no animation', async ({ page, a11y }) => {
    await loadExample(page)
    const names = await cardLines(page).evaluateAll((all) => all.map((el) => getComputedStyle(el).animationName))
    expect(names).toEqual(Array.from({ length: 5 }, () => 'none'))
    a11y.notApplicable('the card is checked on the example picture')
  })
})

test.describe('motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' })
  // Automatic is read from the device and from real frames, so a busy machine could lower it mid-row. The device is stood in for
  // (ticket 62, decision 15) and the level stays Full.
  test.beforeEach(async ({ page }) => {
    await stubDevice(page, FAST_DEVICE)
  })
  test('RS10: with motion allowed the lines settle in one after another', async ({ page, a11y }) => {
    await loadExample(page)
    const delays = await cardLines(page).evaluateAll((all) =>
      all.map((el) => ({ name: getComputedStyle(el).animationName, delay: getComputedStyle(el).animationDelay })),
    )
    expect(delays.every((entry) => entry.name !== 'none')).toBe(true)
    expect(new Set(delays.map((entry) => entry.delay)).size).toBeGreaterThan(1)
    a11y.notApplicable('the card is checked on the example picture')
  })
})

// ---------------------------------------------------------------- Continue

test('RN1 RN14 RN16: Dana’s words give the PRD figures, then the picture, then Continue is open again', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  await expect(page.getByRole('heading', { level: 2, name: 'Use my code' })).toBeVisible()
  await expect(wordBox(page)).toHaveValue('')
  await a11y.check('continue/empty')
  await wordBox(page).fill(linesOf(DANA).join('\n'))
  await expect(page.getByText('18 words so far', { exact: true })).toBeVisible()
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await expect(page.getByText('My code was read.', { exact: true })).toBeVisible()
  await expect(
    page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
  ).toBeVisible()
  // The note is read straight after the heading that has focus, before the figures.
  await expect(page.locator('#continue-result + p')).toHaveText(
    "Fictional example: these figures come from an example's code.",
  )
  await expect(
    page.getByText(
      'Compare these figures with the Check line on my sheet. If they differ, this code may be from a different day than my sheet.',
      { exact: true },
    ),
  ).toBeVisible()
  const rows = figures(page).locator('> div')
  await expect(rows.nth(0)).toContainText('Usable total')
  await expect(rows.nth(0)).toContainText('$178')
  await expect(rows.nth(1)).toContainText('End of plan, Day 14, Mon Dec 14')
  await expect(rows.nth(1)).toContainText(`${MINUS}$37 short`)
  await expect(rows.nth(2)).toContainText('First short day')
  await expect(rows.nth(2)).toContainText(`Day 11, Fri Dec 11, ${MINUS}$7 short`)
  await a11y.check('continue/filled')
  // RN16: Use a different code closes the result, puts focus in the first box and leaves the words.
  await press(page, 'Use a different code')
  await expect(wordBox(page)).toBeFocused()
  expect(await gridWords(page)).toBe(DANA)
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  // RN14: the picture shows the rebuilt figures; Continue is not blocked and starts with an empty grid.
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText('$178').first()).toBeVisible()
  await press(page, 'Back to start')
  await openContinue(page)
  expect(await gridWords(page)).toBe('')
  await expect(gridInputs(page)).toHaveCount(6)
  await expect(page.getByLabel('Line 1: Plan start, Day 1', { exact: true })).toBeVisible()
  await expect(page.getByText('Continuing from paper or a code replaces', { exact: false })).toHaveCount(0)
})

test('RN2: Renee’s words give the PRD row', async ({ page, a11y }) => {
  await openStart(page)
  await openContinue(page)
  await wordBox(page).fill(RENEE)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  const rows = figures(page).locator('> div')
  await expect(rows.nth(0)).toContainText('$150')
  await expect(rows.nth(1)).toContainText(`${MINUS}$30 short`)
  await expect(rows.nth(2)).toContainText(`Day 12, Sat Dec 12, ${MINUS}$10 short`)
  a11y.notApplicable('the result is checked on Dana’s code')
})

test('RN10: after a rebuild from a code, Clear my work leaves no word of it in the box or on the page', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  await wordBox(page).fill(DANA)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openContinue(page)
  expect(await gridWords(page)).toBe('')
  const body = await page.locator('body').innerText()
  // Every word that is only in Dana's code: none is anywhere on the page.
  for (const word of new Set(['basalt', 'balloon', 'oregano', 'lodge', 'towpath', 'marigold', 'juniper', 'aviary']))
    expect(body).not.toContain(word)
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
  a11y.notApplicable('Continue with the part is checked on the empty state')
})

test('RP12 RN3: a whole pasted page is marked once, gives no buttons for the words, and stays quick', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  const pasted = Array.from({ length: 40 }, (_, at) => `Line ${at}: plumek${at}q zzzzzz${at}`).join('\n')
  await wordBox(page).fill(`${DANA}\n${pasted}`)
  await press(page, 'Read my code')
  await expect(page.getByText(/^\d+ words are not code words\./)).toBeFocused()
  await expect(page.getByText('Did you mean', { exact: true })).toHaveCount(0)
  await expect(page.getByText('No code word is close to it.')).toHaveCount(0)
  await expect(page.getByText('not a code word', { exact: true }).first()).toBeVisible()
  await a11y.check('continue/error')
})

test('RN3: a typo is pointed at, the box keeps its words, and a suggestion fixes it', async ({ page, a11y }) => {
  await openStart(page)
  await openContinue(page)
  const lines = linesOf(DANA)
  lines[1] = 'aviary juniper brusk croquet banana curious'
  await wordBox(page).fill(lines.join('\n'))
  await press(page, 'Read my code')
  const message = page.getByText('Line 2, word 3 is not one of the code words. Check that word on my sheet.', {
    exact: true,
  })
  await expect(message).toBeFocused()
  expect(await gridWords(page)).toBe(lines.join(' '))
  await expect(page.getByText('not a code word', { exact: true })).toBeVisible()
  await expect(page.getByText('Did you mean', { exact: true })).toBeVisible()
  const chips = page.locator('[data-chip-state]')
  await expect(chips).toHaveCount(3)
  await expect(chips.nth(1)).toHaveAttribute('data-chip-state', 'open')
  await expect(chips.nth(0)).toContainText('Line 1 matches')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
  await a11y.check('continue/error')
  await page.getByRole('button', { name: 'Use brush for line 2, word 3', exact: true }).click()
  await expect(page.getByLabel('Line 2, word 3', { exact: true })).toBeFocused()
  expect(await gridWords(page)).toBe(DANA)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
})

test('word grid: starts with 6 boxes, Space advances, Backspace steps back, Add another line adds a row, and Line 1 auto-expands', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  await expect(gridInputs(page)).toHaveCount(6)
  // Add another line adds Line 2 (6 more boxes) and focuses Line 2, word 1.
  await press(page, 'Add another line')
  await expect(gridInputs(page)).toHaveCount(12)
  await expect(page.getByLabel('Line 2, word 1', { exact: true })).toBeFocused()
  // Backspace on an empty box steps back to the previous box.
  await page.keyboard.press('Backspace')
  await expect(page.getByLabel('Line 1, word 6', { exact: true })).toBeFocused()
  // Typing Dana's Line 1 one word per box with Space advances box to box and auto-opens Line 3 once Line 1 matches.
  await wordBox(page).focus()
  for (const word of DANA.split(' ').slice(0, 6)) {
    await page.keyboard.type(`${word} `)
  }
  await expect(gridInputs(page)).toHaveCount(18)
  await expect(page.getByLabel('Line 2, word 1', { exact: true })).toBeFocused()
  await expect(page.locator('[data-chip-state]').first()).toContainText('Line 1 matches')
  // Clear the words resets to one empty 6-box line and returns focus to Line 1, word 1.
  await press(page, 'Clear the words')
  await expect(gridInputs(page)).toHaveCount(6)
  await expect(wordBox(page)).toBeFocused()
  expect(await gridWords(page)).toBe('')
  a11y.notApplicable('Continue empty and error states are checked by RN1 and RN3')
})

test('RN4 RN5 RN6: a wrong word in line 2, the last line left off, and an earlier version', async ({ page, a11y }) => {
  await openStart(page)
  await openContinue(page)
  const lines = linesOf(DANA)
  const wrong = [...lines]
  wrong[1] = 'croquet shiny frame tonic dustpan fern'
  await wordBox(page).fill(wrong.join('\n'))
  await press(page, 'Read my code')
  await expect(
    page.getByText('Line 2 does not match. Read line 2 again, one word at a time. The other lines match.', {
      exact: true,
    }),
  ).toBeFocused()
  const chips = page.locator('[data-chip-state]')
  await expect(chips.nth(1)).toHaveAttribute('data-chip-state', 'check')
  await expect(chips.nth(1)).toContainText('Line 2: check it')
  for (const at of [0, 2]) {
    await expect(chips.nth(at)).toHaveAttribute('data-chip-state', 'matches')
    await expect(chips.nth(at)).toContainText(`Line ${at + 1} matches`)
  }
  await wordBox(page).fill(lines.slice(0, 2).join('\n'))
  await press(page, 'Read my code')
  await expect(
    page.getByText('My code has 3 lines and I have 2. Check my sheet from line 3 on: a line may be missing there.', {
      exact: true,
    }),
  ).toBeFocused()
  await wordBox(page).fill(EARLIER)
  await press(page, 'Read my code')
  await expect(
    page.getByText(
      'This code was made by an earlier version of this site and cannot be read here. My printed sheet still has my numbers: I can type its values instead.',
      { exact: true },
    ),
  ).toBeFocused()
  // The typed-values form below it is unchanged.
  await expect(page.getByLabel('Line 1: Plan start, Day 1', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rebuild my figures', exact: true })).toBeVisible()
  a11y.notApplicable('the error state is checked on the typo')
})

test('RN7: with work in memory Continue says so, with no code part and no boxes', async ({ page, a11y }) => {
  await loadExample(page)
  await press(page, 'Back to start')
  await page.getByRole('button', { name: 'Continue my work', exact: true }).click()
  await expect(
    page.getByText(
      'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Use my code' })).toHaveCount(0)
  await expect(page.getByLabel('Line 1: Plan start, Day 1', { exact: true })).toHaveCount(0)
  a11y.notApplicable('the blocked state is checked by the paper return suite')
})

test('RN8: a code made on Day 7 with costs unpaid asks the same questions and shows no request note', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  await wordBox(page).fill(DAY7_UNPAID)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toBeVisible()
  await expect(page.getByText('Contact, $15, due Day 1, Tue Dec 1', { exact: false })).toBeVisible()
  await expect(page.getByText('Family contribution, $23, due Day 5, Sat Dec 5', { exact: false })).toBeVisible()
  await expect(page.getByText('If my sheet has a line that starts', { exact: false })).toHaveCount(0)
  await a11y.check('continue/partial')
})

test('RN11 RN15: the box turns off autofill, and only an example code carries the example note', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  const box = wordBox(page)
  await expect(box).toHaveAttribute('autocomplete', 'off')
  await expect(box).toHaveAttribute('autocapitalize', 'off')
  await expect(box).toHaveAttribute('autocorrect', 'off')
  await expect(box).toHaveAttribute('spellcheck', 'false')
  await box.fill(OWN)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await expect(page.getByText("Fictional example: these figures come from an example's code.")).toHaveCount(0)
  a11y.notApplicable('the result is checked on Dana’s code')
})

// ---------------------------------------------------------------- privacy

test('RB1 to RB4: the code never reaches an address, a title, the history state, storage, a request or the console, and a reload clears it', async ({
  page,
  guard,
  a11y,
}) => {
  // The code words cannot be a seed of the guard (a seed starts with SEED-, row S1 of scripts/seed-hygiene.test.ts), so this
  // test looks for them itself: every word of the code that is five letters or more, in every place a word could be written.
  const needles = [...new Set(DANA.split(' ').filter((entry) => entry.length >= 5))]
  const seen: string[] = []
  const requests: { method: string; url: string; body: string | null }[] = []
  const logged: string[] = []
  page.on('dialog', (dialog) => void dialog.accept())
  page.on('request', (request) =>
    requests.push({ method: request.method(), url: request.url(), body: request.postData() }),
  )
  page.on('console', (message) => logged.push(message.text()))
  const marker = async (): Promise<void> => {
    expect(page.url()).toBe(ORIGIN)
    const state = await page.evaluate(() => history.state as unknown)
    expect(state).toEqual({
      app: true,
      screen: expect.stringMatching(/^[a-z-]+$/),
      load: expect.stringMatching(/^[0-9a-f]{16}$/),
    })
    const title = await page.title()
    expect(title.endsWith(` - ${name}`) || title === name).toBe(true)
    const held = await page.evaluate(() => ({
      local: Object.entries(localStorage),
      session: Object.entries(sessionStorage),
      cookie: document.cookie,
      windowName: window.name,
    }))
    expect(held).toEqual({ local: [], session: [], cookie: '', windowName: '' })
    seen.push(page.url(), JSON.stringify(state), title, JSON.stringify(held))
  }
  await guard.step('open the example and the card', async () => {
    await loadExample(page)
    await expect(card(page)).toBeVisible()
    await marker()
  })
  await guard.step('open the week sheet', async () => {
    await press(page, 'Put them on my week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await marker()
  })
  await guard.step('go to Continue my work in a fresh load, paste and rebuild', async () => {
    await page.reload()
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await marker()
    await openContinue(page)
    await wordBox(page).fill(DANA)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await marker()
  })
  await guard.step('leave', async () => {
    await press(page, 'Show my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await marker()
  })
  // RB3: every request is a same-origin GET with no query string and no body.
  for (const request of requests) {
    expect(request.method, request.url).toBe('GET')
    const address = new URL(request.url)
    expect(address.origin, request.url).toBe(new URL(ORIGIN).origin)
    expect(address.search, request.url).toBe('')
    expect(request.body, request.url).toBeNull()
    seen.push(decodeURIComponent(request.url))
  }
  // RB2: not one word of the code is in any of those places, and nothing was written to the console.
  expect(logged).toEqual([])
  const everything = seen.join('\n').toLowerCase()
  expect(needles.filter((word) => everything.includes(word))).toEqual([])
  // RB4: a reload loses the words and the work; Start shows.
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Keep my place' })).toHaveCount(0)
  expect(await page.evaluate(() => document.body.innerText)).not.toContain('basalt balloon')
  a11y.notApplicable('the accessibility suite checks these states')
})

// ================================================================ stage D: the square and Scan a code

const COMPACT_DANA = compactOf(DANA.split(' '))
const SQUARE_NAME = 'A square code that holds the same numbers as the words'
const SQUARE_CAPTION = 'The same code as a square'
const CARD_CAPTION = 'The same code as a square. Continue my work can read it with a camera.'
const NOT_A_CODE = 'ZZ-TEXT-OF-ANOTHER-SQUARE-9X'

type Square = { size: number; path: string }

const squares = (page: Page, scope: string) => page.locator(`${scope} svg[data-qr-square]`)

/** The drawing of a square as the page shows it: the size in modules and the one path of its dark modules. */
async function readSquare(page: Page, scope: string): Promise<Square> {
  return squares(page, scope)
    .first()
    .evaluate((svg) => ({
      size: Number((svg.getAttribute('viewBox') ?? '').split(' ')[2]),
      path: svg.querySelector('path')?.getAttribute('d') ?? '',
    }))
}

/** Puts a camera of the test's own in the place of the device: a canvas that draws the square, and is the stream. It counts
 *  the asks and writes the state of every track to data attributes of the page, so a row reads them without a global. */
async function installCamera(
  page: Page,
  options: { square: Square | null; refuse: string | null; hold?: boolean },
): Promise<void> {
  await page.evaluate(({ square, refuse, hold }) => {
    const root = document.documentElement
    root.dataset['cameraAsks'] = '0'
    root.dataset['cameraTracks'] = ''
    root.dataset['cameraShow'] = hold === true ? 'no' : 'yes'
    const tracks: MediaStreamTrack[] = []
    const publish = (): void => {
      root.dataset['cameraTracks'] = tracks.map((track) => track.readyState).join(',')
    }
    // On the prototype, not on the instance: WebKit may hand the page a new wrapper of the media devices object, which has lost a property
    // set on the old one.
    MediaDevices.prototype.getUserMedia = (): Promise<MediaStream> => {
      root.dataset['cameraAsks'] = String(Number(root.dataset['cameraAsks']) + 1)
      if (refuse !== null) return Promise.reject(new DOMException('refused for the test', refuse))
      const scale = 8
      const canvas = document.createElement('canvas')
      canvas.width = (square?.size ?? 40) * scale
      canvas.height = (square?.size ?? 40) * scale
      const context = canvas.getContext('2d')
      let frame = 0
      const draw = (): void => {
        if (context === null) return
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#000000'
        if (root.dataset['cameraShow'] !== 'no') {
          for (const run of (square?.path ?? '').matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
            context.fillRect(Number(run[1]) * scale, Number(run[2]) * scale, Number(run[3]) * scale, scale)
          }
        }
        // A small dot that moves across the empty margin in the corner, so that every frame differs from the last: a browser that
        // sends no frame for a picture that has not changed (WebKit) still has a picture to play. The margin is white by design.
        frame += 1
        context.fillRect(2 + (frame % 20), 2, 3, 3)
      }
      draw()
      const timer = setInterval(draw, 60)
      const stream = canvas.captureStream(15)
      for (const track of stream.getTracks()) {
        tracks.push(track)
        const stop = track.stop.bind(track)
        track.stop = () => {
          clearInterval(timer)
          stop()
          publish()
        }
      }
      publish()
      return Promise.resolve(stream)
    }
  }, options)
}

/** The browser's own reader: absent, present with qr_code, or present without it. The text it finds is read from the page each
 *  time, so a row can change it while the camera looks; a text of 'throw' makes a frame fail. */
async function installDetector(page: Page, kind: 'none' | 'qr' | 'noqr', found = ''): Promise<void> {
  await page.evaluate(
    ({ kind: which, found: finds }) => {
      document.documentElement.dataset['detectText'] = finds
      if (which === 'none') {
        Reflect.deleteProperty(window, 'BarcodeDetector')
        return
      }
      const formats = which === 'qr' ? ['qr_code', 'aztec'] : ['ean_13']
      Reflect.set(
        window,
        'BarcodeDetector',
        class {
          static getSupportedFormats(): Promise<string[]> {
            return Promise.resolve(formats)
          }
          detect(): Promise<{ rawValue: string }[]> {
            const current = document.documentElement.dataset['detectText'] ?? ''
            if (current === 'throw') return Promise.reject(new Error('a frame that cannot be read'))
            return Promise.resolve(current === '' ? [] : [{ rawValue: current }])
          }
        },
      )
    },
    { kind, found },
  )
}

const cameraAsks = async (page: Page): Promise<number> =>
  Number(await page.locator('html').getAttribute('data-camera-asks'))
const trackStates = async (page: Page): Promise<string> =>
  (await page.locator('html').getAttribute('data-camera-tracks')) ?? ''

async function clearWork(page: Page): Promise<void> {
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
}

/** Dana's example, its square read off the card, the work cleared, and Continue open with a camera of the test's own. */
async function openScanning(
  page: Page,
  options: { refuse?: string; blank?: boolean; hold?: boolean; detector?: 'none' | 'qr' | 'noqr'; text?: string } = {},
): Promise<Square> {
  await loadExample(page)
  const square = await readSquare(page, '[data-code-card]')
  await clearWork(page)
  await openContinue(page)
  await installCamera(page, {
    square: options.blank === true ? null : square,
    refuse: options.refuse ?? null,
    hold: options.hold === true,
  })
  await installDetector(page, options.detector ?? 'none', options.text)
  return square
}

const scanButton = (page: Page) => page.getByRole('button', { name: 'Scan a code', exact: true })
const stopButton = (page: Page) => page.getByRole('button', { name: 'Stop the camera', exact: true })
const video = (page: Page) => page.locator('video[aria-label="Camera view for reading a code"]')
const status = (page: Page) => page.locator('[data-scan-panel] [data-scan-status]')

const CAMERA_NOTE =
  'The camera is only used to read the square. This page does not record or send what it sees. My browser will ask me first.'
const RESULT = (page: Page) => page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })

test.describe('the square', () => {
  test('RQ3 RS1: on the card the square follows the words, is an svg that is a named picture, and is never an image or a data address', async ({
    page,
    a11y,
  }) => {
    await loadExample(page)
    const inCard = card(page)
    const drawing = squares(page, '[data-code-card]')
    await expect(drawing).toHaveCount(1)
    await expect(drawing).toHaveAttribute('role', 'img')
    await expect(inCard.getByRole('img', { name: SQUARE_NAME, exact: true })).toBeVisible()
    await expect(drawing.locator('title')).toHaveText(SQUARE_NAME)
    await expect(inCard.getByText(CARD_CAPTION, { exact: true })).toBeVisible()
    // The square comes after the words and their selection line, in the page's order, and before the warning.
    const order = await inCard.evaluate((el) => {
      const at = (selector: string): number => {
        const found = el.querySelector(selector)
        return found === null ? -1 : [...el.querySelectorAll('*')].indexOf(found)
      }
      return { words: at('[data-code-words]'), square: at('[data-qr-square]'), warning: at('p[class*="warning"]') }
    })
    expect(order.words).toBeGreaterThan(-1)
    expect(order.square).toBeGreaterThan(order.words)
    expect(order.warning).toBeGreaterThan(order.square)
    // No <img>, no <image>, no address of any kind in the picture.
    await expect(inCard.locator('img, image, picture, canvas, object, embed')).toHaveCount(0)
    const markup = await drawing.evaluate((svg) => svg.outerHTML)
    expect(markup).not.toMatch(/data:|https?:|href|src=|url\(/i)
    expect(markup).toContain('<path')
    // The square holds only ink on its own paper: two colours, the ink token and the sheet's white.
    const colours = await drawing.evaluate((svg) => ({
      modules: getComputedStyle(svg.querySelector('path') ?? svg).fill,
      paper: getComputedStyle(svg.querySelector('rect') ?? svg).fill,
    }))
    expect(colours).toEqual({ modules: 'rgb(27, 36, 51)', paper: 'rgb(255, 255, 255)' })
    // RS8 stays true: a tap on the words selects the words, and the square is not part of the selection.
    await expect(
      inCard.getByText('Anyone who sees these words or this square can read', { exact: false }),
    ).toBeVisible()
    await a11y.check('picture/fictional')
  })

  test('RQ3: a person with no plan, and numbers that cannot be coded, get no square', async ({ page, a11y }) => {
    await openStart(page, '2025-12-31T12:00:00')
    await openEnter(page)
    await typeBalances(page, entryCounter(), '50', '20')
    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(card(page)).toBeVisible()
    await expect(squares(page, '[data-code-card]')).toHaveCount(0)
    await expect(card(page).getByText('The same code as a square', { exact: false })).toHaveCount(0)
    await expect(card(page).getByText('this square', { exact: false })).toHaveCount(0)
    a11y.notApplicable('the card is checked on the example picture')
  })

  test('RQ5 RZ2: on the sheet the square follows the words with its caption, is at least 40 mm across in print, and is ink on white', async ({
    page,
    a11y,
  }) => {
    await loadExample(page)
    await press(page, 'Put them on my week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    const section = page.locator('section[aria-labelledby="sheet-resumeCode"]')
    await expect(squares(page, 'section[aria-labelledby="sheet-resumeCode"]')).toHaveCount(1)
    const lines = (await section.innerText())
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '')
    // The order of the section: the heading, the count, the numbered words, the square's caption, then the three notes.
    const at = (text: string): number => lines.findIndex((line) => line.startsWith(text))
    const indexes = [
      at('My code to continue later'),
      at('30 words in 5 lines'),
      at('To continue, go to the website address'),
      at('The last word of each line checks that line.'),
      at('Keep this sheet private.'),
    ]
    expect(indexes.every((index) => index >= 0)).toBe(true)
    expect(indexes).toEqual(indexes.toSorted((a, b) => a - b))
    const caption = at(SQUARE_CAPTION)
    expect(caption).toBeGreaterThan(indexes[1] ?? 0)
    expect(caption).toBeLessThan(indexes[2] ?? 0)
    expect(lines[at('To continue, go to the website address')]).toContain(
      'Scan a code and hold this square to the camera',
    )
    expect(lines[at('Keep this sheet private.')]).toBe(
      'Keep this sheet private. Anyone who sees these words or this square can read the numbers in them.',
    )
    // The square is the same drawing as the card's, because both are the same code.
    const onSheet = await readSquare(page, 'section[aria-labelledby="sheet-resumeCode"]')
    await press(page, 'Back to my money picture')
    expect(await readSquare(page, '[data-code-card]')).toEqual(onSheet)
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    // On paper.
    await page.emulateMedia({ media: 'print' })
    const printed = await squares(page, 'section[aria-labelledby="sheet-resumeCode"]').evaluate((svg) => {
      const rect = svg.getBoundingClientRect()
      return {
        widthMm: (rect.width / 96) * 25.4,
        heightMm: (rect.height / 96) * 25.4,
        modules: getComputedStyle(svg.querySelector('path') ?? svg).fill,
        paper: getComputedStyle(svg.querySelector('rect') ?? svg).fill,
      }
    })
    expect(printed.widthMm).toBeGreaterThanOrEqual(40)
    expect(printed.heightMm).toBeGreaterThanOrEqual(40)
    expect(printed.modules).toBe('rgb(27, 36, 51)')
    expect(printed.paper).toBe('rgb(255, 255, 255)')
    await page.emulateMedia({ media: 'screen' })
    await a11y.check('week-sheet/fictional')
  })

  test('RQ5: a large square (the class a longer code gets) prints at 64 mm on the sheet, not held to the width of the first column', async ({
    page,
    a11y,
  }) => {
    await loadExample(page)
    await press(page, 'Put them on my week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await page.emulateMedia({ media: 'print' })
    const printed = await squares(page, 'section[aria-labelledby="sheet-resumeCode"]').evaluate((svg) => {
      // A code of more than 50 words is not on any example, so the sheet's own square is given the class that such a code gets,
      // read from the stylesheet (the print rule that sets 64 mm), and measured where it sits.
      const names = new Set<string>()
      const visit = (rules: CSSRuleList): void => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSStyleRule && rule.style.width === '64mm') {
            for (const match of rule.selectorText.matchAll(/\.([\w-]+)/g)) names.add(match[1] ?? '')
          } else if (rule instanceof CSSGroupingRule) visit(rule.cssRules)
        }
      }
      for (const sheet of Array.from(document.styleSheets)) visit(sheet.cssRules)
      for (const className of names) svg.classList.add(className)
      const rect = svg.getBoundingClientRect()
      return { found: names.size, widthMm: (rect.width / 96) * 25.4, heightMm: (rect.height / 96) * 25.4 }
    })
    expect(printed.found).toBe(1)
    expect(printed.widthMm).toBeGreaterThan(60)
    expect(printed.heightMm).toBeGreaterThan(60)
    await page.emulateMedia({ media: 'screen' })
    a11y.notApplicable('the sheet is checked on the example')
  })

  test('RZ8 RQ3: the sheet that cannot be coded has no square either', async ({ page, a11y }) => {
    await openStart(page, '2025-12-31T12:00:00')
    await openEnter(page)
    await typeBalances(page, entryCounter(), '50', '20')
    await press(page, 'Review my money picture')
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await expect(squares(page, 'main')).toHaveCount(0)
    a11y.notApplicable('the sheet is checked on the example')
  })
})

test.describe('Scan a code', () => {
  test('RM1 RB3: a square on the camera is read within 5 seconds; the note comes first, the camera is off after, and the figures are Dana’s', async ({
    page,
    a11y,
  }) => {
    const requests: { method: string; url: string }[] = []
    page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }))
    await openScanning(page, { hold: true })
    // Before anything is pressed: the note is on the screen, the browser has not been asked, and the reader has not been fetched.
    await expect(page.getByText(CAMERA_NOTE, { exact: true })).toBeVisible()
    await expect(scanButton(page)).toBeVisible()
    expect(await cameraAsks(page)).toBe(0)
    expect(requests.filter((request) => request.url.includes('/assets/jsQR-'))).toHaveLength(0)
    await expect(page.getByText('or choose Scan a code to read the square.', { exact: false })).toBeVisible()
    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await expect(
      page.getByText('Point the camera at the square on my sheet or screen. Hold it still.', { exact: true }),
    ).toBeVisible()
    await expect(stopButton(page)).toBeFocused()
    await expect(video(page)).toHaveJSProperty('muted', true)
    await expect(video(page)).toHaveAttribute('playsinline', '')
    expect(await cameraAsks(page)).toBe(1)
    await page.evaluate(() => {
      document.documentElement.dataset['cameraShow'] = 'yes'
    })
    await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
    await expect(page.getByText('Code read. The camera is off.', { exact: true })).toBeVisible()
    // The camera is off: every track ended, and the picture of it is gone.
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await expect(video(page)).toHaveCount(0)
    // The result is the one a typed code gives (RN1).
    const rows = figures(page).locator('> div')
    await expect(rows.nth(0)).toContainText('$178')
    await expect(rows.nth(1)).toContainText(`${MINUS}$37 short`)
    await expect(rows.nth(2)).toContainText(`Day 11, Fri Dec 11, ${MINUS}$7 short`)
    await expect(
      page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
    ).toBeVisible()
    // RB3: the reader was asked for once, on the press, as a same-origin GET with no query string, and no other request left the page.
    const reader = requests.filter((request) => request.url.includes('/assets/jsQR-'))
    expect(reader).toHaveLength(1)
    for (const request of requests) {
      expect(request.method, request.url).toBe('GET')
      const address = new URL(request.url)
      expect(address.origin, request.url).toBe(new URL(ORIGIN).origin)
      expect(address.search, request.url).toBe('')
    }
    expect(requests.filter((request) => /qrcode|qr-square/i.test(request.url))).toHaveLength(0)
    // The words went into the grid, as a typed code would have, and Use a different code finds them there.
    await press(page, 'Use a different code')
    await expect(wordBox(page)).toBeFocused()
    expect(await gridWords(page)).toBe(JOHN)
    a11y.notApplicable('the result and the scanning view are checked in their own rows')
  })

  test('RM7: a browser reader that lists qr_code reads the square and the library is never fetched', async ({
    page,
    a11y,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await openScanning(page, { detector: 'qr', text: COMPACT_DANA })
    await scanButton(page).click()
    await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
    expect(requests.filter((url) => url.includes('/assets/jsQR-'))).toHaveLength(0)
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    a11y.notApplicable('the result is checked on Dana’s code')
  })

  test('RM7: a browser reader without qr_code sends the page to the library, fetched once', async ({ page, a11y }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await openScanning(page, { detector: 'noqr', text: COMPACT_DANA })
    await scanButton(page).click()
    await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
    expect(requests.filter((url) => url.includes('/assets/jsQR-'))).toHaveLength(1)
    a11y.notApplicable('the result is checked on Dana’s code')
  })

  test('RM2: a camera that is refused, missing or busy says one thing, leaves the words box as it was, and can be tried again', async ({
    page,
    a11y,
  }) => {
    const first = await openScanning(page, { refuse: 'NotAllowedError' })
    expect(first.size).toBeGreaterThan(20)
    await wordBox(page).fill('basalt balloon')
    for (const refusal of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
      await installCamera(page, { square: null, refuse: refusal })
      await scanButton(page).click()
      await expect(status(page)).toHaveText(
        'The camera did not open. It may be blocked for this site, or this device may have none. I can type my words instead.',
        { timeout: 5000 },
      )
      await expect(scanButton(page)).toBeFocused()
      await expect(video(page)).toHaveCount(0)
      expect(await gridWords(page)).toBe('basalt balloon')
      await wordBox(page).fill(`basalt balloon ${refusal.length}`)
      await wordBox(page).fill('basalt balloon')
    }
    // Typing still works after all that: the whole of Dana's words read.
    await wordBox(page).fill(DANA)
    await press(page, 'Read my code')
    await expect(RESULT(page)).toBeFocused()
    a11y.notApplicable('the refusal is checked below')
  })

  test('RM2 RM11: the refusal is a polite status in words and passes axe at the three sizes', async ({
    page,
    a11y,
  }) => {
    await openScanning(page, { refuse: 'NotAllowedError' })
    await scanButton(page).click()
    await expect(status(page)).toContainText('The camera did not open.', { timeout: 5000 })
    await a11y.check('continue/error')
  })

  test('RM3: a page with no media devices says so on the press, and nothing is thrown', async ({ page, a11y }) => {
    await openScanning(page)
    await page.evaluate(() => {
      Object.defineProperty(Navigator.prototype, 'mediaDevices', { get: () => undefined, configurable: true })
    })
    await scanButton(page).click()
    await expect(status(page)).toHaveText('This browser cannot scan here. I can type my words instead.')
    await expect(scanButton(page)).toBeFocused()
    await expect(wordBox(page)).toBeEditable()
    a11y.notApplicable('the message is the same status line as the refusal')
  })

  test('RM4 RM9: a square that is not a code is dropped unseen and the camera goes on; a frame that fails is skipped; then the code is read', async ({
    page,
    guard,
    a11y,
  }) => {
    await openScanning(page, { detector: 'qr', text: NOT_A_CODE })
    await guard.step('scan a square that is another thing', async () => {
      await scanButton(page).click()
      await expect(status(page)).toHaveText(
        'That square is not a code from this site. Point the camera at the square on my sheet.',
        { timeout: 5000 },
      )
      await expect(stopButton(page)).toBeVisible()
      expect(await trackStates(page)).toMatch(/^live(,live)*$/)
      // Its text is nowhere on the page.
      const body = await page.locator('body').innerText()
      expect(body).not.toContain(NOT_A_CODE)
      expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('ZZ-TEXT-OF-ANOTHER')
      expect(await gridWords(page)).toBe('')
    })
    await guard.step('a frame the reader cannot parse', async () => {
      await installDetector(page, 'qr', 'throw')
      await page.waitForTimeout(600)
      // The status is as it was: nothing is said about a frame that did not read, and the camera is still looking.
      await expect(stopButton(page)).toBeVisible()
      expect(await trackStates(page)).toMatch(/^live(,live)*$/)
    })
    await guard.step('a real code arrives', async () => {
      await installDetector(page, 'qr', COMPACT_DANA)
      await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
    })
    a11y.notApplicable('the scanning view is checked in its own row')
  })

  test('RM4: a square that is a code of this site but damaged is not read either, and nothing of it is shown', async ({
    page,
    a11y,
  }) => {
    // The last two characters changed: the line's check word no longer matches.
    const damaged = `${COMPACT_DANA.slice(0, -2)}00`
    await openScanning(page, { detector: 'qr', text: damaged })
    await scanButton(page).click()
    await expect(status(page)).toHaveText(
      'That square is not a code from this site. Point the camera at the square on my sheet.',
      { timeout: 5000 },
    )
    expect(await page.locator('body').innerText()).not.toContain(damaged)
    await stopButton(page).click()
    a11y.notApplicable('the status is checked in the other rows')
  })

  test('RM5: Stop the camera, leaving Continue and the page being hidden each stop every track and clear the picture', async ({
    page,
    a11y,
  }) => {
    await openScanning(page, { blank: true })
    // Stop the camera.
    await scanButton(page).click()
    await expect(status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
    expect(await trackStates(page)).toMatch(/^live(,live)*$/)
    await stopButton(page).click()
    await expect(status(page)).toHaveText('The camera is off.')
    await expect(scanButton(page)).toBeFocused()
    await expect(video(page)).toHaveCount(0)
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    // Leaving Continue while it looks.
    await installCamera(page, { square: null, refuse: null })
    await scanButton(page).click()
    await expect(status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
    expect(await trackStates(page)).toMatch(/^live(,live)*$/)
    await press(page, 'Back to start')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    // The page being hidden.
    await openContinue(page)
    await installCamera(page, { square: null, refuse: null })
    await scanButton(page).click()
    await expect(status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
    expect(await trackStates(page)).toMatch(/^live(,live)*$/)
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await expect(status(page)).toHaveText('The camera is off.')
    await expect(video(page)).toHaveCount(0)
    a11y.notApplicable('the scanning view is checked in its own row')
  })

  test('RM8: two presses in the same moment open one camera', async ({ page, a11y }) => {
    await openScanning(page, { blank: true })
    await scanButton(page).evaluate((button) => {
      if (button instanceof HTMLButtonElement) {
        button.click()
        button.click()
      }
    })
    await expect(video(page)).toBeVisible()
    await page.waitForTimeout(400)
    expect(await cameraAsks(page)).toBe(1)
    expect((await trackStates(page)).split(',').length).toBeGreaterThan(0)
    await stopButton(page).click()
    a11y.notApplicable('the scanning view is checked in its own row')
  })

  test('RM11: while the camera looks, the screen passes axe at the three sizes, the video is named and muted, and the status is polite', async ({
    page,
    a11y,
  }) => {
    await openScanning(page, { blank: true })
    // The live region is in the accessibility tree before the press (not display:none, not hidden), so the first message is announced.
    await expect(status(page)).toHaveText('')
    await expect(status(page)).toHaveAttribute('aria-live', 'polite')
    expect(await status(page).evaluate((element) => getComputedStyle(element).display)).not.toBe('none')
    expect(await status(page).evaluate((element) => getComputedStyle(element).visibility)).toBe('visible')
    expect(
      await status(page).evaluate((element) => element.closest('[hidden], [aria-hidden="true"], [inert]')),
    ).toBeNull()
    await scanButton(page).click()
    await expect(status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
    await expect(video(page)).toBeVisible()
    await expect(video(page)).toHaveJSProperty('muted', true)
    await expect(video(page)).toHaveAttribute('playsinline', '')
    await expect(video(page)).not.toHaveAttribute('controls', /.*/)
    await expect(video(page)).not.toHaveAttribute('autoplay', /.*/)
    // The status is a polite live region that is on the page before it is written, not an alert and not a second output.
    await expect(status(page)).toHaveAttribute('aria-live', 'polite')
    await expect(page.locator('main output')).toHaveCount(1)
    await expect(page.locator('[role="alert"], [aria-live="assertive"]')).toHaveCount(0)
    // Tab walks from the last word box through Add another line, Read my code, Clear the words and Stop the camera: the order of the page.
    await page.getByLabel('Line 1, word 6', { exact: true }).focus()
    await expect(page.getByLabel('Line 1, word 6', { exact: true })).toBeFocused()
    // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
    const tab = page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab'
    for (const label of ['Add another line', 'Read my code', 'Clear the words', 'Stop the camera']) {
      await page.keyboard.press(tab)
      await expect(page.getByRole('button', { name: label, exact: true })).toBeFocused()
    }
    await a11y.check('continue/empty')
    await stopButton(page).click()
  })

  test('PS-11: Escape stops an active camera and returns focus to Scan a code; opening About or Motion stops the camera too', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('the scanning view and both dialogs are checked by their own rows')
    await openScanning(page, { blank: true })
    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await expect(stopButton(page)).toBeFocused()
    expect(await trackStates(page)).toMatch(/^live(,live)*$/)

    // Escape stops camera and returns focus to Scan a code.
    await page.keyboard.press('Escape')
    await expect(video(page)).toHaveCount(0)
    await expect(scanButton(page)).toBeFocused()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)

    // Opening About stops an active camera immediately.
    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeVisible()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toHaveCount(0)

    // Opening Motion stops an active camera immediately.
    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await page
      .getByRole('contentinfo')
      .getByRole('button', { name: /^Motion:/ })
      .click()
    await expect(page.getByRole('dialog', { name: 'Motion', exact: true })).toBeVisible()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await page.keyboard.press('Escape')

    // pagehide stops an active camera immediately.
    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await expect(video(page)).toHaveCount(0)
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
  })

  test('PS-14: Use a different code clears the applied session while leaving the words in the box', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('continue states are checked by RN1 and RN16')
    await openStart(page)
    await openContinue(page)
    await wordBox(page).fill(DANA)
    await press(page, 'Read my code')
    await expect(RESULT(page)).toBeFocused()
    await expect(
      page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }),
    ).toBeVisible()
    await press(page, 'Use a different code')
    await expect(wordBox(page)).toBeFocused()
    expect(await gridWords(page)).toBe(DANA)
    // Applied session was cleared: Clear my work is gone from footer, and Calendar tab disappears.
    await expect(page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true })).toHaveCount(
      0,
    )
    await expect(
      page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Calendar', exact: true }),
    ).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
    await expect(
      page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Calendar', exact: true }),
    ).toHaveCount(0)
  })
})

test.describe('the privacy rows with the square', () => {
  test('RB1 RB2 RB4: the compact text and the words reach no address, title, state, storage, request or console, in a full pass with the camera', async ({
    page,
    guard,
    a11y,
  }) => {
    const needles = [
      ...new Set(DANA.split(' ').filter((entry) => entry.length >= 5)),
      COMPACT_DANA.toLowerCase(),
      COMPACT_DANA.slice(0, 12).toLowerCase(),
    ]
    const seen: string[] = []
    const requests: string[] = []
    const logged: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    page.on('console', (message) => logged.push(message.text()))
    const sweep = async (): Promise<void> => {
      expect(page.url()).toBe(ORIGIN)
      const state = await page.evaluate(() => history.state as unknown)
      const held = await page.evaluate(() => ({
        local: Object.entries(localStorage),
        session: Object.entries(sessionStorage),
        cookie: document.cookie,
        windowName: window.name,
      }))
      expect(held).toEqual({ local: [], session: [], cookie: '', windowName: '' })
      seen.push(page.url(), JSON.stringify(state), await page.title(), JSON.stringify(held))
    }
    await guard.step('the card and the sheet draw the square', async () => {
      await loadExample(page)
      await expect(squares(page, '[data-code-card]')).toHaveCount(1)
      await sweep()
      await press(page, 'Put them on my week sheet')
      await expect(squares(page, 'section[aria-labelledby="sheet-resumeCode"]')).toHaveCount(1)
      await sweep()
    })
    await guard.step('scan it in Continue', async () => {
      await page.reload()
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      await loadExample(page)
      const square = await readSquare(page, '[data-code-card]')
      await clearWork(page)
      await openContinue(page)
      await installCamera(page, { square, refuse: null })
      await installDetector(page, 'none')
      await scanButton(page).click()
      await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
      await sweep()
    })
    for (const url of requests) {
      const address = new URL(url)
      expect(address.origin, url).toBe(new URL(ORIGIN).origin)
      expect(address.search, url).toBe('')
      seen.push(decodeURIComponent(url))
    }
    expect(logged).toEqual([])
    const everything = seen.join('\n').toLowerCase()
    expect(needles.filter((word) => everything.includes(word))).toEqual([])
    await page.reload()
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('<svg role="img"')
    a11y.notApplicable('the accessibility suite checks these states')
  })
})
