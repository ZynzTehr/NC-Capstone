// src/packages/domain/return-update.ts
// Pure helpers for a return on a later day. They import no apply, forecast or return-values.
import { addDays, isLocalDate } from './dates'
import { monthlyDates } from './monthly'
import { MAX_PLAN_DAYS } from './plan-window'
import { effectiveInstallmentsOf } from './timing-request'
import { weeklyDates } from './weekly'
import type {
  Amount,
  CostId,
  DatedCost,
  EffectiveInstallments,
  LocalDate,
  PlanWindow,
  Session,
  WithdrawalId,
} from './types'

export type OnceOccurrence = { costId: CostId; date: LocalDate; amount: Amount }
export type PastOccurrence = OnceOccurrence & { dropAllowed: boolean }
export type TodayOccurrence = { costId: CostId; date: LocalDate; paid: boolean }
export type UpdateQuestions = {
  past: PastOccurrence[]
  today: TodayOccurrence[]
  sameDayWithdrawals: WithdrawalId[]
}
export type UpdateDay = 'inside' | 'beforePrevious' | 'afterEndCanExtend' | 'afterEnd'

/** The occurrences a person is asked about, in cost order. A cost whose schedule is `once` gives one entry for each
 *  installment in its `installments` entry when it has one, and otherwise one entry on its own date when that date
 *  is known. A monthly cost gives one entry for each due date through `planEnd`, so a month after the plan is not a
 *  question, and none when `planEnd` is not given. A daily cost gives none. */
export function onceOccurrences(
  costs: readonly DatedCost[],
  installments: readonly EffectiveInstallments[],
  planEnd?: LocalDate,
): OnceOccurrence[] {
  const list: OnceOccurrence[] = []
  for (const cost of costs) {
    const { schedule } = cost
    if (schedule.kind === 'weekly') {
      if (planEnd !== undefined)
        for (const date of weeklyDates(schedule, planEnd))
          list.push({ costId: cost.id, date, amount: { ...cost.amount } })
      continue
    }
    if (schedule.kind === 'monthly') {
      if (planEnd !== undefined)
        for (const date of monthlyDates(schedule, planEnd))
          list.push({ costId: cost.id, date, amount: { ...cost.amount } })
      continue
    }
    if (schedule.kind !== 'once') continue
    const own = installments.find((e) => e.costId === cost.id)
    if (own !== undefined) {
      for (const i of own.installments)
        list.push({ costId: cost.id, date: i.on, amount: { kind: 'known', cents: i.cents } })
    } else if (schedule.on.kind === 'known') {
      list.push({ costId: cost.id, date: schedule.on.date, amount: { ...cost.amount } })
    }
  }
  return list
}

/** The day an occurrence counts on after a carry, or null when the cost has no `stillOwed` entry for `date`
 *  whose `on` is on or after `asOf`. */
export function carriedOn(cost: Pick<DatedCost, 'stillOwed'>, date: LocalDate, asOf: LocalDate): LocalDate | null {
  const entry = (cost.stillOwed ?? []).find((s) => s.date === date)
  return entry !== undefined && entry.on >= asOf ? entry.on : null
}

/** The unanswered occurrences: dated before `asOf`, not in the cost's `paid` list, and with no carry that reaches `asOf`.
 *  In the order of `onceOccurrences`. */
export function pendingOccurrences(
  costs: readonly DatedCost[],
  installments: readonly EffectiveInstallments[],
  asOf: LocalDate,
  planEnd?: LocalDate,
): OnceOccurrence[] {
  const byId = new Map(costs.map((c) => [c.id, c]))
  return onceOccurrences(costs, installments, planEnd).filter((o) => {
    const cost = byId.get(o.costId)
    if (cost === undefined) return false
    return o.date < asOf && !cost.paid.includes(o.date) && carriedOn(cost, o.date, asOf) === null
  })
}

function needRealDate(date: LocalDate): void {
  if (!isLocalDate(date)) throw new RangeError('return-update: the date is not a local date')
}

/** True when the cost may not be dropped: it has a timing request, it is the cost of the hardship request, or it is
 *  monthly, because dropping one occurrence would remove the months to come. */
export function dropForbidden(session: Session, costId: CostId): boolean {
  return (
    session.timingRequests.some((r) => r.costId === costId) ||
    session.hardshipRequest?.costId === costId ||
    session.costs.some((c) => c.id === costId && (c.schedule.kind === 'monthly' || c.schedule.kind === 'weekly'))
  )
}

/** What an update screen asks for a count dated `asOf`. Throws a RangeError when `asOf` is not a real date.
 *  With no plan it returns three empty lists. It does not need a snapshot and does not check the plan window. */
export function updateQuestions(session: Session, asOf: LocalDate): UpdateQuestions {
  needRealDate(asOf)
  const { plan } = session
  if (plan === null) return { past: [], today: [], sameDayWithdrawals: [] }
  const installments = effectiveInstallmentsOf(session)
  const end = addDays(plan.start, plan.lengthDays - 1)
  const past: PastOccurrence[] = pendingOccurrences(session.costs, installments, asOf, end).map((o) => ({
    ...o,
    dropAllowed: !dropForbidden(session, o.costId),
  }))
  const once = onceOccurrences(session.costs, installments, end)
  const today: TodayOccurrence[] = []
  for (const cost of session.costs) {
    const { schedule } = cost
    if (schedule.kind === 'daily') {
      const last = schedule.last.kind === 'date' ? schedule.last.date : end
      if (schedule.first <= asOf && asOf <= last)
        today.push({ costId: cost.id, date: asOf, paid: cost.paid.includes(asOf) })
    } else {
      for (const o of once) {
        if (o.costId === cost.id && o.date === asOf)
          today.push({ costId: cost.id, date: asOf, paid: cost.paid.includes(asOf) })
      }
    }
  }
  const sameDayWithdrawals = session.withdrawals.filter((w) => w.on === asOf).map((w) => w.id)
  return { past, today, sameDayWithdrawals }
}

/** Which case an update date is in. Throws a RangeError when `asOf` is not a real date. */
export function updateDayState(plan: PlanWindow, previousAsOf: LocalDate, asOf: LocalDate): UpdateDay {
  needRealDate(asOf)
  if (asOf < plan.start || asOf < previousAsOf) return 'beforePrevious'
  if (asOf <= addDays(plan.start, plan.lengthDays - 1)) return 'inside'
  if (asOf <= addDays(plan.start, MAX_PLAN_DAYS - 1)) return 'afterEndCanExtend'
  return 'afterEnd'
}
