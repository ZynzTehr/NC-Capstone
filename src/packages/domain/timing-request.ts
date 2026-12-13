// src/packages/domain/timing-request.ts
import { isLocalDate } from './dates'
import { MAX_CENTS } from './types'
import type { CostId, DatedCost, EffectiveInstallments, Installment, Rejection, Session, TimingRequest } from './types'

export type TimingOriginal = { ok: true; original: Installment } | { ok: false; rejection: Rejection }

const refused = (rejection: Rejection): TimingOriginal => ({ ok: false, rejection })

/** The checks that decide whether a cost can have a request, and the original installment it gives. */
export function timingOriginal(cost: DatedCost): TimingOriginal {
  if (cost.kind !== 'voluntaryHousehold') return refused({ kind: 'timingKindNotAllowed' })
  const { schedule, amount } = cost
  if (schedule.kind === 'daily') return refused({ kind: 'timingCostDaily' })
  if (schedule.kind === 'monthly' || schedule.kind === 'weekly') return refused({ kind: 'timingCostMonthly' })
  if (amount.kind !== 'known') return refused({ kind: 'timingAmountUnknown' })
  if (amount.cents < 1) return refused({ kind: 'amountInvalid', field: 'amount' })
  if (schedule.on.kind !== 'known') return refused({ kind: 'timingDateUnknown' })
  return { ok: true, original: { on: schedule.on.date, cents: amount.cents } }
}

/** The shape, date, amount and total checks for a proposed or an agreed list. Null when the list passes. */
export function timingInstallmentsRejection(original: Installment, list: readonly Installment[]): Rejection | null {
  const first = list[0]
  const last = list.at(-1)
  if (first === undefined || last === undefined || list.length > 2) return { kind: 'timingInstallmentShape' }
  for (const item of list) {
    if (!isLocalDate(item.on)) return { kind: 'dateInvalid', field: 'on' }
    if (!Number.isInteger(item.cents) || item.cents < 1 || item.cents > MAX_CENTS)
      return { kind: 'amountInvalid', field: 'amount' }
  }
  if (list.length === 2 && first.on !== original.on) return { kind: 'timingInstallmentShape' }
  if (last.on <= original.on) return { kind: 'timingLaterNotAfter' }
  const total = list.reduce((sum, item) => sum + item.cents, 0)
  if (total !== original.cents) return { kind: 'timingTotalMismatch' }
  return null
}

const copyOf = (list: readonly Installment[]): Installment[] => list.map((i) => ({ on: i.on, cents: i.cents }))

/** The installments the forecast follows now: the original for drafted, asked, refused and noAnswer,
 *  the proposed ones for agreedInFull, the agreed ones for agreedInPart. A fresh array of fresh objects.
 *  Throws a RangeError for the status agreedInPart with agreedInPart null, which apply never stores. */
export function installmentsInEffect(request: TimingRequest): Installment[] {
  if (request.status === 'agreedInFull') return copyOf(request.proposed)
  if (request.status === 'agreedInPart') {
    if (request.agreedInPart === null) throw new RangeError('timing request: agreedInPart status with no agreed list')
    return copyOf(request.agreedInPart)
  }
  return [{ on: request.original.on, cents: request.original.cents }]
}

/** True when both lists have the same length and the same date and cents at every place. */
export function sameInstallments(a: readonly Installment[], b: readonly Installment[]): boolean {
  return a.length === b.length && a.every((item, i) => item.on === b[i]?.on && item.cents === b[i]?.cents)
}

export function findTimingRequest(session: Session, costId: CostId): TimingRequest | undefined {
  return session.timingRequests.find((r) => r.costId === costId)
}

/** One { costId, installments } for each request in stored order whose status is agreedInFull or agreedInPart,
 *  with installments as installmentsInEffect gives them. toForecastInput fills effectiveInstallments with it. */
export function effectiveInstallmentsOf(session: Session): EffectiveInstallments[] {
  return session.timingRequests
    .filter((r) => r.status === 'agreedInFull' || r.status === 'agreedInPart')
    .map((r) => ({ costId: r.costId, installments: installmentsInEffect(r) }))
}
