// src/ui/screens/money/money-picture.ts
// The model of the Will my money last? screen. It imports the domain only, reads no clock and changes no session.
import {
  dayLabel,
  forecast,
  formatAmount,
  formatMoney,
  toForecastInput,
  type AssignedPocket,
  type CardAccess,
  type CostId,
  type DatedCost,
  type DateValue,
  type ForecastResult,
  type MoneyText,
  type PayMethod,
  type PermittedMethod,
  type PlanWindow,
  type Projected,
  type Session,
  type Tri,
  type UnresolvedWhy,
} from '../../../packages/domain'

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
  pay: string[]
}

const DANA_NOTE =
  'Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.'
const RENEE_NOTE =
  'Fictional example. It assumes the card minimum can be paid from cash with no added fee. A real issuer may not accept cash.'

// These words are the same ones the entry screen and the printed sheet use. Tickets 14 and 15 move them
// into maps in the domain and this file then reads the maps.
const CARD_ACCESS_WORDS: Record<CardAccess, string> = {
  available: 'Available',
  unavailable: 'Not available',
  unknown: "I don't know",
}
const PAY_METHOD_WORDS: Record<PayMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  directDeposit: 'Direct deposit',
  payCard: 'Pay card',
  other: 'Another way',
  unknown: "I don't know",
}
const TRI_WORDS: Record<Tri, string> = { yes: 'Yes', no: 'No', unknown: "I don't know" }
const PERMITTED_WORDS: Record<PermittedMethod, string> = {
  cash: 'Cash only',
  card: 'Card only',
  either: 'Cash or card',
  otherOrBank: 'Needs a bank or another way',
  unknown: "I don't know",
}
const ASSIGNED_WORDS: Record<AssignedPocket, string> = { cash: 'Cash', card: 'Card', unassigned: 'Not decided' }
const UNRESOLVED_WORDS: Record<UnresolvedWhy, string> = {
  unassigned: 'not assigned to cash or card',
  needsBankOrOther: 'needs a bank or another way to pay',
  methodUnknown: 'way to pay not known',
  cardNotUsable: 'set to card, and no card can be used',
}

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
  const base = `Can be paid by: ${PERMITTED_WORDS[cost.permitted]}`
  return cost.permitted === 'either' ? `${base}. Paid from: ${ASSIGNED_WORDS[cost.assigned]}` : base
}

function costLine(cost: DatedCost, plan: PlanWindow, planEnd: string): string {
  return `${cost.label}: ${formatAmount(cost.amount)}${whenPart(cost, plan, planEnd)}. ${payPart(cost)}.`
}

function notePart(session: Session): string | null {
  if (session.fictional === 'dana') return DANA_NOTE
  if (session.fictional === 'renee') return RENEE_NOTE
  return null
}

function noShortFor(result: ForecastResult): string {
  switch (result.endBalance.kind) {
    case 'complete':
    case 'none':
      return 'No short day in this plan for the costs listed.'
    case 'partial':
      return 'No short day shows yet. These figures leave something out.'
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
          `How it is paid: ${PAY_METHOD_WORDS[income.method]}`,
          `Confirmed: ${TRI_WORDS[income.confirmed]}`,
        ]

  return {
    fictionalNote: notePart(session),
    planLine: `Plan: ${at(result.window.start)} to ${at(planEnd)}.`,
    end: { label: `Money left at the end of ${at(planEnd)}`, money: money(result.endBalance) },
    firstShort,
    noShortLine: firstShort === null ? noShortFor(result) : null,
    pocketShort,
    unresolved: result.unresolved.map((entry) => `${label(entry.costId)}: ${UNRESOLVED_WORDS[entry.why]}.`),
    countedLabel: `Counted on ${at(snapshot.asOf)}${time === null ? '' : `, ${time}`}`,
    cash: formatAmount(snapshot.cash),
    card: formatAmount(snapshot.card.amount),
    cardAccess:
      snapshot.card.amount.kind === 'notApplicable' ? null : `Card access: ${CARD_ACCESS_WORDS[snapshot.card.access]}`,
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
    pay,
  }
}
