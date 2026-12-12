// Unit suite answers: rows AN1 to AN4 and AN7 of ticket 58, and ST1, ST2, ST4 to ST7 over the written answers. Row AN8 (the
// strings are exactly the ticket's tables) is in scripts/wren-words-pin.test.ts, which may read the ticket's file.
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
} from './answers'
import { guardFor } from './match'
import { targetOnScreen, type WrenScreen } from './targets'
import { creditWordUnavailable } from './wren-words'

const SCREENS: readonly WrenScreen[] = [...SCREEN_IDS, 'about']
const unsafeKey = (value: unknown): value is WrenScreen => typeof value === 'string'

/** Every sentence an entry shows: its chip, its lines and its spotlight line. */
const shown = (entry: Entry): string[] => [
  entry.chip,
  ...entry.answer,
  ...(entry.callout === null ? [] : [entry.callout]),
]

describe('the written answers', () => {
  test('AN2 the ids are W01 to W58 (without removed W43/W44), W61 to W67 (stage F) and W70 to W73 (stage answers-2), once each', () => {
    const ids = ENTRIES.map((entry) => entry.id)
    expect(ids).toEqual([
      ...Array.from({ length: 58 }, (_, at) => `W${String(at + 1).padStart(2, '0')}`).filter(
        (id) => id !== 'W43' && id !== 'W44',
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
    ])
  })
  test('AN1 every entry is for registry ids or any, and every target is in the list and on a screen the entry lists', () => {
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
  test('AN3 one to three lines of at most 200 characters, a chip of at most 60 and a callout of at most 50', () => {
    for (const entry of ENTRIES) {
      expect(entry.answer.length, entry.id).toBeGreaterThanOrEqual(1)
      expect(entry.answer.length, entry.id).toBeLessThanOrEqual(3)
      for (const line of entry.answer) expect(line.length, entry.id).toBeLessThanOrEqual(200)
      expect(entry.chip.length, entry.id).toBeLessThanOrEqual(60)
      expect(entry.callout?.length ?? 0, entry.id).toBeLessThanOrEqual(50)
      expect(entry.callout === null, `${entry.id} callout and target agree`).toBe(entry.target === null)
    }
  })
  test('AN4 each screen has four suggested questions, as the table says', () => {
    const table: Record<string, string[]> = {
      start: ['W06', 'W07', 'W08', 'W02'],
      guided: ['W11', 'W12', 'W14', 'W15'],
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
    }
    for (const screen of SCREENS) {
      const chips = suggestedFor(screen)
      expect(chips, screen).toHaveLength(4)
      expect(chips, screen).toEqual(table[screen] ?? ['W02', 'W03', 'W05', 'W01'])
      for (const id of chips) {
        const entry = entryById(id)
        expect(entry, id).toBeDefined()
      }
      for (const id of chipsOf(screen)) expect(entryById(id), id).toBeDefined()
    }
  })
  test('AN4 a screen with no entries of its own is filled from the any entries', () => {
    expect(suggestedFor('bank')).toEqual(['W02', 'W03', 'W05', 'W01'])
  })
  test('AN5 and AN6 every term entry belongs to a screen word list, at most six per screen, with exact stage D and F counts', () => {
    const expectedTerms: Partial<Record<WrenScreen, string[]>> = {
      guided: ['W13'],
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
  test('a target is read for the screen asked, from a map, a single id or none', () => {
    const w13 = entryById('W13')
    const w46 = entryById('W46')
    const w02 = entryById('W02')
    expect(w13 && targetFor(w13, 'enter')).toBe('enter-day1')
    expect(w13 && targetFor(w13, 'guided')).toBe('guided-day1')
    expect(w13 && targetFor(w13, 'picture')).toBeNull()
    expect(w46 && targetFor(w46, 'sheet')).toBe('sheet-print')
    expect(w46 && targetFor(w46, 'enter')).toBeNull()
    expect(w02 && targetFor(w02, 'picture')).toBe('foot-saved')
    expect(w13 && pointedScreens(w13)).toEqual(['guided', 'enter'])
  })
})

/** The labels the site shows that an answer may name. A label an answer names must be in the entry's `names`, unless it is
 *  on another screen or on the paper, and then it is listed here with that entry. */
const LABELS = [
  'Skip the questions and enter my money',
  'Change my money and costs',
  'My week sheet',
  'Week sheet',
  'Print this sheet',
  'Start food assistance',
  'Update from today',
  'Record what happened',
  'Show as a list',
  'Choose records to print on My week sheet',
  'Extend my plan',
  'Add a cost',
  "I'm not sure",
  "I don't know",
  'Usable total',
  'Card access',
  'Can be paid by',
  'Cash only',
  'Card only',
  'Cash or card',
  'Bank only',
  'Needs a bank or another way',
  'Back at $0 or above',
  'Pay expected',
  'Food',
  'Try a fictional example',
  'Continue my work',
  'Add another line',
  'Scan a code',
  'Copy by hand',
  'To continue on the website',
  'New value',
  'Check line',
  'Day 1',
]
const ELSEWHERE: Record<string, string[]> = {
  W13: ['Change my money and costs'],
  W45: ['Continue my work'],
  W47: ['Continue my work', 'Scan a code'],
  // W70 is for Continue and the money picture: the picture has neither label, so the labels are not in its names. e2e/wren-phone-pdf.spec.ts
  // reads both on Continue. W72's Copy by hand is a label of the Copy by hand screen, not of the sheets and the request.
  W70: ['Continue my work', 'Scan a code'],
  W72: ['Copy by hand'],
  W50: ['To continue on the website', 'Scan a code'],
  W51: ['New value', 'Check line'],
}

describe('the labels an answer names', () => {
  test('AN7 every label a line names is listed in names, or is on another screen or on the paper', () => {
    for (const entry of ENTRIES) {
      const text = entry.answer.join(' ')
      for (const label of LABELS) {
        if (!text.includes(label)) continue
        const listed = entry.names.some((held) => held.includes(label) || label.includes(held))
        expect(listed || (ELSEWHERE[entry.id] ?? []).includes(label), `${entry.id} names ${label}`).toBe(true)
      }
    }
  })
  test('AN7 every listed name is in the entry text', () => {
    for (const entry of ENTRIES) {
      const text = [...shown(entry)].join(' ')
      // W33 lists the key's label, Back at $0 or above, which ST2 keeps out of an answer for its dollar sign; ST3 in
      // e2e/wren.spec.ts finds it on the page instead.
      for (const label of entry.names) {
        if (entry.id === 'W33' && label === 'Back at $0 or above') continue
        expect(text, `${entry.id} lists ${label}`).toContain(label)
      }
    }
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
  test('ST2 no string holds a dollar sign or a digit other than the 1 of Day 1, 180 and 14', () => {
    for (const { id, text } of all) {
      expect(text, id).not.toContain('$')
      expect(text.replaceAll('Day 1', '').replaceAll('180', '').replaceAll('14', ''), id).not.toMatch(/\d/)
    }
  })
  test('ST4 the working name is in no string', () => {
    for (const { id, text } of all) expect(text.toLowerCase(), id).not.toContain(name.toLowerCase())
  })
  test('ST5 no string holds a phone-shaped number, a web address, or the words fee, fees or deadline', () => {
    for (const { id, text } of all) {
      expect(text, id).not.toMatch(/\d{3}[-. )]*\d{3,4}/)
      expect(text.toLowerCase(), id).not.toMatch(/http|www\.|\bfees?\b|\bdeadline\b/)
    }
  })
  test('ST6 no string says a person qualifies, is eligible, is approved, is safe, owes, or should pay or acknowledge', () => {
    const patterns = /qualif|eligib|approv|\bowe|must pay|should pay|acknowledge|\bsafe\b/i
    const allowed = ['W15', 'W56']
    for (const { id, text, entry } of all) {
      if (allowed.includes(entry.id)) continue
      expect(text, id).not.toMatch(patterns)
    }
    expect(entryById('W15')?.answer.join(' ')).toContain('does not say you owe it')
    expect(entryById('W56')?.answer.join(' ')).toBe('The agency decides eligibility and timing. This site does not.')
  })
  test('ST7 no string says the app', () => {
    for (const { id, text } of all) expect(text.toLowerCase(), id).not.toMatch(/\bthe app\b|\bthis app\b/)
  })
  test('OG8 no chip holds a word the guard answers, except W66 whose site label is Fraud alert (fixed chip bypasses guard)', () => {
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
