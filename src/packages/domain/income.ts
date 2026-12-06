// src/packages/domain/income.ts
// The expected incomes of a session and the days each is paid. Expected income is in no figure: these lists are read by
// the calendar's marks, the ring's what-if, food help and paper, and never by the forecast.
import { addDays, daysBetween } from './dates'
import { LOOK_AHEAD_DAYS } from './how-long'
import { monthlyDates } from './monthly'
import type { IncomeExpectation, IncomeSource, LocalDate, PayRepeat, Session } from './types'

/** Every expected income of a session, in the order entered: `income`, then `moreIncome`. */
export function incomesOf(session: Pick<Session, 'income' | 'moreIncome'>): IncomeExpectation[] {
  return session.income === null ? [] : [session.income, ...(session.moreIncome ?? [])]
}

/** The kind of an income. A stored income with no `source` key is Pay from a job. */
export function sourceOf(income: IncomeExpectation): IncomeSource {
  return income.source ?? 'job'
}

/** How often an income is paid. A stored income with no `repeats` key is paid just once. */
export function repeatOf(income: IncomeExpectation): PayRepeat {
  return income.repeats ?? 'once'
}

/** The pay days from the first pay day through `through`, in order, and from `from` on when it is given. None when the
 *  first pay day is not known. An income paid once has its one pay day; a repeating one has no last pay day. A first pay
 *  day long before `from` costs nothing: the weekly steps before `from` are skipped, never walked. */
export function payDays(income: IncomeExpectation, through: LocalDate, from?: LocalDate): LocalDate[] {
  if (income.expectedOn.kind !== 'known') return []
  const first = income.expectedOn.date
  const start = from !== undefined && from > first ? from : first
  const repeats = repeatOf(income)
  if (repeats === 'once') return first >= start && first <= through ? [first] : []
  if (repeats === 'monthly') {
    return monthlyDates({ kind: 'monthly', dayOfMonth: Number(first.slice(8, 10)), first: start }, through)
  }
  const step = repeats === 'weekly' ? 7 : 14
  const skipped = Math.ceil(daysBetween(first, start) / step)
  const days: LocalDate[] = []
  for (let date = addDays(first, skipped * step); date <= through; date = addDays(date, step)) days.push(date)
  return days
}

/** One payment of an income. `day` is the day it is counted from for the ring and the reach: the later of its pay day
 *  and its usable day among those inside the 180 days counted from Day 1, or the one inside when only one is. */
export type Payment = { payDay: LocalDate | null; usableDay: LocalDate | null; day: LocalDate }

function dayOfPayment(payDay: LocalDate | null, usableDay: LocalDate | null, first: LocalDate): LocalDate | null {
  const last = addDays(first, LOOK_AHEAD_DAYS - 1)
  const inside = [payDay, usableDay].filter((date): date is LocalDate => date !== null && date >= first && date <= last)
  return inside.length === 0 ? null : inside.reduce((a, b) => (a >= b ? a : b))
}

/** Every payment of an income that has a day inside the 180 days counted from `first`, Day 1, in order. The usable day
 *  of each later payment of a repeating income is its pay day plus the gap the first payment has, which may be below
 *  zero; with no usable day known, no payment has one. A repeating income with no first pay day has no payment, and an
 *  income paid once is its one payment with the days it has. */
export function payments(income: IncomeExpectation, first: LocalDate): Payment[] {
  const usable = income.usableOn.kind === 'known' ? income.usableOn.date : null
  if (income.expectedOn.kind !== 'known') {
    if (repeatOf(income) !== 'once') return []
    const day = dayOfPayment(null, usable, first)
    return day === null ? [] : [{ payDay: null, usableDay: usable, day }]
  }
  const firstPay = income.expectedOn.date
  const gap = usable === null ? null : daysBetween(firstPay, usable)
  // A pay day further out than Day 180 can still be usable inside it when the usable day comes before the pay day.
  const through = addDays(first, LOOK_AHEAD_DAYS - 1 + Math.max(0, -(gap ?? 0)))
  // A pay day before Day 1 can still be usable inside the days counted when the usable day comes after the pay day.
  const from = addDays(first, -Math.max(0, gap ?? 0))
  return payDays(income, through, from).flatMap((payDay) => {
    const usableDay = gap === null ? null : addDays(payDay, gap)
    const day = dayOfPayment(payDay, usableDay, first)
    return day === null ? [] : [{ payDay, usableDay, day }]
  })
}

/** A pay day the calendar marks. `first` is true for an income's first pay day, which opens its month as a grid. */
export type PayMark = { date: LocalDate; first: boolean }

/** Every pay day of every income through the 180 days counted from `first`, Day 1, in the order of the incomes. A date
 *  is listed once for each income paid on it. The calendar marks those it draws. */
export function payMarks(incomes: readonly IncomeExpectation[], first: LocalDate): PayMark[] {
  const last = addDays(first, LOOK_AHEAD_DAYS - 1)
  return incomes.flatMap((income) => {
    const firstPay = income.expectedOn.kind === 'known' ? income.expectedOn.date : null
    return payDays(income, last, first).map((date) => ({ date, first: date === firstPay }))
  })
}

/** One income, a list of them, or none, as a list. */
export function incomeList(income: IncomeExpectation | readonly IncomeExpectation[] | null): IncomeExpectation[] {
  if (income === null) return []
  return isIncomeList(income) ? [...income] : [income]
}

function isIncomeList(value: IncomeExpectation | readonly IncomeExpectation[]): value is readonly IncomeExpectation[] {
  return Array.isArray(value)
}
