// src/ui/screens/money/spending-plan-model.ts
// Pure dual-forecast (Without pay vs With pay), purchase-trial, and late-pay projection built strictly over src/packages/domain.
// Never mutates the session. Dollars are formatted only through domain formatters.
import {
  addDays,
  calendarDays,
  daysBetween,
  forecast,
  formatAmount,
  formatDate,
  formatMoney,
  incomesOf,
  payReachDates,
  planWindow,
  toForecastInput,
  type CalendarDay,
  type Cents,
  type CostId,
  type DatedCost,
  type DayBalances,
  type ForecastInput,
  type ForecastResult,
  type IncomeExpectation,
  type LocalDate,
  type MoneyText,
  type Projected,
  type Session,
} from '../../../packages/domain'

export type CostOccurrence = {
  costId: CostId
  label: string
  cents: Cents | null
  kind: DatedCost['kind']
}

export type ShortfallBreakdown = {
  date: LocalDate
  startCents: Cents
  needCents: Cents
  gapCents: Cents
  partial: boolean
  items: CostOccurrence[]
  withPayBalance: Projected | null
}

export type UpcomingBill = {
  costId: CostId
  label: string
  date: LocalDate
  cents: Cents | null
}

export type UpcomingPay = {
  index: number
  income: IncomeExpectation
  expectedDate: LocalDate | null
  usableDate: LocalDate | null
  cents: Cents | null
  counted: boolean
  assumedFromExpected: boolean
  reasonNotCounted: string | null
}

export type SpendingPlanData = {
  input: ForecastInput
  withoutPay: ForecastResult
  withPay: ForecastResult
  hasCountedPay: boolean
  payAssumedUsable: boolean
  asOf: LocalDate
  planEndDate: LocalDate
  usableTotal: Projected
  todayAfter: Projected
  todayCosts: CostOccurrence[]
  shortfall: ShortfallBreakdown | null
  upcomingBills: UpcomingBill[]
  upcomingPay: UpcomingPay | null
  labelOf: (costId: CostId) => string
}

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
      afterPlanEnd: boolean
      dueItems: CostOccurrence[]
    }

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

/** Short month + day label such as "Dec 13". */
export function shortDate(iso: LocalDate): string {
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
  return `${SHORT_MONTHS[month - 1] ?? ''} ${day}`
}

/** Dollar string from signed or non-negative integer cents via domain formatter. */
export function dollarsOf(cents: Cents): string {
  return cents < 0 ? `−${formatAmount({ kind: 'known', cents: -cents })}` : formatAmount({ kind: 'known', cents })
}

/** Signed human-readable balance label matching the guide ("$66 left", "$11 short", "no figure yet"). */
export function balancePhrase(value: Projected, labelOf: (id: CostId) => string): string {
  if (value.kind === 'complete' || value.kind === 'partial') {
    const prefix = value.kind === 'partial' ? (value.cents < 0 ? 'At least ' : 'Up to ') : ''
    if (value.cents < 0) return `${prefix}${dollarsOf(-value.cents)} short`
    return `${prefix}${dollarsOf(value.cents)} left`
  }
  return formatMoney(value, labelOf).figure
}

/** Short signed value for calendar cells and compact rows ("$66", "−$11"). */
export function compactBalance(value: Projected): string {
  if (value.kind === 'complete' || value.kind === 'partial') {
    if (value.cents < 0) return `−${dollarsOf(-value.cents)}`
    return dollarsOf(value.cents)
  }
  return '—'
}

export function isShort(value: Projected): boolean {
  return (value.kind === 'complete' || value.kind === 'partial') && value.cents < 0
}

/** Costs that apply on a specific calendar date from the single domain engine (`calendarDays`). */
function costsFromDay(session: Session, day: CalendarDay | undefined): CostOccurrence[] {
  if (day === undefined) return []
  const byId = new Map(session.costs.map((cost) => [cost.id, cost]))
  const out: CostOccurrence[] = []
  for (const debit of day.debits) {
    const cost = byId.get(debit.costId)
    out.push({
      costId: debit.costId,
      label: cost?.label ?? debit.costId,
      cents: debit.amount.kind === 'known' ? debit.amount.cents : null,
      kind: cost?.kind ?? 'everyday',
    })
  }
  for (const fee of day.fees) {
    out.push({
      costId: fee.withdrawalId,
      label: 'ATM withdrawal fee',
      cents: fee.amount.kind === 'known' ? fee.amount.cents : null,
      kind: 'everyday',
    })
  }
  return out
}

/** Costs that apply on a specific calendar date (respecting paid marks, carried items, and confirmed hardship terms). */
export function costsOnDate(session: Session, input: ForecastInput, date: LocalDate): CostOccurrence[] {
  const days = calendarDays({ ...input, pay: undefined }, 'plan')
  const day = days?.find((entry) => entry.date === date)
  return costsFromDay(session, day)
}

function startBalanceOfDay(result: ForecastResult, dayIndex: number): Cents | null {
  if (dayIndex === 0) {
    const start = result.usableTotal
    return start.kind === 'complete' || start.kind === 'partial' ? start.cents : null
  }
  const prev = result.days[dayIndex - 1]?.combined
  return prev !== undefined && (prev.kind === 'complete' || prev.kind === 'partial') ? prev.cents : null
}

function buildUpcomingPay(session: Session, input: ForecastInput): UpcomingPay | null {
  const incomes = incomesOf(session)
  if (incomes.length === 0) return null
  const bank = session.snapshot?.bank
  const bankCounted = bank?.checking?.counted === true || bank?.savings?.counted === true
  const first = incomes[0]
  if (first === undefined) return null
  const expectedDate = first.expectedOn.kind === 'known' ? first.expectedOn.date : null
  const explicitUsable = first.usableOn.kind === 'known' ? first.usableOn.date : null
  const usableDate = explicitUsable ?? expectedDate
  const cents = first.amount.kind === 'known' ? first.amount.cents : null
  const counted = (input.pay?.length ?? 0) > 0
  const assumedFromExpected = counted && explicitUsable === null && expectedDate !== null

  let reasonNotCounted: string | null = null
  if (!counted) {
    if (first.method === 'check') reasonNotCounted = 'Checks stay out until cashed or cleared.'
    else if (first.method === 'directDeposit' && !bankCounted)
      reasonNotCounted = 'Direct deposit needs a counted bank account.'
    else if (first.method === 'other' || first.method === 'unknown')
      reasonNotCounted = 'Stays out until you choose cash or a counted bank account.'
    else if (cents === null || usableDate === null)
      reasonNotCounted = 'Add the amount and when you can use it to compare With pay.'
  }

  return {
    index: 0,
    income: first,
    expectedDate,
    usableDate,
    cents,
    counted,
    assumedFromExpected,
    reasonNotCounted,
  }
}

export function buildSpendingPlan(session: Session): SpendingPlanData | null {
  const baseInput = toForecastInput(session)
  if (baseInput === null || session.snapshot === null || session.plan === null) return null

  let input = baseInput
  if (session.planLengthUnsure) {
    const cal = calendarDays(baseInput, 'firstShort', null, payReachDates(baseInput, incomesOf(session)))
    const count = cal?.length ?? baseInput.window.lengthDays
    if (count > baseInput.window.lengthDays) {
      input = { ...baseInput, window: { start: baseInput.window.start, lengthDays: count } }
    }
  }

  const withoutPay = forecast({ ...input, pay: undefined })
  const withPay = forecast(input)
  const hasCountedPay = (input.pay?.length ?? 0) > 0
  const labelOf = (costId: CostId): string => session.costs.find((cost) => cost.id === costId)?.label ?? costId
  const asOf = session.snapshot.asOf
  const planEndDate = planWindow(input.window).end
  const calDays = calendarDays({ ...input, pay: undefined }, 'plan')
  const calByDate = new Map((calDays ?? []).map((day) => [day.date, day]))
  const todayDay = withoutPay.days[0]
  const todayAfter = todayDay?.combined ?? withoutPay.usableTotal
  const todayCosts = costsFromDay(session, calByDate.get(asOf))

  let shortfall: ShortfallBreakdown | null = null
  if (withoutPay.firstShortDay !== null) {
    const shortDateVal = withoutPay.firstShortDay.date
    const index = withoutPay.days.findIndex((day) => day.date === shortDateVal)
    const startCents = index >= 0 ? startBalanceOfDay(withoutPay, index) : null
    const items = costsFromDay(session, calByDate.get(shortDateVal))
    const knownNeed = items.reduce((sum, item) => sum + (item.cents ?? 0), 0)
    const shortCombined = index >= 0 ? withoutPay.days[index]?.combined : undefined
    const withPayMatch = hasCountedPay ? (withPay.days[index]?.combined ?? null) : null
    if (startCents !== null) {
      shortfall = {
        date: shortDateVal,
        startCents,
        needCents: knownNeed,
        gapCents: -withoutPay.firstShortDay.cents,
        partial: shortCombined?.kind === 'partial',
        items,
        withPayBalance: withPayMatch,
      }
    }
  }

  const upcomingBills: UpcomingBill[] = []
  for (const day of withoutPay.days) {
    const onThisDay = costsFromDay(session, calByDate.get(day.date)).filter((item) => {
      const cost = session.costs.find((c) => c.id === item.costId)
      return cost !== undefined && cost.schedule.kind !== 'daily'
    })
    for (const item of onThisDay) {
      upcomingBills.push({ costId: item.costId, label: item.label, date: day.date, cents: item.cents })
      if (upcomingBills.length >= 4) break
    }
    if (upcomingBills.length >= 4) break
  }

  const upcomingPay = buildUpcomingPay(session, input)
  const payAssumedUsable = upcomingPay?.assumedFromExpected === true

  return {
    input,
    withoutPay,
    withPay,
    hasCountedPay,
    payAssumedUsable,
    asOf,
    planEndDate,
    usableTotal: withoutPay.usableTotal,
    todayAfter,
    todayCosts,
    shortfall,
    upcomingBills,
    upcomingPay,
    labelOf,
  }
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
  const firstPay = base.input.pay[0]
  if (firstPay === undefined) return { ok: false, reason: 'No counted pay to delay.' }
  const originalDate = firstPay.on
  const delayedDate = addDays(originalDate, delayDays)
  const shiftedPay = base.input.pay.map((entry, idx) => (idx === 0 ? { ...entry, on: delayedDate } : entry))
  const delayedForecast = forecast({ ...base.input, pay: shiftedPay })

  const focusDate = delayedForecast.firstShortDay?.date ?? originalDate
  const onTimeDay = base.withPay.days.find((d) => d.date === focusDate)
  const lateDay = delayedForecast.days.find((d) => d.date === focusDate)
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
    afterPlanEnd,
    dueItems,
  }
}

/** Formats day balances and costs for the Day Detail serrated receipt. */
export function dayReceipt(
  data: SpendingPlanData,
  session: Session,
  date: LocalDate,
  withPay: boolean,
): {
  date: LocalDate
  heading: string
  startCents: Cents | null
  payCountedCents: Cents | null
  costs: CostOccurrence[]
  endBalance: Projected
  endText: MoneyText
} | null {
  const active = withPay && data.hasCountedPay ? data.withPay : data.withoutPay
  const index = active.days.findIndex((day: DayBalances) => day.date === date)
  if (index < 0) return null
  const entry = active.days[index]
  if (entry === undefined) return null
  const payCountedCents =
    withPay && data.hasCountedPay
      ? (data.input.pay ?? []).filter((p) => p.on === date).reduce((sum, p) => sum + p.cents, 0)
      : 0
  return {
    date,
    heading: formatDate(date),
    startCents: startBalanceOfDay(active, index),
    payCountedCents: payCountedCents > 0 ? payCountedCents : null,
    costs: costsOnDate(session, data.input, date),
    endBalance: entry.combined,
    endText: formatMoney(entry.combined, data.labelOf),
  }
}
