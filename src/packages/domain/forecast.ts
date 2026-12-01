import { addDays, isLocalDate } from './dates'
import { dayOf, planWindow } from './plan-window'
import { unbuilt } from './unbuilt'
import type {
  Amount,
  Cents,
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
} from './types'

type Pocket = 'cash' | 'card' | 'unassigned'
type Occurrence = { costIndex: number; cost: DatedCost; date: LocalDate; cents: Cents }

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
  for (const cost of input.costs) {
    needAmount(cost.amount, 'a cost amount')
    const { schedule } = cost
    if (schedule.kind === 'once') {
      if (schedule.on.kind === 'known') needDate(schedule.on.date, 'a cost date')
    } else {
      needDate(schedule.first, 'a first date')
      if (schedule.last.kind === 'date') needDate(schedule.last.date, 'a last date')
    }
    for (const date of cost.paid) needDate(date, 'a paid date')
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
  for (const t of input.confirmedTerms) {
    needDate(t.from, 'a confirmed start date')
    if (t.through.kind === 'known') needDate(t.through.date, 'a confirmed end date')
    need(Number.isInteger(t.payment), 'a confirmed payment is not whole cents')
  }
}

function checkUnbuilt(input: ForecastInput, hasCard: boolean, start: LocalDate, end: LocalDate): void {
  const { snapshot } = input
  if (snapshot.cash.kind !== 'known') unbuilt('cash that is not a known amount')
  const card = snapshot.card
  if (card.amount.kind === 'unknown' || card.amount.kind === 'notEntered') unbuilt('a card amount that is not known')
  if (card.amount.kind === 'known' && card.access !== 'available') unbuilt('card access that is not available')
  for (const cost of input.costs) {
    if (cost.amount.kind !== 'known') unbuilt('a cost whose amount is not known')
    if (cost.schedule.kind === 'once' && cost.schedule.on.kind === 'unknown') unbuilt('a once cost with no date')
    if (cost.permitted === 'otherOrBank' || cost.permitted === 'unknown') unbuilt('a cost with no cash or card route')
    if (!hasCard && pocketOf(cost) === 'card') unbuilt('a cost assigned to card when there is no card')
  }
  for (const w of input.withdrawals) {
    if (w.reflected || w.on < start || w.on > end) continue
    if (w.fee.kind !== 'known') unbuilt('a withdrawal fee that is not known')
    if (!hasCard) unbuilt('a withdrawal when there is no card')
  }
  for (const t of input.confirmedTerms) {
    if (t.through.kind !== 'known' || t.extras.length > 0) unbuilt('confirmed terms with an unknown end or extras')
  }
}

function pocketOf(cost: DatedCost): Pocket {
  if (cost.assigned !== 'unassigned') return cost.assigned
  if (cost.permitted === 'cash') return 'cash'
  if (cost.permitted === 'card') return 'card'
  return 'unassigned'
}

function centsOf(p: Projected): number | null {
  return p.kind === 'complete' || p.kind === 'partial' ? p.cents : null
}

function projected(cents: Cents, missing: Missing[]): Projected {
  return missing.length === 0 ? { kind: 'complete', cents } : { kind: 'partial', cents, missing: [...missing] }
}

/** The occurrences of one cost, before they are placed. */
function occurrencesOf(input: ForecastInput, cost: DatedCost, costIndex: number, end: LocalDate): Occurrence[] {
  let list: Occurrence[] = []
  const cents = cost.amount.kind === 'known' ? cost.amount.cents : unbuilt('a cost whose amount is not known')
  const { schedule } = cost
  if (schedule.kind === 'once') {
    const installments = input.effectiveInstallments.find((e) => e.costId === cost.id)
    if (installments !== undefined) {
      list = installments.installments.map((i) => ({ costIndex, cost, date: i.on, cents: i.cents }))
    } else if (schedule.on.kind === 'known') {
      list = [{ costIndex, cost, date: schedule.on.date, cents }]
    }
  } else {
    const last = schedule.last.kind === 'date' && schedule.last.date < end ? schedule.last.date : end
    for (let date = schedule.first; date <= last; date = addDays(date, 1)) list.push({ costIndex, cost, date, cents })
  }
  const terms = input.confirmedTerms.find((t) => t.costId === cost.id)
  if (terms !== undefined && terms.through.kind === 'known') {
    const through = terms.through.date
    list = list.map((o) => (o.date >= terms.from && o.date <= through ? { ...o, cents: terms.payment } : o))
  }
  return list
}

export function forecast(input: ForecastInput): ForecastResult {
  checkPreconditions(input)
  const win = planWindow(input.window)
  const asOf = input.snapshot.asOf
  const asOfDay = dayOf(input.window, asOf)
  if (asOfDay === null) throw new RangeError('forecast: the snapshot date is outside the window')
  const card = input.snapshot.card
  const hasCard = card.amount.kind !== 'notApplicable'
  checkUnbuilt(input, hasCard, asOf, win.end)

  // Place every occurrence: dropped, owed later, or applied on its day.
  const applying = new Map<LocalDate, Occurrence[]>()
  const owedLater: OwedLater[] = []
  const hasApplying = new Set<number>()
  input.costs.forEach((cost, costIndex) => {
    const owed: OwedLater[] = []
    for (const o of occurrencesOf(input, cost, costIndex, win.end)) {
      if (cost.paid.includes(o.date) || o.date < asOf) continue
      if (o.date > win.end) {
        owed.push({ costId: cost.id, on: o.date, amount: { kind: 'known', cents: o.cents } })
        continue
      }
      hasApplying.add(costIndex)
      applying.set(o.date, [...(applying.get(o.date) ?? []), o])
    }
    owedLater.push(...owed.toSorted((a, b) => a.on.localeCompare(b.on)))
  })

  // Starting balances.
  let cash = input.snapshot.cash.kind === 'known' ? input.snapshot.cash.cents : unbuilt('cash that is not known')
  // With no card the card balance does not exist. It is not a zero amount.
  let cardCents: number | null = null
  if (card.amount.kind === 'known') cardCents = card.amount.cents
  else if (card.amount.kind !== 'notApplicable') unbuilt('a card amount that is not known')
  let combined = cash + (cardCents ?? 0)
  const usableTotal = projected(combined, [])
  const unassignedCosts = new Set<number>()
  const missingNow = (): Missing[] =>
    input.costs.flatMap((cost, i): Missing[] =>
      unassignedCosts.has(i) ? [{ reason: 'costUnassigned', costId: cost.id }] : [],
    )

  const days: DayBalances[] = []
  for (const { day, date } of win.days) {
    if (day < asOfDay) continue
    for (const w of input.withdrawals) {
      if (w.reflected || w.on !== date || w.on < asOf || w.on > win.end) continue
      if (w.fee.kind !== 'known') unbuilt('a withdrawal fee that is not known')
      if (cardCents === null) unbuilt('a withdrawal when there is no card')
      const fee = w.fee.cents
      cash += w.cashReceived
      cardCents -= w.cashReceived + fee
      combined -= fee
    }
    for (const o of applying.get(date) ?? []) {
      const pocket = pocketOf(o.cost)
      combined -= o.cents
      if (pocket === 'cash') cash -= o.cents
      else if (pocket === 'card') {
        if (cardCents === null) unbuilt('a cost assigned to card when there is no card')
        cardCents -= o.cents
      } else unassignedCosts.add(o.costIndex)
    }
    const missing = missingNow()
    days.push({
      day,
      date,
      cash: projected(cash, missing),
      card: cardCents === null ? { kind: 'none' } : projected(cardCents, missing),
      combined: projected(combined, []),
    })
  }

  const unresolved: UnresolvedCost[] = []
  input.costs.forEach((cost, i) => {
    const listed = hasApplying.has(i) || owedLater.some((o) => o.costId === cost.id)
    if (listed && pocketOf(cost) === 'unassigned') unresolved.push({ costId: cost.id, why: 'unassigned' })
  })

  const last = days.at(-1)
  if (last === undefined) throw new RangeError('forecast: the plan has no days')
  const endCents = centsOf(last.combined)
  let firstShortDay: ShortDay | null = null
  let pocketShortfall: PocketShortfall | null = null
  for (const d of days) {
    const c = centsOf(d.combined)
    if (firstShortDay === null && c !== null && c < 0) firstShortDay = { day: d.day, date: d.date, cents: c }
    if (pocketShortfall === null) {
      const cashCents = centsOf(d.cash)
      const cardFigure = centsOf(d.card)
      if (cashCents !== null && cashCents < 0)
        pocketShortfall = { pocket: 'cash', day: d.day, date: d.date, cents: cashCents }
      else if (cardFigure !== null && cardFigure < 0) {
        pocketShortfall = { pocket: 'card', day: d.day, date: d.date, cents: cardFigure }
      }
    }
  }

  return {
    window: { start: win.start, end: win.end, lengthDays: win.lengthDays },
    asOfDay,
    days,
    usableTotal,
    endBalance: last.combined,
    gapCents: endCents === null ? null : endCents < 0 ? -endCents : 0,
    firstShortDay,
    pocketShortfall,
    unresolved,
    unscheduled: [],
    owedLater,
    withdrawalsNotApplied: [],
  }
}
