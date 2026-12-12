// src/ui/screens/continue/code-grid.ts
// Pure state and slot-aware analysis for the 6-box-per-line word grid on Continue my work. No React or CSS import, so unit
// tests can exercise every keyboard, paste, auto-expand and gap edge case directly. The words live only in component memory.
import {
  analyse,
  checkWordOf,
  DATA_PER_LINE,
  dataWordsOf,
  headerOf,
  lineChecks,
  MAX_RESUME_LINES,
  nearestWords,
  readTyped,
  RESUME_VERSION,
  resumeWordNumber,
  shapeOf,
  SUGGEST_FOR,
  WORDS_PER_LINE,
  type Analysis,
  type Chip,
  type ChipState,
  type TypedWord,
} from '../../../packages/domain'
import { MAX_CODE_TEXT } from './code-panel-marks'

/** Maximum characters kept inside a single word slot when typing one word. */
export const MAX_SLOT_CHARS = 40

/** Maximum slots the grid can hold (63 lines of 6 words = 378). */
export const MAX_GRID_WORDS = MAX_RESUME_LINES * WORDS_PER_LINE

export type CodeGrid = {
  /** Each row holds WORDS_PER_LINE (6) strings. Always 1 to MAX_RESUME_LINES rows. */
  rows: string[][]
  /** Extra parsed words beyond MAX_GRID_WORDS from an oversized paste, so Read my code never silently truncates. */
  overflow: string[]
}

export type ExpectedCodeShape = {
  data: number
  lines: number
  lastData: number
  lastWords: number
}

export type GridAnalysis = Analysis & {
  expected: ExpectedCodeShape | null
}

export type SlotPos = { row: number; col: number }

export function blankRow(): string[] {
  return Array.from({ length: WORDS_PER_LINE }, () => '')
}

export function emptyGrid(): CodeGrid {
  return { rows: [blankRow()], overflow: [] }
}

/** Stable DOM id for a 1-based (line, place) input box. */
export function slotId(line: number, place: number): string {
  return `code-word-${line}-${place}`
}

function cloneRows(rows: readonly (readonly string[])[]): string[][] {
  return rows.map((row) => [...row])
}

function singleWordIn(cell: string): string | null {
  const parsed = readTyped(cell)
  if (parsed.length !== 1) return null
  return parsed[0]?.text ?? null
}

/** Reads Line 1 alone to learn the code's expected line count and last-line word count once Line 1 passes its check word. */
export function expectedShapeOf(rows: readonly (readonly string[])[]): ExpectedCodeShape | null {
  const firstRow = rows[0]
  if (firstRow === undefined || firstRow.length < WORDS_PER_LINE) return null
  const firstNumbers: number[] = []
  for (let col = 0; col < WORDS_PER_LINE; col += 1) {
    const word = singleWordIn(firstRow[col] ?? '')
    if (word === null) return null
    const number = resumeWordNumber(word)
    if (number === null) return null
    firstNumbers.push(number)
  }
  const header = headerOf(firstNumbers[0] ?? 0)
  const matches = lineChecks(firstNumbers, 1, 0, DATA_PER_LINE)
  if (!matches || header.version !== RESUME_VERSION || header.count < DATA_PER_LINE) return null
  const data = dataWordsOf(firstNumbers)
  const shape = shapeOf(data)
  if (shape.lines > MAX_RESUME_LINES) return null
  return { data, ...shape }
}

/** Ensures at least 1 row, caps at MAX_RESUME_LINES, and opens all expected rows once Line 1 validates (never shrinking rows). */
export function syncRowCount(grid: CodeGrid): CodeGrid {
  const rows = grid.rows.length === 0 ? [blankRow()] : cloneRows(grid.rows.slice(0, MAX_RESUME_LINES))
  const expected = expectedShapeOf(rows)
  if (expected !== null) {
    while (rows.length < expected.lines && rows.length < MAX_RESUME_LINES) rows.push(blankRow())
  }
  return { rows, overflow: grid.overflow }
}

/** How many boxes to draw on `rowIndex` (0-based): 6 normally, or `expected.lastWords` on the exact last line once Line 1 checks,
 *  kept wide enough to show any later slot the person already typed into. */
export function visibleSlotsForRow(grid: CodeGrid, rowIndex: number, expected: ExpectedCodeShape | null): number {
  if (expected === null || rowIndex !== expected.lines - 1) return WORDS_PER_LINE
  const row = grid.rows[rowIndex] ?? []
  let lastFilled = -1
  for (let col = row.length - 1; col >= 0; col -= 1) {
    if ((row[col] ?? '').trim() !== '') {
      lastFilled = col
      break
    }
  }
  return Math.min(WORDS_PER_LINE, Math.max(expected.lastWords, lastFilled + 1))
}

/** Builds a fresh grid populated from a list of words (used by Scan a code and full-grid pastes). */
export function gridFromWords(words: readonly string[]): CodeGrid {
  if (words.length === 0) return emptyGrid()
  const capped = words.slice(0, MAX_GRID_WORDS)
  const overflow = words.slice(MAX_GRID_WORDS)
  const rowCount = Math.max(1, Math.min(MAX_RESUME_LINES, Math.ceil(capped.length / WORDS_PER_LINE)))
  const rows: string[][] = Array.from({ length: rowCount }, () => blankRow())
  capped.forEach((word, at) => {
    const row = Math.floor(at / WORDS_PER_LINE)
    const col = at % WORDS_PER_LINE
    const target = rows[row]
    if (target !== undefined) target[col] = word
  })
  return syncRowCount({ rows, overflow })
}

/** Distributes parsed words starting at `(row, col)`. When pasting into box 1 over an existing word or pasting more than one line,
 *  replaces the grid cleanly so stale trailing lines from a previous code never stay behind. */
function distributeWords(
  grid: CodeGrid,
  row: number,
  col: number,
  words: readonly string[],
): { grid: CodeGrid; focus: SlotPos | null } {
  const rootFilled = (grid.rows[0]?.[0] ?? '').trim() !== ''
  const replaceWhole = row === 0 && col === 0 && (rootFilled || words.length > WORDS_PER_LINE)
  if (replaceWhole) {
    const next = gridFromWords(words)
    const lastIndex = Math.min(words.length - 1, MAX_GRID_WORDS - 1)
    const expected = expectedShapeOf(next.rows)
    const lastPos = { row: Math.floor(lastIndex / WORDS_PER_LINE), col: lastIndex % WORDS_PER_LINE }
    return { grid: next, focus: nextSlot(next, lastPos.row, lastPos.col, expected, false).focus ?? lastPos }
  }
  const rows = cloneRows(grid.rows)
  const start = row * WORDS_PER_LINE + col
  const overflow: string[] = []
  let lastPlaced = start
  words.forEach((word, offset) => {
    const index = start + offset
    if (index >= MAX_GRID_WORDS) {
      overflow.push(word)
      return
    }
    const targetRow = Math.floor(index / WORDS_PER_LINE)
    const targetCol = index % WORDS_PER_LINE
    while (rows.length <= targetRow) rows.push(blankRow())
    const line = rows[targetRow]
    if (line !== undefined) line[targetCol] = word
    lastPlaced = index
  })
  const next = syncRowCount({ rows, overflow: overflow.length > 0 ? overflow : grid.overflow })
  const expected = expectedShapeOf(next.rows)
  const lastPos = { row: Math.floor(lastPlaced / WORDS_PER_LINE), col: lastPlaced % WORDS_PER_LINE }
  return { grid: next, focus: nextSlot(next, lastPos.row, lastPos.col, expected, false).focus ?? lastPos }
}

/** Appends a new blank 6-word line (up to MAX_RESUME_LINES) and returns focus for its first box. */
export function addLine(grid: CodeGrid): { grid: CodeGrid; focus: SlotPos | null } {
  if (grid.rows.length >= MAX_RESUME_LINES) return { grid, focus: null }
  const rows = [...cloneRows(grid.rows), blankRow()]
  return { grid: { rows, overflow: grid.overflow }, focus: { row: rows.length - 1, col: 0 } }
}

/** Moves to the next visible box, optionally adding a new line when advancing past the last box of an open code. */
export function nextSlot(
  grid: CodeGrid,
  row: number,
  col: number,
  expected: ExpectedCodeShape | null,
  autoAdd: boolean,
): { grid: CodeGrid; focus: SlotPos | null } {
  const slots = visibleSlotsForRow(grid, row, expected)
  if (col + 1 < slots) return { grid, focus: { row, col: col + 1 } }
  if (row + 1 < grid.rows.length) return { grid, focus: { row: row + 1, col: 0 } }
  const atExpectedEnd = expected !== null && row === expected.lines - 1 && col >= expected.lastWords - 1
  if (autoAdd && !atExpectedEnd && grid.rows.length < MAX_RESUME_LINES) return addLine(grid)
  return { grid, focus: null }
}

/** Moves back to the previous visible box, or null from Line 1, word 1. */
export function prevSlot(grid: CodeGrid, row: number, col: number, expected: ExpectedCodeShape | null): SlotPos | null {
  if (col > 0) return { row, col: col - 1 }
  if (row > 0) return { row: row - 1, col: visibleSlotsForRow(grid, row - 1, expected) - 1 }
  return null
}

/** Handles pasting text into `(row, col)`. Returns null when the paste is a single short word that the browser can insert natively. */
export function pasteIntoCell(
  grid: CodeGrid,
  row: number,
  col: number,
  pasted: string,
): { grid: CodeGrid; focus: SlotPos | null } | null {
  const capped = pasted.slice(0, MAX_CODE_TEXT)
  const trimmed = capped.trim()
  const parsed = readTyped(capped)
  const isMulti = parsed.length > 1 || /\s/.test(trimmed) || capped.length > MAX_SLOT_CHARS
  if (!isMulti) return null
  if (parsed.length === 0) return null
  return distributeWords(
    grid,
    row,
    col,
    parsed.map((token) => token.text),
  )
}

/** Handles typing, space-advance (including mobile soft keyboards), or multi-word fill into `(row, col)`. */
export function setCell(
  grid: CodeGrid,
  row: number,
  col: number,
  raw: string,
): { grid: CodeGrid; focus: SlotPos | null } {
  if (raw === '') {
    const rows = cloneRows(grid.rows)
    const target = rows[row]
    if (target !== undefined) target[col] = ''
    const allEmpty = rows.every((line) => line.every((cell) => cell.trim() === ''))
    return { grid: { rows, overflow: allEmpty ? [] : grid.overflow }, focus: null }
  }
  const capped = raw.slice(0, MAX_CODE_TEXT)
  const hasTrailingSpace = /\s$/.test(capped)
  const trimmed = capped.trim()
  if (trimmed === '') {
    const rows = cloneRows(grid.rows)
    const target = rows[row]
    if (target !== undefined) target[col] = ''
    return { grid: { rows, overflow: grid.overflow }, focus: null }
  }
  if (/\s/.test(trimmed)) {
    const parsed = readTyped(capped)
    if (parsed.length > 0) {
      return distributeWords(
        grid,
        row,
        col,
        parsed.map((token) => token.text),
      )
    }
  }
  const rows = cloneRows(grid.rows)
  const target = rows[row]
  if (target !== undefined) target[col] = trimmed.slice(0, MAX_SLOT_CHARS)
  const next = syncRowCount({ rows, overflow: grid.overflow })
  if (hasTrailingSpace) {
    return nextSlot(next, row, col, expectedShapeOf(next.rows), true)
  }
  return { grid: next, focus: null }
}

/** Replaces the word at 1-based `(line, place)` when the person clicks a "Did you mean" button. */
export function replaceCellWord(grid: CodeGrid, line: number, place: number, replacement: string): CodeGrid {
  const row = line - 1
  const col = place - 1
  if (row < 0 || row >= grid.rows.length || col < 0 || col >= WORDS_PER_LINE) return grid
  const rows = cloneRows(grid.rows)
  const target = rows[row]
  if (target !== undefined) target[col] = replacement
  return syncRowCount({ rows, overflow: grid.overflow })
}

/** True when the grid has no words typed in any box. */
export function isGridEmpty(grid: CodeGrid): boolean {
  return grid.overflow.length === 0 && grid.rows.every((row) => row.every((cell) => cell.trim() === ''))
}

/** Slot-aware analysis of the 6-box grid: preserves exact (line, place) coordinates for typos and gaps without shifting later
 *  lines into earlier lines, and delegates full contiguous codes straight to the frozen domain reader. */
export function analyseGrid(grid: CodeGrid): GridAnalysis {
  const words: TypedWord[] = []
  let lastActiveLine = 0
  grid.rows.forEach((row, rowIndex) => {
    const line = rowIndex + 1
    row.forEach((cell, colIndex) => {
      const place = colIndex + 1
      const parsed = readTyped(cell)
      if (parsed.length === 0) return
      lastActiveLine = Math.max(lastActiveLine, line)
      const slotKey = (rowIndex * WORDS_PER_LINE + colIndex) * 100
      parsed.forEach((token, tokenIndex) => {
        words.push({
          text: token.text,
          line,
          place,
          start: slotKey + tokenIndex,
          end: slotKey + tokenIndex + 1,
          listed: resumeWordNumber(token.text) !== null,
        })
      })
    })
  })
  grid.overflow.forEach((text, offset) => {
    const abs = MAX_GRID_WORDS + offset
    const line = Math.floor(abs / WORDS_PER_LINE) + 1
    const place = (abs % WORDS_PER_LINE) + 1
    lastActiveLine = Math.max(lastActiveLine, line)
    const key = abs * 100
    words.push({
      text,
      line,
      place,
      start: key,
      end: key + 1,
      listed: resumeWordNumber(text) !== null,
    })
  })

  if (words.length === 0) {
    return { words: [], chips: [], outcome: { kind: 'empty' }, expected: null }
  }

  const expected = expectedShapeOf(grid.rows)

  // Inspect each line from 1 to lastActiveLine in its own boxes.
  const lineWords = new Map<number, TypedWord[]>()
  for (const word of words) {
    const bucket = lineWords.get(word.line) ?? []
    bucket.push(word)
    lineWords.set(word.line, bucket)
  }

  // Line 1 raw numbers (only when all 6 boxes of Line 1 hold exactly 1 listed word each).
  const firstRowWords = lineWords.get(1) ?? []
  const firstExactSix =
    firstRowWords.length === WORDS_PER_LINE && firstRowWords.every((word, idx) => word.place === idx + 1 && word.listed)
  const firstMatches =
    firstExactSix &&
    lineChecks(
      firstRowWords.map((word) => resumeWordNumber(word.text) ?? 0),
      1,
      0,
      DATA_PER_LINE,
    )

  const chips: Chip[] = []
  let firstShortGap: { line: number; have: number; need: number } | null = null

  for (let line = 1; line <= lastActiveLine; line += 1) {
    const own = lineWords.get(line) ?? []
    const need = expected !== null && line === expected.lines ? expected.lastWords : WORDS_PER_LINE
    const sized = line === 1 || (expected !== null && line <= expected.lines)
    const places = new Set(own.map((word) => word.place))
    const filledInNeed = [...places].filter((place) => place <= need).length
    const hasGap =
      own.length !== places.size ||
      own.some((word) => word.place > need) ||
      own.some((word, idx) => word.place !== idx + 1)

    if (line < lastActiveLine && (own.length !== WORDS_PER_LINE || hasGap)) {
      firstShortGap ??= { line, have: Math.min(filledInNeed, WORDS_PER_LINE - 1), need: WORDS_PER_LINE }
    } else if (line === lastActiveLine && hasGap) {
      firstShortGap ??= { line, have: Math.min(filledInNeed, Math.max(0, need - 1)), need }
    }

    if (sized && (own.length < need || hasGap)) {
      const shownHave = hasGap ? Math.min(filledInNeed, Math.max(0, need - 1)) : own.length
      chips.push({ line, state: 'short', have: shownHave, need })
    } else if (line === 1) {
      const state: ChipState = !firstExactSix ? 'open' : firstMatches ? 'matches' : 'check'
      chips.push({ line, state, have: own.length, need })
    } else if (expected === null || line > expected.lines) {
      chips.push({ line, state: 'open', have: own.length, need })
    } else {
      const allListed = own.length === need && own.every((word) => word.listed)
      if (!allListed) {
        chips.push({ line, state: 'open', have: own.length, need })
      } else {
        const nums = own.map((word) => resumeWordNumber(word.text) ?? 0)
        const dataPart = nums.slice(0, need - 1)
        const check = nums[need - 1] ?? -1
        const state: ChipState = checkWordOf(dataPart, line, expected.data) === check ? 'matches' : 'check'
        chips.push({ line, state, have: own.length, need })
      }
    }
  }

  // Priority 1: unlisted words anywhere in the grid, keeping exact (line, place) coordinates.
  const unlisted = words.filter((word) => !word.listed)
  if (unlisted.length > 0) {
    const suggest = unlisted.length <= SUGGEST_FOR
    const marks = unlisted.map((word) => ({
      line: word.line,
      place: word.place,
      start: word.start,
      end: word.end,
      near: suggest ? nearestWords(word.text) : null,
    }))
    return { words, chips, outcome: { kind: 'unlisted', marks }, expected }
  }

  // Priority 2: a blank box left inside an earlier line or before a filled slot on the last line.
  if (firstShortGap !== null) {
    return {
      words,
      chips,
      outcome: { kind: 'shortLine', line: firstShortGap.line, have: firstShortGap.have, need: firstShortGap.need },
      expected,
    }
  }

  // Priority 3: contiguous grid — delegate directly to the frozen domain analyser.
  const domain = analyse(words.map((word) => word.text).join(' '))
  return { words, chips, outcome: domain.outcome, expected }
}
