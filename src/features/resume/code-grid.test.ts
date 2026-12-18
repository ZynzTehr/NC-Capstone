// Unit suite code-grid: pure state, keyboard/paste navigation, Line 1 auto-expansion, gap handling and domain parity for
// the 6-box-per-line word grid on Continue my work.
import { describe, expect, test } from 'vite-plus/test'
import { encodeResume, MAX_RESUME_LINES, reneeExampleSession, toReturnValues, WORDS_PER_LINE } from '../../domain'
import { prdDanaSession } from '../../domain/fixtures'
import {
  addLine,
  analyseGrid,
  emptyGrid,
  expectedShapeOf,
  gridFromWords,
  isGridEmpty,
  MAX_GRID_WORDS,
  nextSlot,
  pasteIntoCell,
  prevSlot,
  replaceCellWord,
  setCell,
  slotId,
  visibleSlotsForRow,
} from './code-grid'

function wordsFor(session: typeof prdDanaSession): string[] {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  const code = encodeResume(values, session.fictional)
  if (!code.ok) throw new Error(code.reason)
  return code.words
}

const DANA_WORDS = wordsFor(prdDanaSession)
const RENEE_WORDS = wordsFor(reneeExampleSession)

describe('code-grid state and navigation', () => {
  test('starts with one blank 6-word line and stable slot ids', () => {
    const grid = emptyGrid()
    expect(grid.rows).toHaveLength(1)
    expect(grid.rows[0]).toHaveLength(WORDS_PER_LINE)
    expect(isGridEmpty(grid)).toBe(true)
    expect(slotId(1, 1)).toBe('code-word-1-1')
    expect(slotId(2, 6)).toBe('code-word-2-6')
    expect(analyseGrid(grid).outcome).toEqual({ kind: 'empty' })
  })

  test('typing a word followed by a space stores the word and advances focus to the next box', () => {
    const first = setCell(emptyGrid(), 0, 0, 'basalt ')
    expect(first.grid.rows[0]?.[0]).toBe('basalt')
    expect(first.focus).toEqual({ row: 0, col: 1 })
    const second = setCell(first.grid, 0, 1, 'balloon ')
    expect(second.grid.rows[0]?.[1]).toBe('balloon')
    expect(second.focus).toEqual({ row: 0, col: 2 })
  })

  test('completing Line 1 of Dana automatically opens Lines 2 and 3', () => {
    let grid = emptyGrid()
    for (let col = 0; col < 5; col += 1) {
      grid = setCell(grid, 0, col, DANA_WORDS[col] ?? '').grid
      expect(grid.rows).toHaveLength(1)
    }
    const doneLine1 = setCell(grid, 0, 5, `${DANA_WORDS[5] ?? ''} `)
    expect(doneLine1.grid.rows).toHaveLength(3)
    expect(doneLine1.focus).toEqual({ row: 1, col: 0 })
    expect(expectedShapeOf(doneLine1.grid.rows)).toMatchObject({ lines: 3, lastWords: 6 })
  })

  test('Add another line appends a row up to MAX_RESUME_LINES and focuses its first box', () => {
    const added = addLine(emptyGrid())
    expect(added.grid.rows).toHaveLength(2)
    expect(added.focus).toEqual({ row: 1, col: 0 })

    let full = emptyGrid()
    for (let i = 1; i < MAX_RESUME_LINES; i += 1) full = addLine(full).grid
    expect(full.rows).toHaveLength(MAX_RESUME_LINES)
    expect(addLine(full).focus).toBeNull()
  })

  test('nextSlot auto-adds a line at box 6 of an open code, and stops at the end of a known-length code', () => {
    const open = setCell(emptyGrid(), 0, 5, 'abalone').grid
    const advanced = nextSlot(open, 0, 5, null, true)
    expect(advanced.grid.rows).toHaveLength(2)
    expect(advanced.focus).toEqual({ row: 1, col: 0 })

    const dana = gridFromWords(DANA_WORDS)
    const expected = expectedShapeOf(dana.rows)
    const atEnd = nextSlot(dana, 2, 5, expected, true)
    expect(atEnd.grid.rows).toHaveLength(3)
    expect(atEnd.focus).toBeNull()
  })

  test('prevSlot steps back across boxes and rows and stops at Line 1 word 1', () => {
    const grid = gridFromWords(DANA_WORDS)
    const expected = expectedShapeOf(grid.rows)
    expect(prevSlot(grid, 0, 0, expected)).toBeNull()
    expect(prevSlot(grid, 0, 3, expected)).toEqual({ row: 0, col: 2 })
    expect(prevSlot(grid, 1, 0, expected)).toEqual({ row: 0, col: 5 })
  })

  test('visibleSlotsForRow trims the final line to expected.lastWords when Line 1 validates unless later slots hold text', () => {
    const values = toReturnValues(prdDanaSession)
    if (values === null) throw new Error('no values')
    // Shift start date so the encoded code has a short last line, or verify directly with a custom expected shape.
    const grid = addLine(addLine(emptyGrid()).grid).grid
    const shortShape = { data: 13, lines: 3, lastData: 3, lastWords: 4 }
    expect(visibleSlotsForRow(grid, 0, shortShape)).toBe(6)
    expect(visibleSlotsForRow(grid, 2, shortShape)).toBe(4)
    const typedLate = setCell(grid, 2, 4, 'abalone').grid
    expect(visibleSlotsForRow(typedLate, 2, shortShape)).toBe(5)
  })
})

describe('pasting and filling multi-word codes', () => {
  test('pasting Dana with line numbers and newlines distributes into 3 rows of 6 and reads cleanly', () => {
    const pasted = [
      `Line 1: ${DANA_WORDS.slice(0, 6).join(' ')}`,
      `Line 2: ${DANA_WORDS.slice(6, 12).join(' ')}`,
      `Line 3: ${DANA_WORDS.slice(12, 18).join(' ')}`,
    ].join('\n')
    const result = pasteIntoCell(emptyGrid(), 0, 0, pasted)
    expect(result).not.toBeNull()
    if (result === null) return
    expect(result.grid.rows).toEqual([DANA_WORDS.slice(0, 6), DANA_WORDS.slice(6, 12), DANA_WORDS.slice(12, 18)])
    const analysis = analyseGrid(result.grid)
    expect(analysis.outcome.kind).toBe('read')
    expect(analysis.chips.every((chip) => chip.state === 'matches')).toBe(true)
  })

  test('pasting a shorter code into box 1 replaces an earlier longer code cleanly', () => {
    const dana = gridFromWords(DANA_WORDS)
    const replaced = setCell(dana, 0, 0, RENEE_WORDS.join(' '))
    expect(replaced.grid.rows).toHaveLength(2)
    expect(replaced.grid.rows.flat()).toEqual(RENEE_WORDS)
    expect(analyseGrid(replaced.grid).outcome.kind).toBe('read')
  })

  test('pasting one line into Line 2 box 1 preserves Line 1', () => {
    const withLine1 = setCell(emptyGrid(), 0, 0, DANA_WORDS.slice(0, 6).join(' ')).grid
    const pastedLine2 = pasteIntoCell(withLine1, 1, 0, DANA_WORDS.slice(6, 12).join(' '))
    expect(pastedLine2).not.toBeNull()
    if (pastedLine2 === null) return
    expect(pastedLine2.grid.rows[0]).toEqual(DANA_WORDS.slice(0, 6))
    expect(pastedLine2.grid.rows[1]).toEqual(DANA_WORDS.slice(6, 12))
  })

  test('oversized paste caps mounted rows at MAX_RESUME_LINES and still rejects via overflow', () => {
    const huge = [...DANA_WORDS, ...Array.from({ length: MAX_GRID_WORDS }, () => 'abalone')]
    const grid = gridFromWords(huge)
    expect(grid.rows).toHaveLength(MAX_RESUME_LINES)
    expect(grid.overflow.length).toBeGreaterThan(0)
    const analysis = analyseGrid(grid)
    expect(analysis.outcome).toEqual({ kind: 'more', total: 3 })
  })
})

describe('slot-aware typo, gap, and error reporting', () => {
  test('a typo keeps its exact (line, place) even when an earlier box is blank, and replaceCellWord fixes that exact slot', () => {
    let grid = emptyGrid()
    grid = setCell(grid, 0, 0, 'basalt').grid
    // box 2 left blank
    grid = setCell(grid, 0, 2, 'brusk').grid
    const analysis = analyseGrid(grid)
    expect(analysis.outcome.kind).toBe('unlisted')
    if (analysis.outcome.kind !== 'unlisted') return
    expect(analysis.outcome.marks[0]).toMatchObject({ line: 1, place: 3 })
    expect(analysis.outcome.marks[0]?.near).toContain('brush')

    const fixed = replaceCellWord(grid, 1, 3, 'brush')
    expect(fixed.rows[0]?.[2]).toBe('brush')
    expect(fixed.rows[0]?.[1]).toBe('')
  })

  test('leaving a box blank on Line 1 does not steal words from Line 2', () => {
    let grid = gridFromWords(DANA_WORDS)
    grid = setCell(grid, 0, 4, '').grid // clear Line 1, word 5
    const analysis = analyseGrid(grid)
    expect(analysis.outcome).toEqual({ kind: 'shortLine', line: 1, have: 5, need: 6 })
    expect(analysis.chips[0]).toEqual({ line: 1, state: 'short', have: 5, need: 6 })
    // Line 2 words stay tagged as line 2, not shifted into line 1.
    expect(analysis.words.filter((word) => word.line === 1)).toHaveLength(5)
    expect(analysis.words.filter((word) => word.line === 2)).toHaveLength(6)
  })

  test('hostile HTML/markup typed into one slot never echoes raw markup in analysed word text', () => {
    const grid = setCell(emptyGrid(), 0, 0, '<bold>alpha=1</bold>').grid
    const analysis = analyseGrid(grid)
    expect(analysis.words.map((word) => word.text).join(' ')).not.toContain('<bold>')
    expect(analysis.outcome.kind).toBe('unlisted')
  })
})
