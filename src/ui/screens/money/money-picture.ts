// src/ui/screens/money/money-picture.ts
// The model of the Will my money last? screen. It imports the domain, reads no clock and changes no session.
import { timingRequestWords } from '../../../packages/content/index'
import {
  backOnTrackOf,
  backOnTrackWords,
  calendarDays,
  calendarGrid,
  incomesOf,
  incomeSourceWords,
  laterPaysLine,
  payMarks,
  payReachDates,
  payments,
  payRepeatWords,
  repeatOf,
  sourceOf,
  gridMonths,
  monthTotals,
  debitLine,
  feeLine,
  dayLabel,
  dayOf,
  numberedDayLabel,
  formatDate,
  describeHowLong,
  ordinal,
  forecast,
  formatAmount,
  formatDebits,
  formatMoney,
  howLong,
  howLongPartial,
  type HowLongText,
  findTimingRequest,
  timingStatusWords,
  toForecastInput,
  assignedWords,
  exampleSessions,
  type ExampleId,
  bankAccountLine,
  bankLinesOf,
  cardAccessWords,
  pocketName,
  type CalendarDebit,
  type CalendarFee,
  type CalendarGrid,
  type CalendarThrough,
  type CostId,
  type DatedCost,
  type DebitLine,
  type GridCell,
  type DateValue,
  type ForecastInput,
  type ForecastResult,
  type IncomeExpectation,
  type MoneyText,
  payMethodWords,
  permittedWords,
  type PlanWindow,
  type Projected,
  type Session,
  triWords,
  unresolvedWords,
} from '../../../packages/domain'
import { distinctNames } from '../../parts/distinct-names'
import { notCountedLines } from '../../parts/not-counted'

export type PictureFigure = { label: string; money: MoneyText }

/** One cost in the Total costs fold: its name, a short amount line built from the app's own words, and the whole sentence
 *  (`full`), which the screen keeps for assistive technology. The short line leaves out the first and last day of a daily
 *  cost and its "through plan end", the day of the month and the first and last month of a monthly cost, how it can be
 *  paid and which pocket pays it. */
export type CostRow = { name: string; short: string; full: string }

/** The lines of one expected income, under its kind when the picture names kinds (J16 of ticket 54): when there are two
 *  or more incomes, or the one income is not Pay from a job. `heading` is null otherwise. */
export type PayBlock = { heading: string | null; lines: string[] }

/** A debit line with a key that is unique within its day, as a cost can be listed twice on one day. */
export type PanelDebit = DebitLine & { key: string }

/** The lines of one day's itemized debits: fees first, then costs. The key is the line's cost or fee, the day it was
 *  due (the carried-from day for a cost still owed, the day itself otherwise) and, only when that repeats, its place. */
function panelDebits(date: string, fees: CalendarFee[], costs: CalendarDebit[], input: ForecastInput): PanelDebit[] {
  const lines: { line: DebitLine; due: string }[] = [
    ...fees.map((fee) => ({ line: feeLine(fee), due: date })),
    ...costs.map((debit) => ({ line: debitLine(input, debit), due: debit.carriedFrom ?? date })),
  ]
  const seen = new Set<string>()
  return lines.map(({ line, due }, index) => {
    const base = `${line.costId}@${due}`
    const key = seen.has(base) ? `${base}#${index}` : base
    seen.add(key)
    return { ...line, key }
  })
}

/** True when a drawn day of the calendar lists a monthly cost. */
export function calendarHasMonthly(calendar: CalendarGrid | null): boolean {
  return calendar?.weeks.some((week) => week.some((cell) => cell.monthly.length > 0)) ?? false
}

/** What the day panel shows for one day with a figure. */
export type DayPanel = {
  date: string
  /** `dayLabel`, for example `Day 5, Sat Dec 5`. */
  heading: string
  /** The combined money at the start of the day. */
  moneyAvailable: MoneyText
  /** What the forecast deducts on the day, shown below zero. It carries what the day's deductions leave out. */
  debitsTotal: MoneyText
  /** The combined money at the end of the day. */
  moneyLeft: MoneyText
  /** W20 when no cost is due, else null. */
  noCosts: string | null
  debits: PanelDebit[]
  /** On a day expected pay is noted for, the lines of each income paid on it, with that payment's own days; else null. */
  pay: PayBlock[] | null
  /** The what-if of the one back-on-track day: its money left with every counted payment due by it added once. Null on
   *  every other day. It is a line beside the figures and never in them. `money` carries J21 when a payment with no
   *  amount was left out. `added` is J24, present only when two or more payments were added. */
  ifIncome: { label: string; money: MoneyText; added?: string } | null
}

/** The three lines of a month shown as a summary, in the day panel's labels: the money at the start of the month's first
 *  drawn day, what the month's drawn days deduct (below zero), and the money at the end of its last drawn day. */
export type MonthSummary = { available: MoneyText; debits: MoneyText; leftover: MoneyText }

/** One calendar month of the drawn days. The first month, any month with a short day and any month that holds the
 *  pay-expected day or the back-on-track day always show as the full grid, and have no summary. Every other month shows as its summary, and opens into the same grid. */
export type PictureMonth = {
  /** 'YYYY-MM'. */
  key: string
  /** 'January 2027'. */
  heading: string
  /** 'Jan 2027', for the month button. */
  label: string
  weeks: GridCell[][]
  /** The drawn days of the month, in order. */
  dates: string[]
  summary: MonthSummary | null
  /** J20 of ticket 54: on a month shown as a summary, the line that lists its later pay days. Null otherwise. */
  laterPays: string | null
}

export type Tray = {
  heading: string
  /** True when the calendar shows, so the costs carried past the plan end are listed under the total costs. */
  showHowLong: boolean
  /** The usable total carries a dagger, and its lines are in `legend`. False when it has no figure. */
  usableDagger: boolean
  costsSummary: string
  /** The lines the usable total leaves out, each once. */
  legend: string[]
}

/** One household payment that can have a request. `tag` is the bracketed status word of its request, or null. */
export type PictureRequest = { costId: string; label: string; tag: string | null }

export type LeadAction = { label: string; goes: 'cost' | 'cash' }

/** What stands first in the lead, in the mockup's order (ticket 56, decision 4).
 *  - `date`: a first short day shows and the figures are complete. The date is the poster, `sub` the day and its figure.
 *  - `figure`: a first short day shows but a figure leaves something out. The end figure is the poster, as it has been.
 *  - `sentence`: no short day shows. The sentence is the poster, in the mockup's smaller type.
 *  - `cant`: nothing can be told yet. "I can't tell yet." is the poster, `sub` says what would let it be told. */
export type PictureLead = {
  kind: 'date' | 'figure' | 'sentence' | 'cant'
  /** The small line over the poster, or null. */
  label: string | null
  /** The poster's words: the date, or the sentence. Null for `figure`, whose poster is the end figure. */
  poster: string | null
  /** The line under the poster, or null. */
  sub: string | null
}

export type MoneyPicture = {
  fictionalNote: string | null
  planLine: string
  /** The lead: the combined balance on the last plan day. */
  end: PictureFigure
  firstShort: PictureFigure | null
  /** The poster, label and line that open the lead. The end figure and the rest of the lead follow it on the screen. */
  lead: PictureLead
  /** Set only when firstShort is null. */
  noShortLine: string | null
  pocketShort: PictureFigure | null
  /** The first short day when it falls after the plan end, under "How long it lasts": its day, its figure and the lines
   *  that figure carries. Null when no day is short, or the first short day is inside the plan, where the lead holds it. */
  firstShortAfterPlan: PictureFigure | null
  /** How long my money lasts, in the words the week sheet prints too. */
  howLong: HowLongText
  /** The lines the how-long answer leaves out, each starting with the dagger. Empty when no calendar shows. */
  howLongLegend: string[]
  unresolved: string[]
  countedLabel: string
  cash: string
  card: string
  cardAccess: string | null
  /** One line for each bank account the person entered, with its count state. N17. Empty without one. */
  bank: string[]
  usableTotal: MoneyText
  costs: string[]
  /** The same costs, one row each, for the Total costs fold. Empty when no cost is listed. */
  costRows: CostRow[]
  /** Cash, then card, then bank when some bank money is counted, on the last plan day. */
  pockets: PictureFigure[]
  /** `Cash, card and bank` when a bank pocket is listed, otherwise `Cash and card`. N18. */
  pocketsHeading: string
  /** One entry per day in the forecast's days, with the combined figure. */
  days: PictureFigure[]
  /** W1 to W9 of the lead: what stands under the lead when nothing can be told, and the line that follows it. */
  leadHelp: string | null
  leadAction: LeadAction | null
  /** W8 and W9, set whenever a calendar shows. */
  caveat: string[] | null
  calendarHeading: string
  calendar: CalendarGrid | null
  /** The calendar split by month: the first month, the month with the first short day and any month opened by the
   *  person as grids, every other month as a summary. Empty when no calendar shows. */
  months: PictureMonth[]
  /** W6 or W7, shown where the calendar would be. */
  placeholder: string | null
  /** The plan's first and last day, "Tue Dec 1 to Mon Dec 14.", said first in the box that stands in for the calendar. Null
   *  when the calendar draws. */
  placeholderRange: string | null
  /** The calendar's legend, one line each, each starting with the dagger. */
  legend: string[]
  /** The calendar as one row a day, the list a screen reader gets and the person can ask for. */
  listDays: PictureFigure[]
  panels: DayPanel[]
  /** The day the calendar's one Tab stop sits on until a day is chosen: the first short day, or Day 1. It is not a
   *  chosen day: the panel area opens on "How long it lasts". */
  tabStop: string | null
  tray: Tray
  owedLater: string[]
  unscheduled: string[]
  /** One line per saved withdrawal the forecast does not count, in the sheet's wording. */
  withdrawalsNotCounted: string[]
  /** One block for each expected income, in the order entered, or one block that says none is recorded. */
  pay: PayBlock[]
  /** One for each household payment, in session order. */
  requests: PictureRequest[]
  /** True when a court-ordered or uncertain cost is listed. */
  courtNote: boolean
  /** The zero line, when an agreed request leaves exactly $0 at the end of the plan. Otherwise null. */
  requestZero: string | null
  /** True when a request is refused or has no answer. */
  foodHelp: boolean
}

const DANA_NOTE =
  'Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.'
const RENEE_NOTE =
  'Fictional example. It assumes the card minimum can be paid from cash with no added fee. A real issuer may not accept cash.'
const EXAMPLE_NOTES: Record<ExampleId, string> = {
  dana: DANA_NOTE,
  renee: RENEE_NOTE,
  alma: 'Fictional example. The made-up job pay is only expected, so no figure counts it. The green circle marks the day the money would be back on track if it arrives. Real pay can come late or be a different amount.',
  tomas:
    'Fictional example. Several made-up costs fall on the same day, so that day lists each one. The family contribution is one he chooses to make and could ask to split. Nothing here says anyone would agree.',
  wendell:
    'Fictional example. Only the checking account is counted. The made-up savings stay out of every figure, and pay by direct deposit is expected, not counted. Real deposits can arrive on another day.',
  noor: 'Fictional example. The plan is 45 days, so monthly costs show by month and a cost due after the plan end is listed as owed later. Rent and the phone bill come again every month, past the plan end.',
  lena: 'Fictional example. A made-up $90 cash withdrawal with a $2 fee comes after the money was counted, so only the fee is lost. Cash can run short before the total does. This is not a fee schedule. Real fees depend on the actual card agreement.',
  gus: 'Fictional example. Some answers are missing, so the figures say what they leave out. Entering the missing amounts fills them in.',
}

function dateText(plan: PlanWindow, value: DateValue): string {
  return value.kind === 'known' ? dayLabel(plan, value.date) : "I don't know"
}

const NO_PAY = 'No expected pay is recorded.'
const AMOUNT_EACH = 'Amount each payment'

/** The kinds as the picture heads them: each kind, with "1 of 2" when two share one. Null for every income when the
 *  only income is Pay from a job, so the picture reads as it always has. */
function payHeadings(incomes: readonly IncomeExpectation[]): (string | null)[] {
  const only = incomes[0]
  if (incomes.length === 1 && only !== undefined && sourceOf(only) === 'job') return [null]
  return distinctNames(incomes.map((income) => incomeSourceWords[sourceOf(income)]))
}

/** The lines of one income. An income paid once keeps the five lines of today. A repeating one names its first pay day
 *  and first usable day, how often and the amount of each payment (J17); `payment` gives the days of one payment in
 *  their place (J18). */
function incomeLines(
  plan: PlanWindow,
  income: IncomeExpectation,
  payment: { payDay: string; usableDay: string | null } | null = null,
): string[] {
  const repeats = repeatOf(income)
  const tail = [`How it is paid: ${payMethodWords[income.method]}`, `Confirmed: ${triWords[income.confirmed]}`]
  if (repeats === 'once') {
    return [
      `Expected on: ${dateText(plan, income.expectedOn)}`,
      `Amount: ${formatAmount(income.amount)}`,
      `Usable on: ${dateText(plan, income.usableOn)}`,
      ...tail,
    ]
  }
  const usable = (date: string | null): string => (date === null ? "I don't know" : dayLabel(plan, date))
  return [
    payment === null
      ? `First pay day: ${dateText(plan, income.expectedOn)}`
      : `Expected on: ${dayLabel(plan, payment.payDay)}`,
    `How often: ${payRepeatWords[repeats]}`,
    `${AMOUNT_EACH}: ${formatAmount(income.amount)}`,
    payment === null
      ? `First usable day: ${dateText(plan, income.usableOn)}`
      : `Usable on: ${usable(payment.usableDay)}`,
    ...tail,
  ]
}

function whenPart(cost: DatedCost, plan: PlanWindow, planEnd: string): string {
  const { schedule } = cost
  if (schedule.kind === 'once') {
    return schedule.on.kind === 'known' ? ` on ${dayLabel(plan, schedule.on.date)}` : ' with no date'
  }
  if (schedule.kind === 'monthly') {
    const first = ` every month on the ${ordinal(schedule.dayOfMonth)}, from ${dayLabel(plan, schedule.first)}`
    return schedule.last === undefined ? first : `${first} through ${dayLabel(plan, schedule.last)}`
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

/** The amount and when, short: "$6 each day", "$15 on Tue Dec 1", "$600 every month", "$20 with no date". */
function costShort(cost: DatedCost): string {
  const amount = formatAmount(cost.amount)
  const { schedule } = cost
  if (schedule.kind === 'once') {
    return schedule.on.kind === 'known' ? `${amount} on ${formatDate(schedule.on.date)}` : `${amount} with no date`
  }
  return schedule.kind === 'monthly' ? `${amount} every month` : `${amount} each day`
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
  const unlocked: Session = { ...session, dayOneLocked: false, planLengthUnsure: false }
  if (session.fictional === null) return null
  return sameValue(unlocked, exampleSessions[session.fictional]) ? EXAMPLE_NOTES[session.fictional] : null
}

/** The calendar's lines, then any line a day panel's money lines carry that the calendar's do not, each once. */
function legendOf(calendarLines: string[], panels: DayPanel[], months: PictureMonth[]): string[] {
  const lines = [...calendarLines]
  const summaries = months.flatMap((month) => (month.summary === null ? [] : Object.values(month.summary)))
  const figures = [
    ...panels.flatMap((panel) => [
      panel.moneyAvailable,
      panel.debitsTotal,
      ...(panel.ifIncome === null ? [] : [panel.ifIncome.money]),
    ]),
    ...summaries,
  ]
  for (const figure of figures) for (const line of figure.lines) if (!lines.includes(line)) lines.push(line)
  return lines.map((line) => `† ${line}`)
}

export const CANT_TELL = "I can't tell yet."
export const CANT_TELL_COST = 'Add a cost to see when money runs short.'
export const CANT_TELL_CASH = 'No cash figure yet. Enter the amount to fill in the days.'
export const PLACEHOLDER_COST = 'The days fill in once a cost is listed.'
export const PLACEHOLDER_CASH = 'The days fill in once the cash amount is entered.'
export const COVERS_ONLY = 'Covers the costs you listed only.'
export const NOT_ALL_CLEAR = 'Not an all-clear.'
export const CALENDAR_HEADING = 'Money left at the end of each day'
export const NO_COSTS_THIS_DAY = 'No costs this day.'
export const PAY_EXPECTED_TAG = 'Pay expected, not counted'
export const FIRST_SHORT_AFTER_PLAN = 'First short day after the plan'
export const FIRST_SHORT_LABEL = 'First short day'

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

/** The poster that opens the lead. A first short day with every figure complete leads with its date, as the mockup does;
 *  a first short day with a figure that leaves something out keeps the end figure first, so the lines that say what it
 *  leaves out stay beside the first thing read. Every other state leads with its sentence. */
function leadOf(input: {
  firstShort: PictureFigure | null
  firstShortDate: string | null
  end: PictureFigure
  noShortLine: string | null
  leadHelp: string | null
  plan: PlanWindow
}): PictureLead {
  const { firstShort, firstShortDate, end, noShortLine, leadHelp, plan } = input
  if (noShortLine === CANT_TELL) return { kind: 'cant', label: null, poster: CANT_TELL, sub: leadHelp }
  if (firstShort !== null && firstShortDate !== null) {
    const complete = end.money.lines.length === 0 && firstShort.money.lines.length === 0
    const day = dayOf(plan, firstShortDate)
    if (complete && day !== null) {
      return {
        kind: 'date',
        label: FIRST_SHORT_LABEL,
        poster: formatDate(firstShortDate),
        sub: `Day ${day}, ${firstShort.money.figure}`,
      }
    }
    return { kind: 'figure', label: end.label, poster: null, sub: null }
  }
  return { kind: 'sentence', label: FIRST_SHORT_LABEL, poster: noShortLine, sub: null }
}

function requestsOf(session: Session): PictureRequest[] {
  return session.costs
    .filter((cost) => cost.kind === 'voluntaryHousehold')
    .map((cost) => {
      const request = findTimingRequest(session, cost.id)
      return {
        costId: cost.id,
        label: cost.label,
        tag: request === undefined ? null : `[${timingStatusWords[request.status]}]`,
      }
    })
}

/** The zero line when a request is agreed and the end of plan figure is exactly $0. */
function zeroInEffect(session: Session, end: Projected): string | null {
  const agreed = session.timingRequests.some(
    (request) => request.status === 'agreedInFull' || request.status === 'agreedInPart',
  )
  const zero = (end.kind === 'complete' || end.kind === 'partial') && end.cents === 0
  return agreed && zero ? timingRequestWords.zeroInEffect : null
}

/** Null when the session has no plan or no snapshot. When the plan length came from "I'm not sure" on Enter
 *  (`planLengthUnsure`), the calendar and the list run to the first short day, with no mark of a plan end. Otherwise
 *  they show the plan's own days. */
export function moneyPicture(session: Session): MoneyPicture | null {
  const through: CalendarThrough = session.planLengthUnsure ? 'firstShort' : 'plan'
  const input = toForecastInput(session)
  if (input === null) return null
  const result = forecast(input)
  const plan: PlanWindow = { start: result.window.start, lengthDays: result.window.lengthDays }
  const planEnd = result.window.end
  const label = (id: CostId): string => session.costs.find((cost) => cost.id === id)?.label ?? id
  const money = (value: Projected): MoneyText => formatMoney(value, label)
  const at = (date: string): string => dayLabel(plan, date)
  // The days the calendar draws keep their number past the plan end, under "I'm not sure".
  const drawnAt = (date: string): string => (through === 'firstShort' ? numberedDayLabel(plan, date) : at(date))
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
      const figure =
        shortfall.pocket === 'cash'
          ? entry.cash
          : shortfall.pocket === 'card'
            ? entry.card
            : (entry.bank ?? { kind: 'unavailable' as const, missing: [] })
      pocketShort = {
        label: `${pocketName[shortfall.pocket]} runs short first: ${at(shortfall.date)}`,
        money: money(figure),
      }
    }
  }

  const pockets: PictureFigure[] =
    last === undefined
      ? []
      : [
          { label: `Cash at the end of ${at(planEnd)}`, money: money(last.cash) },
          { label: `Card at the end of ${at(planEnd)}`, money: money(last.card) },
          ...(last.bank === undefined ? [] : [{ label: `Bank at the end of ${at(planEnd)}`, money: money(last.bank) }]),
        ]

  const incomes = incomesOf(session)
  const headings = payHeadings(incomes)
  const pay: PayBlock[] =
    incomes.length === 0
      ? [{ heading: null, lines: [NO_PAY] }]
      : incomes.map((income, index) => ({ heading: headings[index] ?? null, lines: incomeLines(plan, income) }))
  /** The blocks of the incomes paid on a date, each with that payment's own days, or null when none is. */
  const payOnDay = (date: string): PayBlock[] | null => {
    const blocks = incomes.flatMap((income, index): PayBlock[] => {
      const found = payments(income, input.window.start).find((payment) => payment.payDay === date)
      if (found === undefined || found.payDay === null) return []
      const own = repeatOf(income) === 'once' ? null : { payDay: found.payDay, usableDay: found.usableDay }
      return [{ heading: headings[index] ?? null, lines: incomeLines(plan, income, own) }]
    })
    return blocks.length === 0 ? null : blocks
  }

  const fore = howLong(input)
  // The what-if mark. Under "I'm not sure" the days run on through the marked day. No figure reads the income.
  const mark = backOnTrackOf(input, through, incomes)
  const markedOn = mark === null ? null : mark.date
  const reachOn = payReachDates(input, incomes)
  const daysList = calendarDays(input, through, markedOn, reachOn)
  const cashKnown = snapshot.cash.kind === 'known'
  // What the lead can say. No figure with no cash, or no cost and no short day, is "I can't tell yet."
  let noShortLine = firstShort === null ? noShortFor(result) : null
  let leadHelp: string | null = null
  let leadAction: LeadAction | null = null
  let placeholder: string | null = null
  let draw = daysList !== null
  if (daysList === null && !cashKnown) {
    noShortLine = CANT_TELL
    leadHelp = CANT_TELL_CASH
    leadAction = { label: 'Enter cash', goes: 'cash' }
    placeholder = PLACEHOLDER_CASH
  } else if (daysList !== null && session.costs.length === 0 && firstShort === null) {
    noShortLine = CANT_TELL
    leadHelp = CANT_TELL_COST
    leadAction = { label: 'Add a cost', goes: 'cost' }
    placeholder = PLACEHOLDER_COST
    draw = false
  }
  const payOn = payMarks(incomes, input.window.start)
  const calendar = draw ? calendarGrid(input, payOn, label, through, markedOn, reachOn) : null
  const how = describeHowLong(fore, plan, label, session.costs.length)
  // The lead's figure stops at the plan end. A first short day after it is told here, in the figure the count found.
  let firstShortAfterPlan: PictureFigure | null = null
  if (
    !session.planLengthUnsure &&
    fore !== null &&
    fore.outcome.kind === 'short' &&
    dayOf(plan, fore.outcome.firstShort.date) === null
  ) {
    firstShortAfterPlan = {
      label: `${FIRST_SHORT_AFTER_PLAN}: ${at(fore.outcome.firstShort.date)}`,
      money: money(fore.outcome.projected),
    }
  }
  const ifIncome = (): DayPanel['ifIncome'] => {
    if (mark === null) return null
    const figure = money(mark.whatIf)
    // A payment with no amount is left out, and the figure says so (J21). The engine's own lines never name income.
    const shown =
      mark.amountNotKnown === true ? { ...figure, lines: [...figure.lines, backOnTrackWords.amountNotKnown] } : figure
    const added = mark.added ?? 1
    return added > 1
      ? { label: backOnTrackWords.panelLabel, money: shown, added: backOnTrackWords.added(added) }
      : { label: backOnTrackWords.panelLabel, money: shown }
  }
  const panels: DayPanel[] = []
  if (calendar !== null && daysList !== null) {
    for (const cell of calendar.weeks.flat()) {
      if (cell.kind !== 'day' || cell.figure === null) continue
      const entry = daysList.find((d) => d.date === cell.date)
      if (entry === undefined) continue
      panels.push({
        date: cell.date,
        heading: drawnAt(cell.date),
        moneyAvailable: money(entry.available),
        debitsTotal: formatDebits(entry.debitTotal, label),
        moneyLeft: cell.figure,
        noCosts: entry.debits.length === 0 && entry.fees.length === 0 ? NO_COSTS_THIS_DAY : null,
        debits: panelDebits(cell.date, entry.fees, entry.debits, input),
        pay: cell.payExpected ? payOnDay(cell.date) : null,
        ifIncome: cell.backOnTrack ? ifIncome() : null,
      })
    }
  }
  const totals = daysList === null ? [] : monthTotals(daysList, input)
  const months: PictureMonth[] =
    calendar === null
      ? []
      : gridMonths(calendar).map((month, index) => {
          const total = totals.find((entry) => entry.key === month.key)
          // A month with any short day shows as the grid: the one that holds the first short day, and every month after it.
          // So does a month that holds the pay-expected day or the back-on-track day.
          const short = month.weeks.some((week) => week.some((cell) => cell.short))
          const alwaysGrid = index === 0 || short || month.holdsPayMark || total === undefined
          const summarized = !(alwaysGrid || total === undefined)
          return {
            key: month.key,
            heading: month.heading,
            label: month.label,
            weeks: month.weeks,
            dates: month.dates,
            summary:
              alwaysGrid || total === undefined
                ? null
                : {
                    available: money(total.available),
                    debits: formatDebits(total.debits, label),
                    leftover: money(total.leftover),
                  },
            laterPays: summarized && month.laterPays.length > 0 ? laterPaysLine(month.laterPays) : null,
          }
        })
  const usable = money(result.usableTotal)
  const usableDagger = result.usableTotal.kind === 'partial'
  const trayLegend = [...new Set(usableDagger ? usable.lines : [])]
  const howLongLegend = calendar === null ? [] : [...new Set(how.leftOut)]
  const lead = leadOf({
    firstShort,
    firstShortDate: result.firstShortDay?.date ?? null,
    end: { label: `Money left at the end of ${at(planEnd)}`, money: money(result.endBalance) },
    noShortLine,
    leadHelp,
    plan,
  })
  const firstShortCell = calendar?.weeks.flat().find((cell) => cell.firstShort)
  const firstDayCell = calendar?.weeks.flat().find((cell) => cell.kind === 'day')

  return {
    fictionalNote: notePart(session),
    planLine: `Plan: ${at(result.window.start)} to ${at(planEnd)}.`,
    end: { label: `Money left at the end of ${at(planEnd)}`, money: money(result.endBalance) },
    firstShort,
    lead,
    noShortLine,
    pocketShort,
    firstShortAfterPlan,
    howLong: how,
    howLongLegend: howLongLegend.map((line) => `† ${line}`),
    unresolved: result.unresolved.map((entry) => `${label(entry.costId)}: ${unresolvedWords[entry.why]}.`),
    countedLabel: `Counted on ${at(snapshot.asOf)}${time === null ? '' : `, ${time}`}`,
    cash: formatAmount(snapshot.cash),
    card: formatAmount(snapshot.card.amount),
    cardAccess:
      snapshot.card.amount.kind === 'notApplicable' ? null : `Card access: ${cardAccessWords[snapshot.card.access]}`,
    bank: bankLinesOf(snapshot.bank).flatMap((name) => {
      const account = snapshot.bank?.[name]
      return account === undefined ? [] : [bankAccountLine(name, account)]
    }),
    usableTotal: usable,
    costs: session.costs.map((cost) => costLine(cost, plan, planEnd)),
    costRows: session.costs.map((cost) => ({
      name: cost.label,
      short: costShort(cost),
      full: costLine(cost, plan, planEnd),
    })),
    pockets,
    pocketsHeading: last?.bank === undefined ? 'Cash and card' : 'Cash, card and bank',
    days,
    leadHelp,
    leadAction,
    caveat: calendar === null ? null : [COVERS_ONLY, NOT_ALL_CLEAR],
    calendarHeading: CALENDAR_HEADING,
    calendar,
    months,
    placeholder,
    placeholderRange: placeholder === null ? null : `${formatDate(result.window.start)} to ${formatDate(planEnd)}.`,
    legend: calendar === null ? [] : legendOf(calendar.legend, panels, months),
    listDays:
      calendar === null || daysList === null
        ? []
        : daysList.map((entry) => ({ label: drawnAt(entry.date), money: money(entry.combined) })),
    panels,
    tabStop: firstShortCell?.date ?? firstDayCell?.date ?? null,
    tray: {
      heading: 'Assets',
      showHowLong: calendar !== null,
      usableDagger,
      costsSummary: `Total costs (${session.costs.length})`,
      legend: trayLegend.map((line) => `† ${line}`),
    },
    owedLater: result.owedLater.map(
      (entry) =>
        `${label(entry.costId)}: ${formatAmount(entry.amount)} on ${at(entry.on)}. Owed later, and not in the end figure.`,
    ),
    unscheduled: result.unscheduled.map(
      (entry) => `${label(entry.costId)}: ${formatAmount(entry.amount)}. No date yet, so it is in no figure.`,
    ),
    withdrawalsNotCounted: [...notCountedLines(session, plan, result.withdrawalsNotApplied).values()],
    pay,
    requests: requestsOf(session),
    courtNote: session.costs.some((cost) => cost.kind === 'courtOrdered' || cost.kind === 'uncertain'),
    requestZero: zeroInEffect(session, result.endBalance),
    foodHelp: session.timingRequests.some((request) => request.status === 'refused' || request.status === 'noAnswer'),
  }
}
