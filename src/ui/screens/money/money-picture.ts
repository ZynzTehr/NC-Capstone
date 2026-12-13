// src/ui/screens/money/money-picture.ts
// The model of the Will my money last? screen. It imports the domain, reads no clock and changes no session.
import {
  backOnTrackOf,
  backOnTrackWords,
  bankCountedIn,
  canBeCounted,
  countsInFigures,
  countedPayWords,
  PAY_COUNTED_LABEL,
  calendarDays,
  calendarGrid,
  incomesOf,
  livePay,
  incomeSourceWords,
  laterPaysLine,
  payMarks,
  payWhatOf,
  PAY_DID_NOT_COME_SCREEN,
  payReachDates,
  payments,
  payRepeatWords,
  type Payment,
  repeatOf,
  sourceOf,
  gridMonths,
  monthTotals,
  debitLine,
  feeLine,
  dayLabel,
  dayOf,
  daysBetween,
  numberedDayLabel,
  formatDate,
  describeHowLong,
  LOOK_AHEAD_DAYS,
  addDays,
  ordinal,
  forecast,
  formatAmount,
  formatDebits,
  formatMoney,
  howLong,
  howLongPartial,
  type HowLongText,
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
  /** For each block of `pay`, whether the figures count that payment. Empty when `pay` is null. */
  payCounts: boolean[]
  /** What the day adds, '+$150', with its label, on a day that counts pay; else null. */
  payCredit: { label: string; text: string } | null
  /** The sentence that says this figure counts expected pay, with where to correct it, on a day that counts pay or follows
   *  one; else null. */
  payNote: string | null
  /** The day's figure counts expected pay. */
  includesPay: boolean
  /** The tag over the pay lines: counted or not counted. Null when no pay is marked on the day. */
  payTag: string | null
  /** On the one green-circle day, the sentence that says so; else null. */
  ringNote: string | null
}

/** The three lines of a month shown as a summary, in the day panel's labels: the money at the start of the month's first
 *  drawn day, what the month's drawn days deduct (below zero), and the money at the end of its last drawn day. */
export type MonthSummary = { available: MoneyText; credits: string | null; debits: MoneyText; leftover: MoneyText }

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
  /** The lead: the combined balance on the last plan day, or null when no end date was chosen ("I'm not sure"). */
  end: PictureFigure | null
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
  /** Under the headline: the figures count the expected pay, from its day, and what the end of the plan is without it. Null
   *  when no pay counts. */
  headlinePayNote: string | null
  /** The sentences under the calendar about the expected pay it counts and does not count, and where to correct it. */
  payNote: string[]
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
}

const DANA_NOTE =
  'Fictional example. Made-up $4,000 release card balance and made-up $8.99 monthly card fee. This is not a fee schedule. Real fees depend on the actual card agreement.'
const JOHN_NOTE =
  'Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.'
const RENEE_NOTE =
  'Fictional example. It assumes the card minimum can be paid from cash with no added fee. A real issuer may not accept cash.'
const EXAMPLE_NOTES: Record<ExampleId, string> = {
  dana: DANA_NOTE,
  john: JOHN_NOTE,
  renee: RENEE_NOTE,
  alma: 'Fictional example. The made-up job pay is expected, and the figures from its day count it. The green circle marks the day it brings the money back to $0 or above. Real pay can come late, or be a different amount, or not come.',
  tomas: 'Fictional example. Several made-up costs fall on the same day, so that day lists each one.',
  wendell:
    'Fictional example. Only the checking account is counted. The made-up savings stay out of every figure. The made-up pay by direct deposit is expected, and the figures from each pay day count it, because the checking account is counted. Real deposits can arrive on another day.',
  noor: 'Fictional example. The plan is 45 days, so monthly costs show by month and a cost due after the plan end is listed as owed later. Rent and the phone bill come again every month, past the plan end.',
  lena: 'Fictional example. A made-up $90 cash withdrawal with a $2 fee comes after the money was counted, so only the fee is lost. Cash can run short before the total does. This is not a fee schedule. Real fees depend on the actual card agreement.',
  gus: 'Fictional example. Some answers are missing, so the figures say what they leave out. Entering the missing amounts fills them in.',
  payday:
    'Fictional example. Pay is expected Dec 16 and usable Dec 18. Compare Without pay and With pay before spending extra.',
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

/** P12: whether the figures count an income, and when not, why. `paid` is the one payment a day panel names. A payment
 *  counts only when its amount is known, it lands in a pocket, it has a day it can be used inside the days counted, and
 *  that day is after the day the money was counted. A payment with no known day it can be used counts from its pay day,
 *  and its line says so. */
function inFigures(
  income: IncomeExpectation,
  input: ForecastInput,
  paid: Payment | null = null,
): { counted: boolean; line: string } {
  const lead = 'In the figures: '
  if (income.amount.kind !== 'known') return { counted: false, line: `${lead}not counted, the amount is not known` }
  switch (income.method) {
    case 'unknown':
      return { counted: false, line: `${lead}not counted, how it will be paid is not known` }
    case 'check':
    case 'payCard':
    case 'other':
      return { counted: false, line: `${lead}not counted, it is paid by check, pay card or another way` }
    case 'directDeposit':
      if (!bankCountedIn(input)) return { counted: false, line: `${lead}not counted, no bank account is counted` }
      break
    case 'cash':
      break
  }
  const first = input.window.start
  const asOf = input.snapshot.asOf
  const pastLimit = `${lead}not counted, it can be used only after the 180 days counted`
  const list = payments(income, first)
  if (list.length === 0) {
    // No payment has a day inside the days counted: no day is known, or every date it has is outside them.
    const dates = [income.expectedOn, income.usableOn].flatMap((value) => (value.kind === 'known' ? [value.date] : []))
    if (dates.length === 0) return { counted: false, line: `${lead}not counted, the day it can be used is not known` }
    return {
      counted: false,
      line: dates.some((date) => date > addDays(first, LOOK_AHEAD_DAYS - 1))
        ? pastLimit
        : `${lead}not counted, it is before the day I counted`,
    }
  }
  const days = list.filter((pay) => canBeCounted(pay, first)).map((pay) => pay.day)
  if (paid !== null ? !canBeCounted(paid, first) : days.length === 0) return { counted: false, line: pastLimit }
  const day = paid?.day ?? days.find((date) => date > asOf) ?? days[days.length - 1] ?? asOf
  if (day > asOf) {
    const from = income.usableOn.kind === 'known' ? 'the day it can be used' : 'the day it is paid'
    return { counted: true, line: `${lead}counted from ${from}` }
  }
  return {
    counted: false,
    line:
      day === asOf
        ? `${lead}not counted, it is on the day I counted`
        : `${lead}not counted, it is before the day I counted`,
  }
}

/** The lines of one income. An income paid once keeps the five lines of today. A repeating one names its first pay day
 *  and first usable day, how often and the amount of each payment (J17); `payment` gives the days of one payment in
 *  their place (J18). */
function incomeLines(
  plan: PlanWindow,
  income: IncomeExpectation,
  input: ForecastInput,
  payment: { payDay: string; usableDay: string | null } | null = null,
  paid: Payment | null = null,
): string[] {
  const repeats = repeatOf(income)
  const tail = [
    `How it is paid: ${payMethodWords[income.method]}`,
    `Confirmed: ${triWords[income.confirmed]}`,
    inFigures(income, input, paid).line,
  ]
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
  if (schedule.kind === 'weekly') {
    const first = ` every week from ${dayLabel(plan, schedule.first)}`
    return schedule.last === undefined ? first : `${first} through ${dayLabel(plan, schedule.last)}`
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
  return schedule.kind === 'monthly'
    ? `${amount} every month`
    : schedule.kind === 'weekly'
      ? `${amount} every week`
      : `${amount} each day`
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
  const summaries = months.flatMap((month) =>
    month.summary === null ? [] : [month.summary.available, month.summary.debits, month.summary.leftover],
  )
  const figures = [...panels.flatMap((panel) => [panel.moneyAvailable, panel.debitsTotal]), ...summaries]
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
export const PAY_EXPECTED_COUNTED_TAG = 'Pay expected, counted'
export const FIRST_SHORT_AFTER_PLAN = 'First short day after the plan'
export const FIRST_SHORT_LABEL = 'First short day'

function noShortFor(result: ForecastResult, restsOnPay: boolean): string {
  switch (result.endBalance.kind) {
    case 'complete':
    case 'none':
      return restsOnPay
        ? 'No short day in this plan for the costs listed, if the pay I expect comes.'
        : 'No short day in this plan for the costs listed.'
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
  end: PictureFigure | null
  noShortLine: string | null
  leadHelp: string | null
  plan: PlanWindow
}): PictureLead {
  const { firstShort, firstShortDate, end, noShortLine, leadHelp, plan } = input
  if (noShortLine === CANT_TELL) return { kind: 'cant', label: null, poster: CANT_TELL, sub: leadHelp }
  if (firstShort !== null && firstShortDate !== null) {
    const complete = (end === null || end.money.lines.length === 0) && firstShort.money.lines.length === 0
    const day = daysBetween(plan.start, firstShortDate) + 1
    if (complete && day >= 1) {
      return {
        kind: 'date',
        label: FIRST_SHORT_LABEL,
        poster: formatDate(firstShortDate),
        sub: `Day ${day}, ${firstShort.money.figure}`,
      }
    }
    return { kind: 'figure', label: (end ?? firstShort).label, poster: null, sub: null }
  }
  return { kind: 'sentence', label: FIRST_SHORT_LABEL, poster: noShortLine, sub: null }
}

/** Null when the session has no plan or no snapshot. When the plan length came from "I'm not sure" on Enter
 *  (`planLengthUnsure`), the lead, plan line, pockets, calendar and list follow the 180-day look-ahead with no plan
 *  end. Otherwise they show the plan's own days. */
export function moneyPicture(session: Session): MoneyPicture | null {
  const unsure = session.planLengthUnsure
  const through: CalendarThrough = unsure ? 'firstShort' : 'plan'
  const input = toForecastInput(session)
  if (input === null) return null
  const result = forecast(input)
  const fore = howLong(input)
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
  let firstShortDate: string | null = null
  if (unsure) {
    if (fore !== null && fore.outcome.kind === 'short') {
      firstShortDate = fore.outcome.firstShort.date
      firstShort = { label: `First short day: ${drawnAt(firstShortDate)}`, money: money(fore.outcome.projected) }
    }
  } else if (result.firstShortDay !== null) {
    const entry = dayEntry(result.firstShortDay.date)
    if (entry !== undefined) {
      firstShortDate = result.firstShortDay.date
      firstShort = { label: `First short day: ${at(firstShortDate)}`, money: money(entry.combined) }
    }
  }

  let pocketShort: PictureFigure | null = null
  if (unsure) {
    if (fore !== null && fore.pocketFirst !== null) {
      pocketShort = {
        label: `${pocketName[fore.pocketFirst.pocket]} runs short first: ${drawnAt(fore.pocketFirst.date)}`,
        money: money(fore.pocketFirst.projected),
      }
    }
  } else if (result.pocketShortfall !== null) {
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
    unsure || last === undefined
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
      : incomes.map((income, index) => ({ heading: headings[index] ?? null, lines: incomeLines(plan, income, input) }))
  /** The blocks of the incomes paid on a date, each with that payment's own days, and whether the figures count each
   *  payment, or null when no income is paid on it. */
  const payOnDay = (date: string): { blocks: PayBlock[]; counted: boolean[] } | null => {
    const blocks: PayBlock[] = []
    const counted: boolean[] = []
    incomes.forEach((income, index) => {
      const counts = countsInFigures(income, bankCountedIn(input))
      const found = payments(income, input.window.start).find((payment) =>
        counts ? payment.day === date : payment.payDay === date,
      )
      if (found === undefined) return
      const own =
        repeatOf(income) === 'once' || found.payDay === null
          ? null
          : { payDay: found.payDay, usableDay: found.usableDay }
      blocks.push({ heading: headings[index] ?? null, lines: incomeLines(plan, income, input, own, found) })
      counted.push(inFigures(income, input, found).counted)
    })
    return blocks.length === 0 ? null : { blocks, counted }
  }

  // The green circle. Under "I'm not sure" the days run on through the marked day. The counted pay is already in the figures.
  const mark = backOnTrackOf(input, through, incomes)
  const markedOn = mark === null ? null : mark.date
  const reachOn = payReachDates(input, incomes)
  const daysList = calendarDays(input, through, markedOn, reachOn)
  const cashKnown = snapshot.cash.kind === 'known'
  // What the lead can say. No figure with no cash, or no cost and no short day, is "I can't tell yet."
  let noShortLine: string | null = null
  if (firstShort === null) {
    if (!unsure) {
      noShortLine = noShortFor(
        result,
        livePay(input).some((entry) => entry.on <= result.window.end),
      )
    } else if (fore === null) {
      noShortLine = 'No short day can be shown yet.'
    } else if (fore.outcome.kind === 'notShort') {
      if (fore.outcome.projected.kind === 'partial') {
        noShortLine = `No short day shows yet. ${howLongPartial}`
      } else if (livePay(input).some((entry) => entry.on <= fore.lookAheadEnd)) {
        noShortLine = 'No short day in the 180 days counted for the costs listed, if the pay I expect comes.'
      } else {
        noShortLine = 'No short day in the 180 days counted for the costs listed.'
      }
    }
  }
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
  const payOn = payMarks(incomes, input.window.start, bankCountedIn(input))
  const calendar = draw ? calendarGrid(input, payOn, label, through, markedOn, reachOn) : null
  const how = describeHowLong(fore, plan, label, session.costs.length, livePay(input))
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
  const countedCells = calendar === null ? [] : calendar.weeks.flat().filter((cell) => cell.payCounted)
  const firstCounted = countedCells[0]
  const payNoteFor = (cell: GridCell): string | null => {
    if (!cell.includesPay || firstCounted === undefined) return null
    // What the panel counts is the payments on or before its own day, not every payment the calendar draws.
    const upTo = payOn
      .filter((paid) => paid.cents !== undefined && paid.date > snapshot.asOf && paid.date <= cell.date)
      .toSorted((a, b) => (a.date < b.date ? -1 : 1))
    const what = payWhatOf(upTo)
    const note = cell.payCounted
      ? countedPayWords.panelNoteDay(what)
      : countedPayWords.panelNoteAfter(formatDate(firstCounted.date), what)
    return `${note} ${PAY_DID_NOT_COME_SCREEN}`
  }
  // The note says what the figures show without the pay: for a chosen plan, the end of the plan when counted pay falls
  // on or before it; under "I'm not sure", the 180-day look-ahead when counted pay falls on a drawn day.
  let headlinePayNote: string | null = null
  if (firstCounted !== undefined) {
    if (unsure) {
      if (fore !== null && firstCounted.date <= fore.lookAheadEnd) {
        const { pay: _removed, ...withoutPay } = input
        const bareFore = howLong(withoutPay)
        if (bareFore?.outcome.kind === 'short') {
          const without = money(bareFore.outcome.projected)
          const leftOut = without.lines.map((line) => ` (${line})`).join('')
          headlinePayNote = `These figures count the pay I expect, from ${formatDate(firstCounted.date)}. Without that pay, money runs short on ${drawnAt(bareFore.outcome.firstShort.date)} (${without.figure})${leftOut}.`
        } else if (bareFore !== null) {
          const without = money(bareFore.outcome.projected)
          const leftOut = without.lines.map((line) => ` (${line})`).join('')
          headlinePayNote = `These figures count the pay I expect, from ${formatDate(firstCounted.date)}. Without that pay, Day ${LOOK_AHEAD_DAYS} (${formatDate(bareFore.lookAheadEnd)}) reads ${without.figure}${leftOut}.`
        }
      }
    } else if (firstCounted.date <= result.window.end) {
      const { pay: _removed, ...withoutPay } = input
      const bare = forecast(withoutPay)
      const without = money(bare.endBalance)
      const leftOut = without.lines.map((line) => ` (${line})`).join('')
      headlinePayNote = `These figures count the pay I expect, from ${formatDate(firstCounted.date)}. Without that pay, ${at(planEnd)} reads ${without.figure}${leftOut}.`
    }
  }
  const panels: DayPanel[] = []
  if (calendar !== null && daysList !== null) {
    for (const cell of calendar.weeks.flat()) {
      if (cell.kind !== 'day' || cell.figure === null) continue
      const entry = daysList.find((d) => d.date === cell.date)
      if (entry === undefined) continue
      const paying = cell.payExpected ? payOnDay(cell.date) : null
      panels.push({
        date: cell.date,
        heading: drawnAt(cell.date),
        moneyAvailable: money(entry.available),
        debitsTotal: formatDebits(entry.debitTotal, label),
        moneyLeft: cell.figure,
        noCosts: entry.debits.length === 0 && entry.fees.length === 0 ? NO_COSTS_THIS_DAY : null,
        debits: panelDebits(cell.date, entry.fees, entry.debits, input),
        pay: paying?.blocks ?? null,
        payCounts: paying?.counted ?? [],
        payCredit: cell.payCounted && cell.payText !== null ? { label: PAY_COUNTED_LABEL, text: cell.payText } : null,
        payNote: payNoteFor(cell),
        includesPay: cell.includesPay,
        payTag: !cell.payExpected ? null : cell.payCounted ? PAY_EXPECTED_COUNTED_TAG : PAY_EXPECTED_TAG,
        ringNote: cell.backOnTrack ? backOnTrackWords.panelNote : null,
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
                    credits: total.credits === 0 ? null : `+${formatAmount({ kind: 'known', cents: total.credits })}`,
                    debits: formatDebits(total.debits, label),
                    leftover: money(total.leftover),
                  },
            laterPays: summarized
              ? [
                  month.laterPaysCounted.length > 0 ? laterPaysLine(month.laterPaysCounted, true) : null,
                  month.laterPays.length > 0 ? laterPaysLine(month.laterPays) : null,
                ]
                  .filter((line) => line !== null)
                  .join('. ') || null
              : null,
          }
        })
  const usable = money(result.usableTotal)
  const usableDagger = result.usableTotal.kind === 'partial'
  const trayLegend = [...new Set(usableDagger ? usable.lines : [])]
  const howLongLegend = calendar === null ? [] : [...new Set(how.leftOut)]
  const end: PictureFigure | null = unsure
    ? null
    : { label: `Money left at the end of ${at(planEnd)}`, money: money(result.endBalance) }
  const lead = leadOf({
    firstShort,
    firstShortDate,
    end,
    noShortLine,
    leadHelp,
    plan,
  })
  const firstShortCell = calendar?.weeks.flat().find((cell) => cell.firstShort)
  const firstDayCell = calendar?.weeks.flat().find((cell) => cell.kind === 'day')

  return {
    fictionalNote: notePart(session),
    planLine: unsure
      ? `Plan: from ${at(result.window.start)} (no end date chosen).`
      : `Plan: ${at(result.window.start)} to ${at(planEnd)}.`,
    end,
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
    placeholderRange:
      placeholder === null || unsure ? null : `${formatDate(result.window.start)} to ${formatDate(planEnd)}.`,
    legend: calendar === null ? [] : legendOf(calendar.legend, panels, months),
    payNote: calendar === null ? [] : calendar.payNote,
    headlinePayNote,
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
  }
}
