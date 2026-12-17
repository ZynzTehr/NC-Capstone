// src/packages/domain/format-amount.ts
import { assertNever } from './assert-never'
import type { Amount } from './types'

/** The only place cents become dollars. */
export function dollars(cents: number): string {
  if (!Number.isInteger(cents) || cents < 0) throw new RangeError('domain: not a whole non-negative cents amount')
  const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const rest = cents % 100
  return rest === 0 ? `$${whole}` : `$${whole}.${String(rest).padStart(2, '0')}`
}

export function formatAmount(amount: Amount): string {
  switch (amount.kind) {
    case 'known':
      if (amount.cents < 0) throw new RangeError('domain: a known amount is never below zero')
      return dollars(amount.cents)
    case 'unknown':
      return "I don't know"
    case 'notEntered':
      return 'not entered'
    case 'notApplicable':
      return 'No card'
    default:
      return assertNever(amount)
  }
}
