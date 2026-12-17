// Unit suite code-words: row RW5 of ticket 60. Every person-facing string of the resume code, from all the files that hold
// them, is run through findBannedPhrases and the ticket's own list of words that make a promise. Placed in the UI because a
// domain test may not import packages/content. The strings are listed by their id in the ticket, filled with sample numbers
// and code words.
import { describe, expect, test } from 'vite-plus/test'
import type { Outcome } from '../domain'
import { findBannedPhrases } from '../content/banned-phrases'
import {
  RESUME_CANNOT,
  RESUME_CHECK_NOTE,
  RESUME_HEADING,
  RESUME_HOW_TO,
  RESUME_PRIVACY_NOTE,
  RESUME_SQUARE_CAPTION,
  resumeCountText,
} from '../sheets/index'
import { SQUARE_NAME } from '../design/primitives/qr-square-words'
import { codeCardWords } from '../design/primitives/code-card-words'
import { ABOUT_LICENCES_LINK, ABOUT_QR_LINE } from '../features/utility/about-words'
import { RESUME_OPTION_LABEL, RESUME_OPTION_LINE } from '../features/sheets-print/section-options'
import { codeMessage, codeWords } from '../features/resume/code-words'

/** The strings of the stages built so far, by the ticket's id. A row whose id ends in d is the string of stage D that replaced the
 *  row of the same number, so the replaced strings (R8, R14's line, R16, R18, R21) are no longer on any screen and are not here. */
function everyString(): [string, string][] {
  return [
    ['R1', codeCardWords.heading],
    ['R2', codeCardWords.intro],
    ['R3', resumeCountText(18, 3)],
    ['R4', codeCardWords.line(3)],
    ['R5', codeCardWords.select],
    ['R6', codeCardWords.square],
    ['R7', SQUARE_NAME],
    ['R8d', codeCardWords.warning],
    ['R9', codeCardWords.change],
    ['R10', codeCardWords.toSheet],
    ['R11', RESUME_CANNOT],
    ['R12', codeCardWords.fictional],
    ['R13', codeCardWords.blockName],
    ['R14', RESUME_OPTION_LABEL],
    ['R14d', RESUME_OPTION_LINE],
    ['R15', RESUME_HEADING],
    ['R16d', RESUME_HOW_TO],
    ['R17', RESUME_CHECK_NOTE],
    ['R18d', RESUME_PRIVACY_NOTE],
    ['R19', RESUME_SQUARE_CAPTION],
    ['R20', codeWords.heading],
    ['R21d', codeWords.intro],
    ['R22', codeWords.label],
    ['R23', codeWords.hint],
    ['grid-add', codeWords.addLine],
    ['grid-line', codeWords.lineHeading(2)],
    ['grid-slot', `${codeWords.slotPrefix(2)}3`],
    ['R24', codeWords.read],
    ['R25', codeWords.scan],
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
    ['R50', codeWords.cameraNote],
    ['R51', codeWords.looking],
    ['R52', codeWords.stop],
    ['R53', codeWords.statusLooking],
    ['R54', codeWords.statusRead],
    ['R55', codeWords.viewName],
    ['R56', codeWords.notCode],
    ['R57', codeWords.refused],
    ['R58', codeWords.unsupported],
    ['R59', codeWords.statusStopped],
    ['R60', ABOUT_QR_LINE],
    ['R64', ABOUT_LICENCES_LINK],
    ['R61', codeWords.fictional],
    ['R62', codeWords.another],
    ['R63', codeWords.resultHeading],
  ]
}

const PROMISES = /eligible|qualif|approved|guarantee|\bsafe\b|covered|all set/i
describe('the resume code words', () => {
  test('RW5: no string trips the banned phrases or promises anything', () => {
    for (const [id, text] of everyString()) {
      expect(findBannedPhrases(text), id).toEqual([])
      expect(text, id).not.toMatch(PROMISES)
    }
  })

  test('the strings of stage D are the ticket words, word for word', () => {
    expect(codeCardWords.square).toBe('The same code as a square. Continue my work can read it with a camera.')
    expect(SQUARE_NAME).toBe('A square code that holds the same numbers as the words')
    expect(codeCardWords.warning).toBe(
      'Anyone who sees these words or this square can read the numbers in them. They are not a password.',
    )
    expect(RESUME_OPTION_LINE).toBe(
      'My words and a square, made from the same values as the return values. Leave them off a sheet meant for a helper.',
    )
    expect(RESUME_HOW_TO).toBe(
      'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words, or choose Scan a code and hold this square to the camera. Capital letters, spaces and the line numbers do not matter.',
    )
    expect(RESUME_PRIVACY_NOTE).toBe(
      'Keep this sheet private. Anyone who sees these words or this square can read the numbers in them.',
    )
    expect(RESUME_SQUARE_CAPTION).toBe('The same code as a square')
    expect(codeWords.intro).toBe(
      'Type or paste the words from my sheet, one word in each box, or choose Scan a code to read the square. Capital letters do not matter. Nothing is kept on this device.',
    )
    expect(codeWords.scan).toBe('Scan a code')
    expect(codeWords.cameraNote).toBe(
      'The camera is only used to read the square. This page does not record or send what it sees. My browser will ask me first.',
    )
    expect(codeWords.looking).toBe('Point the camera at the square on my sheet or screen. Hold it still.')
    expect(codeWords.stop).toBe('Stop the camera')
    expect(codeWords.statusLooking).toBe('Looking for a code.')
    expect(codeWords.statusRead).toBe('Code read. The camera is off.')
    expect(codeWords.viewName).toBe('Camera view for reading a code')
    expect(codeWords.notCode).toBe(
      'That square is not a code from this site. Point the camera at the square on my sheet.',
    )
    expect(codeWords.refused).toBe(
      'The camera did not open. It may be blocked for this site, or this device may have none. I can type my words instead.',
    )
    expect(codeWords.unsupported).toBe('This browser cannot scan here. I can type my words instead.')
    expect(codeWords.statusStopped).toBe('The camera is off.')
    expect(ABOUT_QR_LINE).toBe(
      'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).',
    )
    expect(ABOUT_LICENCES_LINK).toBe('The licences of the code and the type this site uses (opens in a new tab)')
  })

  test('the strings that stage D replaced are gone from every file that holds a string', () => {
    const texts = everyString().map(([, text]) => text)
    for (const old of [
      'Anyone who sees these words can read the numbers in them. They are not a password.',
      'My words, made from the same values as the return values. Leave them off a sheet meant for a helper.',
      'Keep this sheet private. Anyone who sees these words can read the numbers in them.',
      'Type or paste the words from my sheet. Capital letters, spaces and line numbers do not matter. Nothing is saved on this computer.',
    ]) {
      expect(texts, old).not.toContain(old)
    }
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
    // The hint for the 6-box-per-line word grid, plus the other strings for lines of six and a short last line.
    expect(codeWords.hint).toBe(
      'Six words to a line, in order from left to right. Press Space or Enter for the next box, or paste them all into box 1.',
    )
    expect(codeWords.addLine).toBe('Add another line')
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
