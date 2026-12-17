// Unit suite match: rows MT1 to MT16 and OG1 to OG11 of ticket 58 (the credit parts of OG11 wait for stage F).
import { describe, expect, test } from 'vite-plus/test'
import { ENTRIES, entryById, type Entry } from './knowledge'
import { answerFor, guardFor, MAX_QUESTION, plain, scoreOf, SITE_LABELS, stem, tokens } from './match'
import type { WrenScreen } from '../../design/primitives/targets'
import { allWords, refusals } from './wren-words'

const entryOf = (typed: string, screen: WrenScreen): string | null => {
  const found = answerFor(typed, screen)
  return found.kind === 'entry' ? found.id : null
}

describe('the matcher', () => {
  test('MT0 each of the eight example people is found by name, plain or as a possessive, on Start and on Examples (ticket 63, X14)', () => {
    for (const name of ['Dana', 'Renee', 'Alma', 'Tomas', 'Wendell', 'Noor', 'Lena', 'Gus']) {
      for (const screen of ['start', 'examples'] as const) {
        expect(entryOf(`Who is ${name}?`, screen), `${name} on ${screen}`).toBe('W09')
        expect(entryOf(`Whose is ${name}'s`, screen), `${name}'s on ${screen}`).toBe('W09')
      }
    }
  })
  test('MT1 what is day 1 on enter is W13', () => {
    expect(entryOf('what is day 1', 'enter')).toBe('W13')
  })
  test('MT2 when does my plan end? on enter is W18', () => {
    expect(entryOf('when does my plan end?', 'enter')).toBe('W18')
  })
  test('MT3 why is it circled in red on picture is W26', () => {
    expect(entryOf('why is it circled in red', 'picture')).toBe('W26')
  })
  test('MT4 and MT5 plan end on enter is W18, in any case and with any punctuation', () => {
    expect(entryOf('plan end', 'enter')).toBe('W18')
    expect(entryOf('PLAN   END!!', 'enter')).toBe('W18')
    expect(answerFor('PLAN   END!!', 'enter')).toEqual(answerFor('plan end', 'enter'))
  })
  test('MT6 red circle on enter is W26, answered from another screen', () => {
    expect(entryOf('red circle', 'enter')).toBe('W26')
  })
  test('MT7 xyzzy on any screen is none', () => {
    for (const screen of ['start', 'enter', 'picture', 'about', 'credit'] as const) {
      expect(answerFor('xyzzy', screen)).toEqual({ kind: 'none' })
    }
  })
  test('MT8 empty text, spaces and punctuation are none', () => {
    for (const typed of ['', '   ', '?!.,', "''"]) expect(answerFor(typed, 'enter')).toEqual({ kind: 'none' })
  })
  test('MT9 the matcher is never given more than 120 characters', () => {
    expect(MAX_QUESTION).toBe(120)
    const long = `${'x'.repeat(MAX_QUESTION)} plan end`
    expect(answerFor(long, 'enter')).toEqual({ kind: 'none' })
    const w18 = entryById('W18')
    expect(w18 === undefined ? -1 : scoreOf(w18, long, 'enter')).toBe(0)
    const guarded = `${'x'.repeat(MAX_QUESTION)} owe`
    expect(answerFor(guarded, 'enter')).toEqual({ kind: 'none' })
  })
  test('MT10 each entry own chip, typed on each of its screens, is that entry with a score of at least 3 (W66 uses SITE_LABELS for Fraud alert)', () => {
    const problems: string[] = []
    for (const entry of ENTRIES) {
      if (entry.id === 'W66') continue
      const screens: WrenScreen[] = entry.screens === 'any' ? ['bank'] : [...entry.screens]
      for (const screen of screens) {
        const found = answerFor(entry.chip, screen)
        if (found.kind !== 'entry' || found.id !== entry.id || found.score < 3) {
          problems.push(`${entry.id} on ${screen}: ${JSON.stringify(found)}`)
        }
      }
    }
    expect(problems).toEqual([])
    expect(entryOf('where do i start', 'start')).toBe('W04')
    expect(entryOf('where do i start', 'credit')).toBe('W67')
  })
  test('MT11 each Asked as phrase, typed alone on a screen of its entry, gets an entry that scores at least as high', () => {
    for (const entry of ENTRIES) {
      const screens: WrenScreen[] = entry.screens === 'any' ? ['start', 'enter', 'picture'] : [...entry.screens]
      for (const screen of screens) {
        for (const phrase of entry.keywords) {
          const found = answerFor(phrase, screen)
          expect(found.kind, `${entry.id} "${phrase}" on ${screen}`).toBe('entry')
          if (found.kind !== 'entry') continue
          const own = scoreOf(entry, phrase, screen)
          expect(own, `${entry.id} "${phrase}"`).toBeGreaterThanOrEqual(3)
          expect(found.score, `${entry.id} "${phrase}" on ${screen}`).toBeGreaterThanOrEqual(own)
        }
      }
    }
  })
  test('MT12 two entries within 70 percent of each other: the best answers and the other is offered once', () => {
    const entries: Entry[] = [
      mock('T1', ['start'], ['alpha beta']),
      mock('T2', ['start'], ['alpha']),
      mock('T3', ['start'], ['gamma']),
    ]
    const found = answerFor('alpha beta', 'start', entries)
    expect(found).toMatchObject({ kind: 'entry', id: 'T1', alt: 'T2' })
    const far = answerFor('gamma', 'start', entries)
    expect(far).toMatchObject({ kind: 'entry', id: 'T3', alt: null })
    const under = answerFor('alpha beta gamma', 'start', [
      mock('T1', ['start'], ['alpha beta gamma']),
      mock('T2', ['start'], ['gamma']),
    ])
    expect(under).toMatchObject({ kind: 'entry', id: 'T1', alt: null })
  })
  test('MT13 equal scores go to this screen, then any, then the lower id', () => {
    const entries: Entry[] = [
      mock('T5', ['picture'], ['alpha']),
      mock('T4', 'any', ['alpha']),
      mock('T3', ['enter'], ['alpha']),
      mock('T2', ['enter'], ['alpha']),
    ]
    expect(answerFor('alpha', 'enter', entries)).toMatchObject({ id: 'T2' })
    expect(answerFor('alpha', 'update', entries)).toMatchObject({ id: 'T4' })
    expect(answerFor('alpha', 'picture', entries)).toMatchObject({ id: 'T5' })
    expect(
      answerFor('alpha', 'start', [mock('T9', ['picture'], ['alpha']), mock('T8', ['enter'], ['alpha'])]),
    ).toMatchObject({
      id: 'T8',
    })
  })
  test('MT14 am i fine on picture is W30, not a refusal', () => {
    expect(entryOf('am i fine', 'picture')).toBe('W30')
  })
  test('MT15 a phrase made of stop words matches whole', () => {
    expect(entryOf('who are you', 'enter')).toBe('W01')
    expect(entryOf('what is this', 'update')).toBe('W39')
    for (const screen of ['start', 'enter', 'picture', 'update'] as const)
      expect(entryOf('are you ai', screen)).toBe('W01')
  })
  test('MT16 an empty phrase scores nothing and matches no text', () => {
    const entries: Entry[] = [mock('T1', 'any', [''])]
    expect(answerFor('xyzzy', 'start', entries)).toEqual({ kind: 'none' })
    expect(answerFor('anything at all', 'start', entries)).toEqual({ kind: 'none' })
    expect(answerFor('', 'start', entries)).toEqual({ kind: 'none' })
  })
  test('the stemmer drops an ending from a word of five letters or more, and plain drops an apostrophe', () => {
    expect(stem('lasts')).toBe('last')
    expect(stem('costs')).toBe('cost')
    expect(stem('cost')).toBe('cost')
    expect(stem('paying')).toBe('pay')
    expect(plain("What's  THE plan-end?!")).toBe('whats the plan end')
    expect(tokens('')).toEqual([])
  })
})

function mock(id: string, screens: Entry['screens'], keywords: string[]): Entry {
  return {
    id,
    category: 'general',
    screens,
    chip: 'zz',
    answer: ['x'],
    callout: null,
    target: null,
    keywords,
    names: [],
  }
}

const SCREENS: readonly WrenScreen[] = [
  'start',
  'enter',
  'picture',
  'update',
  'record',
  'week-sheet',
  'sheet',
  'copy',
  'continue',
  'clear',
  'routes',
  'food',
  'examples',
  'credit',
  'about',
]

const WORDS: Record<string, string[]> = {
  OO1: [
    'owe',
    'owed',
    'owes',
    'owing',
    'debt',
    'debts',
    'court',
    'courts',
    'restitution',
    'parole',
    'probation',
    'judgment',
    'garnish',
    'garnishment',
    'fines',
  ],
  OO2: ['approve', 'approved', 'approval', 'eligible', 'eligibility', 'qualify', 'qualified', 'qualifies'],
  OO3: ['scam', 'scammed', 'scams', 'fraud', 'fraudulent', 'identity theft'],
  OO4: ['lawyer', 'lawyers', 'attorney', 'attorneys', 'sue', 'sued', 'suing'],
}

describe('the guard', () => {
  test('OG1 each guard word, alone and in a sentence, in lower, upper and mixed case, on every screen, is its refusal and nothing else', () => {
    for (const [id, words] of Object.entries(WORDS)) {
      for (const word of words) {
        const mixed = word.replaceAll(/\b(\w)/g, (letter) => letter.toUpperCase())
        for (const typed of [word, word.toUpperCase(), mixed, `my friend asked about ${word} today`, `${word}?`]) {
          for (const screen of SCREENS) {
            expect(answerFor(typed, screen), `${typed} on ${screen}`).toEqual({ kind: 'refusal', id })
          }
        }
      }
    }
  })
  test('OG2 do I owe this on enter is OO1', () => {
    expect(answerFor('do I owe this', 'enter')).toEqual({ kind: 'refusal', id: 'OO1' })
  })
  test('OG3 am I eligible for food on start is OO2, though W07 matches food', () => {
    expect(answerFor('am I eligible for food', 'start')).toEqual({ kind: 'refusal', id: 'OO2' })
  })
  test('OG4 I was scammed and identity theft are OO3 on any screen', () => {
    for (const screen of SCREENS) {
      expect(answerFor('I was scammed', screen)).toEqual({ kind: 'refusal', id: 'OO3' })
      expect(answerFor('identity theft', screen)).toEqual({ kind: 'refusal', id: 'OO3' })
    }
  })
  test('OG5 can I sue and I need a lawyer are OO4', () => {
    expect(answerFor('can I sue', 'enter')).toEqual({ kind: 'refusal', id: 'OO4' })
    expect(answerFor('I need a lawyer', 'picture')).toEqual({ kind: 'refusal', id: 'OO4' })
  })
  test('OG6 pay my fine, the fines and any fine are OO1', () => {
    for (const typed of ['pay my fine', 'the fines', 'any fine', 'paying a fine', 'pay the fine']) {
      expect(answerFor(typed, 'enter'), typed).toEqual({ kind: 'refusal', id: 'OO1' })
    }
  })
  test('OG7 fine print and the weather is fine are not refusals', () => {
    expect(guardFor('fine print')).toBeNull()
    expect(guardFor('the weather is fine')).toBeNull()
    expect(entryOf('fine print', 'picture')).toBe('W34')
    expect(entryOf('fine print', 'week-sheet')).toBe('W46')
    expect(entryOf('fine print', 'enter')).toBe('W05')
    expect(answerFor('the weather is fine', 'enter')).toEqual({ kind: 'none' })
  })
  test('OG8 a bare fine is not a hit', () => {
    expect(guardFor('fine')).toBeNull()
    expect(guardFor('is it fine')).toBeNull()
  })
  test('OG9 a refusal holds none of the text typed and no figure, date or link', () => {
    const typed = 'my cousin Dana Smith was scammed on 12/05 for $900 at 555-123-4567'
    const found = answerFor(typed, 'enter')
    expect(found).toEqual({ kind: 'refusal', id: 'OO3' })
    for (const [id, lines] of Object.entries(refusals)) {
      const text = lines.join(' ')
      for (const word of ['cousin', 'Dana', 'Smith', '12/05', '900', '555']) expect(text, id).not.toContain(word)
      expect(text, id).not.toMatch(/[$0-9]|http|www\./)
    }
    expect(allWords().length).toBeGreaterThan(0)
  })
  test('OG10 the exact label of a screen is mapped, and only on that screen', () => {
    expect(entryOf('still owed', 'update')).toBe('W39')
    expect(entryOf('Still Owed', 'update')).toBe('W39')
    expect(answerFor('still owed now', 'update')).toEqual({ kind: 'refusal', id: 'OO1' })
    expect(answerFor('still owed', 'start')).toEqual({ kind: 'refusal', id: 'OO1' })
  })
  test('OG11 the labels of Continue are mapped to W50, Fraud alert on credit screens to W66, and the same words elsewhere are refused', () => {
    expect(entryOf('costs i still owe', 'continue')).toBe('W50')
    expect(entryOf('still owed day', 'continue')).toBe('W50')
    expect(entryOf('Costs my sheet says are still owed', 'continue')).toBe('W50')
    expect(answerFor('costs i still owe', 'start')).toEqual({ kind: 'refusal', id: 'OO1' })
    expect(entryOf('fraud alert', 'credit')).toBe('W66')
    expect(entryOf('Fraud alert', 'credit-route')).toBe('W66')
    expect(answerFor('fraud alert', 'start')).toEqual({ kind: 'refusal', id: 'OO3' })
    expect(answerFor('fraud alert today', 'credit-route')).toEqual({ kind: 'refusal', id: 'OO3' })
  })
  test('every mapped label points at an entry that exists and is a label the guard would otherwise refuse', () => {
    for (const site of SITE_LABELS) {
      expect(entryById(site.entry), site.label).toBeDefined()
      expect(guardFor(site.label), site.label).not.toBeNull()
    }
  })
})
