// src/ui/screens/card-bill/card-bill-words.test.ts
// Unit suite card-bill-words: rows U1 and U2 of ticket 19.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { hardshipStatusMeanings, hardshipStatusOrder, hardshipTag } from '../../../packages/domain'
import {
  allAnswered,
  branchHeadings,
  noPlanYet,
  notInEffect,
  originalStays,
  requestSheetTitle,
} from '../../../packages/sheets/index'
import * as words from './card-bill-words'

function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(allStrings)
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(allStrings)
  return []
}

describe('card-bill-words, rows U1 and U2 of ticket 19', () => {
  test('U1 every exported screen string and every sheet word passes the banned-phrase check and holds no link', () => {
    const screenStrings = [...allStrings(words), words.openHereFor('Credit card minimum')]
    const sheetStrings = [
      requestSheetTitle,
      ...Object.values(branchHeadings),
      originalStays,
      noPlanYet,
      allAnswered,
      notInEffect,
    ]
    for (const text of [...screenStrings, ...sheetStrings]) {
      expect(findBannedPhrases(text), text).toEqual([])
      expect(text.toLowerCase(), text).not.toContain('http')
    }
    expect(words.openHereFor('Credit card minimum')).toBe('Open Ask about my card bill for Credit card minimum')
    expect(words.saveBill).toBe('Keep this bill')
    expect(words.saveTerms).toBe('Keep my answers')
    expect(words.effectNote).toBe('These figures use the answers last kept.')
  })

  test('U2 the eight status labels match the tag and meaning literals in order', () => {
    const labels = hardshipStatusOrder.map((status) => `${hardshipTag(status)} ${hardshipStatusMeanings[status]}`)
    expect(labels).toEqual([
      '[DRAFTED] I prepared the questions. Nothing has been sent.',
      '[ASKED] I asked the issuer.',
      '[PENDING] The issuer said it is considering my request.',
      '[OFFERED] The issuer named terms.',
      '[ACCEPTED] I agreed to the terms the issuer offered.',
      '[CONFIRMED] The issuer confirmed the payment and its dates.',
      '[REFUSED] The issuer said no.',
      '[NO ANSWER] I have stopped waiting for an answer.',
    ])
    for (const status of hardshipStatusOrder) {
      const label = `${hardshipTag(status)} ${hardshipStatusMeanings[status]}`
      expect(label.startsWith(`${hardshipTag(status)} `)).toBe(true)
    }
  })
})
