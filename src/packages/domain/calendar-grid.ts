// src/packages/domain/calendar-grid.ts
// The month grid of the money picture and of the week sheet, built once from calendarDays so that the screen and
// the paper cannot disagree. Weeks start on Sunday.
import {
  bankCountedIn,
  calendarDays,
  type CalendarDay,
  type CalendarDebit,
  type CalendarFee,
  type CalendarThrough,
} from './calendar-days'
import { addDays, formatDate, monthName, weekdayOf } from './dates'
import { formatAmount, formatMoney } from './format-money'
import type { PayMark } from './income'
import { dayLabel, dayOf, numberedDayLabel } from './plan-window'
import type { CostId, DatedCost, ForecastInput, LocalDate, MoneyText, Projected, UnresolvedWhy } from './types'
import { backOnTrackWords, unresolvedWords } from './words'

export type GridCell = {
  date: LocalDate
  /** before: earlier than the day the money was counted. after: later than the last day drawn. day: has a figure. */
  kind: 'before' | 'day' | 'after'
  /** The date as a cell shows it: '11', or 'Dec 1' on the first of a month (and the last of one when the grid crosses). */
  dateText: string
  /** The plan day number of a day with a figure, or null. */
  day: number | null
  figure: MoneyText | null
  /** The combined figure is below zero. A cell that holds exactly $0 is not short. */
  short: boolean
  firstShort: boolean
  /** The plan's last day. Always false when the grid runs to the first short day. */
  planEnd: boolean
  payExpected: boolean
  /** How many incomes pay on the day. 0 on a day with no pay mark. */
  payCount: number
  /** The day is an income's first pay day, or the pay day of an income paid once. */
  firstPay: boolean
  /** The one day expected income, if it arrived, would carry the money back to zero or above for every drawn day that
   *  follows. A what-if beside the figures: no figure counts the income. */
  backOnTrack: boolean
  /** One-off costs of the day, written 'Contact −$15'. */
  oneOff: string[]
  /** Monthly costs due on the day, written 'Rent −$600'. */
  monthly: string[]
  /** How many cost lines the cell lists: the one-off lines and the monthly lines together. */
  listedCount: number
  /** What those lines come to, as '−$60', when every amount is known. Null when any amount is not known (an amount that is
   *  not known is never added as zero) and when no line is listed. */
  listedTotal: string | null
  /** The cell's accessible name, or the date alone for a cell that is not a button. */
  name: string
}
export type CalendarGrid = {
  /** 'December 2026', or 'December 2026 to May 2027': the heading's months, which end at the month of the first short day
   *  when "I'm not sure" has one, and at the month of the last drawn day otherwise. The months drawn are in the weeks. */
  caption: string
  /** The caption's two ends: the first month, and the last month or null when it is the same month. A screen draws the
   *  arrow between them where `caption` has the word to. */
  captionEnds: { first: string; last: string | null }
  weeks: GridCell[][]
  /** Each distinct line the figures carry, in the order they first appear. */
  legend: string[]
}

const MINUS = '−'
const centsOf = (p: Projected): number | null => (p.kind === 'complete' || p.kind === 'partial' ? p.cents : null)

/** How a cost on a given day is paid, in the words the forms use. `link` is true for a cost that can be paid by cash
 *  or card and has no pocket yet. */
const reason = (why: Exclude<UnresolvedWhy, 'unassigned'>) => ({ how: unresolvedWords[why], link: false })

export function debitHow(input: ForecastInput, cost: DatedCost): { how: string; link: boolean } {
  const card = input.snapshot.card
  const cardUsable = card.amount.kind !== 'notApplicable' && card.access === 'available'
  if (cost.permitted === 'otherOrBank') return reason('needsBankOrOther')
  if (cost.permitted === 'unknown') return reason('methodUnknown')
  const bankCounted = bankCountedIn(input)
  const pocket =
    cost.assigned !== 'unassigned'
      ? cost.assigned
      : cost.permitted === 'cash'
        ? 'cash'
        : cost.permitted === 'card'
          ? 'card'
          : cost.permitted === 'bank'
            ? 'bank'
            : 'either'
  if (pocket === 'card' && !cardUsable) return reason('cardNotUsable')
  if (pocket === 'bank' && !bankCounted) return reason('bankNotCounted')
  if (pocket === 'either') return { how: 'cash or card, not decided', link: true }
  return { how: pocket, link: false }
}

/** `costId` names the cost, or `withdrawal-<id>` for the line of a withdrawal fee, which has no cost. */
export type DebitLine = { costId: CostId; text: string; link: boolean }
/** 'Food −$6 (cash or card, not decided)'. */
export function debitLine(input: ForecastInput, debit: CalendarDebit): DebitLine {
  const cost = input.costs.find((c) => c.id === debit.costId)
  if (cost === undefined) throw new RangeError('calendar: a debit names no listed cost')
  const { how, link } = debitHow(input, cost)
  const amount =
    debit.amount.kind === 'known' ? `${MINUS}${formatAmount(debit.amount)}` : `amount ${formatAmount(debit.amount)}`
  // A cost that was due before the count and is still owed says when it was due, in the words of "Still owed" on a sheet.
  const owed = debit.carriedFrom === undefined ? '' : `. Still owed: ${dayLabel(input.window, debit.carriedFrom)}`
  return { costId: cost.id, text: `${cost.label} ${amount} (${how})${owed}`, link }
}

/** 'Withdrawal fee −$2', or "Withdrawal fee amount I don't know". The line stands for a fee, not a listed cost. */
export function feeLine(fee: CalendarFee): DebitLine {
  const amount =
    fee.amount.kind === 'known' ? `${MINUS}${formatAmount(fee.amount)}` : `amount ${formatAmount(fee.amount)}`
  return { costId: `withdrawal-${fee.withdrawalId}`, text: `Withdrawal fee ${amount}`, link: false }
}

/** The debits a cell lists as its one-off or monthly lines. */
function listedDebits(day: CalendarDay, list: 'oneOff' | 'monthly'): CalendarDebit[] {
  // A cost carried onto this day from an earlier due day is owed money, not this day's one-off.
  return day.debits.filter((d) => day[list].includes(d.costId) && d.carriedFrom === undefined)
}

/** How many lines a day lists, and their total as '−$60' when every one is a known amount. */
function listedSummary(day: CalendarDay): { count: number; total: string | null } {
  const lines = [...listedDebits(day, 'oneOff'), ...listedDebits(day, 'monthly')]
  let cents = 0
  for (const line of lines) {
    if (line.amount.kind !== 'known') return { count: lines.length, total: null }
    cents += line.amount.cents
  }
  return { count: lines.length, total: lines.length === 0 ? null : `${MINUS}${formatAmount({ kind: 'known', cents })}` }
}

function oneOffTexts(input: ForecastInput, day: CalendarDay, list: 'oneOff' | 'monthly' = 'oneOff'): string[] {
  return listedDebits(day, list).map((d) => {
    const label = input.costs.find((c) => c.id === d.costId)?.label ?? d.costId
    return d.amount.kind === 'known'
      ? `${label} ${MINUS}${formatAmount(d.amount)}`
      : `${label}, amount ${formatAmount(d.amount)}`
  })
}

function lastOfMonth(date: LocalDate): boolean {
  return addDays(date, 1).slice(8) === '01'
}

const full = (d: LocalDate): string => `${MONTHS_FULL[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`

function captionOf(first: LocalDate, last: LocalDate): string {
  return first.slice(0, 7) === last.slice(0, 7) ? full(first) : `${full(first)} to ${full(last)}`
}
function captionEndsOf(first: LocalDate, last: LocalDate): CalendarGrid['captionEnds'] {
  return { first: full(first), last: first.slice(0, 7) === last.slice(0, 7) ? null : full(last) }
}

/** One calendar month of a grid: the weeks that hold its drawn days, with the days of the months beside it left as
 *  blank date cells. A month's grid reads like the whole grid does, for that month only. */
export type GridMonth = {
  /** 'YYYY-MM'. */
  key: string
  /** 'January 2027'. */
  heading: string
  /** 'Jan 2027', for a button. */
  label: string
  weeks: GridCell[][]
  /** The drawn days of the month, in order. */
  dates: LocalDate[]
  /** The month holds the first short day. */
  holdsFirstShort: boolean
  /** The month holds an income's first pay day or the back-on-track day. A screen draws it as a grid, not a summary. A
   *  later pay day of a repeating income is marked in its cell and does not open its month. */
  holdsPayMark: boolean
  /** The drawn pay days of the month that are not an income's first pay day, in order, each once. A month shown as a
   *  summary lists them in one line (`laterPaysLine`). */
  laterPays: LocalDate[]
}

/** A month's grid names its own first day, 'Jan 1', and writes every other date as its day number: the days of the
 *  months beside it are blank cells, and a month's last day needs no month name because no later month follows it. */
function monthDateText(date: LocalDate, month: string): string {
  const dom = Number(date.slice(8))
  return dom === 1 && date.slice(0, 7) === month ? `${monthName(date)} ${dom}` : String(dom)
}

function blankCell(cell: GridCell, month: string): GridCell {
  return {
    ...cell,
    kind: cell.date.slice(0, 7) < month ? 'before' : 'after',
    day: null,
    figure: null,
    short: false,
    firstShort: false,
    planEnd: false,
    payExpected: false,
    payCount: 0,
    firstPay: false,
    backOnTrack: false,
    oneOff: [],
    monthly: [],
    listedCount: 0,
    listedTotal: null,
    name: cell.name.split(', money left')[0] ?? cell.name,
  }
}

/** The grid split by calendar month, in order. Every drawn day is in exactly one month. */
export function gridMonths(grid: CalendarGrid): GridMonth[] {
  const days = grid.weeks.flat().filter((cell) => cell.kind === 'day')
  const keys = [...new Set(days.map((cell) => cell.date.slice(0, 7)))]
  return keys.map((key) => {
    const mine = days.filter((cell) => cell.date.slice(0, 7) === key)
    const first = mine[0]
    return {
      key,
      heading: full(first?.date ?? `${key}-01`),
      label: `${monthName(first?.date ?? `${key}-01`)} ${key.slice(0, 4)}`,
      weeks: grid.weeks
        .filter((week) => week.some((cell) => cell.kind === 'day' && cell.date.slice(0, 7) === key))
        .map((week) =>
          week.map((cell) => {
            const own = cell.kind === 'day' && cell.date.slice(0, 7) !== key ? blankCell(cell, key) : cell
            return { ...own, dateText: monthDateText(cell.date, key) }
          }),
        ),
      dates: mine.map((cell) => cell.date),
      holdsFirstShort: mine.some((cell) => cell.firstShort),
      holdsPayMark: mine.some((cell) => cell.firstPay || cell.backOnTrack),
      laterPays: mine.filter((cell) => cell.payExpected && !cell.firstPay).map((cell) => cell.date),
    }
  })
}
const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** The days expected pay is noted for: one date, a list in which a date may repeat (once for each income paid on it),
 *  or null. A plain date is a first pay day, as the one day of an income paid once. */
export type PayOn = LocalDate | readonly (LocalDate | PayMark)[] | null

/** Null when there is no figure to draw. `payOn` is the days expected pay is noted for (`PayOn`). `through` says which
 *  days are drawn: the plan's days, or "I'm not sure" with its run to the first short day and no mark of a plan end.
 *  `markedOn` is the back-on-track day, or null; `reachOn` is the pay day the days must reach (`payReachDate`), or null.
 *  Under "I'm not sure" the days run on seven days past each. */
export function calendarGrid(
  input: ForecastInput,
  payOn: PayOn,
  labelOf: (costId: CostId) => string,
  through: CalendarThrough = 'plan',
  markedOn: LocalDate | null = null,
  reachOn: LocalDate | readonly LocalDate[] | null = null,
): CalendarGrid | null {
  const days = calendarDays(input, through, markedOn, reachOn)
  if (days === null) return null
  const firstDay = days[0]
  const lastDay = days[days.length - 1]
  if (firstDay === undefined || lastDay === undefined) return null
  const plan = input.window
  const byDate = new Map(days.map((d) => [d.date, d]))
  const marks: PayMark[] = (payOn === null ? [] : typeof payOn === 'string' ? [payOn] : payOn).map((mark) =>
    typeof mark === 'string' ? { date: mark, first: true } : mark,
  )
  let shortDate: LocalDate | null = null
  for (const d of days) {
    const c = centsOf(d.combined)
    if (shortDate === null && c !== null && c < 0) {
      shortDate = d.date
      break
    }
  }
  // With no cost listed and no short day there is nothing to draw: every day would repeat the money counted.
  if (input.costs.length === 0 && shortDate === null) return null
  const planEndDate = addDays(plan.start, plan.lengthDays - 1)
  const crosses = firstDay.date.slice(0, 7) !== lastDay.date.slice(0, 7)
  // The heading's last month. Under "I'm not sure" the days can run on past the first short day to reach the pay day, and
  // the heading still ends where it always ended, at the first short day; the month bar lists every drawn month.
  const headingEnd = through === 'firstShort' && shortDate !== null ? shortDate : lastDay.date

  // Weeks run from the week of Day 1 through the week of the last figure day.
  const gridStart = addDays(plan.start, -weekdayOf(plan.start))
  const gridEnd = addDays(lastDay.date, 6 - weekdayOf(lastDay.date))
  const weeks: GridCell[][] = []
  const legend: string[] = []
  for (let weekStart = gridStart; weekStart <= gridEnd; weekStart = addDays(weekStart, 7)) {
    const week: GridCell[] = []
    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i)
      const entry = byDate.get(date)
      const kind: GridCell['kind'] = entry !== undefined ? 'day' : date < firstDay.date ? 'before' : 'after'
      const dom = Number(date.slice(8))
      const dateText = dom === 1 || (crosses && lastOfMonth(date)) ? `${monthName(date)} ${dom}` : String(dom)
      // Pay is marked only on a day the calendar draws. The grid never runs on to reach it.
      const paying = entry === undefined ? [] : marks.filter((mark) => mark.date === date)
      const payExpected = paying.length > 0
      const first = date === shortDate
      const backOnTrack = entry !== undefined && markedOn === date
      const figure = entry === undefined ? null : formatMoney(entry.combined, labelOf)
      const cents = entry === undefined ? null : centsOf(entry.combined)
      const oneOff = entry === undefined ? [] : oneOffTexts(input, entry)
      const monthly = entry === undefined ? [] : oneOffTexts(input, entry, 'monthly')
      const listed = entry === undefined ? { count: 0, total: null } : listedSummary(entry)
      // A calendar that runs on past the plan numbers every day it draws.
      const label =
        through === 'firstShort' && entry !== undefined
          ? numberedDayLabel(plan, date)
          : dayOf(plan, date) === null
            ? `${formatDate(date)}, ${date.slice(0, 4)}`
            : dayLabel(plan, date)
      let name = label
      if (figure !== null) {
        name += `, money left ${figure.figure}`
        if (figure.lines.length > 0) name += ', leaves something out'
        if (first) name += ', first short day'
      }
      if (paying.length > 1) name += `, pay expected from ${paying.length} incomes, not counted`
      else if (payExpected) name += ', pay expected, not counted'
      if (backOnTrack) name += backOnTrackWords.nameSuffix
      if (oneOff.length > 0) name += `, one-off cost: ${oneOff.join('; ')}`
      if (monthly.length > 0) name += `, monthly cost: ${monthly.join('; ')}`
      if (figure !== null) for (const line of figure.lines) if (!legend.includes(line)) legend.push(line)
      week.push({
        date,
        kind,
        dateText,
        day: entry === undefined ? null : entry.day,
        figure,
        short: cents !== null && cents < 0,
        firstShort: first,
        planEnd: through === 'plan' && date === planEndDate,
        payExpected,
        payCount: paying.length,
        firstPay: paying.some((mark) => mark.first),
        backOnTrack,
        oneOff,
        monthly,
        listedCount: listed.count,
        listedTotal: listed.total,
        name,
      })
    }
    weeks.push(week)
  }
  return {
    caption: captionOf(firstDay.date, headingEnd),
    captionEnds: captionEndsOf(firstDay.date, headingEnd),
    weeks,
    legend,
  }
}
