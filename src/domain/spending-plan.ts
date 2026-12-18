// src/domain/spending-plan.ts
// Pure dual-forecast (Without pay vs With pay) and day receipt projections built strictly over domain primitives.
// Never mutates the session. Dollars are formatted only through domain formatters.
import { calendarDays, payReachDates } from './calendar-days'
import { forecast, stepLedgers, type DayFlow } from './forecast'
import { countsInFigures, incomesOf, livePay, payments, sourceOf } from './income'
import { incomeSourceLabel, payMethodLabel } from './plan-format'
import { planWindow } from './plan-window'
import { toForecastInput } from './to-forecast-input'
import type {
  Cents,
  CostId,
  DatedCost,
  ForecastInput,
  ForecastResult,
  IncomeExpectation,
  LocalDate,
  Projected,
  Session,
} from './types'

export * from './day-receipt'
export * from './plan-format'
export * from './plan-trials'

export type SpendingPlanView = ForecastResult
export type SpendingPlanDay = ForecastResult['days'][number]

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

/** Costs that apply on a specific calendar date from the single domain engine (`stepLedgers`), even when starting money is unknown. */
function costsFromFlow(session: Session, flow: DayFlow | undefined): CostOccurrence[] {
  if (flow === undefined) return []
  const byId = new Map(session.costs.map((cost) => [cost.id, cost]))
  const out: CostOccurrence[] = []
  for (const debit of flow.costs) {
    const cost = byId.get(debit.costId)
    out.push({
      costId: debit.costId,
      label: cost?.label ?? debit.costId,
      cents: debit.amount.kind === 'known' ? debit.amount.cents : null,
      kind: cost?.kind ?? 'everyday',
    })
  }
  for (const fee of flow.fees) {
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
  const run = stepLedgers({ ...input, pay: undefined }, input.window.lengthDays)
  const index = run.days.findIndex((entry) => entry.date === date)
  return costsFromFlow(session, index >= 0 ? run.flows[index] : undefined)
}

export function startBalanceOfDay(result: ForecastResult, dayIndex: number): Cents | null {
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
    const count = cal?.at(-1)?.day ?? baseInput.window.lengthDays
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
  const planRun = stepLedgers({ ...input, pay: undefined }, input.window.lengthDays)
  const flowByDate = new Map(planRun.days.map((day, idx) => [day.date, planRun.flows[idx]]))
  const todayDay = withoutPay.days[0]
  const todayAfter = todayDay?.combined ?? withoutPay.usableTotal
  const todayCosts = costsFromFlow(session, flowByDate.get(asOf))

  const costsByDate = new Map<LocalDate, CostOccurrence[]>()
  const costTagByDate = new Map<LocalDate, string>()
  let totalCostsCents: Cents = 0
  for (const day of withoutPay.days) {
    const flow = flowByDate.get(day.date)
    const items = costsFromFlow(session, flow)
    costsByDate.set(day.date, items)
    for (const item of items) {
      if (item.cents !== null) totalCostsCents += item.cents
    }
    const nonDaily = items.filter((item) => {
      const cost = session.costs.find((c) => c.id === item.costId)
      return cost !== undefined && cost.schedule.kind !== 'daily'
    })
    const tag = buildCostTag(nonDaily, (flow?.fees.length ?? 0) > 0)
    if (tag !== null) costTagByDate.set(day.date, tag)
  }

  const payEventsByDate = buildPayEventsByDate(session, asOf, planEndDate)
  const hasAnyPayEvents = payEventsByDate.size > 0

  let shortfall: ShortfallBreakdown | null = null
  if (withoutPay.firstShortDay !== null) {
    const shortDateVal = withoutPay.firstShortDay.date
    const index = withoutPay.days.findIndex((day) => day.date === shortDateVal)
    const startCents = index >= 0 ? startBalanceOfDay(withoutPay, index) : null
    const items = costsFromFlow(session, flowByDate.get(shortDateVal))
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
    const onThisDay = costsFromFlow(session, flowByDate.get(day.date)).filter((item) => {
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
