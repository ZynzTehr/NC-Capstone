// src/domain/plan-trials.ts
// Pure non-mutating what-if purchase and late-pay trial calculators over buildSpendingPlan.
import { addDays, daysBetween } from './dates'
import { forecast } from './forecast'
import { buildSpendingPlan, costsOnDate, type CostOccurrence } from './spending-plan'
import type { Cents, DatedCost, ForecastInput, LocalDate, Projected, Session } from './types'

export type PurchaseTrialResult =
  | { ok: false; reason: string }
  | {
      ok: true
      cents: Cents
      beforeToday: Projected
      afterToday: Projected
      focusDate: LocalDate
      beforeFocus: Projected
      afterFocus: Projected
      withPayFocus: Projected | null
      hasCountedPay: boolean
      todayPocketShort: { pocket: 'cash' | 'card' | 'bank'; cents: Cents } | null
      focusCosts: string[]
      planEndDate: LocalDate
    }

export type PayDelayResult =
  | { ok: false; reason: string }
  | {
      ok: true
      delayDays: number
      originalDate: LocalDate
      delayedDate: LocalDate
      focusDate: LocalDate
      onTimeBalance: Projected
      lateBalance: Projected
      delayedDateBalance: Projected | null
      afterPlanEnd: boolean
      dueItems: CostOccurrence[]
    }

export function tryPurchase(
  session: Session,
  cents: Cents,
  method: 'either' | 'cash' | 'card' | 'bank' = 'either',
): PurchaseTrialResult {
  const base = buildSpendingPlan(session)
  if (base === null || session.snapshot === null) {
    return { ok: false, reason: 'Enter your balances and make a plan first.' }
  }
  if (base.usableTotal.kind === 'unavailable' || base.todayAfter.kind === 'unavailable') {
    return { ok: false, reason: 'Enter your missing balance first. An unknown amount could change the answer.' }
  }
  if (!Number.isInteger(cents) || cents <= 0 || cents > 99_999_999) {
    return { ok: false, reason: 'Enter a price greater than $0.' }
  }
  if (method === 'card' && session.snapshot.card.access !== 'available') {
    return { ok: false, reason: 'Your plan has no usable release card. Try another way to pay.' }
  }
  const hasBank = session.snapshot.bank?.checking?.counted === true || session.snapshot.bank?.savings?.counted === true
  if (method === 'bank' && !hasBank) {
    return { ok: false, reason: 'Your plan has no counted bank balance. Try another way to pay.' }
  }

  const trialCost: DatedCost = {
    id: '__trial__',
    label: 'Extra purchase',
    amount: { kind: 'known', cents },
    schedule: { kind: 'once', on: { kind: 'known', date: base.asOf } },
    permitted: method,
    assigned: method === 'either' ? 'unassigned' : method,
    kind: 'everyday',
    issuer: 'notApplicable',
    paid: [],
  }
  const trialInput: ForecastInput = { ...base.input, costs: [...base.input.costs, trialCost] }
  const afterWithoutPay = forecast({ ...trialInput, pay: undefined })
  const afterWithPay = forecast(trialInput)

  const focusDate =
    afterWithoutPay.firstShortDay?.date ??
    base.withoutPay.firstShortDay?.date ??
    base.upcomingBills[0]?.date ??
    base.planEndDate
  const beforeDay = base.withoutPay.days.find((d) => d.date === focusDate)
  const afterDay = afterWithoutPay.days.find((d) => d.date === focusDate)
  const withPayDay = base.hasCountedPay ? afterWithPay.days.find((d) => d.date === focusDate) : undefined

  const todayPocketShort =
    afterWithoutPay.pocketShortfall !== null && afterWithoutPay.pocketShortfall.date === base.asOf
      ? { pocket: afterWithoutPay.pocketShortfall.pocket, cents: afterWithoutPay.pocketShortfall.cents }
      : null

  const focusCosts = costsOnDate(session, base.input, focusDate)
    .filter((item) => item.label !== 'Daily costs')
    .map((item) => item.label)

  return {
    ok: true,
    cents,
    beforeToday: base.todayAfter,
    afterToday: afterWithoutPay.days[0]?.combined ?? base.todayAfter,
    focusDate,
    beforeFocus: beforeDay?.combined ?? base.withoutPay.endBalance,
    afterFocus: afterDay?.combined ?? afterWithoutPay.endBalance,
    withPayFocus: withPayDay?.combined ?? null,
    hasCountedPay: base.hasCountedPay,
    todayPocketShort,
    focusCosts,
    planEndDate: base.planEndDate,
  }
}

export function tryPayDelay(session: Session, delayDays: number): PayDelayResult {
  const base = buildSpendingPlan(session)
  if (base === null || !base.hasCountedPay || base.input.pay === undefined || base.input.pay.length === 0) {
    return { ok: false, reason: 'Add a future cash or direct deposit payment to try a delay.' }
  }
  let targetIndex = -1
  for (let i = 0; i < base.input.pay.length; i += 1) {
    const entry = base.input.pay[i]
    if (entry === undefined || entry.on <= base.asOf || entry.on > base.planEndDate) continue
    if (targetIndex === -1 || entry.on < base.input.pay[targetIndex]!.on) targetIndex = i
  }
  const firstPay = targetIndex === -1 ? undefined : base.input.pay[targetIndex]
  if (firstPay === undefined) return { ok: false, reason: 'No counted pay inside this plan to delay.' }
  const originalDate = firstPay.on
  const delayedDate = addDays(originalDate, delayDays)
  const shiftedPay = base.input.pay.map((entry, idx) => (idx === targetIndex ? { ...entry, on: delayedDate } : entry))
  const delayedForecast = forecast({ ...base.input, pay: shiftedPay })

  const focusDate = delayedForecast.firstShortDay?.date ?? originalDate
  const onTimeDay = base.withPay.days.find((d) => d.date === focusDate)
  const lateDay = delayedForecast.days.find((d) => d.date === focusDate)
  const delayedDay = delayedForecast.days.find((d) => d.date === delayedDate)
  const afterPlanEnd = daysBetween(base.planEndDate, delayedDate) > 0
  const dueItems = costsOnDate(session, base.input, focusDate)

  return {
    ok: true,
    delayDays,
    originalDate,
    delayedDate,
    focusDate,
    onTimeBalance: onTimeDay?.combined ?? base.withPay.endBalance,
    lateBalance: lateDay?.combined ?? delayedForecast.endBalance,
    delayedDateBalance: delayedDay?.combined ?? null,
    afterPlanEnd,
    dueItems,
  }
}
