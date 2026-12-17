// src/ui/wren/answers.test.ts
// Behavioral and invariant checks over the unified Wren knowledge store (ADR 0005 Decision 7).
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config'
import { findBannedPhrases } from '../../packages/content/banned-phrases'
import { creditReader } from '../../packages/content/index'
import { firstStaleDay } from '../../packages/content/register-dates'
import { shippedRegister } from '../../packages/content/shipped-register'
import { SCREEN_IDS } from '../shell/screen-ids'
import {
  answerLinesFor,
  chipsOf,
  ENTRIES,
  entryById,
  pointedScreens,
  suggestedFor,
  targetFor,
  termsOf,
  type Entry,
} from './knowledge'
import { filterTopics, guardFor } from './match'
import { targetOnScreen, type WrenScreen } from './targets'
import { creditWordUnavailable } from './wren-words'

const SCREENS: readonly WrenScreen[] = [...SCREEN_IDS, 'about']
const unsafeKey = (value: unknown): value is WrenScreen => typeof value === 'string'

const shown = (entry: Entry): string[] => [
  entry.chip,
  ...entry.answer,
  ...(entry.callout === null ? [] : [entry.callout]),
]

const CORE_W_IDS = [
  ...Array.from({ length: 58 }, (_, at) => `W${String(at + 1).padStart(2, '0')}`).filter(
    (id) => !['W11', 'W12', 'W15', 'W43', 'W44'].includes(id),
  ),
  'W61',
  'W62',
  'W63',
  'W64',
  'W65',
  'W66',
  'W67',
  'W70',
  'W71',
  'W72',
  'W73',
  'W74',
]

describe('the unified Wren knowledge store', () => {
  test('AN2 every core screen/word entry (W01–W74) and practical guide topic has a unique id', () => {
    const ids = ENTRIES.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of CORE_W_IDS) expect(entryById(id), id).toBeDefined()
    expect(ENTRIES.length).toBeGreaterThanOrEqual(110)
  })
  test('AN1 every entry targets valid screens and every spotlight target belongs to a screen the entry lists', () => {
    for (const entry of ENTRIES) {
      if (entry.screens !== 'any') {
        expect(entry.screens.length, entry.id).toBeGreaterThan(0)
        for (const screen of entry.screens) expect(SCREENS, entry.id).toContain(screen)
      }
      const { target } = entry
      if (target === null) continue
      if (typeof target === 'string') {
        if (entry.screens === 'any') expect(targetOnScreen(target, 'start'), entry.id).toBe(true)
        else
          expect(
            entry.screens.some((screen) => targetOnScreen(target, screen)),
            entry.id,
          ).toBe(true)
      } else {
        for (const [screen, id] of Object.entries(target)) {
          expect(entry.screens === 'any' ? [] : entry.screens, `${entry.id} ${screen}`).toContain(screen)
          const named = SCREENS.find((known) => known === screen)
          expect(named, `${entry.id} ${screen}`).toBeDefined()
          expect(named !== undefined && targetOnScreen(id, named), `${entry.id} ${id}`).toBe(true)
        }
      }
    }
  })
  test('AN3 one to three concise lines, chip <= 60 chars, callout <= 50 chars, and target/callout agree', () => {
    for (const entry of ENTRIES) {
      expect(entry.answer.length, entry.id).toBeGreaterThanOrEqual(1)
      expect(entry.answer.length, entry.id).toBeLessThanOrEqual(3)
      for (const line of entry.answer) expect(line.length, entry.id).toBeLessThanOrEqual(240)
      expect(entry.chip.length, entry.id).toBeLessThanOrEqual(60)
      expect(entry.callout?.length ?? 0, entry.id).toBeLessThanOrEqual(50)
      expect(entry.callout === null, `${entry.id} callout and target agree`).toBe(entry.target === null)
    }
  })
  test('AN4 every screen has four distinct suggested chips (including card-guide, bank, and card-bill) and no duplicate chip labels', () => {
    const table: Record<string, string[]> = {
      start: ['W06', 'W07', 'W08', 'W02'],
      enter: ['W18', 'W14', 'W23', 'W22'],
      picture: ['W26', 'W28', 'W30', 'W34'],
      update: ['W39', 'W40', 'W14', 'W02'],
      record: ['W41', 'W42', 'W02', 'W03'],
      'week-sheet': ['W45', 'W46', 'W47', 'W02'],
      sheet: ['W48', 'W46', 'W47', 'W02'],
      copy: ['W49', 'W47', 'W02', 'W05'],
      continue: ['W73', 'W74', 'W50', 'W02'],
      clear: ['W52', 'W02', 'W47', 'W05'],
      examples: ['W09', 'W02', 'W06', 'W05'],
      routes: ['W53', 'W54', 'W56', 'W02'],
      food: ['W55', 'W54', 'W56', 'W02'],
      about: ['W57', 'W58', 'W02', 'W01'],
      credit: ['W67', 'W61', 'W65', 'W66'],
      'credit-route': ['W67', 'W61', 'W65', 'W66'],
      'card-guide': ['C-BALANCE', 'C-ATM-FEES', 'C-PAY-LESS', 'C-NOT-WORKING'],
      bank: ['B-NEED-BANK', 'B-AVAIL-BAL', 'B-TURNED-DOWN', 'B-NO-ADDRESS'],
      'card-bill': ['H-NO-CONTACT', 'H-PAUSE', 'H-WAITING', 'H-MIN-PAYMENT'],
    }
    for (const screen of SCREENS) {
      const chips = suggestedFor(screen)
      expect(chips, screen).toHaveLength(4)
      expect(chips, screen).toEqual(table[screen])
      const allScreenChips = chipsOf(screen).map((id) => entryById(id)?.chip ?? '')
      expect(new Set(allScreenChips).size, `duplicate chip on ${screen}`).toBe(allScreenChips.length)
      for (const id of chipsOf(screen)) expect(entryById(id), id).toBeDefined()
    }
  })
  test('AN5 and AN6 every term entry belongs to a screen word list, at most six per screen', () => {
    const expectedTerms: Partial<Record<WrenScreen, string[]>> = {
      enter: ['W13', 'W18', 'W21', 'W22'],
      picture: ['W27', 'W29', 'W30'],
      'credit-route': ['W61', 'W62', 'W63', 'W64', 'W65', 'W66'],
    }
    const used = new Set<string>()
    for (const screen of SCREENS) {
      const terms = termsOf(screen)
      expect(terms.length, screen).toBeLessThanOrEqual(6)
      expect(terms, screen).toEqual(expectedTerms[screen] ?? [])
      for (const id of terms) used.add(id)
    }
    for (const entry of ENTRIES) {
      if (entry.term !== undefined) expect(used.has(entry.id), entry.id).toBe(true)
    }
  })
  test('CR1 to CR3 credit word answers read creditReader(today) when ready and fall back to W-U21 when stale or withdrawn', () => {
    const ready = creditReader('2026-12-06')
    expect(ready).not.toBeNull()
    if (ready === null || !('words' in ready)) throw new Error('expected ready creditReader')
    const pairs: [string, string][] = [
      ['W61', 'Credit bureau'],
      ['W62', 'Collection'],
      ['W63', 'Inquiry'],
      ['W64', 'Dispute'],
      ['W65', 'Freeze'],
      ['W66', 'Fraud alert'],
    ]
    const staleDay = firstStaleDay('credit-reader')
    const withdrawnRegister = shippedRegister.map((record) =>
      record.id === 'credit-reader' ? { ...record, withdrawn: true } : record,
    )
    for (const [id, word] of pairs) {
      const entry = entryById(id)
      expect(entry, id).toBeDefined()
      if (entry === undefined) continue
      const meaning = ready.words.find((item) => item.word === word)?.meaning
      expect(meaning, word).toBeDefined()
      expect(answerLinesFor(entry, '2026-12-06'), `CR1 ${id}`).toEqual([meaning])
      expect(answerLinesFor(entry, staleDay), `CR2 ${id}`).toEqual([creditWordUnavailable])
      expect(answerLinesFor(entry, '2026-12-06', withdrawnRegister), `CR3 ${id}`).toEqual([creditWordUnavailable])
    }
  })
  test('instant topic filter returns distinct matching topics and suppresses guard words', () => {
    const atm = filterTopics('atm', 'card-guide')
    expect(atm.length).toBeGreaterThan(0)
    expect(atm.some((entry) => entry.id === 'C-ATM-FEES')).toBe(true)
    expect(filterTopics('forb', 'card-bill').some((entry) => entry.id === 'H-PAUSE')).toBe(true)
    expect(filterTopics('a', 'start')).toEqual([])
    expect(filterTopics('do i owe this', 'start')).toEqual([])
  })
  test('a target is read for the screen asked, from a map, a single id or none', () => {
    const w13 = entryById('W13')
    const w46 = entryById('W46')
    const w02 = entryById('W02')
    expect(w13 && targetFor(w13, 'enter')).toBe('enter-day1')
    expect(w13 && targetFor(w13, 'picture')).toBeNull()
    expect(w46 && targetFor(w46, 'sheet')).toBe('sheet-print')
    expect(w46 && targetFor(w46, 'enter')).toBeNull()
    expect(w02 && targetFor(w02, 'picture')).toBe('foot-saved')
    expect(w13 && pointedScreens(w13)).toEqual(['enter'])
  })
})

describe('the words of the answers', () => {
  const all = ENTRIES.flatMap((entry) => {
    const live = answerLinesFor(entry, '2026-12-06')
    const lines = [...new Set([...shown(entry), ...live])]
    return lines.map((text, at) => ({ id: `${entry.id}.${at}`, text, entry }))
  })
  test('ST1 the banned-phrase guard finds nothing in any chip, line or spotlight line', () => {
    for (const { id, text } of all) expect(findBannedPhrases(text), id).toEqual([])
  })
  test('ST4 the working name is in no string', () => {
    for (const { id, text } of all) expect(text.toLowerCase(), id).not.toContain(name.toLowerCase())
  })
  test('ST5 no string holds URI schemes or phone-shaped numbers', () => {
    for (const { id, text } of all) {
      expect(text, id).not.toMatch(/\d{3}[-. )]*\d{3,4}/)
      const lower = text.toLowerCase()
      expect(lower, id).not.toMatch(/https?:|www\./)
      for (const scheme of ['mailto', 'tel', 'sms']) expect(lower, id).not.toContain(`${scheme}:`)
    }
  })
  test('ST6 no string promises eligibility, approval, or tells a person to pay or acknowledge a debt', () => {
    const patterns = /qualif|eligib|approv|must pay|should pay|acknowledge|\bsafe\b/i
    const allowed = ['W56']
    for (const { id, text, entry } of all) {
      if (allowed.includes(entry.id)) continue
      expect(text, id).not.toMatch(patterns)
    }
    expect(entryById('W56')?.answer.join(' ')).toBe('The agency decides eligibility and timing. This site does not.')
  })
  test('ST7 no string says the app', () => {
    for (const { id, text } of all) expect(text.toLowerCase(), id).not.toMatch(/\bthe app\b|\bthis app\b/)
  })
  test('OG8 no chip triggers a safety refusal except W66 (Fraud alert)', () => {
    for (const entry of ENTRIES) {
      if (entry.id === 'W66') continue
      expect(guardFor(entry.chip), entry.id).toBeNull()
    }
  })
  test('PS-17 suggestedFor and targetFor ignore Object.prototype keys', () => {
    const w13 = entryById('W13')
    expect(w13).toBeDefined()
    for (const key of ['__proto__', 'constructor', 'toString']) {
      if (!unsafeKey(key)) continue
      expect(suggestedFor(key)).toEqual(['W02', 'W03', 'W05', 'W01'])
      expect(w13 && targetFor(w13, key)).toBeNull()
    }
  })
})
