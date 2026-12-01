// src/packages/domain/words.ts
// The same word is used on the screen and, from ticket 23, on paper.
import type { CardAccess, PayMethod, Tri } from './types'

export const planLengthWords: Record<14 | 21, string> = { 14: '14 days', 21: '21 days' }
export const cardAccessWords: Record<CardAccess, string> = {
  available: 'Available',
  unavailable: 'Not available',
  unknown: "I don't know",
}
export const reflectedWords: Record<'yes' | 'no', string> = { yes: 'Yes, already included', no: 'No, not yet' }
export const payMethodWords: Record<PayMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  directDeposit: 'Direct deposit',
  payCard: 'Pay card',
  other: 'Another way',
  unknown: "I don't know",
}
export const triWords: Record<Tri, string> = { yes: 'Yes', no: 'No', unknown: "I don't know" }
export const unknownAmountWord = "I don't know"
export const noCardWord = 'No card'
