// Unit suite resume-compact: row RQ1 of ticket 60 (stage D). The square holds the code in a compact spelling: each word as the
// two base-32 digits (0-9A-V) of its number on the list, with nothing between them. Expected values are literals or are
// worked out by the formula written in the test, never by the function under test.
import { describe, expect, test } from 'vite-plus/test'
import { compactOf, decodeResume, encodeResume, resumeWordNumber, wordsOfCompact } from './resume-code'
import { danaExampleSession, reneeExampleSession } from './fixtures'
import { toReturnValues } from './return-values'
import { RESUME_WORDS } from './resume-words'
import type { ExampleId, Session } from './types'

const wordsOf = (session: Session, fictional: ExampleId | null): string[] => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  const code = encodeResume(values, fictional)
  if (!code.ok) throw new Error(`cannot encode: ${code.reason}`)
  return code.words
}

/** The oracle: a word's number, then two base-32 digits, most significant first. */
const twoDigits = (word: string): string => {
  const number = resumeWordNumber(word)
  if (number === null) throw new Error(`not a word: ${word}`)
  return (
    Math.floor(number / 32)
      .toString(32)
      .toUpperCase() + (number % 32).toString(32).toUpperCase()
  )
}

const DANA = wordsOf(danaExampleSession, 'dana')
const RENEE = wordsOf(reneeExampleSession, 'renee')

describe('RQ1 the square text', () => {
  test("Dana's square text is two characters a word from 0-9A-V, 80 characters or fewer, with no separator", () => {
    const text = compactOf(DANA)
    expect(text).toMatch(/^[0-9A-V]+$/)
    expect(text.length).toBe(DANA.length * 2)
    expect(text.length).toBeLessThanOrEqual(80)
    expect(text).toBe(DANA.map(twoDigits).join(''))
  })

  test("Dana's and Renee's square texts are pinned as literals", () => {
    // Worked out from the word numbers of the two golden codes (resume-code.test.ts, RC18): word number n is floor(n / 32) and
    // n mod 32, each written as one base-32 digit. Never regenerated.
    expect(compactOf(DANA)).toBe('2F22JGG633E71PE64075267D2CJO2K6SH2SO')
    expect(compactOf(RENEE)).toBe('2A42JGGBE1HF548M68I300E1')
    expect(compactOf(['basalt'])).toBe('2F')
  })

  test('the first and last words of the list are 00 and VV', () => {
    expect(compactOf([RESUME_WORDS[0] ?? ''])).toBe('00')
    expect(compactOf([RESUME_WORDS[1] ?? ''])).toBe('01')
    expect(compactOf([RESUME_WORDS[31] ?? ''])).toBe('0V')
    expect(compactOf([RESUME_WORDS[32] ?? ''])).toBe('10')
    expect(compactOf([RESUME_WORDS[1023] ?? ''])).toBe('VV')
  })

  test('every one of the 1,024 words has its own two characters and reads back', () => {
    const seen = new Set<string>()
    for (const word of RESUME_WORDS) {
      const text = compactOf([word])
      expect(text).toMatch(/^[0-9A-V]{2}$/)
      seen.add(text)
      expect(wordsOfCompact(text)).toEqual([word])
    }
    expect(seen.size).toBe(1024)
  })

  test("Dana's and Renee's squares read back to their own words, and the words read as the same code", () => {
    for (const [words, fictional] of [
      [DANA, 'dana'],
      [RENEE, 'renee'],
    ] as const) {
      const back = wordsOfCompact(compactOf(words))
      expect(back).toEqual(words)
      const read = decodeResume(back ?? [])
      expect(read.ok).toBe(true)
      if (read.ok) expect(read.fictional).toBe(fictional)
    }
  })

  test('text that is not a compact spelling is null', () => {
    for (const text of [
      '',
      'A',
      '0',
      'ABC',
      'ab',
      '0w',
      'W0',
      '0 1',
      '01\n',
      ' 01',
      '01-02',
      'WWW.EXAMPLE.TEST',
      'example.test/a?b=c',
      '0X',
      '0é',
      '０１',
    ]) {
      expect(wordsOfCompact(text), JSON.stringify(text)).toBeNull()
    }
  })

  test('a long text is cut by nothing: a hundred words read back', () => {
    const many = Array.from({ length: 100 }, (_, at) => RESUME_WORDS[(at * 37) % 1024] ?? '')
    expect(wordsOfCompact(compactOf(many))).toEqual(many)
  })
})
