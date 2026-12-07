// Unit suite code-words: row RW5 of ticket 60. Every person-facing string of the resume code, from all the files that hold
// them, is run through findBannedPhrases and the ticket's own list of words that make a promise. Placed in the UI because a
// domain test may not import packages/content. The strings are listed by their id in the ticket, filled with sample numbers
// and code words.
import { describe, expect, test } from 'vite-plus/test'
import type { Outcome } from '../../../packages/domain'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  RESUME_CANNOT,
  RESUME_CHECK_NOTE,
  RESUME_HEADING,
  RESUME_HOW_TO,
  RESUME_PRIVACY_NOTE,
  resumeCountText,
} from '../../../packages/sheets/index'
import { codeCardWords } from '../money/code-card-words'
import { RESUME_OPTION_LABEL, RESUME_OPTION_LINE } from '../week-sheet/section-options'
import { codeMessage, codeWords } from './code-words'

/** The strings of the stages built so far, by the ticket's id. */
function everyString(): [string, string][] {
  return [
    ['R1', codeCardWords.heading],
    ['R2', codeCardWords.intro],
    ['R3', resumeCountText(18, 3)],
    ['R4', codeCardWords.line(3)],
    ['R5', codeCardWords.select],
    ['R8', codeCardWords.warning],
    ['R9', codeCardWords.change],
    ['R10', codeCardWords.toSheet],
    ['R11', RESUME_CANNOT],
    ['R12', codeCardWords.fictional],
    ['R13', codeCardWords.blockName],
    ['R14', RESUME_OPTION_LABEL],
    ['R14', RESUME_OPTION_LINE],
    ['R15', RESUME_HEADING],
    ['R16', RESUME_HOW_TO],
    ['R17', RESUME_CHECK_NOTE],
    ['R18', RESUME_PRIVACY_NOTE],
    ['R20', codeWords.heading],
    ['R21', codeWords.intro],
    ['R22', codeWords.label],
    ['R23', codeWords.hint],
    ['R24', codeWords.read],
    ['R26', codeWords.clear],
    ['R27', codeWords.count(14)],
    ['R27', codeWords.count(1)],
    ['R28', codeWords.chipMatches(2)],
    ['R29', codeWords.chipCheck(3)],
    ['R30', codeWords.chipShort(3, 5, 6)],
    ['R30', codeWords.chipShort(2, 4, 5)],
    ['R31', codeWords.notAWord],
    ['R32', codeWords.empty],
    ['R33', codeWords.oneUnlisted(2, 3)],
    ['R34', codeWords.severalUnlisted(2)],
    ['R35', codeWords.didYouMean],
    ['R36', codeWords.suggestion('banana', 2, 3)],
    ['R37', codeWords.noneClose],
    ['R38', codeWords.oneLine(3)],
    ['R39', codeWords.someLines([3, 5])],
    ['R39', codeWords.someLines([3, 4, 5])],
    ['R40', codeWords.fewer(9, 7, 6)],
    ['R41', codeWords.shortLine(3, 5, 6)],
    ['R41', codeWords.shortLine(2, 4, 5)],
    ['R42', codeWords.more(9)],
    ['R43', codeWords.firstLine],
    ['R44', codeWords.unreadable],
    ['R45', codeWords.earlier],
    ['R46', codeWords.later],
    ['R47', codeWords.read47],
    ['R48', codeWords.prompt],
    ['R61', codeWords.fictional],
    ['R62', codeWords.another],
    ['R63', codeWords.resultHeading],
  ]
}

const PROMISES = /eligible|qualif|approved|guarantee|\bsafe\b|covered|all set/i
/** Nothing on screen or paper speaks of a feature that is not built yet. */
const NOT_BUILT = /\bsquare\b|\bQR\b|camera|scan/i

describe('the resume code words', () => {
  test('RW5: no string trips the banned phrases or promises anything', () => {
    for (const [id, text] of everyString()) {
      expect(findBannedPhrases(text), id).toEqual([])
      expect(text, id).not.toMatch(PROMISES)
    }
  })

  test('no string mentions a square, a QR code or a camera, which this stage does not build', () => {
    for (const [id, text] of everyString()) expect(text, id).not.toMatch(NOT_BUILT)
  })

  test('the strings are the ticket words, word for word', () => {
    expect(codeCardWords.heading).toBe('Keep my place')
    expect(resumeCountText(18, 3)).toBe('18 words in 3 lines')
    expect(codeWords.oneUnlisted(2, 3)).toBe(
      'Line 2, word 3 is not one of the code words. Check that word on my sheet.',
    )
    expect(codeWords.someLines([3, 5])).toBe(
      'Lines 3 and 5 do not match. Read each of those lines again, one word at a time. The other lines match.',
    )
    expect(codeWords.fewer(9, 7, 6)).toBe(
      'My code has 9 lines and I have 7. Check my sheet from line 6 on: a line may be missing there.',
    )
    // The four strings the owner's choice of the shorter code (2026-12-07) changed: lines of six, and a short last line.
    expect(codeWords.hint).toBe(
      'Six words to a line, and the last line can be shorter. Paste them all at once, or type them.',
    )
    expect(codeWords.chipShort(3, 5, 6)).toBe('Line 3: 5 of 6 words')
    expect(codeWords.chipShort(2, 4, 5)).toBe('Line 2: 4 of 5 words')
    expect(codeWords.empty).toBe('Type or paste my words first. They are on my week sheet, in lines of six.')
    expect(codeWords.shortLine(3, 5, 6)).toBe(
      'Line 3 is not finished. It has 5 of 6 words. Add the rest from my sheet.',
    )
    expect(codeWords.shortLine(2, 4, 5)).toBe(
      'Line 2 is not finished. It has 4 of 5 words. Add the rest from my sheet.',
    )
    expect(codeWords.count(1)).toBe('1 word so far')
    expect(codeWords.count(14)).toBe('14 words so far')
  })

  test('a message holds numbers only: every message with sample numbers has no word but the sentence', () => {
    const outcomes: Outcome[] = [
      { kind: 'empty' },
      { kind: 'unlisted', marks: [{ line: 2, place: 3, start: 0, end: 1, near: ['banana'] }] },
      {
        kind: 'unlisted',
        marks: [
          { line: 1, place: 1, start: 0, end: 1, near: [] },
          { line: 1, place: 2, start: 2, end: 3, near: [] },
        ],
      },
      { kind: 'shortLine', line: 3, have: 5, need: 6 },
      { kind: 'firstLine' },
      { kind: 'earlier' },
      { kind: 'later' },
      { kind: 'fewer', total: 9, have: 7, from: 6 },
      { kind: 'more', total: 9 },
      { kind: 'oneLine', line: 3 },
      { kind: 'someLines', lines: [3, 5] },
      { kind: 'unreadable' },
    ]
    for (const outcome of outcomes) {
      const message = codeMessage(outcome)
      expect(message).not.toBeNull()
      expect(message).not.toContain('banana')
    }
  })
})
