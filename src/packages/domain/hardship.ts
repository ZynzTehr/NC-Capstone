// src/packages/domain/hardship.ts
import { isLocalDate } from './dates'
import { MAX_CENTS } from './types'
import type {
  Amount,
  ConfirmedHardship,
  ConfirmedTerms,
  DateValue,
  HardshipRequest,
  HardshipTermsInput,
  Rejection,
  ReportedExtra,
} from './types'

export const hardshipQuestionIds = [
  'dates',
  'requiredPayments',
  'interest',
  'fees',
  'restrictions',
  'creditReporting',
  'catchUp',
  'confirmation',
] as const

export const MAX_REPORTED_EXTRAS = 2

const QUESTION_IDS: ReadonlySet<string> = new Set(hardshipQuestionIds)

function isWholeCents(cents: number): boolean {
  return Number.isInteger(cents) && cents >= 0 && cents <= MAX_CENTS
}

function copyAmount(amount: Amount): Amount {
  return amount.kind === 'known' ? { kind: 'known', cents: amount.cents } : { kind: amount.kind }
}

function copyDateValue(value: DateValue): DateValue {
  return value.kind === 'known' ? { kind: 'known', date: value.date } : { kind: 'unknown' }
}

function copyExtras(extras: readonly ReportedExtra[]): ReportedExtra[] {
  return extras.map((extra) => ({ amount: copyAmount(extra.amount), on: copyDateValue(extra.on) }))
}

function copyConfirmed(confirmed: ConfirmedHardship | null): ConfirmedHardship | null {
  if (confirmed === null) return null
  return {
    confirmedOn: copyDateValue(confirmed.confirmedOn),
    from: confirmed.from,
    through: copyDateValue(confirmed.through),
    payment: confirmed.payment,
  }
}

/** Returns the first failing check on hardship terms, or null when valid. */
export function hardshipTermsFault(terms: HardshipTermsInput): Rejection | null {
  if (terms.proposed.kind === 'notApplicable') return { kind: 'notApplicableNotAllowed', field: 'proposed' }
  if (terms.proposed.kind === 'known' && !isWholeCents(terms.proposed.cents))
    return { kind: 'amountInvalid', field: 'proposed' }

  for (const id of terms.unknownTerms) {
    if (!QUESTION_IDS.has(id)) return { kind: 'hardshipTermInvalid' }
  }

  if (terms.reportedExtras.length > MAX_REPORTED_EXTRAS) return { kind: 'tooManyExtras' }
  for (let index = 0; index < terms.reportedExtras.length; index += 1) {
    const extra = terms.reportedExtras[index]!
    if (extra.amount.kind === 'notApplicable' || (extra.amount.kind === 'known' && !isWholeCents(extra.amount.cents)))
      return { kind: 'extraInvalid', index, field: 'amount' }
    if (extra.on.kind === 'known' && !isLocalDate(extra.on.date)) return { kind: 'extraInvalid', index, field: 'on' }
  }

  const { confirmed } = terms
  if (confirmed !== null) {
    if (!isWholeCents(confirmed.payment)) return { kind: 'amountInvalid', field: 'payment' }
    if (!isLocalDate(confirmed.from)) return { kind: 'dateInvalid', field: 'from' }
    if (confirmed.through.kind === 'known') {
      if (!isLocalDate(confirmed.through.date)) return { kind: 'dateInvalid', field: 'through' }
      if (confirmed.through.date < confirmed.from) return { kind: 'rangeReversed' }
    }
    if (confirmed.confirmedOn.kind === 'known' && !isLocalDate(confirmed.confirmedOn.date))
      return { kind: 'dateInvalid', field: 'confirmedOn' }
  }
  return null
}

/** Deep copy with unknownTerms ordered by hardshipQuestionIds and deduplicated. */
export function normalizedTerms(terms: HardshipTermsInput): HardshipTermsInput {
  const wanted = new Set(terms.unknownTerms)
  return {
    proposed: copyAmount(terms.proposed),
    unknownTerms: hardshipQuestionIds.filter((id) => wanted.has(id)),
    reportedExtras: copyExtras(terms.reportedExtras),
    confirmed: copyConfirmed(terms.confirmed),
  }
}

/** Confirmed forecast terms for a hardship request, or empty unless status is confirmedEffective. */
export function confirmedTermsOf(request: HardshipRequest | null): ConfirmedTerms[] {
  if (request === null || request.status !== 'confirmedEffective' || request.confirmed === null) return []
  return [
    {
      costId: request.costId,
      from: request.confirmed.from,
      through: copyDateValue(request.confirmed.through),
      payment: request.confirmed.payment,
      extras: copyExtras(request.reportedExtras),
    },
  ]
}
