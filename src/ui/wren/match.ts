// src/ui/wren/match.ts
// The matcher (ticket 58, decisions 4 and 5). Scripted: it scores what a person typed against the written entries and
// returns an entry id, a refusal or none. No React, no CSS import, no library, no model. Nothing it is given is kept.
import { ENTRIES, isOnScreen, type Entry } from './answers'
import type { WrenScreen } from './targets'
import type { RefusalId } from './wren-words'

/** The question box takes this many characters and the matcher is never given more. */
export const MAX_QUESTION = 120

/** The least score that answers. */
export const MIN_SCORE = 3

/** A second entry this close to the best is offered once as "Did you mean". */
const NEAR = 0.7

const STOP_WORDS = new Set(
  'the a an is are do does did i my me we you your what how to of it this that in on for can where why and or mean means so be am at with there about please'.split(
    ' ',
  ),
)

/** The text as plain words: lower case, an apostrophe dropped, anything that is not a letter or digit a space. An accented
 *  letter is not folded, so it splits a word. */
export function plain(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/['’]/g, '')
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** A word of five letters or more loses an ending: ing, ed, es or s. */
export function stem(word: string): string {
  return word.length > 4 ? word.replace(/(ing|ed|es|s)$/, '') : word
}

/** The stemmed words of a text, stop words included. */
export function tokens(text: string): string[] {
  const words = plain(text)
  return words === '' ? [] : words.split(' ').map(stem)
}

/** The words a phrase or a text is weighed by: its tokens without the stop words and the single letters. */
function significant(words: readonly string[]): string[] {
  return words.filter((word) => !STOP_WORDS.has(word) && word.length > 1)
}

function hasPhrase(text: readonly string[], phrase: readonly string[]): boolean {
  if (phrase.length === 0) return false
  for (let from = 0; from + phrase.length <= text.length; from += 1) {
    if (phrase.every((word, at) => text[from + at] === word)) return true
  }
  return false
}

/** An entry as the matcher reads it: its phrases as tokens, its word bag and the significant words of its chip. */
type Prepared = { entry: Entry; phrases: string[][]; bag: Set<string>; chip: string[] }

function prepare(entry: Entry): Prepared {
  const phrases = entry.keywords.map(tokens)
  return {
    entry,
    phrases,
    bag: new Set(phrases.flatMap(significant)),
    chip: significant(tokens(entry.chip)),
  }
}

const PREPARED: readonly Prepared[] = ENTRIES.map(prepare)

/** An entry's base score for a text: 3 plus the length for each phrase found whole, 1 for each distinct significant word
 *  the text shares with the phrases, and half a point for each significant word of its chip the text holds. */
function baseScore(read: Prepared, text: readonly string[]): number {
  let score = 0
  for (const phrase of read.phrases) if (hasPhrase(text, phrase)) score += MIN_SCORE + phrase.length
  const seen = new Set<string>()
  for (const word of text) {
    if (read.bag.has(word) && !seen.has(word)) {
      seen.add(word)
      score += 1
    }
  }
  const held = new Set(text)
  for (const word of new Set(read.chip)) if (held.has(word)) score += 0.5
  return score
}

/** The score of an entry for a text on a screen: the base score, plus 1.5 on the entry's own screen and 0.5 for an
 *  "any" entry, but only when the base score is already above zero. */
export function scoreOf(entry: Entry, typed: string, screen: WrenScreen): number {
  return scored(prepare(entry), tokens(typed.slice(0, MAX_QUESTION)), screen)
}

function scored(read: Prepared, text: readonly string[], screen: WrenScreen): number {
  const base = baseScore(read, text)
  if (base <= 0) return 0
  if (isOnScreen(read.entry, screen)) return base + 1.5
  return read.entry.screens === 'any' ? base + 0.5 : base
}

/** The labels a screen itself shows that hold a guard word. A text that is exactly one of them, in any case and
 *  punctuation, maps to its entry before the guard runs. The map is closed and per screen: a label inside a longer
 *  sentence is not mapped, and the same label on another screen is not mapped. */
export const SITE_LABELS: readonly { screen: WrenScreen; label: string; entry: string }[] = [
  { screen: 'guided', label: 'Payments I owe', entry: 'W15' },
  { screen: 'continue', label: 'Costs I still owe', entry: 'W50' },
  { screen: 'continue', label: 'Costs my sheet says are still owed', entry: 'W50' },
  { screen: 'continue', label: 'Still owed day', entry: 'W50' },
  { screen: 'continue', label: 'Still owed', entry: 'W50' },
  { screen: 'continue', label: 'Add a still owed day', entry: 'W50' },
  { screen: 'continue', label: 'Remove this still owed day', entry: 'W50' },
  { screen: 'continue', label: 'Which cost line says it is still owed?', entry: 'W50' },
  { screen: 'update', label: 'Still owed', entry: 'W39' },
  { screen: 'credit', label: 'Fraud alert', entry: 'W66' },
  { screen: 'credit-route', label: 'Fraud alert', entry: 'W66' },
]

/** The topics of the guard, each with the words that start it. `fine` alone is not a hit: only after the, my, a, any,
 *  pay or paying. Whole words, or word starts where the list ends in a dash. */
const GUARD: readonly { id: RefusalId; pattern: RegExp }[] = [
  {
    id: 'OO1',
    pattern:
      /\b(owe|owed|owes|owing|debt\w*|court\w*|restitution|parole|probation|judgment|garnish\w*|fines|(?:the|my|a|any|pay|paying) fine)\b/,
  },
  { id: 'OO2', pattern: /\b(approv\w*|eligib\w*|qualif\w*)/ },
  { id: 'OO3', pattern: /\b(scam\w*|fraud\w*|identity theft)\b/ },
  { id: 'OO4', pattern: /\b(lawyer\w*|attorney\w*|sue|sued|suing)\b/ },
]

/** The refusal a text asks for, or null. A text with several topics gets the one that comes first in it. */
export function guardFor(typed: string): RefusalId | null {
  const words = plain(typed)
  let first: { id: RefusalId; at: number } | null = null
  for (const { id, pattern } of GUARD) {
    const at = words.search(pattern)
    if (at >= 0 && (first === null || at < first.at)) first = { id, at }
  }
  return first === null ? null : first.id
}

export type Match =
  | { kind: 'entry'; id: string; score: number; alt: string | null }
  | { kind: 'refusal'; id: RefusalId }
  | { kind: 'none' }

const NONE: Match = { kind: 'none' }

/** Rank for a tie: an entry of this screen, then an "any" entry, then the rest. */
function rank(entry: Entry, screen: WrenScreen): number {
  if (isOnScreen(entry, screen)) return 0
  return entry.screens === 'any' ? 1 : 2
}

/** What to say to a text typed on a screen. The exact label of a screen is mapped first, then the guard runs, then the
 *  entries are scored. The best entry answers when it scores at least 3; a second within 70 percent of it, and at least
 *  3 too, is offered once. A tie goes to this screen, then "any", then the lower id. A chip or a "?" does not come here:
 *  it is a fixed entry. `entries` is for tests. */
export function answerFor(typed: string, screen: WrenScreen, entries: readonly Entry[] = ENTRIES): Match {
  const cut = typed.slice(0, MAX_QUESTION)
  const exact = plain(cut)
  const labelled = SITE_LABELS.find((site) => site.screen === screen && plain(site.label) === exact)
  if (labelled !== undefined) return { kind: 'entry', id: labelled.entry, score: MIN_SCORE, alt: null }
  const refused = guardFor(cut)
  if (refused !== null) return { kind: 'refusal', id: refused }
  const text = tokens(cut)
  if (text.length === 0) return NONE
  const reads = entries === ENTRIES ? PREPARED : entries.map(prepare)
  const ranked = reads
    .map((read) => ({ entry: read.entry, score: scored(read, text, screen) }))
    .filter((item) => item.score > 0)
    .toSorted(
      (a, b) =>
        b.score - a.score || rank(a.entry, screen) - rank(b.entry, screen) || a.entry.id.localeCompare(b.entry.id),
    )
  const best = ranked[0]
  if (best === undefined || best.score < MIN_SCORE) return NONE
  const next = ranked[1]
  const alt = next !== undefined && next.score >= MIN_SCORE && next.score >= best.score * NEAR ? next.entry.id : null
  return { kind: 'entry', id: best.entry.id, score: best.score, alt }
}
