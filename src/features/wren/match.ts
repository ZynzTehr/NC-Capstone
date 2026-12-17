// src/features/wren/match.ts
// Unified scripted matcher + typo/contraction normalizer + instant topic filter (ADR 0005 Decision 7).
// Zero React, zero CSS, zero network, zero model. Nothing typed is kept.
import { ENTRIES, isOnScreen, type Entry } from './knowledge'
import type { WrenScreen } from '../../design/primitives/targets'
import type { RefusalId } from '../../app/wren-holder'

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

const TYPOS: Readonly<Record<string, string>> = {
  hlp: 'help',
  needa: 'need',
  neeed: 'need',
  housin: 'housing',
  payed: 'paid',
  spnd: 'spend',
  spen: 'spend',
  crad: 'card',
  cadr: 'card',
  cardd: 'card',
  wit: 'with',
  gonna: 'going to',
  recive: 'receive',
  wats: 'whats',
  wht: 'what',
  wut: 'what',
  fone: 'phone',
  atmfees: 'atm fees',
  balnce: 'balance',
  bal: 'balance',
  chk: 'check',
  paychk: 'paycheck',
  recieved: 'received',
  recieve: 'receive',
  wich: 'which',
  alot: 'a lot',
  idk: 'i dont know',
  grocerys: 'groceries',
  benifits: 'benefits',
  elgible: 'eligible',
  forbarance: 'forbearance',
  forbearence: 'forbearance',
  forebearance: 'forbearance',
  forclosure: 'foreclosure',
  finacial: 'financial',
  counselling: 'counseling',
  eatin: 'eating',
  atms: 'atm',
}

const VOCABULARY: readonly string[] =
  'release balance available money payment payments spending today paycheck payday expected received deposit income account checking withdrawal credit report dispute collection inquiry history identity stolen error alerts freeze fraud benefits qualify groceries pantry assistance budget minimum statement expenses monthly recurring support advisor fiduciary financial counselor planning privacy printer phone saving password passphrase calendar unknown hungry'.split(
    ' ',
  )

const COMMON_WORDS = new Set(
  'pending about there their could would should where which still when first every later happens getting enough working before help paying card debit saved have after without needed address notice charge charged freezer paying dollars amount confirm coming write ready monthly cost while calling checks current denied follow lawyer child judge around cash short never covered office really waiting accepted another yesterday together personal home letter changes showing deposit rent'.split(
    ' ',
  ),
)

function isOneEditAway(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  if (a.length > b.length) return isOneEditAway(b, a)
  let k = 0
  while (k < a.length && a[k] === b[k]) k += 1
  if (b.length > a.length) return a.slice(k) === b.slice(k + 1)
  return (
    a.slice(k + 1) === b.slice(k + 1) || (a[k + 1] === b[k] && a[k] === b[k + 1] && a.slice(k + 2) === b.slice(k + 2))
  )
}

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

const KNOWN_WORDS = new Set<string>([
  ...VOCABULARY,
  ...COMMON_WORDS,
  ...ENTRIES.flatMap((entry) =>
    [...entry.keywords, ...(entry.broad ?? [])].flatMap((phrase) => plain(phrase).split(' ').filter(Boolean)),
  ),
])

/** Plain text with common typos, single-edit guide vocabulary fixes, and contractions normalized. */
export function normalizeQuery(raw: string): string {
  const cleaned = plain(raw.slice(0, MAX_QUESTION))
  if (cleaned === '') return ''
  return cleaned
    .split(' ')
    .map((w) => {
      if (Object.hasOwn(TYPOS, w)) return TYPOS[w] ?? w
      if (!/^[a-z]{5,}$/.test(w) || KNOWN_WORDS.has(w)) return w
      const near = VOCABULARY.filter((word) => isOneEditAway(w, word))
      return near.length === 1 ? (near[0] ?? w) : w
    })
    .join(' ')
    .replaceAll(/\bpay (check|day)\b/g, 'pay$1')
    .replaceAll(/\b(?:can not|cannot)\b/g, 'cant')
    .replaceAll(/\bdid not\b/g, 'didnt')
    .replaceAll(/\bhave not\b/g, 'havent')
    .replaceAll(/\bdo not\b/g, 'dont')
    .replaceAll(/\bwill not\b/g, 'wont')
    .replaceAll(/\bis not\b/g, 'isnt')
    .replaceAll(/\b(?:b4|befor)\b/g, 'before')
    .replaceAll(/\b(?:funds|dollars available)\b/g, 'money')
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

type Prepared = {
  entry: Entry
  phrases: string[][]
  broadPhrases: string[][]
  bag: Set<string>
  chip: string[]
  chipPlain: string
}

function prepare(entry: Entry): Prepared {
  const phrases = entry.keywords.map((phrase) => tokens(normalizeQuery(phrase)))
  const broadPhrases = (entry.broad ?? []).map((phrase) => tokens(normalizeQuery(phrase)))
  const chipPlain = normalizeQuery(entry.chip)
  return {
    entry,
    phrases,
    broadPhrases,
    bag: new Set(phrases.flatMap(significant)),
    chip: significant(tokens(chipPlain)),
    chipPlain,
  }
}

const PREPARED: readonly Prepared[] = ENTRIES.map(prepare)

/** An entry's base score for a text: +20 for an exact normalized chip match, 3 plus phrase length for each exact keyword phrase
 *  found whole, 1 for each distinct significant word the text shares with the phrases, half a point for each significant chip
 *  word, and MIN_SCORE for a whole broad fallback phrase when no exact keyword phrase matched. */
function baseScore(read: Prepared, text: readonly string[], norm: string, screen: WrenScreen): number {
  const onOwn = isOnScreen(read.entry, screen)
  let score = norm.length > 0 && norm === read.chipPlain ? (onOwn ? 20 : read.entry.screens === 'any' ? 15 : 0) : 0
  let phraseHit = score > 0
  for (const phrase of read.phrases) {
    if (hasPhrase(text, phrase)) {
      score += MIN_SCORE + phrase.length
      phraseHit = true
    }
  }
  const seen = new Set<string>()
  for (const word of text) {
    if (read.bag.has(word) && !seen.has(word)) {
      seen.add(word)
      score += 1
    }
  }
  const held = new Set(text)
  for (const word of new Set(read.chip)) if (held.has(word)) score += 0.5
  if (!phraseHit) {
    for (const phrase of read.broadPhrases) {
      if (hasPhrase(text, phrase)) {
        score = Math.max(score, MIN_SCORE)
        break
      }
    }
  }
  return score
}

function scored(read: Prepared, text: readonly string[], norm: string, screen: WrenScreen): number {
  const base = baseScore(read, text, norm, screen)
  if (base <= 0) return 0
  if (isOnScreen(read.entry, screen)) return base + 1.5
  return read.entry.screens === 'any' ? base + 0.5 : base
}

/** The score of an entry for a text on a screen: base score plus screen affinity (+1.5 own screen, +0.5 any). */
export function scoreOf(entry: Entry, typed: string, screen: WrenScreen): number {
  const norm = normalizeQuery(typed)
  return scored(prepare(entry), tokens(norm), norm, screen)
}

/** Exact UI labels containing a guard word that map to their own entry on their own screen before the guard runs. */
export const SITE_LABELS: readonly { screen: WrenScreen; label: string; entry: string }[] = [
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

/** The four safety guard topics. `fine` alone is not a hit: only after the, my, a, any, pay or paying. */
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

/** The refusal a text asks for, or null. Runs on typo-normalized text so misspellings like "elgible" still refuse. */
export function guardFor(typed: string): RefusalId | null {
  const words = normalizeQuery(typed)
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

/** Single-pass matcher against the unified knowledge store: exact UI label bypass -> safety guard -> unified scorer. */
export function answerFor(typed: string, screen: WrenScreen, entries: readonly Entry[] = ENTRIES): Match {
  const cut = typed.slice(0, MAX_QUESTION)
  const exact = plain(cut)
  const labelled = SITE_LABELS.find((site) => site.screen === screen && plain(site.label) === exact)
  if (labelled !== undefined) return { kind: 'entry', id: labelled.entry, score: MIN_SCORE, alt: null }
  const refused = guardFor(cut)
  if (refused !== null) return { kind: 'refusal', id: refused }
  const norm = normalizeQuery(cut)
  const text = tokens(norm)
  if (text.length === 0) return NONE
  const reads = entries === ENTRIES ? PREPARED : entries.map(prepare)
  const ranked = reads
    .map((read) => ({ entry: read.entry, score: scored(read, text, norm, screen) }))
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

/** Instant typeahead topic filter for WrenPanel: returns up to `limit` distinct-chip topics matching a partial query,
 *  suppressed when the query triggers a safety guard or has fewer than 2 characters. */
export function filterTopics(typed: string, screen: WrenScreen, limit = 4): Entry[] {
  const cut = typed.slice(0, MAX_QUESTION).trim()
  if (cut.length < 2) return []
  const exact = plain(cut)
  if (exact.length < 2) return []
  const labelled = SITE_LABELS.find((site) => site.screen === screen && plain(site.label) === exact)
  if (labelled === undefined && guardFor(cut) !== null) return []
  const norm = normalizeQuery(cut)
  const queryWords = norm.split(' ').filter((w) => w.length >= 2)
  const textTokens = tokens(norm)
  const matches: { entry: Entry; score: number }[] = []
  for (const read of PREPARED) {
    let score = scored(read, textTokens, norm, screen)
    // Prefix / substring match on chip title or keywords for fast partial typing (e.g. "cal", "forb", "passp").
    if (read.chipPlain.includes(norm)) score += 4
    else if (queryWords.length > 0 && queryWords.every((w) => read.chipPlain.includes(w))) score += 2.5
    else if (read.entry.keywords.some((kw) => plain(kw).includes(norm))) score += 2
    if (score <= 0) continue
    if (isOnScreen(read.entry, screen)) score += 1.5
    matches.push({ entry: read.entry, score })
  }
  matches.sort(
    (a, b) =>
      b.score - a.score || rank(a.entry, screen) - rank(b.entry, screen) || a.entry.id.localeCompare(b.entry.id),
  )
  const out: Entry[] = []
  const seenChips = new Set<string>()
  for (const item of matches) {
    if (seenChips.has(item.entry.chip)) continue
    seenChips.add(item.entry.chip)
    out.push(item.entry)
    if (out.length >= limit) break
  }
  return out
}
