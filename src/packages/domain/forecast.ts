import { addDays, isLocalDate } from './dates'
import { monthlyDates, monthlyFirstFits, monthlyNext } from './monthly'
import { weeklyDates, weeklyNext } from './weekly'
import { dayOf, planWindow } from './plan-window'
import { carriedOn, pendingOccurrences } from './return-update'
import { assertNever } from './assert-never'
import type {
  Amount,
  Cents,
  CostId,
  DatedCost,
  DayBalances,
  ForecastInput,
  ForecastResult,
  LocalDate,
  Missing,
  OwedLater,
  PocketShortfall,
  Projected,
  ShortDay,
  UnresolvedCost,
  UnresolvedWhy,
  UnscheduledCost,
  WithdrawalId,
} from './types'

type Route =
  | { kind: 'cash' }
  | { kind: 'card' }
  | { kind: 'bank' }
  | { kind: 'either' }
  | { kind: 'unresolved'; why: Exclude<UnresolvedWhy, 'unassigned'> }
/** `from` is the date a carried occurrence was due, set only when it was carried onto the count day. */
type Occurrence = {
  costIndex: number
  cost: DatedCost
  date: LocalDate
  amount: Amount
  from?: LocalDate
  confirmedEndUnknown?: true
  extra?: true
}
type Ledger = { state: 'live' | 'unavailable' | 'none'; cents: Cents; missing: Missing[] }

function need(ok: boolean, what: string): void {
  if (!ok) throw new RangeError('forecast: ' + what)
}

function needDate(date: string, what: string): void {
  need(isLocalDate(date), `${what} is not a local date`)
}

function needAmount(amount: Amount, what: string): void {
  if (amount.kind === 'known') need(Number.isInteger(amount.cents), `${what} is not whole cents`)
}

function checkPreconditions(input: ForecastInput): void {
  needDate(input.window.start, 'the window start')
  needDate(input.snapshot.asOf, 'the snapshot date')
  need(dayOf(input.window, input.snapshot.asOf) !== null, 'the snapshot date is outside the window')
  needAmount(input.snapshot.cash, 'the cash amount')
  needAmount(input.snapshot.card.amount, 'the card amount')
  for (const account of [input.snapshot.bank?.checking, input.snapshot.bank?.savings])
    if (account !== undefined) needAmount(account.amount, 'a bank amount')
  for (const cost of input.costs) {
    needAmount(cost.amount, 'a cost amount')
    const { schedule } = cost
    switch (schedule.kind) {
      case 'once':
        if (schedule.on.kind === 'known') needDate(schedule.on.date, 'a cost date')
        break
      case 'daily':
        needDate(schedule.first, 'a first date')
        if (schedule.last.kind === 'date') needDate(schedule.last.date, 'a last date')
        break
      case 'weekly':
        needDate(schedule.first, 'a first date')
        if (schedule.last !== undefined) needDate(schedule.last, 'a last date')
        break
      case 'monthly':
        needDate(schedule.first, 'a first date')
        need(
          monthlyFirstFits(schedule.dayOfMonth, schedule.first),
          'a day of the month is not an integer from 1 to 31 that names the first date',
        )
        if (schedule.last !== undefined) needDate(schedule.last, 'a last date')
        break
      default:
        assertNever(schedule)
    }
    for (const date of cost.paid) needDate(date, 'a paid date')
    for (const entry of cost.stillOwed ?? []) {
      needDate(entry.date, 'a still owed date')
      needDate(entry.on, 'a still owed date')
    }
  }
  for (const w of input.withdrawals) {
    needDate(w.on, 'a withdrawal date')
    need(Number.isInteger(w.cashReceived), 'a withdrawal amount is not whole cents')
    needAmount(w.fee, 'a withdrawal fee')
  }
  for (const entry of input.effectiveInstallments) {
    for (const i of entry.installments) {
      needDate(i.on, 'an installment date')
      need(Number.isInteger(i.cents), 'an installment is not whole cents')
    }
  }
  const seenTerms = new Set<CostId>()
  for (const t of input.confirmedTerms) {
    need(
      input.costs.some((c) => c.id === t.costId),
      'a confirmed term names no cost',
    )
    need(!seenTerms.has(t.costId), 'two confirmed terms name one cost')
    seenTerms.add(t.costId)
    needDate(t.from, 'a confirmed start date')
    if (t.through.kind === 'known') needDate(t.through.date, 'a confirmed end date')
    need(Number.isInteger(t.payment), 'a confirmed payment is not whole cents')
    for (const extra of t.extras) {
      needAmount(extra.amount, 'an extra amount')
      if (extra.on.kind === 'known') needDate(extra.on.date, 'an extra date')
    }
  }
}

/** A cost set to Bank only is paid from the bank pocket when some bank money is counted. Otherwise it stays unresolved
 *  and is never assigned to cash. "Needs a bank or another way" stays unresolved in every case. */
function routeOf(cost: DatedCost, cardUsable: boolean, bankCounted: boolean): Route {
  if (cost.permitted === 'otherOrBank') return { kind: 'unresolved', why: 'needsBankOrOther' }
  if (cost.permitted === 'unknown') return { kind: 'unresolved', why: 'methodUnknown' }
  let pocket: 'cash' | 'card' | 'bank' | 'either'
  if (cost.assigned !== 'unassigned') pocket = cost.assigned
  else if (cost.permitted === 'cash') pocket = 'cash'
  else if (cost.permitted === 'card') pocket = 'card'
  else if (cost.permitted === 'bank') pocket = 'bank'
  else pocket = 'either'
  if (pocket === 'card' && !cardUsable) return { kind: 'unresolved', why: 'cardNotUsable' }
  if (pocket === 'bank' && !bankCounted) return { kind: 'unresolved', why: 'bankNotCounted' }
  return { kind: pocket }
}

type CountedBank = { name: 'checking' | 'savings'; cents: Cents | null }
/** The accounts the person chose to count, in the order checking, savings. cents is null for I don't know. */
function countedBank(input: ForecastInput): CountedBank[] {
  const list: CountedBank[] = []
  for (const name of ['checking', 'savings'] as const) {
    const account = input.snapshot.bank?.[name]
    if (account === undefined || !account.counted) continue
    list.push({ name, cents: account.amount.kind === 'known' ? account.amount.cents : null })
  }
  return list
}

function centsOf(p: Projected): number | null {
  return p.kind === 'complete' || p.kind === 'partial' ? p.cents : null
}

/** The place of a missing entry in the list order of rule 13. */
export function orderKey(input: ForecastInput, m: Missing): number[] {
  const costRank = {
    costAmountMissing: 0,
    costDateMissing: 1,
    costUnassigned: 2,
    methodUnresolved: 3,
    confirmedEndUnknown: 4,
    extraMissing: 5,
    pastCostUnanswered: 6,
  }
  switch (m.reason) {
    case 'cashAmountMissing':
      return [0, 0, 0]
    case 'cardAmountMissing':
      return [1, 0, 0]
    case 'cardAccessUnavailable':
      return [2, 0, 0]
    case 'cardAccessUnconfirmed':
      return [3, 0, 0]
    case 'bankAmountMissing':
      return [3, 1, m.account === 'checking' ? 0 : 1]
    case 'costAmountMissing':
    case 'costDateMissing':
    case 'costUnassigned':
    case 'methodUnresolved':
    case 'confirmedEndUnknown':
    case 'extraMissing':
    case 'pastCostUnanswered':
      return [4, input.costs.findIndex((c) => c.id === m.costId), costRank[m.reason]]
    case 'feeMissing':
      return [5, input.withdrawals.findIndex((w) => w.id === m.withdrawalId), 0]
    default:
      return assertNever(m)
  }
}

function sameMissing(a: Missing, b: Missing): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function addMissing(ledger: Ledger, m: Missing): void {
  if (ledger.state !== 'live') return
  if (!ledger.missing.some((x) => sameMissing(x, m))) ledger.missing.push(m)
}

function project(input: ForecastInput, ledger: Ledger): Projected {
  if (ledger.state === 'none') return { kind: 'none' }
  const missing = ledger.missing
    .map((m) => ({ m, key: orderKey(input, m) }))
    .toSorted((a, b) => a.key[0]! - b.key[0]! || a.key[1]! - b.key[1]! || a.key[2]! - b.key[2]!)
    .map((x) => x.m)
  if (ledger.state === 'unavailable') return { kind: 'unavailable', missing }
  return missing.length === 0
    ? { kind: 'complete', cents: ledger.cents }
    : { kind: 'partial', cents: ledger.cents, missing }
}

/** The occurrences of one cost, before they are placed. */
function occurrencesOf(input: ForecastInput, cost: DatedCost, costIndex: number, end: LocalDate): Occurrence[] {
  let list: Occurrence[] = []
  const { schedule } = cost
  if (schedule.kind === 'once') {
    const installments = input.effectiveInstallments.find((e) => e.costId === cost.id)
    if (installments !== undefined) {
      list = installments.installments.map((i) => ({
        costIndex,
        cost,
        date: i.on,
        amount: { kind: 'known', cents: i.cents },
      }))
    } else if (schedule.on.kind === 'known') {
      list = [{ costIndex, cost, date: schedule.on.date, amount: cost.amount }]
    }
  } else if (schedule.kind === 'daily') {
    const last = schedule.last.kind === 'date' && schedule.last.date < end ? schedule.last.date : end
    for (let date = schedule.first; date <= last; date = addDays(date, 1))
      list.push({ costIndex, cost, date, amount: cost.amount })
  } else if (schedule.kind === 'weekly') {
    const dates = weeklyDates(schedule, end)
    const follower = weeklyNext(schedule, end)
    if (follower !== null) dates.push(follower)
    list = dates.map((date) => ({ costIndex, cost, date, amount: cost.amount }))
  } else {
    // Every occurrence through the run's last day, and the one that follows it: after the run it is owed later.
    const dates = monthlyDates(schedule, end)
    const follower = monthlyNext(schedule, end)
    if (follower !== null) dates.push(follower)
    list = dates.map((date) => ({ costIndex, cost, date, amount: cost.amount }))
  }
  const terms = input.confirmedTerms.find((t) => t.costId === cost.id)
  if (terms !== undefined) {
    const through = terms.through.kind === 'known' ? terms.through.date : null
    list = list.map((o) => {
      if (o.date < terms.from || (through !== null && o.date > through)) return o
      return {
        ...o,
        amount: { kind: 'known', cents: terms.payment },
        ...(through === null ? { confirmedEndUnknown: true as const } : {}),
      }
    })
    for (const extra of terms.extras) {
      if (extra.on.kind === 'known')
        list.push({ costIndex, cost, date: extra.on.date, amount: extra.amount, extra: true })
    }
  }
  return list
}

/** A daily or monthly cost that still has an occurrence after the plan end, inside the run. `every` is set for a monthly
 *  cost only, so the entry of a daily cost has no such key. */
export type PastPlanCost = { costId: CostId; amount: Amount; through: LocalDate; every?: 'month' }
/** What one day started with and what the forecast deducted from the combined money that day, for the day panel. The
 *  deducted total carries what that day's deductions leave out: an amount not known, a payment method not resolved or
 *  a withdrawal fee not known. Available plus the day's counted pay (`credits` of the flow) minus debits is the day's combined figure. */
export type FlowCost = { costId: CostId; amount: Amount; carriedFrom?: LocalDate }
export type FlowFee = { withdrawalId: WithdrawalId; amount: Amount }
export type DayFlow = {
  day: number
  available: Projected
  debits: Projected
  /** The costs that make up `debits`, in the order the costs were listed. `carriedFrom` is the day a cost was due
   *  when it was still owed at the count and counts here instead. An unknown amount is listed and adds nothing. */
  costs: FlowCost[]
  /** The withdrawal fees that make up `debits` on this day. */
  fees: FlowFee[]
  /** The counted pay credited to the combined money on this day, in cents. 0 when none. Available plus credits minus
   *  debits is the day's combined figure. */
  credits: Cents
}
export type LedgerRun = {
  window: { start: LocalDate; end: LocalDate; lengthDays: number }
  asOfDay: number
  days: DayBalances[]
  /** One entry for each entry of `days`, in the same order. */
  flows: DayFlow[]
  usableTotal: Projected
  unresolved: UnresolvedCost[]
  unscheduled: UnscheduledCost[]
  owedLater: OwedLater[]
  withdrawalsNotApplied: WithdrawalId[]
  pastPlan: PastPlanCost[]
}

/** The three ledgers stepped over the first throughDay days from the plan start. The forecast runs the plan's
 *  own length; the longer run of ticket 36 runs more days through this same code. */
export function stepLedgers(input: ForecastInput, throughDay: number): LedgerRun {
  if (!Number.isInteger(throughDay) || throughDay < input.window.lengthDays)
    throw new RangeError('forecast: the run is shorter than the plan')
  checkPreconditions(input)
  const win = planWindow(input.window)
  const through = addDays(win.start, throughDay - 1)
  const asOf = input.snapshot.asOf
  const asOfDay = dayOf(input.window, asOf)
  if (asOfDay === null) throw new RangeError('forecast: the snapshot date is outside the window')
  const { snapshot } = input
  const card = snapshot.card
  const hasCard = card.amount.kind !== 'notApplicable'
  const cardUsable = hasCard && card.access === 'available'

  // Place every occurrence: dropped, owed later, or applied on its day.
  const applying = new Map<LocalDate, Occurrence[]>()
  const owedLater: OwedLater[] = []
  const hasApplying = new Set<number>()
  const lastPastPlan = new Map<number, LocalDate>()
  const unscheduled: UnscheduledCost[] = []
  const unscheduledIndexes = new Set<number>()
  const unansweredIndexes = new Set<number>()
  const unknownDateExtraIndexes = new Set<number>()
  const unanswered = new Set(
    pendingOccurrences(input.costs, input.effectiveInstallments, asOf, win.end).map((o) => o.costId),
  )
  input.costs.forEach((cost, costIndex) => {
    if (
      cost.schedule.kind === 'once' &&
      cost.schedule.on.kind === 'unknown' &&
      !input.effectiveInstallments.some((e) => e.costId === cost.id)
    ) {
      unscheduled.push({ costId: cost.id, amount: cost.amount })
      unscheduledIndexes.add(costIndex)
    }
    const terms = input.confirmedTerms.find((t) => t.costId === cost.id)
    if (terms?.extras.some((e) => e.on.kind !== 'known') === true) unknownDateExtraIndexes.add(costIndex)
    const owed: OwedLater[] = []
    if (unanswered.has(cost.id)) unansweredIndexes.add(costIndex)
    for (const raw of occurrencesOf(input, cost, costIndex, through)) {
      if (cost.paid.includes(raw.date)) continue
      let o = raw
      if (raw.date < asOf) {
        if (raw.extra === true) continue
        const carried = cost.schedule.kind !== 'daily' ? carriedOn(cost, raw.date, asOf) : null
        if (carried === null) continue
        o = { ...raw, date: carried, from: raw.date }
      }
      if (o.date > through) {
        owed.push({ costId: cost.id, on: o.date, amount: o.amount })
        continue
      }
      hasApplying.add(costIndex)
      if (cost.schedule.kind !== 'once' && o.extra !== true && o.from === undefined && o.date > win.end)
        lastPastPlan.set(costIndex, o.date)
      applying.set(o.date, [...(applying.get(o.date) ?? []), o])
    }
    owedLater.push(...owed.toSorted((a, b) => a.on.localeCompare(b.on)))
  })

  // Starting balances, in the order of rules U1 to U5.
  const cash: Ledger = { state: 'live', cents: 0, missing: [] }
  const cardLedger: Ledger = { state: 'live', cents: 0, missing: [] }
  const bank: Ledger = { state: 'live', cents: 0, missing: [] }
  const combined: Ledger = { state: 'live', cents: 0, missing: [] }
  const combinedReasons: Missing[] = []
  if (snapshot.cash.kind === 'known') cash.cents = snapshot.cash.cents
  else {
    cash.state = 'unavailable'
    cash.missing.push({ reason: 'cashAmountMissing' })
  }
  let cardStart: Cents | null = null
  if (card.amount.kind === 'notApplicable') cardLedger.state = 'none'
  else if (card.access === 'unavailable') {
    cardLedger.state = 'unavailable'
    cardLedger.missing.push({ reason: 'cardAccessUnavailable' })
  } else if (card.access === 'unknown') {
    cardLedger.state = 'unavailable'
    cardLedger.missing.push({ reason: 'cardAccessUnconfirmed' })
    if (snapshot.cash.kind === 'known') combinedReasons.push({ reason: 'cardAccessUnconfirmed' })
  } else if (card.amount.kind === 'known') {
    cardStart = card.amount.cents
    cardLedger.cents = cardStart
  } else {
    cardLedger.state = 'unavailable'
    cardLedger.missing.push({ reason: 'cardAmountMissing' })
    if (snapshot.cash.kind === 'known') combinedReasons.push({ reason: 'cardAmountMissing' })
  }
  // The bank pocket: the counted accounts only. An uncounted account is in no ledger and makes nothing partial.
  const counted = countedBank(input)
  const bankMissing: Missing[] = counted
    .filter((a) => a.cents === null)
    .map((a) => ({ reason: 'bankAmountMissing', account: a.name }))
  const bankStart = counted.reduce((sum, a) => sum + (a.cents ?? 0), 0)
  if (counted.length === 0) bank.state = 'none'
  else if (bankMissing.length === counted.length) {
    bank.state = 'unavailable'
    bank.missing.push(...bankMissing)
  } else {
    bank.cents = bankStart
    for (const m of bankMissing) addMissing(bank, m)
  }
  const combinedBroken =
    snapshot.cash.kind !== 'known' || (card.access === 'available' && cardStart === null && hasCard)
  if (combinedBroken) {
    combined.state = 'unavailable'
    combined.missing.push(
      ...(snapshot.cash.kind === 'known' ? combinedReasons : [{ reason: 'cashAmountMissing' } as const]),
    )
  } else {
    combined.cents = cash.cents + (cardStart ?? 0) + bankStart
    // Access not confirmed: the card is left out, and the total says so. So is a counted account with no amount.
    for (const m of combinedReasons) addMissing(combined, m)
    for (const m of bankMissing) addMissing(combined, m)
  }
  const usableTotal = project(input, combined)

  const routes = input.costs.map((cost) => routeOf(cost, cardUsable, counted.length > 0))
  const routeOfIndex = (i: number): Route => {
    const route = routes[i]
    if (route === undefined) throw new RangeError('forecast: a cost has no place in the list')
    return route
  }

  /** Marks what a cost leaves out on its pocket and on combined: rule U6, U7, U8, U9, U10, H6, H7, H8. */
  const markLeftOut = (
    costIndex: number,
    cost: DatedCost,
    reason: 'costAmountMissing' | 'costDateMissing' | 'pastCostUnanswered' | 'confirmedEndUnknown' | 'extraMissing',
  ) => {
    const route = routeOfIndex(costIndex)
    const own: Missing = { reason, costId: cost.id }
    const unassigned: Missing = { reason: 'costUnassigned', costId: cost.id }
    addMissing(combined, own)
    if (route.kind === 'cash') addMissing(cash, own)
    else if (route.kind === 'card') addMissing(cardLedger, own)
    else if (route.kind === 'bank') addMissing(bank, own)
    else if (route.kind === 'either') {
      addMissing(cash, unassigned)
      addMissing(cardLedger, unassigned)
    }
  }
  for (const i of unscheduledIndexes) {
    const cost = input.costs[i]
    if (cost !== undefined) markLeftOut(i, cost, 'costDateMissing')
  }
  for (const i of unansweredIndexes) {
    const cost = input.costs[i]
    if (cost !== undefined) markLeftOut(i, cost, 'pastCostUnanswered')
  }
  for (const i of unknownDateExtraIndexes) {
    const cost = input.costs[i]
    if (cost !== undefined) markLeftOut(i, cost, 'extraMissing')
  }

  // Rule W1: a withdrawal that would apply with no usable card is applied to no ledger.
  const withdrawalsNotApplied: WithdrawalId[] = cardUsable
    ? []
    : input.withdrawals.filter((w) => !w.reflected && w.on >= asOf && w.on <= win.end).map((w) => w.id)

  const days: DayBalances[] = []
  const flows: DayFlow[] = []
  let available: Projected = usableTotal
  const runDays = Array.from({ length: throughDay }, (_, i) => ({ day: i + 1, date: addDays(win.start, i) }))
  for (const { day, date } of runDays) {
    if (day < asOfDay) continue
    const debit: Ledger = { state: 'live', cents: 0, missing: [] }
    const dayCosts: FlowCost[] = []
    const dayFees: FlowFee[] = []
    for (const w of input.withdrawals) {
      if (w.reflected || w.on !== date || w.on < asOf || w.on > win.end) continue
      if (!cardUsable) continue
      const fee = w.fee.kind === 'known' ? w.fee.cents : null
      const feeMissing: Missing = { reason: 'feeMissing', withdrawalId: w.id }
      debit.cents += fee ?? 0
      dayFees.push({ withdrawalId: w.id, amount: w.fee })
      if (fee === null) addMissing(debit, feeMissing)
      if (cash.state === 'live') cash.cents += w.cashReceived
      if (cardLedger.state === 'live') {
        cardLedger.cents -= w.cashReceived + (fee ?? 0)
        if (fee === null) addMissing(cardLedger, feeMissing)
      }
      if (combined.state === 'live') {
        combined.cents -= fee ?? 0
        if (fee === null) addMissing(combined, feeMissing)
      }
    }
    let credits = 0
    for (const pay of input.pay ?? []) {
      // The balance typed for the day counted is the truth for that day, so a pay dated on it is not added again.
      if (pay.on !== date || pay.on <= asOf) continue
      credits += pay.cents
      if (combined.state === 'live') combined.cents += pay.cents
      if (pay.pocket === 'cash' && cash.state === 'live') cash.cents += pay.cents
      if (pay.pocket === 'bank' && bank.state === 'live') bank.cents += pay.cents
    }
    for (const o of applying.get(date) ?? []) {
      const route = routeOfIndex(o.costIndex)
      dayCosts.push(
        o.from === undefined
          ? { costId: o.cost.id, amount: o.amount }
          : { costId: o.cost.id, amount: o.amount, carriedFrom: o.from },
      )
      if (o.confirmedEndUnknown === true) markLeftOut(o.costIndex, o.cost, 'confirmedEndUnknown')
      if (o.amount.kind !== 'known') {
        const reason = o.extra === true ? 'extraMissing' : 'costAmountMissing'
        markLeftOut(o.costIndex, o.cost, reason)
        addMissing(debit, { reason, costId: o.cost.id })
        continue
      }
      const cents = o.amount.cents
      debit.cents += cents
      if (combined.state === 'live') combined.cents -= cents
      if (route.kind === 'cash') {
        if (cash.state === 'live') cash.cents -= cents
      } else if (route.kind === 'card') {
        if (cardLedger.state === 'live') cardLedger.cents -= cents
      } else if (route.kind === 'bank') {
        if (bank.state === 'live') bank.cents -= cents
      } else if (route.kind === 'either') {
        const unassigned: Missing = { reason: 'costUnassigned', costId: o.cost.id }
        addMissing(cash, unassigned)
        addMissing(cardLedger, unassigned)
      } else {
        addMissing(combined, { reason: 'methodUnresolved', costId: o.cost.id })
        addMissing(debit, { reason: 'methodUnresolved', costId: o.cost.id })
      }
    }
    const combinedToday = project(input, combined)
    days.push({
      day,
      date,
      cash: project(input, cash),
      card: project(input, cardLedger),
      combined: combinedToday,
      ...(bank.state === 'none' ? {} : { bank: project(input, bank) }),
    })
    flows.push({ day, available, debits: project(input, debit), costs: dayCosts, fees: dayFees, credits })
    available = combinedToday
  }

  const unresolved: UnresolvedCost[] = []
  input.costs.forEach((cost, i) => {
    const listed =
      hasApplying.has(i) ||
      unscheduledIndexes.has(i) ||
      unansweredIndexes.has(i) ||
      unknownDateExtraIndexes.has(i) ||
      owedLater.some((o) => o.costId === cost.id)
    if (!listed) return
    const route = routeOfIndex(i)
    if (route.kind === 'either') unresolved.push({ costId: cost.id, why: 'unassigned' })
    else if (route.kind === 'unresolved') unresolved.push({ costId: cost.id, why: route.why })
  })

  const pastPlan: PastPlanCost[] = []
  input.costs.forEach((cost, i) => {
    const date = lastPastPlan.get(i)
    if (date === undefined) return
    pastPlan.push(
      cost.schedule.kind === 'monthly'
        ? { costId: cost.id, amount: cost.amount, through: date, every: 'month' }
        : { costId: cost.id, amount: cost.amount, through: date },
    )
  })

  return {
    window: { start: win.start, end: win.end, lengthDays: win.lengthDays },
    asOfDay,
    days,
    flows,
    usableTotal,
    unresolved,
    unscheduled,
    owedLater,
    withdrawalsNotApplied,
    pastPlan,
  }
}

/** The first day the combined figure is below zero, and the first day a pocket is. */
export function scanShortfalls(days: DayBalances[]): {
  firstShortDay: ShortDay | null
  pocketShortfall: PocketShortfall | null
} {
  let firstShortDay: ShortDay | null = null
  let pocketShortfall: PocketShortfall | null = null
  for (const d of days) {
    const c = centsOf(d.combined)
    if (firstShortDay === null && c !== null && c < 0) firstShortDay = { day: d.day, date: d.date, cents: c }
    if (pocketShortfall === null) {
      const cashCents = centsOf(d.cash)
      const cardFigure = centsOf(d.card)
      const bankFigure = d.bank === undefined ? null : centsOf(d.bank)
      if (cashCents !== null && cashCents < 0)
        pocketShortfall = { pocket: 'cash', day: d.day, date: d.date, cents: cashCents }
      else if (cardFigure !== null && cardFigure < 0) {
        pocketShortfall = { pocket: 'card', day: d.day, date: d.date, cents: cardFigure }
      } else if (bankFigure !== null && bankFigure < 0) {
        pocketShortfall = { pocket: 'bank', day: d.day, date: d.date, cents: bankFigure }
      }
    }
  }
  return { firstShortDay, pocketShortfall }
}

export function forecast(input: ForecastInput): ForecastResult {
  const run = stepLedgers(input, input.window.lengthDays)
  const scan = scanShortfalls(run.days)
  const last = run.days.at(-1)
  if (last === undefined) throw new RangeError('forecast: the plan has no days')
  const endCents = centsOf(last.combined)
  return {
    window: run.window,
    asOfDay: run.asOfDay,
    days: run.days,
    usableTotal: run.usableTotal,
    endBalance: last.combined,
    gapCents: endCents === null ? null : endCents < 0 ? -endCents : 0,
    firstShortDay: scan.firstShortDay,
    pocketShortfall: scan.pocketShortfall,
    unresolved: run.unresolved,
    unscheduled: run.unscheduled,
    owedLater: run.owedLater,
    withdrawalsNotApplied: run.withdrawalsNotApplied,
  }
}
