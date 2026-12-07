// e2e/resume-code.spec.ts
// Browser suite resume-code (ticket 60, stages B and C): the code card on the money picture, "Use my code" in Continue my work,
// the words on the week sheet and the privacy rows, under the privacy guard and the accessibility fixture, with the clock fixed
// at 2026-12-01 noon and window.print stubbed. The words of Dana's and Renee's codes are the golden literals of
// src/packages/domain/resume-code.test.ts (the 18-word form of 2026-12-07: lines of six, the last line short).
import { name } from '../app.config.ts'
import { RESUME_WORDS } from '../src/packages/domain/resume-words.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { closeAbout, openAbout } from './support/about-dialog.ts'
import { costBox, press, typeBalances, typeDana } from './support/typed-dana.ts'

test.use({ viewport: { width: 1280, height: 800 } })

const DANA =
  'basalt balloon oregano lodge bloom kale aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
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
const NOT_BUILT = /square|QR code|camera|scan/i

const linesOf = (text: string): string[] => {
  const each = text.split(' ')
  const lines: string[] = []
  for (let at = 0; at < each.length; at += 6) lines.push(each.slice(at, at + 6).join(' '))
  return lines
}
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const card = (page: Page) => page.locator('[data-code-card]')
const cardWords = (page: Page) => page.locator('[data-code-words]')
const wordBox = (page: Page) => page.getByLabel('My words', { exact: true })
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

async function loadExample(page: Page, who: 'Dana' | 'Renee' = 'Dana'): Promise<void> {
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
  await expect(inCard.getByText('18 words in 3 lines', { exact: true })).toBeVisible()
  await expect(cardWords(page)).toHaveAttribute('aria-label', 'My words')
  await expect(cardLines(page)).toHaveCount(3)
  expect(await words(page)).toEqual(linesOf(DANA))
  for (let line = 1; line <= 3; line += 1) await expect(cardLines(page).nth(line - 1)).toContainText(`Line ${line}`)
  await expect(
    inCard.getByText(
      'To copy the words, tap or click them to select them all, then use copy on my device. Or write them down.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    inCard.getByText('Anyone who sees these words can read the numbers in them. They are not a password.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    inCard.getByText('If I change a number, the words change too. I copy or print them again.', { exact: true }),
  ).toBeVisible()
  await expect(
    inCard.getByText("Fictional example: these words hold an example's numbers.", { exact: true }),
  ).toBeVisible()
  await expect(inCard.getByRole('button', { name: 'Put them on my week sheet', exact: true })).toBeVisible()
  expect(await inCard.innerText()).not.toMatch(NOT_BUILT)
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
  await expect(page.getByRole('heading', { name: 'Keep my place' })).toHaveCount(0)
  await press(page, 'Work on my money')
  await expect(page.getByRole('button', { name: 'Skip to entering my money', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Keep my place' })).toHaveCount(0)
  await openAbout(page)
  await expect(page.getByRole('heading', { name: 'Keep my place' })).toHaveCount(0)
  await closeAbout(page)
  await press(page, 'Skip to entering my money')
  await expect(page.getByRole('heading', { name: 'Keep my place' })).toHaveCount(0)
  await typeDana(page, entryCounter())
  await expect(page.getByRole('heading', { name: 'Keep my place' })).toHaveCount(0)
  await press(page, 'Review my money picture')
  await expect(card(page)).toBeVisible()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'Keep my place' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to my money picture', exact: true }).click()
  await press(page, 'Update from today')
  await expect(page.getByRole('heading', { level: 2, name: 'Keep my place' })).toHaveCount(0)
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
  expect(picked).toEqual(DANA.split(' '))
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
    page.getByText('My words, made from the same values as the return values.', { exact: false }),
  ).toBeVisible()
  const section = page.locator('section[aria-labelledby="sheet-resumeCode"]')
  await expect(section.getByRole('heading', { level: 2, name: 'My code to continue later' })).toBeVisible()
  await expect(section).toContainText('18 words in 3 lines')
  const text = (await section.locator('[data-sheet-code] li').allInnerTexts()).map((line) =>
    line
      .replace(/^\d+\s+/, '')
      .trim()
      .split(/\s+/)
      .join(' '),
  )
  expect(text).toEqual(linesOf(DANA))
  expect(await section.innerText()).not.toMatch(NOT_BUILT)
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
  expect(rows.slice(at, at + 5)).toEqual([
    'My code to continue later',
    '18 words in 3 lines',
    ...linesOf(DANA).map((line, index) => `Line ${index + 1}: ${line}`),
  ])
  expect(rows[at + 5]).toBe(
    'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.',
  )
  expect(rows[at + 7]).toBe('Keep this sheet private. Anyone who sees these words can read the numbers in them.')
  expect(text).not.toMatch(NOT_BUILT)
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
        expect(lines, face).toHaveLength(3)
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
      expect(lines).toHaveLength(3)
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
    expect(names).toEqual(Array.from({ length: 3 }, () => 'none'))
    a11y.notApplicable('the card is checked on the example picture')
  })
})

test.describe('motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' })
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
  // RN16: Use a different code closes the result, puts focus in the box and leaves the words.
  await press(page, 'Use a different code')
  await expect(wordBox(page)).toBeFocused()
  await expect(wordBox(page)).toHaveValue(linesOf(DANA).join('\n'))
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  // RN14: the picture shows the rebuilt figures; Continue is not blocked and starts with an empty box.
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText('$178').first()).toBeVisible()
  await press(page, 'Back to start')
  await openContinue(page)
  await expect(wordBox(page)).toHaveValue('')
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
  await expect(wordBox(page)).toHaveValue('')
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
  await expect(wordBox(page)).toHaveValue(lines.join('\n'))
  await expect(page.getByText('not a code word', { exact: true })).toBeVisible()
  await expect(page.getByText('Did you mean', { exact: true })).toBeVisible()
  const chips = page.locator('[data-chip-state]')
  await expect(chips).toHaveCount(3)
  await expect(chips.nth(1)).toHaveAttribute('data-chip-state', 'open')
  await expect(chips.nth(0)).toContainText('Line 1 matches')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
  await a11y.check('continue/error')
  await page.getByRole('button', { name: 'Use brush for line 2, word 3', exact: true }).click()
  await expect(wordBox(page)).toBeFocused()
  await expect(wordBox(page)).toHaveValue(linesOf(DANA).join('\n'))
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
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
    page.getByText('Continuing from paper or a code replaces the work on this page. Clear my work first.', {
      exact: true,
    }),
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
