// src/ui/screens/money/spending-plan-model.ts
// Pure dual-forecast (Without pay vs With pay), purchase-trial, and late-pay projection built strictly over src/packages/domain.
// Never mutates the session. Dollars are formatted only through domain formatters.
import {
  addDays,
  calendarDays,
  countsInFigures,
  daysBetween,
  forecast,
  formatAmount,
  formatDate,
  formatMoney,
  incomesOf,
  livePay,
  payReachDates,
  payments,
  planWindow,
  sourceOf,
  toForecastInput,
  weekdayOf,
  type CalendarDay,
  type Cents,
  type CostId,
  type DatedCost,
  type DayBalances,
  type ForecastInput,
  type ForecastResult,
  type IncomeExpectation,
  type IncomeSource,
  type LocalDate,
  type MoneyText,
  type PayMethod,
  type Projected,
  type Session,
} from '../../../packages/domain'

export type CostOccurrence = {
  costId: CostId
  label: string
  cents: Cents | null
  kind: DatedCost['kind']
}

export type DayPayStage = 'Pay available' | 'Pay expected' | 'Check expected' | 'Check funds'

export type DayPayEvent = {
  key: string
  incomeIndex: number
  sourceLabel: string
  methodLabel: string
  confirmedText: string
  cents: Cents | null
  expectedDate: LocalDate | null
  usableDate: LocalDate | null
  creditDate: LocalDate | null
  stage: DayPayStage
  counted: boolean
  reasonNotCounted: string | null
  isCheck: boolean
}

export type PocketBalanceRow = {
  pocket: 'cash' | 'card' | 'bank'
  label: string
  balance: Projected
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
  totalCostsCents: Cents
  totalCountedPayCents: Cents
  hasAnyPayEvents: boolean
  payEventsByDate: Map<LocalDate, DayPayEvent[]>
  costsByDate: Map<LocalDate, CostOccurrence[]>
  costTagByDate: Map<LocalDate, string>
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
      delayedDateBalance: Projected | null
      afterPlanEnd: boolean
      dueItems: CostOccurrence[]
    }

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const LONG_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

const SOURCE_LABELS: Record<IncomeSource, string> = {
  job: 'Job',
  socialSecurity: 'Social Security',
  unemployment: 'Unemployment',
  other: 'Other pay',
}

const METHOD_LABELS: Record<PayMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  directDeposit: 'Direct deposit',
  payCard: 'Pay card',
  other: 'Other',
  unknown: 'Method unknown',
}

/** Short month + day label such as "Dec 13". */
export function shortDate(iso: LocalDate): string {
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
  return `${SHORT_MONTHS[month - 1] ?? ''} ${day}`
}

/** Full weekday + short month + day such as "Friday, Dec 18". */
export function longDayHeading(iso: LocalDate): string {
  return `${LONG_WEEKDAYS[weekdayOf(iso)] ?? ''}, ${shortDate(iso)}`
}

/** Short weekday + comma + short month + day such as "Sun, Dec 13". */
export function shortDayHeading(iso: LocalDate): string {
  return `${SHORT_WEEKDAYS[weekdayOf(iso)] ?? ''}, ${shortDate(iso)}`
}

export function incomeSourceLabel(source?: IncomeSource): string {
  return SOURCE_LABELS[source ?? 'job']
}

export function payMethodLabel(method: PayMethod): string {
  return METHOD_LABELS[method]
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

function payNotCountedReason(income: IncomeExpectation, bankCounted: boolean): string | null {
  if (income.method === 'check') return 'Checks stay out until cashed or cleared.'
  if (income.method === 'directDeposit' && !bankCounted) return 'Direct deposit needs a counted bank account.'
  if (income.method === 'other' || income.method === 'payCard' || income.method === 'unknown')
    return 'Stays out until you choose cash or a counted bank account.'
  if (income.amount.kind !== 'known') return 'Add the amount and when you can use it to compare With pay.'
  if (income.expectedOn.kind !== 'known' && income.usableOn.kind !== 'known')
    return 'Add the amount and when you can use it to compare With pay.'
  return null
}

function buildPayEventsByDate(
  session: Session,
  asOf: LocalDate,
  planEndDate: LocalDate,
): Map<LocalDate, DayPayEvent[]> {
  const map = new Map<LocalDate, DayPayEvent[]>()
  const bank = session.snapshot?.bank
  const bankCounted = bank?.checking?.counted === true || bank?.savings?.counted === true
  const first = session.plan?.start ?? asOf
  const incomes = incomesOf(session)

  const push = (date: LocalDate, event: DayPayEvent): void => {
    if (date < asOf || date > planEndDate) return
    const list = map.get(date) ?? []
    list.push(event)
    map.set(date, list)
  }

  for (const [incomeIndex, income] of incomes.entries()) {
    const sourceLabel = incomeSourceLabel(sourceOf(income))
    const methodLabel = payMethodLabel(income.method)
    const confirmedText = income.confirmed === 'yes' ? 'You marked this as confirmed' : 'Pay not confirmed'
    const cents = income.amount.kind === 'known' ? income.amount.cents : null
    const incomeCounts = countsInFigures(income, bankCounted)
    const reasonNotCounted = incomeCounts ? null : payNotCountedReason(income, bankCounted)
    const isCheck = income.method === 'check'

    for (const [paymentIndex, payment] of payments(income, first).entries()) {
      const expectedDate = payment.payDay
      const usableDate = payment.usableDay
      const creditDate = incomeCounts && payment.day > asOf ? payment.day : null
      const dates = new Set<LocalDate>()
      if (expectedDate !== null) dates.add(expectedDate)
      if (usableDate !== null) dates.add(usableDate)
      if (creditDate !== null) dates.add(creditDate)

      for (const date of dates) {
        let stage: DayPayStage
        if (isCheck) {
          stage = expectedDate === date ? 'Check expected' : 'Check funds'
        } else if (!incomeCounts || income.confirmed !== 'yes') {
          stage = usableDate === date && usableDate !== expectedDate ? 'Check funds' : 'Pay expected'
        } else {
          stage = usableDate === date || creditDate === date ? 'Pay available' : 'Pay expected'
        }
        push(date, {
          key: `${incomeIndex}-${paymentIndex}-${date}`,
          incomeIndex,
          sourceLabel,
          methodLabel,
          confirmedText,
          cents,
          expectedDate,
          usableDate,
          creditDate,
          stage,
          counted: creditDate !== null,
          reasonNotCounted,
          isCheck,
        })
      }
    }
  }
  return map
}

function buildCostTag(nonDaily: readonly CostOccurrence[], hasFees: boolean): string | null {
  if (nonDaily.length > 1) return `${nonDaily.length} costs`
  const only = nonDaily[0]
  if (only !== undefined) {
    if (only.kind === 'currentCardMinimum') return 'Card bill'
    const trimmed = only.label.trim()
    const words = trimmed.split(/\s+/)
    if (trimmed !== '' && trimmed.length <= 10 && words.length <= 2 && words.every((w) => w.length <= 7)) {
      return trimmed
    }
    return 'Cost due'
  }
  if (hasFees) return 'Cash from card'
  return null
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
  const counted = livePay(input).length > 0
  const assumedFromExpected = counted && explicitUsable === null && expectedDate !== null

  const reasonNotCounted = counted ? null : payNotCountedReason(first, bankCounted)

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
  const asOf = session.snapshot.asOf
  const planEndDate = planWindow(input.window).end
  const activeLivePay = livePay(input).filter((entry) => entry.on <= planEndDate)
  const hasCountedPay = activeLivePay.length > 0
  const totalCountedPayCents = activeLivePay.reduce((sum, entry) => sum + entry.cents, 0)
  const labelOf = (costId: CostId): string => session.costs.find((cost) => cost.id === costId)?.label ?? costId
  const calDays = calendarDays({ ...input, pay: undefined }, 'plan')
  const calByDate = new Map((calDays ?? []).map((day) => [day.date, day]))
  const todayDay = withoutPay.days[0]
  const todayAfter = todayDay?.combined ?? withoutPay.usableTotal
  const todayCosts = costsFromDay(session, calByDate.get(asOf))

  const costsByDate = new Map<LocalDate, CostOccurrence[]>()
  const costTagByDate = new Map<LocalDate, string>()
  let totalCostsCents: Cents = 0
  for (const day of withoutPay.days) {
    const calDay = calByDate.get(day.date)
    const items = costsFromDay(session, calDay)
    costsByDate.set(day.date, items)
    for (const item of items) {
      if (item.cents !== null) totalCostsCents += item.cents
    }
    const nonDaily = items.filter((item) => {
      const cost = session.costs.find((c) => c.id === item.costId)
      return cost !== undefined && cost.schedule.kind !== 'daily'
    })
    const tag = buildCostTag(nonDaily, (calDay?.fees.length ?? 0) > 0)
    if (tag !== null) costTagByDate.set(day.date, tag)
  }

  const payEventsByDate = buildPayEventsByDate(session, asOf, planEndDate)
  const hasAnyPayEvents = payEventsByDate.size > 0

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
    totalCostsCents,
    totalCountedPayCents,
    hasAnyPayEvents,
    payEventsByDate,
    costsByDate,
    costTagByDate,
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

/** Formats day balances, pay events, pocket balances, and costs for the Day Detail serrated receipt. */
export function dayReceipt(
  data: SpendingPlanData,
  session: Session,
  date: LocalDate,
  withPay: boolean,
): {
  date: LocalDate
  dayNumber: number
  heading: string
  longHeading: string
  startCents: Cents | null
  payCountedCents: Cents | null
  payEvents: DayPayEvent[]
  costs: CostOccurrence[]
  hasBills: boolean
  endBalance: Projected
  endText: MoneyText
  pocketBalances: PocketBalanceRow[]
} | null {
  const active = withPay && data.hasCountedPay ? data.withPay : data.withoutPay
  const index = active.days.findIndex((day: DayBalances) => day.date === date)
  if (index < 0) return null
  const entry = active.days[index]
  if (entry === undefined) return null
  const payCountedCents =
    withPay && data.hasCountedPay
      ? livePay(data.input)
          .filter((p) => p.on === date)
          .reduce((sum, p) => sum + p.cents, 0)
      : 0
  const costs = data.costsByDate.get(date) ?? costsOnDate(session, data.input, date)
  const hasBills = costs.some((item) => {
    const cost = session.costs.find((c) => c.id === item.costId)
    return cost !== undefined && cost.schedule.kind !== 'daily'
  })
  const pocketBalances: PocketBalanceRow[] = []
  if (entry.cash.kind === 'complete' || entry.cash.kind === 'partial') {
    pocketBalances.push({ pocket: 'cash', label: 'Cash', balance: entry.cash })
  }
  if (entry.card.kind === 'complete' || entry.card.kind === 'partial') {
    pocketBalances.push({ pocket: 'card', label: 'Release card', balance: entry.card })
  }
  if (entry.bank !== undefined && (entry.bank.kind === 'complete' || entry.bank.kind === 'partial')) {
    pocketBalances.push({ pocket: 'bank', label: 'Bank', balance: entry.bank })
  }
  return {
    date,
    dayNumber: entry.day,
    heading: formatDate(date),
    longHeading: longDayHeading(date),
    startCents: startBalanceOfDay(active, index),
    payCountedCents: payCountedCents > 0 ? payCountedCents : null,
    payEvents: data.payEventsByDate.get(date) ?? [],
    costs,
    hasBills,
    endBalance: entry.combined,
    endText: formatMoney(entry.combined, data.labelOf),
    pocketBalances,
  }
}
