// src/ui/screens/money/money-picture.ts
// The model of the Will my money last? screen. It imports the domain, reads no clock and changes no session.
import {
  dayLabel,
  describeHowLong,
  forecast,
  formatAmount,
  formatMoney,
  howLong,
  howLongPartial,
  type HowLongText,
  toForecastInput,
  assignedWords,
  danaExampleSession,
  reneeExampleSession,
  cardAccessWords,
  type CostId,
  type DatedCost,
  type DateValue,
  type ForecastResult,
  type MoneyText,
  payMethodWords,
  permittedWords,
  type PlanWindow,
  type Projected,
  type Session,
  triWords,
  unresolvedWords,
} from '../../../packages/domain'
import { notCountedLines } from '../../parts/not-counted'

export type PictureFigure = { label: string; money: MoneyText }

export type MoneyPicture = {
  fictionalNote: string | null
  planLine: string
  /** The lead: the combined balance on the last plan day. */
  end: PictureFigure
  firstShort: PictureFigure | null
  /** Set only when firstShort is null. */
  noShortLine: string | null
  pocketShort: PictureFigure | null
  /** How long my money lasts, in the words the week sheet prints too. */
  howLong: HowLongText
  unresolved: string[]
  countedLabel: string
  cash: string
  card: string
  cardAccess: string | null
  usableTotal: MoneyText
  costs: string[]
  /** Cash, then card, on the last plan day. */
  pockets: PictureFigure[]
  /** One entry per day in the forecast's days, with the combined figure. */
  days: PictureFigure[]
  owedLater: string[]
  unscheduled: string[]
  /** One line per saved withdrawal the forecast does not count, in the sheet's wording. */
  withdrawalsNotCounted: string[]
  pay: string[]
}

const DANA_NOTE =
  'Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.'
const RENEE_NOTE =
  'Fictional example. It assumes the card minimum can be paid from cash with no added fee. A real issuer may not accept cash.'

function dateText(plan: PlanWindow, value: DateValue): string {
  return value.kind === 'known' ? dayLabel(plan, value.date) : "I don't know"
}

function whenPart(cost: DatedCost, plan: PlanWindow, planEnd: string): string {
  const { schedule } = cost
  if (schedule.kind === 'once') {
    return schedule.on.kind === 'known' ? ` on ${dayLabel(plan, schedule.on.date)}` : ' with no date'
  }
  const through = schedule.last.kind === 'planEnd'
  const last = schedule.last.kind === 'date' ? schedule.last.date : planEnd
  return ` each day, ${dayLabel(plan, schedule.first)} to ${dayLabel(plan, last)}${through ? ' (through plan end)' : ''}`
}

function payPart(cost: DatedCost): string {
  const base = `Can be paid by: ${permittedWords[cost.permitted]}`
  return cost.permitted === 'either' ? `${base}. Paid from: ${assignedWords[cost.assigned]}` : base
}

function costLine(cost: DatedCost, plan: PlanWindow, planEnd: string): string {
  return `${cost.label}: ${formatAmount(cost.amount)}${whenPart(cost, plan, planEnd)}. ${payPart(cost)}.`
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const right = new Map(Object.entries(b))
  const left = Object.entries(a)
  return left.length === right.size && left.every(([key, value]) => right.has(key) && sameValue(value, right.get(key)))
}

/** The example's note shows only while the session still equals the example that was loaded. */
function notePart(session: Session): string | null {
  // Printing a sheet locks Day 1, which changes no figure, so the lock is not an edit.
  const unlocked: Session = { ...session, dayOneLocked: false }
  if (session.fictional === 'dana') return sameValue(unlocked, danaExampleSession) ? DANA_NOTE : null
  if (session.fictional === 'renee') return sameValue(unlocked, reneeExampleSession) ? RENEE_NOTE : null
  return null
}

function noShortFor(result: ForecastResult): string {
  switch (result.endBalance.kind) {
    case 'complete':
    case 'none':
      return 'No short day in this plan for the costs listed.'
    case 'partial':
      // The same sentence opens a partial answer under "How long my money lasts". That answer's figure runs on past
      // the plan end, so either can show without the other.
      return `No short day shows yet. ${howLongPartial}`
    case 'unavailable':
      return 'No short day can be shown yet.'
    default:
      throw new Error('unhandled projected kind')
  }
}

/** Null when the session has no plan or no snapshot. */
export function moneyPicture(session: Session): MoneyPicture | null {
  const input = toForecastInput(session)
  if (input === null) return null
  const result = forecast(input)
  const plan: PlanWindow = { start: result.window.start, lengthDays: result.window.lengthDays }
  const planEnd = result.window.end
  const label = (id: CostId): string => session.costs.find((cost) => cost.id === id)?.label ?? id
  const money = (value: Projected): MoneyText => formatMoney(value, label)
  const at = (date: string): string => dayLabel(plan, date)
  const dayEntry = (date: string) => result.days.find((entry) => entry.date === date)
  const snapshot = input.snapshot
  const time = session.snapshot?.time ?? null

  const days = result.days.map((entry) => ({ label: at(entry.date), money: money(entry.combined) }))
  const last = result.days[result.days.length - 1]

  let firstShort: PictureFigure | null = null
  if (result.firstShortDay !== null) {
    const entry = dayEntry(result.firstShortDay.date)
    if (entry !== undefined) {
      firstShort = { label: `First short day: ${at(result.firstShortDay.date)}`, money: money(entry.combined) }
    }
  }

  let pocketShort: PictureFigure | null = null
  if (result.pocketShortfall !== null) {
    const shortfall = result.pocketShortfall
    const entry = dayEntry(shortfall.date)
    if (entry !== undefined) {
      const name = shortfall.pocket === 'cash' ? 'Cash' : 'Card'
      pocketShort = {
        label: `${name} runs short first: ${at(shortfall.date)}`,
        money: money(shortfall.pocket === 'cash' ? entry.cash : entry.card),
      }
    }
  }

  const pockets: PictureFigure[] =
    last === undefined
      ? []
      : [
          { label: `Cash at the end of ${at(planEnd)}`, money: money(last.cash) },
          { label: `Card at the end of ${at(planEnd)}`, money: money(last.card) },
        ]

  const income = session.income
  const pay =
    income === null
      ? ['No expected pay is recorded.']
      : [
          `Expected on: ${dateText(plan, income.expectedOn)}`,
          `Amount: ${formatAmount(income.amount)}`,
          `Usable on: ${dateText(plan, income.usableOn)}`,
          `How it is paid: ${payMethodWords[income.method]}`,
          `Confirmed: ${triWords[income.confirmed]}`,
        ]

  return {
    fictionalNote: notePart(session),
    planLine: `Plan: ${at(result.window.start)} to ${at(planEnd)}.`,
    end: { label: `Money left at the end of ${at(planEnd)}`, money: money(result.endBalance) },
    firstShort,
    noShortLine: firstShort === null ? noShortFor(result) : null,
    pocketShort,
    howLong: describeHowLong(howLong(input), plan, label, session.costs.length),
    unresolved: result.unresolved.map((entry) => `${label(entry.costId)}: ${unresolvedWords[entry.why]}.`),
    countedLabel: `Counted on ${at(snapshot.asOf)}${time === null ? '' : `, ${time}`}`,
    cash: formatAmount(snapshot.cash),
    card: formatAmount(snapshot.card.amount),
    cardAccess:
      snapshot.card.amount.kind === 'notApplicable' ? null : `Card access: ${cardAccessWords[snapshot.card.access]}`,
    usableTotal: money(result.usableTotal),
    costs: session.costs.map((cost) => costLine(cost, plan, planEnd)),
    pockets,
    days,
    owedLater: result.owedLater.map(
      (entry) =>
        `${label(entry.costId)}: ${formatAmount(entry.amount)} on ${at(entry.on)}. Owed later, and not in the end figure.`,
    ),
    unscheduled: result.unscheduled.map(
      (entry) => `${label(entry.costId)}: ${formatAmount(entry.amount)}. No date yet, so it is in no figure.`,
    ),
    withdrawalsNotCounted: [...notCountedLines(session, plan, result.withdrawalsNotApplied).values()],
    pay,
  }
}
