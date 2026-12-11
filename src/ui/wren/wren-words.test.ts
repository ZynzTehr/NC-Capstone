// Unit suite wren-words: rows ST1, ST2, ST4, ST5, ST6 and ST7 of ticket 58, over the strings that are not answers, and OG9
// over the refusals. The answers' own rows are in answers.test.ts.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config'
import { findBannedPhrases } from '../../packages/content/banned-phrases'
import { allWords, creditWordUnavailable, oo1DebtLine, refusals } from './wren-words'

const words = allWords()

describe('the words of the dock, the panel and the refusals', () => {
  test('the list is found', () => {
    expect(words.length).toBeGreaterThan(30)
    expect(new Set(words.map((word) => word.id)).size).toBe(words.length)
  })
  test('ST1 the banned-phrase guard finds nothing in any string', () => {
    for (const { id, text } of words) expect(findBannedPhrases(text), id).toEqual([])
  })
  test('ST2 no string holds a dollar sign or a digit', () => {
    for (const { id, text } of words) expect(text.replaceAll('Day 1', ''), id).not.toMatch(/[$0-9]/)
  })
  test('ST4 the working name is in no string', () => {
    for (const { id, text } of words) expect(text.toLowerCase(), id).not.toContain(name.toLowerCase())
  })
  test('ST5 no string holds a phone-shaped number, a web address, or the words fee, fees or deadline', () => {
    for (const { id, text } of words) {
      expect(text, id).not.toMatch(/\d{3}[-. )]*\d{3,4}/)
      expect(text.toLowerCase(), id).not.toMatch(/http|www\.|\bfees?\b|\bdeadline\b/)
    }
  })
  test('ST6 no string says a person qualifies, is eligible, is approved, is safe, owes, or should pay or acknowledge', () => {
    const patterns = /qualif|eligib|approv|\bowe|must pay|should pay|acknowledge|\bsafe\b/i
    const allowed = new Set(['OO1.1', 'OO2.1', 'OO2.2'])
    for (const { id, text } of words) {
      if (allowed.has(id)) continue
      expect(text, id).not.toMatch(patterns)
    }
  })
  test('ST7 the greeting names this site and no string says the app', () => {
    expect(allWords().find((word) => word.id === 'W-U7.1')?.text).toContain('this site')
    for (const { id, text } of words) expect(text.toLowerCase(), id).not.toMatch(/\bthe app\b|\bthis app\b/)
  })
  test('OO the four refusals have one to three lines, no button text, no link and no figure', () => {
    expect(Object.keys(refusals)).toEqual(['OO1', 'OO2', 'OO3', 'OO4'])
    for (const [id, lines] of Object.entries(refusals)) {
      expect(lines.length, id).toBeGreaterThanOrEqual(1)
      expect(lines.length, id).toBeLessThanOrEqual(3)
      for (const line of lines) expect(line, id).not.toMatch(/[$0-9]|http|www\./)
    }
  })
  test('OO2 carries the agency line word for word, and stage F adds W-U21, OO1 debt line and OO3 credit line', () => {
    expect(refusals.OO2[1]).toBe('The agency decides eligibility and timing. This site does not.')
    expect(creditWordUnavailable).toBe(
      "I cannot show this word's meaning right now. The credit section lists official sources for it.",
    )
    expect(oo1DebtLine).toBe('The credit section lists official places to ask about a debt you do not know.')
    expect(refusals.OO3).toEqual([
      'I do not have a written answer about fraud or scams. The credit section lists the official places to report identity theft.',
    ])
  })
})
