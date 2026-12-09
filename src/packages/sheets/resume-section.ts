// src/packages/sheets/resume-section.ts
// The resume code's words that the money picture's card and the printed week sheet say once (ticket 60, strings R3 and R11),
// and the section of the sheet that carries the code.
import { compactOf, encodeResume, type ExampleId, type ReturnValues } from '../domain'
import type { Block, SheetSection } from './types'

/** R3. */
export function resumeCountText(words: number, lines: number): string {
  return `${words} words in ${lines} lines`
}

/** R11. In place of the words, on the card and on the sheet, when no code can be made. */
export const RESUME_CANNOT = 'These numbers do not fit in a code. My week sheet still prints them.'

const paragraph = (text: string): Block => ({ kind: 'paragraph', text })

/** R15 */
export const RESUME_HEADING = 'My code to continue later'
/** R16d (stage D; it replaced R16, which did not mention the square). */
export const RESUME_HOW_TO =
  'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words, or choose Scan a code and hold this square to the camera. Capital letters, spaces and the line numbers do not matter.'
/** R17 */
export const RESUME_CHECK_NOTE =
  'The last word of each line checks that line. If the site points to a line, read that line again on this paper.'
/** R18d (stage D; it replaced R18). */
export const RESUME_PRIVACY_NOTE =
  'Keep this sheet private. Anyone who sees these words or this square can read the numbers in them.'
/** R16 and R18, the stage C notes, which speak of the words only: the Copy by hand view prints these, because it has no square. */
export const RESUME_HOW_TO_WORDS =
  'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.'
export const RESUME_PRIVACY_NOTE_WORDS =
  'Keep this sheet private. Anyone who sees these words can read the numbers in them.'
/** R19: printed under the square. */
export const RESUME_SQUARE_CAPTION = 'The same code as a square'

/** The boxed section that carries the code: the count, the numbered lines of words and the square after them, how to use them, what the last word of a
 *  line does and a note to keep the sheet private. The code is made from the same return values as the return block, so
 *  the two never disagree. Numbers that cannot be coded give R11 in the place of the words, and nothing is cut down. R11 says
 *  the sheet still prints the numbers, which is the return block's work: with that block off, a sheet that cannot be coded
 *  has no section, so it never promises what it does not print. */
export function resumeSection(
  values: ReturnValues,
  fictional: ExampleId | null,
  printsReturnValues: boolean,
): SheetSection | null {
  const code = encodeResume(values, fictional)
  if (!code.ok && !printsReturnValues) return null
  const blocks: Block[] = code.ok
    ? [
        paragraph(resumeCountText(code.words.length, code.lines.length)),
        { kind: 'code', lines: code.lines, square: compactOf(code.words) },
        { kind: 'paragraph', text: RESUME_HOW_TO, copyText: RESUME_HOW_TO_WORDS },
        paragraph(RESUME_CHECK_NOTE),
        { kind: 'paragraph', text: RESUME_PRIVACY_NOTE, copyText: RESUME_PRIVACY_NOTE_WORDS },
      ]
    : [paragraph(RESUME_CANNOT)]
  return { id: 'resumeCode', heading: RESUME_HEADING, boxed: true, copyByHand: true, blocks }
}
