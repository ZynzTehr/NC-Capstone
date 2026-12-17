// src/design/primitives/motion/motion-words.test.ts
// Unit suite motion-words: rows MW1 to MW5 (ticket 62). Every sentence of the Motion setting is the ticket's own (strings M1
// to M10), none promises anything about a person's device, and Automatic's hint claims only what this build reads: from
// stage 2 on, the device, the connection and how fast the page draws (M5b).
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../../app.config'
import { findBannedPhrases } from '../../../content/banned-phrases'
import { REASONS, type MotionLevel } from './motion-level'
import {
  AUTOMATIC_HINT,
  CHOICES,
  CLOSE_LABEL,
  DEVICE_NOTE,
  HEADING,
  INTRO,
  LAST_LINE,
  LEGEND,
  footLabel,
  reasonSentence,
  statusLine,
} from './motion-words'

const LEVELS: MotionLevel[] = ['full', 'light', 'still']

/** Every string of M1 to M9, with every level and every reason. */
function everySentence(): string[] {
  const found = [HEADING, INTRO, LEGEND, DEVICE_NOTE, LAST_LINE, CLOSE_LABEL, AUTOMATIC_HINT]
  for (const choice of CHOICES) found.push(choice.label, choice.hint)
  for (const level of LEVELS) {
    found.push(footLabel(level))
    for (const reason of REASONS) found.push(reasonSentence(reason, level), statusLine(level, reason))
  }
  return found
}

describe('the words of the Motion setting', () => {
  test('M1 to M10 are the ticket words, word for word', () => {
    expect(footLabel('full')).toBe('Motion: Full')
    expect(footLabel('light')).toBe('Motion: Light')
    expect(footLabel('still')).toBe('Motion: Still')
    expect(HEADING).toBe('Motion')
    expect(INTRO).toBe(
      'Choose how much of this site moves. This changes how a screen looks as it changes. It never changes a figure.',
    )
    expect(LEGEND).toBe('How much should move?')
    expect(DEVICE_NOTE).toBe(
      "Full and Light are off because your device asks for less motion. That is set in your device's accessibility settings.",
    )
    expect(LAST_LINE).toBe('This choice lasts until you reload or close the page. Then it goes back to Automatic.')
    expect(CLOSE_LABEL).toBe('Close')
    expect(statusLine('light', 'choice')).toBe('Now using Light. You chose Light.')
  })
  test('MW1 no sentence, at any level or for any reason, hits a banned phrase', () => {
    for (const text of everySentence()) expect(findBannedPhrases(text), text).toEqual([])
  })
  test('MW2 every reason has one sentence, and none names a number, a brand or a device', () => {
    for (const reason of REASONS) {
      const sentences = LEVELS.map((level) => reasonSentence(reason, level))
      expect(
        sentences.every((sentence) => sentence !== ''),
        reason,
      ).toBe(true)
      for (const sentence of sentences) {
        expect(sentence, reason).not.toMatch(/\d/)
        expect(sentence, reason).not.toMatch(/chrome|safari|firefox|edge|iphone|android|samsung|\bms\b|hz/i)
      }
    }
    expect(reasonSentence('nothing', 'full')).toBe('Automatic chose Full. Nothing suggested a need for less.')
    expect(reasonSentence('save-data', 'light')).toBe('Automatic chose Light because your browser is set to save data.')
    expect(reasonSentence('connection', 'light')).toBe('Automatic chose Light because your connection looks slow.')
    expect(reasonSentence('memory', 'light')).toBe('Automatic chose Light because your device looks short of memory.')
    expect(reasonSentence('probe-slow', 'light')).toBe(
      'Automatic chose Light because this page drew slowly on your device.',
    )
    expect(reasonSentence('probe-very-slow', 'still')).toBe(
      'Automatic chose Still because this page drew very slowly on your device.',
    )
    expect(reasonSentence('device', 'still')).toBe('Your device asks for less motion, so everything stays still.')
    expect(reasonSentence('choice', 'full')).toBe('You chose Full.')
  })
  test('MW3 the product name is in none of the sentences', () => {
    for (const text of everySentence()) expect(text.toLowerCase()).not.toContain(name.toLowerCase())
  })
  test("MW4 when the device asks for less, the status line is the device's sentence", () => {
    expect(statusLine('still', 'device')).toBe(
      'Now using Still. Your device asks for less motion, so everything stays still.',
    )
  })
  test("MW5 stage 2: Automatic's hint is M5b, which says 'may' and that nothing is sent, and the other three hints stay", () => {
    const M5B =
      'The page chooses. It may check your device, your connection and how fast this page draws. It does this in this page and sends nothing.'
    expect(AUTOMATIC_HINT).toBe(M5B)
    expect(AUTOMATIC_HINT).toMatch(/\bmay check\b/)
    expect(CHOICES.map((choice) => [choice.value, choice.label, choice.hint])).toEqual([
      ['auto', 'Automatic', M5B],
      ['full', 'Full', 'Every movement.'],
      ['light', 'Light', 'Short fades only. No sliding and no moving pictures.'],
      ['still', 'Still', 'Nothing moves.'],
    ])
  })
})
