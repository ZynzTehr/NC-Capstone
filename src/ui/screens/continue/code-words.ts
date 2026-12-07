// src/ui/screens/continue/code-words.ts
// Every fixed string of the "Use my code" part of Continue my work (ticket 60, strings R20 to R24, R26 to R49 and R61 to R63).
// Strings and small functions only, so a test can read them all. A message never carries a word the person typed: it holds
// numbers only, and the code words of a suggestion. R25 and R50 to R60 belong to a later stage and are not here.
import type { Outcome } from '../../../packages/domain'

/** The numbers of lines as words: "3", "3 and 5", "3, 4 and 5". */
function listOf(numbers: readonly number[]): string {
  const names = numbers.map(String)
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

export const codeWords = {
  /** R20 */
  heading: 'Use my code',
  /** R21 */
  intro:
    'Type or paste the words from my sheet. Capital letters, spaces and line numbers do not matter. Nothing is saved on this computer.',
  /** R22 */
  label: 'My words',
  /** R23 */
  hint: 'Six words to a line, and the last line can be shorter. Paste them all at once, or type them.',
  /** R24 */
  read: 'Read my code',
  /** R26 */
  clear: 'Clear the words',
  /** R27 */
  count: (n: number): string => (n === 1 ? '1 word so far' : `${n} words so far`),
  /** R28 */
  chipMatches: (n: number): string => `Line ${n} matches`,
  /** R29 */
  chipCheck: (n: number): string => `Line ${n}: check it`,
  /** R30 */
  chipShort: (n: number, k: number, m: number): string => `Line ${n}: ${k} of ${m} words`,
  /** The neutral chip of a line that is not judged yet is the card's own "Line {n}" (R4). */
  chipOpen: (n: number): string => `Line ${n}`,
  /** R31 */
  notAWord: 'not a code word',
  /** R32 */
  empty: 'Type or paste my words first. They are on my week sheet, in lines of six.',
  /** R33 */
  oneUnlisted: (line: number, place: number): string =>
    `Line ${line}, word ${place} is not one of the code words. Check that word on my sheet.`,
  /** R34 */
  severalUnlisted: (n: number): string =>
    `${n} words are not code words. Each is marked in the list below, with its line and place.`,
  /** R35 */
  didYouMean: 'Did you mean',
  /** R36 */
  suggestion: (word: string, line: number, place: number): string => `Use ${word} for line ${line}, word ${place}`,
  /** R37 */
  noneClose: 'No code word is close to it.',
  /** R38 */
  oneLine: (n: number): string =>
    `Line ${n} does not match. Read line ${n} again, one word at a time. The other lines match.`,
  /** R39 */
  someLines: (lines: readonly number[]): string =>
    `Lines ${listOf(lines)} do not match. Read each of those lines again, one word at a time. The other lines match.`,
  /** R40 */
  fewer: (total: number, have: number, from: number): string =>
    `My code has ${total} lines and I have ${have}. Check my sheet from line ${from} on: a line may be missing there.`,
  /** R41 */
  shortLine: (n: number, k: number, m: number): string =>
    `Line ${n} is not finished. It has ${k} of ${m} words. Add the rest from my sheet.`,
  /** R42 */
  more: (total: number): string =>
    `That is more words than this code has. This code has ${total} lines. Check that I did not type a line twice.`,
  /** R43 */
  firstLine: 'Line 1 does not match, so the number of lines is not known yet. Read line 1 again.',
  /** R44 */
  unreadable:
    'Every line matches, but the numbers inside cannot be read. The code may be damaged. My printed sheet still has my numbers: I can type its values instead.',
  /** R45 */
  earlier:
    'This code was made by an earlier version of this site and cannot be read here. My printed sheet still has my numbers: I can type its values instead.',
  /** R46 */
  later:
    'This code was made by a different version of this site and cannot be read here. My printed sheet still has my numbers: I can type its values instead.',
  /** R47 */
  read47: 'My code was read.',
  /** R48 */
  prompt:
    'Compare these figures with the Check line on my sheet. If they differ, this code may be from a different day than my sheet.',
  /** R61 */
  fictional: "Fictional example: these figures come from an example's code.",
  /** R62 */
  another: 'Use a different code',
  /** R63 */
  resultHeading: 'What my code rebuilds to',
}

/** The one message for what could not be read, or null for a code that was read. */
export function codeMessage(outcome: Outcome): string | null {
  switch (outcome.kind) {
    case 'empty':
      return codeWords.empty
    case 'unlisted': {
      const [only] = outcome.marks
      return outcome.marks.length === 1 && only !== undefined
        ? codeWords.oneUnlisted(only.line, only.place)
        : codeWords.severalUnlisted(outcome.marks.length)
    }
    case 'shortLine':
      return codeWords.shortLine(outcome.line, outcome.have, outcome.need)
    case 'firstLine':
      return codeWords.firstLine
    case 'earlier':
      return codeWords.earlier
    case 'later':
      return codeWords.later
    case 'fewer':
      return codeWords.fewer(outcome.total, outcome.have, outcome.from)
    case 'more':
      return codeWords.more(outcome.total)
    case 'oneLine':
      return codeWords.oneLine(outcome.line)
    case 'someLines':
      return codeWords.someLines(outcome.lines)
    case 'unreadable':
      return codeWords.unreadable
    case 'read':
      return null
    default:
      return outcome satisfies never
  }
}
