// src/packages/domain/resume-text.ts
// What a person typed or pasted, read as a resume code (ticket 60, decisions 9). Nothing here holds a sentence: the
// outcome is a kind and numbers, and the only words in it are code words from the list. A screen chooses the wording, so
// a typed word is never echoed in a message.
import { assertNever } from './assert-never'
import type { ReturnValues } from './return-values'
import type { ExampleId } from './types'
import {
  checkWordOf,
  dataWordsOf,
  headerOf,
  judgeNumbers,
  lineChecks,
  resumeWordNumber,
  shapeOf,
  DATA_PER_LINE,
  MAX_RESUME_LINES,
  RESUME_VERSION,
  WORDS_PER_LINE,
  type Judgement,
} from './resume-code'
import { RESUME_WORDS } from './resume-words'

/** One word of the typed text. `line` and `place` count from 1 and are where the word falls when the words are cut into
 *  lines of six by their order. `start` and `end` are its place in the text, for a replacement. */
export type TypedWord = { text: string; line: number; place: number; start: number; end: number; listed: boolean }

/** `open` is a line that is not judged (yet). */
export type ChipState = 'matches' | 'check' | 'short' | 'open'
/** `have` is the words typed in the line, and `need` the words the line has: six, or fewer for the last line of a code
 *  whose line 1 checks. */
export type Chip = { line: number; state: ChipState; have: number; need: number }

/** A word that is not on the list, with the code words nearest to it, nearest first, at most three. `near` is null when the
 *  words were not searched: a text with more than `SUGGEST_FOR` unlisted words gets the marks and no suggestions, so a
 *  whole pasted page costs one pass and draws no buttons. */
export type UnlistedMark = { line: number; place: number; start: number; end: number; near: string[] | null }

export type Outcome =
  | { kind: 'empty' }
  | { kind: 'unlisted'; marks: UnlistedMark[] }
  | { kind: 'shortLine'; line: number; have: number; need: number }
  | { kind: 'firstLine' }
  | { kind: 'earlier' }
  | { kind: 'later' }
  | { kind: 'fewer'; total: number; have: number; from: number }
  | { kind: 'more'; total: number }
  | { kind: 'oneLine'; line: number }
  | { kind: 'someLines'; lines: number[] }
  | { kind: 'unreadable' }
  | { kind: 'read'; values: ReturnValues; fictional: ExampleId | null }

export type Analysis = { words: TypedWord[]; chips: Chip[]; outcome: Outcome }

const NEAR = 2
const MOST_NEAR = 3
/** Suggestions are given only when this many words or fewer are not on the list: enough for the typing slips of a hand copy
 *  of a code, few enough that a pasted page is marked in one pass. */
export const SUGGEST_FOR = 8
const TOKEN = /[\p{L}\p{M}]+|\p{Nd}+/gu

/** The words of the text: runs of letters in order, lower case. Digits and every other mark only separate words, and the
 *  word "line" straight before a number is the sheet's "Line 1:" and is skipped. */
export function readTyped(text: string): { text: string; start: number; end: number }[] {
  const tokens = [...text.matchAll(TOKEN)].map((match) => ({
    text: match[0],
    start: match.index ?? 0,
    end: (match.index ?? 0) + match[0].length,
  }))
  const words: { text: string; start: number; end: number }[] = []
  tokens.forEach((token, at) => {
    if (/^\p{Nd}/u.test(token.text)) return
    const lower = token.text.toLowerCase()
    const next = tokens[at + 1]
    if (lower === 'line' && next !== undefined && /^\p{Nd}/u.test(next.text)) return
    words.push({ text: lower, start: token.start, end: token.end })
  })
  return words
}

/** The edit distance between two words with one-letter changes, insertions, deletions and swaps of neighbours each
 *  counting as one. Null when it is more than `limit`. */
function distance(a: string, b: string, limit: number): number | null {
  if (Math.abs(a.length - b.length) > limit) return null
  const rows: number[][] = []
  for (let i = 0; i <= a.length; i++) {
    const row: number[] = []
    for (let j = 0; j <= b.length; j++) {
      if (i === 0) {
        row.push(j)
        continue
      }
      if (j === 0) {
        row.push(i)
        continue
      }
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1
      let best = Math.min((rows[i - 1]?.[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (rows[i - 1]?.[j - 1] ?? 0) + cost)
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1))
        best = Math.min(best, (rows[i - 2]?.[j - 2] ?? 0) + 1)
      row.push(best)
    }
    rows.push(row)
  }
  const found = rows[a.length]?.[b.length] ?? limit + 1
  return found > limit ? null : found
}

/** The code words within two single-letter changes of the word, nearest first and then in list order, at most three. */
export function nearestWords(word: string): string[] {
  const found: { word: string; distance: number }[] = []
  for (const candidate of RESUME_WORDS) {
    const away = distance(word, candidate, NEAR)
    if (away !== null) found.push({ word: candidate, distance: away })
  }
  return found
    .toSorted((a, b) => a.distance - b.distance)
    .slice(0, MOST_NEAR)
    .map((entry) => entry.word)
}

/** One chip for each line typed. A line is judged when its words are on the list; the other lines of a code are judged only
 *  once line 1 checks and says it is this version, because only then is the number of lines, and the size of the last line,
 *  known. A number of null is a word that is not on the list. A line is called short only when its size is known: line 1 always
 *  has six words, and the others only once line 1 checks. Before that a partial line is simply open. */
function chipsFor(words: readonly TypedWord[], numbers: readonly (number | null)[]): Chip[] {
  const lines = Math.ceil(words.length / WORDS_PER_LINE)
  const listed = (from: number, to: number): number[] | null => {
    const own = numbers.slice(from, to)
    return own.length === to - from && own.every((entry) => entry !== null) ? own.map((entry) => entry ?? 0) : null
  }
  const first = listed(0, WORDS_PER_LINE)
  const header = first === null ? null : headerOf(first[0] ?? 0)
  const firstMatches = first !== null && lineChecks(first, 1, 0, DATA_PER_LINE)
  const judging = firstMatches && header !== null && header.version === RESUME_VERSION && header.count >= DATA_PER_LINE
  const data = judging && first !== null ? dataWordsOf(first) : 0
  const shape = shapeOf(data)
  const known = judging && shape.lines <= MAX_RESUME_LINES ? { data, ...shape } : null
  const chips: Chip[] = []
  for (let line = 1; line <= lines; line++) {
    const start = (line - 1) * WORDS_PER_LINE
    const have = Math.min(WORDS_PER_LINE, words.length - start)
    const need = known !== null && line === known.lines ? known.lastWords : WORDS_PER_LINE
    const sized = line === 1 || (known !== null && line <= known.lines)
    if (sized && have < need) {
      chips.push({ line, state: 'short', have, need })
    } else if (line === 1) {
      chips.push({ line, state: first === null ? 'open' : firstMatches ? 'matches' : 'check', have, need })
    } else if (known === null || line > known.lines) {
      chips.push({ line, state: 'open', have, need })
    } else {
      const own = listed(start, start + need - 1)
      const check = numbers[start + need - 1] ?? null
      const state: ChipState =
        own === null || check === null ? 'open' : checkWordOf(own, line, known.data) === check ? 'matches' : 'check'
      chips.push({ line, state, have, need })
    }
  }
  return chips
}

function outcomeOf(judged: Judgement): Outcome {
  switch (judged.kind) {
    case 'short':
      return { kind: 'shortLine', line: 1, have: judged.have, need: WORDS_PER_LINE }
    case 'firstLine':
    case 'earlier':
    case 'later':
    case 'unreadable':
      return { kind: judged.kind }
    case 'more':
      return { kind: 'more', total: judged.total }
    case 'fewer':
      return { kind: 'fewer', total: judged.total, have: judged.have, from: judged.from }
    case 'shortLine':
      return { kind: 'shortLine', line: judged.line, have: judged.have, need: judged.need }
    case 'lines':
      return judged.bad.length === 1
        ? { kind: 'oneLine', line: judged.bad[0] ?? 1 }
        : { kind: 'someLines', lines: judged.bad }
    case 'read':
      return { kind: 'read', values: judged.values, fictional: judged.fictional }
    default:
      return assertNever(judged)
  }
}

/** Reads the text and says what is wrong with it, or gives the values. The first problem of decision 9's order is the
 *  outcome; the chips say which lines match. Nothing here throws, whatever the text. */
export function analyse(text: string): Analysis {
  const typed = readTyped(text)
  const words: TypedWord[] = typed.map((word, at) => ({
    ...word,
    line: Math.floor(at / WORDS_PER_LINE) + 1,
    place: (at % WORDS_PER_LINE) + 1,
    listed: resumeWordNumber(word.text) !== null,
  }))
  if (words.length === 0) return { words, chips: [], outcome: { kind: 'empty' } }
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
    const partial = words.map((word) => resumeWordNumber(word.text))
    return { words, chips: chipsFor(words, partial), outcome: { kind: 'unlisted', marks } }
  }
  const numbers = words.map((word) => resumeWordNumber(word.text) ?? 0)
  return { words, chips: chipsFor(words, numbers), outcome: outcomeOf(judgeNumbers(numbers)) }
}

/** The text with the characters from `start` to `end` replaced by `word`: how a suggestion takes the place of a typed word. */
export function replaceWord(text: string, start: number, end: number, word: string): string {
  return text.slice(0, start) + word + text.slice(end)
}
