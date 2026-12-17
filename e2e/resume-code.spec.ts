// e2e/resume-code.spec.ts
// Browser suite resume-code (ticket 60, stages B to D): resume code words and QR square on My week sheet,
// Copy by hand, Continue my work word grid, Scan a code with camera & BarcodeDetector/jsQR, and privacy rows,
// migrated to the third-build Start / Spending Plan / My week sheet / Continue my work flows.
import { name } from '../app.config.ts'
import { compactOf } from '../src/packages/domain/resume-code.ts'
import { RESUME_WORDS } from '../src/packages/domain/resume-words.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { closeAbout, openAbout } from './support/about-dialog.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { backToStart, editFromPicture, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { costBox, ensureCheck, press, typeBalances, typeDana } from './support/typed-dana.ts'
import { E2E_ORIGIN } from './support/ports.ts'

test.use({ viewport: { width: 1280, height: 800 } })

const DANA =
  'basalt balloon oregano lodge bloom kale aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
const JOHN =
  'bedroll moss oregano lodge bloom wildcat aviary juniper brush croquet banana goat briskly swallow drawer axle agate kernel bagel monocle kiln cookie arctic saddle local doorway sieve banana abalone elixir'
const RENEE = 'barbell bucket oregano lovebird jonquil mesa castle dugout cobalt moth abalone jonquil'
const OWN =
  'basalt acacia oregano lodge bloom bundle aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
const EARLIER =
  'alder balloon oregano lodge bloom dingo aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
const DAY7_UNPAID =
  'beeswax balloon oriole hallway airy leek gust chowder secure anew pickle canvas drawer omelet marsh filbert aroma carrot bottle drawer lookout silk dogwood lintel valid sheep build kiln closet boot abalone gypsum'

const MINUS = '−'
const ORIGIN = E2E_ORIGIN
const SHEET_SECTION = 'section[aria-labelledby="sheet-resumeCode"]'

const linesOf = (text: string): string[] => {
  const each = text.split(' ')
  const lines: string[] = []
  for (let at = 0; at < each.length; at += 6) lines.push(each.slice(at, at + 6).join(' '))
  return lines
}
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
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
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadExample(page: Page, who: 'Dana' | 'John' | 'Renee' = 'John'): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, `Load ${who}'s example`)
  await expectPicture(page)
}

async function openContinue(page: Page): Promise<void> {
  await press(page, 'Open a saved plan')
  await expect(heading(page, 'Continue my work')).toBeFocused()
}

async function sheetWords(page: Page): Promise<string[]> {
  return (await page.locator(`${SHEET_SECTION} [data-sheet-code] li`).allInnerTexts()).map((line) =>
    line
      .replace(/^\d+\s+/, '')
      .trim()
      .split(/\s+/)
      .join(' '),
  )
}

// ---------------------------------------------------------------- week sheet resume code

test('RS1 RS2 RS7 RS9: John on My week sheet holds his 30 words in 5 lines, marked FICTIONAL, and toggles cleanly', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'John')
  await openWeekSheet(page)
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  const box = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
  await expect(box).toBeChecked()
  await expect(
    page.getByText('My words and a square, made from the same values as the return values.', { exact: false }),
  ).toBeVisible()
  const section = page.locator(SHEET_SECTION)
  await expect(section.getByRole('heading', { level: 2, name: 'My code to continue later' })).toBeVisible()
  await expect(section).toContainText('30 words in 5 lines')
  expect(await sheetWords(page)).toEqual(linesOf(JOHN))
  await box.uncheck()
  await expect(section).toHaveCount(0)
  await box.check()
  await expect(section).toBeVisible()
  await a11y.check('week-sheet/fictional')
})

test("RS2: Renee's sheet holds her 12 words in 2 lines", async ({ page, a11y }) => {
  await loadExample(page, 'Renee')
  await openWeekSheet(page)
  const section = page.locator(SHEET_SECTION)
  await expect(section).toContainText('12 words in 2 lines')
  expect(await sheetWords(page)).toEqual(linesOf(RENEE))
  a11y.notApplicable('the sheet is checked on John')
})

test('RS3 RS7: a changed cost changes the words on My week sheet', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await typeDana(page, entryCounter())
  await submitEnter(page)
  await expectPicture(page)
  await openWeekSheet(page)
  const first = await sheetWords(page)
  expect(first.length).toBeGreaterThanOrEqual(2)
  await a11y.check('week-sheet/filled')
  await press(page, 'Back to my money picture')
  await expectPicture(page)
  await editFromPicture(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await ensureCheck(page, 'chk-daily')
  await press(page, 'Change Bus')
  await costBox(page)
    .getByRole('group', { name: /^Amount/ })
    .getByLabel('Amount in dollars')
    .fill('5')
  await press(page, 'Close this cost')
  await submitEnter(page)
  await expectPicture(page)
  await openWeekSheet(page)
  const second = await sheetWords(page)
  expect(second).not.toEqual(first)
})

test('RS4: About names the QR libraries behind the square', async ({ page, a11y }) => {
  await openStart(page)
  await openAbout(page)
  await expect(
    page.getByText(
      'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).',
      { exact: true },
    ),
  ).toBeVisible()
  await closeAbout(page)
  a11y.notApplicable('About dialog checked in smoke/accessibility')
})

test('RZ5: the copy-by-hand view holds the heading, the lines as Line n: words, and the three notes', async ({
  page,
  a11y,
}) => {
  await loadExample(page)
  await openWeekSheet(page)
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
  expect(rows[at + 7]).toBe(
    'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.',
  )
  expect(rows[at + 9]).toBe('Keep this sheet private. Anyone who sees these words can read the numbers in them.')
  expect(rows.slice(at).join('\n')).not.toMatch(/square|camera|scan/i)
  expect(text).not.toContain(compactOf(DANA.split(' ')))
  expect(text).not.toContain('The same code as a square')
  await a11y.check('copy/fictional')
})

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
    test('RL2: the sheet on a phone has three rows of two, with its number once, and no word splits', async ({
      page,
      a11y,
    }) => {
      await loadExample(page)
      await openWeekSheet(page)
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

  test.describe('on paper', () => {
    test.use({ viewport: { width: 1280, height: 800 } })
    test('RL4: on paper a line of the sheet is one row of six words and none splits', async ({ page, a11y }) => {
      await loadExample(page)
      await openWeekSheet(page)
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
  await press(page, 'Use a different code')
  await expect(wordBox(page)).toBeFocused()
  expect(await gridWords(page)).toBe(DANA)
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expectPicture(page)
  await expect(page.getByText('$178').first()).toBeVisible()
  await backToStart(page)
  await openContinue(page)
  expect(await gridWords(page)).toBe('')
  await expect(gridInputs(page)).toHaveCount(6)
  await expect(dateControl(page, 'Line 1: Plan start, Day 1')).toBeVisible()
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
  await press(page, 'Add another line')
  await expect(gridInputs(page)).toHaveCount(12)
  await expect(page.getByLabel('Line 2, word 1', { exact: true })).toBeFocused()
  await page.keyboard.press('Backspace')
  await expect(page.getByLabel('Line 1, word 6', { exact: true })).toBeFocused()
  await wordBox(page).focus()
  for (const word of DANA.split(' ').slice(0, 6)) {
    await page.keyboard.type(`${word} `)
  }
  await expect(gridInputs(page)).toHaveCount(18)
  await expect(page.getByLabel('Line 2, word 1', { exact: true })).toBeFocused()
  await expect(page.locator('[data-chip-state]').first()).toContainText('Line 1 matches')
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
  await expect(dateControl(page, 'Line 1: Plan start, Day 1')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rebuild my figures', exact: true })).toBeVisible()
  a11y.notApplicable('the error state is checked on the typo')
})

test('RN7: with work in memory Continue says so, with no code part and no boxes', async ({ page, a11y }) => {
  await loadExample(page)
  await backToStart(page)
  await openContinue(page)
  await expect(
    page.getByText(
      'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Use my code' })).toHaveCount(0)
  await expect(dateControl(page, 'Line 1: Plan start, Day 1')).toHaveCount(0)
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
  await guard.step('open the example and week sheet', async () => {
    await loadExample(page)
    await openWeekSheet(page)
    await expect(page.locator(SHEET_SECTION)).toBeVisible()
    await marker()
  })
  await guard.step('go to Continue my work in a fresh load, paste and rebuild', async () => {
    await page.reload()
    await expect(heading(page, START_HEADING)).toBeVisible()
    await marker()
    await openContinue(page)
    await wordBox(page).fill(DANA)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await marker()
  })
  await guard.step('leave', async () => {
    await press(page, 'Show my money picture')
    await expectPicture(page)
    await marker()
  })
  for (const request of requests) {
    expect(request.method, request.url).toBe('GET')
    const address = new URL(request.url)
    expect(address.origin, request.url).toBe(new URL(ORIGIN).origin)
    expect(address.search, request.url).toBe('')
    expect(request.body, request.url).toBeNull()
    seen.push(decodeURIComponent(request.url))
  }
  expect(logged).toEqual([])
  const everything = seen.join('\n').toLowerCase()
  expect(needles.filter((word) => everything.includes(word))).toEqual([])
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(await page.evaluate(() => document.body.innerText)).not.toContain('basalt balloon')
  a11y.notApplicable('the accessibility suite checks these states')
})

// ================================================================ stage D: the square and Scan a code

const COMPACT_DANA = compactOf(DANA.split(' '))
const SQUARE_NAME = 'A square code that holds the same numbers as the words'
const SQUARE_CAPTION = 'The same code as a square'
const NOT_A_CODE = 'ZZ-TEXT-OF-ANOTHER-SQUARE-9X'

type Square = { size: number; path: string }
const squares = (page: Page, scope: string) => page.locator(`${scope} svg[data-qr-square]`)

async function readSquare(page: Page, scope: string): Promise<Square> {
  return squares(page, scope)
    .first()
    .evaluate((svg) => ({
      size: Number((svg.getAttribute('viewBox') ?? '').split(' ')[2]),
      path: svg.querySelector('path')?.getAttribute('d') ?? '',
    }))
}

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

async function openScanning(
  page: Page,
  options: { refuse?: string; blank?: boolean; hold?: boolean; detector?: 'none' | 'qr' | 'noqr'; text?: string } = {},
): Promise<Square> {
  await loadExample(page)
  await openWeekSheet(page)
  const square = await readSquare(page, SHEET_SECTION)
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
  test('RQ3 RQ5 RZ2: on the sheet the square is a named svg, is at least 40 mm in print, and is ink on white', async ({
    page,
    a11y,
  }) => {
    await loadExample(page)
    await openWeekSheet(page)
    const section = page.locator(SHEET_SECTION)
    const drawing = squares(page, SHEET_SECTION)
    await expect(drawing).toHaveCount(1)
    await expect(drawing).toHaveAttribute('role', 'img')
    await expect(section.getByRole('img', { name: SQUARE_NAME, exact: true })).toBeVisible()
    await expect(drawing.locator('title')).toHaveText(SQUARE_NAME)
    await expect(section.locator('img, image, picture, canvas, object, embed')).toHaveCount(0)
    const markup = await drawing.evaluate((svg) => svg.outerHTML)
    expect(markup).not.toMatch(/data:|https?:|href|src=|url\(/i)
    expect(markup).toContain('<path')
    const lines = (await section.innerText())
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '')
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
    await page.emulateMedia({ media: 'print' })
    const printed = await drawing.evaluate((svg) => {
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
    expect(printed.modules).toBe('rgb(16, 42, 69)')
    expect(printed.paper).toBe('rgb(255, 255, 255)')
    await page.emulateMedia({ media: 'screen' })
    await a11y.check('week-sheet/fictional')
  })

  test('RQ5: a large square prints at 64 mm on the sheet, not held to the width of the first column', async ({
    page,
    a11y,
  }) => {
    await loadExample(page)
    await openWeekSheet(page)
    await page.emulateMedia({ media: 'print' })
    const printed = await squares(page, SHEET_SECTION).evaluate((svg) => {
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

  test('RZ8 RQ3: the sheet that cannot be coded has no square', async ({ page, a11y }) => {
    await openStart(page, '2025-12-31T12:00:00')
    await openEnter(page)
    await typeBalances(page, entryCounter(), '50', '20')
    await submitEnter(page)
    await expectPicture(page)
    await openWeekSheet(page)
    await expect(squares(page, 'main')).toHaveCount(0)
    a11y.notApplicable('the sheet is checked on the example')
  })
})

test.describe('Scan a code', () => {
  test('RM1 RB3: a square on the camera is read within 5 seconds; the note comes first, the camera is off after, and the figures are John’s', async ({
    page,
    a11y,
  }) => {
    const requests: { method: string; url: string }[] = []
    page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }))
    await openScanning(page, { hold: true })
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
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await expect(video(page)).toHaveCount(0)
    const rows = figures(page).locator('> div')
    await expect(rows.nth(0)).toContainText('$178')
    await expect(rows.nth(1)).toContainText(`${MINUS}$37 short`)
    await expect(rows.nth(2)).toContainText(`Day 11, Fri Dec 11, ${MINUS}$7 short`)
    await expect(
      page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
    ).toBeVisible()
    const reader = requests.filter((request) => request.url.includes('/assets/jsQR-'))
    expect(reader).toHaveLength(1)
    for (const request of requests) {
      expect(request.method, request.url).toBe('GET')
      const address = new URL(request.url)
      expect(address.origin, request.url).toBe(new URL(ORIGIN).origin)
      expect(address.search, request.url).toBe('')
    }
    expect(requests.filter((request) => /qrcode|qr-square/i.test(request.url))).toHaveLength(0)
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
      const body = await page.locator('body').innerText()
      expect(body).not.toContain(NOT_A_CODE)
      expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('ZZ-TEXT-OF-ANOTHER')
      expect(await gridWords(page)).toBe('')
    })
    await guard.step('a frame the reader cannot parse', async () => {
      await installDetector(page, 'qr', 'throw')
      await page.waitForTimeout(600)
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
    await scanButton(page).click()
    await expect(status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
    expect(await trackStates(page)).toMatch(/^live(,live)*$/)
    await stopButton(page).click()
    await expect(status(page)).toHaveText('The camera is off.')
    await expect(scanButton(page)).toBeFocused()
    await expect(video(page)).toHaveCount(0)
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await installCamera(page, { square: null, refuse: null })
    await scanButton(page).click()
    await expect(status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
    expect(await trackStates(page)).toMatch(/^live(,live)*$/)
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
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
    await expect(status(page)).toHaveAttribute('aria-live', 'polite')
    await expect(page.locator('main output')).toHaveCount(1)
    await expect(page.locator('[role="alert"], [aria-live="assertive"]')).toHaveCount(0)
    await page.getByLabel('Line 1, word 6', { exact: true }).focus()
    await expect(page.getByLabel('Line 1, word 6', { exact: true })).toBeFocused()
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

    await page.keyboard.press('Escape')
    await expect(video(page)).toHaveCount(0)
    await expect(scanButton(page)).toBeFocused()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)

    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeVisible()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toHaveCount(0)

    await scanButton(page).click()
    await expect(video(page)).toBeVisible()
    await page
      .getByRole('contentinfo')
      .getByRole('button', { name: /^Motion:/ })
      .click()
    await expect(page.getByRole('dialog', { name: 'Motion', exact: true })).toBeVisible()
    expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    await page.keyboard.press('Escape')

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
    await expect(page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true })).toHaveCount(
      0,
    )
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
    await guard.step('the sheet draws the square', async () => {
      await loadExample(page)
      await openWeekSheet(page)
      await expect(squares(page, SHEET_SECTION)).toHaveCount(1)
      await sweep()
    })
    await guard.step('scan it in Continue', async () => {
      await page.reload()
      await expect(heading(page, START_HEADING)).toBeVisible()
      await loadExample(page)
      await openWeekSheet(page)
      const square = await readSquare(page, SHEET_SECTION)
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
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('<svg role="img"')
    a11y.notApplicable('the accessibility suite checks these states')
  })
})
