// Unit suite scan-text: row RM4 of ticket 60 (stage D). The text a camera reads from a square is only ever tested against this
// site's own code: the compact spelling of words that pass every check. Anything else is dropped, and nothing of it is kept.
import { describe, expect, test } from 'vite-plus/test'
import {
  compactOf,
  danaExampleSession,
  encodeResume,
  reneeExampleSession,
  toReturnValues,
  type ReturnValues,
} from '../../../packages/domain'
import { wordsOfSquare } from './scan-text'

const wordsOf = (session: typeof danaExampleSession, fictional: 'dana' | 'renee'): string[] => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  const code = encodeResume(values, fictional)
  if (!code.ok) throw new Error('no code')
  return code.words
}
const DANA = wordsOf(danaExampleSession, 'dana')
const RENEE = wordsOf(reneeExampleSession, 'renee')

describe('RM4 which square texts are a code of this site', () => {
  test("Dana's and Renee's squares are read back as their own words", () => {
    expect(wordsOfSquare(compactOf(DANA))).toEqual(DANA)
    expect(wordsOfSquare(compactOf(RENEE))).toEqual(RENEE)
  })
  test('text that is not in the compact spelling is dropped: an address, a phone number, a word, nothing', () => {
    for (const text of [
      '',
      'WWW.EXAMPLE.TEST/A',
      'www.example.test',
      'tel+15555550100',
      'BEGIN:VCARD',
      'WIFI:S:x;T:WPA;P:y;;',
      '1234567890',
      '12345678',
      '2F22',
      'hello',
      '{"a":1}',
    ]) {
      expect(wordsOfSquare(text), JSON.stringify(text)).toBeNull()
    }
  })
  test("text in the compact spelling whose checks do not pass is dropped too: a damaged code of this site's own", () => {
    const text = compactOf(DANA)
    // The last word, then a word in the middle, then a line cut off, then a line added.
    expect(wordsOfSquare(`${text.slice(0, -2)}00`)).toBeNull()
    expect(wordsOfSquare(`${text.slice(0, 20)}00${text.slice(22)}`)).toBeNull()
    expect(wordsOfSquare(text.slice(0, -12))).toBeNull()
    expect(wordsOfSquare(`${text}${text.slice(0, 12)}`)).toBeNull()
  })
  test('the code is read from the text exactly: capitals and digits only, no spaces, no lower case', () => {
    const text = compactOf(DANA)
    expect(wordsOfSquare(text.toLowerCase())).toBeNull()
    expect(wordsOfSquare(` ${text}`)).toBeNull()
    expect(wordsOfSquare(`${text}\n`)).toBeNull()
  })
  test('PS-14 crafted valid-checksum squares that fail domain rules are dropped', () => {
    const base = toReturnValues(reneeExampleSession)
    if (base === null) throw new Error('no renee')
    const bad: ReturnValues[] = [
      { ...base, planLength: 256 },
      { ...base, cash: { kind: 'known', cents: 214_748_364_700 } },
      { ...base, cash: { kind: 'notApplicable' } },
      { ...base, card: { kind: 'known', cents: 100 }, cardAccess: null },
    ]
    for (const values of bad) {
      const enc = encodeResume(values, null)
      expect(enc.ok).toBe(true)
      if (enc.ok) expect(wordsOfSquare(compactOf(enc.words))).toBeNull()
    }
  })
})
