// src/ui/landing/landing-words.test.ts
// Unit suite landing-words: rows LS1, LS2, LS4 and LS5 (ticket 59). LS2 reads the landing's own files, which a test under
// src/ cannot do with node:fs, so it is in scripts/landing-words-pin.test.ts. LS3 is in scripts/demonstration-line.test.ts.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config'
import { findBannedPhrases } from '../../packages/content/banned-phrases'
import { DEMONSTRATION_LINE } from '../shell/demonstration-line'
import {
  BRAND_NAME,
  COME_IN,
  CREDIT_HEADING,
  CREDIT_LINE,
  DAY_ONE,
  DOOR_OPENS,
  EVERY_LINE,
  FIRST_LINE,
  FIRST_LINE_OPTIONS,
  FREE,
  LIBRARY_LINE,
  NO_SIGN_UP,
  OPEN_LABEL,
  REGION_NAME,
  SKIP_LABEL,
  STILLS_ONLY,
  WELCOME_TITLE,
} from './landing-words'

describe('the words of the opening page', () => {
  test('the strings are the ticket words, word for word', () => {
    expect(SKIP_LABEL).toBe('Skip to the app')
    expect(OPEN_LABEL).toBe('Open the app')
    expect(BRAND_NAME).toBe(name)
    expect(REGION_NAME).toBe(`Introduction to ${name}`)
    expect(WELCOME_TITLE).toBe(`Welcome - ${name}`)
    expect(DOOR_OPENS).toBe('The door opens ahead of you.')
    expect(FIRST_LINE).toBe('Coming home starts with a door like that.')
    expect(FREE).toBe('Free.')
    expect(NO_SIGN_UP).toBe('No sign-up. No account.')
    expect(LIBRARY_LINE).toBe("Made to work in a library computer's browser. Nothing you type leaves the page.")
    expect(COME_IN).toBe('Come in.')
    expect(DAY_ONE).toBe('Day one is today.')
    expect(STILLS_ONLY).toBe('Stills only')
    expect(CREDIT_HEADING).toBe('The opening page')
    expect(CREDIT_LINE).toBe(
      'The pictures and short films on the opening page were made with an AI tool. The site itself uses no AI.',
    )
  })
  test('LS1 no string, nor the demonstration line, hits a banned phrase', () => {
    for (const text of [...EVERY_LINE, DEMONSTRATION_LINE]) expect(findBannedPhrases(text), text).toEqual([])
  })
  test('LS4 each line of L6 to L13 is 80 characters or fewer and does not end in a dagger or a dash', () => {
    for (const text of [DOOR_OPENS, FIRST_LINE, FREE, NO_SIGN_UP, LIBRARY_LINE, COME_IN, DAY_ONE]) {
      expect(text.length, text).toBeLessThanOrEqual(80)
      expect(text, text).not.toMatch(/[†‡–—-]$/u)
    }
  })
  test('LS5 exactly one of the three first lines is the live one, and it does not name the place', () => {
    expect(FIRST_LINE_OPTIONS.filter((line) => line === FIRST_LINE)).toHaveLength(1)
    expect(FIRST_LINE.toLowerCase()).not.toContain('prison')
    expect(FIRST_LINE.toLowerCase()).not.toContain('jail')
  })
})
