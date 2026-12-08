// src/packages/domain/income.ts
// The expected incomes of a session and the days each is paid. An expected payment counts in the day figures from its
// pay day when it has a known amount and a way into a pocket (`countedPayments`); one that has not is listed and marked
// as not counted. The usable total never holds it: that is money received.
import { addDays, daysBetween } from './dates'
import { LOOK_AHEAD_DAYS } from './how-long'
import { monthlyDates } from './monthly'
import type {
  Cents,
  CountedPay,
  ForecastInput,
  IncomeExpectation,
  IncomeSource,
  LocalDate,
  PayRepeat,
  Session,
} from './types'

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

/** False when a payment's usable day is past the 180 days counted from `first`: the money cannot be used inside them, so
 *  the figures never count it. Its `day` is then its pay day, which the calendar still marks and reaches, as not counted. */
export function canBeCounted(payment: Payment, first: LocalDate): boolean {
  return payment.usableDay === null || payment.usableDay <= addDays(first, LOOK_AHEAD_DAYS - 1)
}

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

/** True when an expected income counts in the figures: its amount is known and it lands in a pocket, cash pay into cash
 *  and a direct deposit into a bank account that is counted toward the plan. Check, pay card, other and an unknown way
 *  of being paid are listed and not counted (the owner, 2026-12-07). `confirmed` is never read: a pay marked No or I do
 *  not know counts, and the day panel shows its answer. */
export function countsInFigures(income: IncomeExpectation, bankCounted: boolean): boolean {
  if (income.amount.kind !== 'known') return false
  return income.method === 'cash' || (income.method === 'directDeposit' && bankCounted)
}

/** Every payment that counts, through the 180 days counted from `first`, Day 1, each on the day it can be used. Cash goes
 *  into the cash pocket and a direct deposit into the bank pocket. */
export function countedPayments(
  incomes: readonly IncomeExpectation[],
  first: LocalDate,
  bankCounted: boolean,
): CountedPay[] {
  return incomes.flatMap((income) => {
    if (income.amount.kind !== 'known' || !countsInFigures(income, bankCounted)) return []
    const cents: Cents = income.amount.cents
    const pocket = income.method === 'cash' ? 'cash' : 'bank'
    return payments(income, first)
      .filter((p) => canBeCounted(p, first))
      .map((p): CountedPay => ({ on: p.day, cents, pocket }))
  })
}

/** True when the figures add at least one payment of this income: it counts, and a payment of it can be counted inside the
 *  180 days and falls after the day the money was counted. False for pay with no known day, pay dated on or before the
 *  count day, and pay that cannot be used inside the 180 days. */
export function addsToFigures(
  income: IncomeExpectation,
  first: LocalDate,
  bankCounted: boolean,
  asOf: LocalDate,
): boolean {
  return countedPayments([income], first, bankCounted).some((pay) => pay.on > asOf)
}

/** The payments of a forecast input that reach its figures: those dated after the day the money was counted. A pay dated
 *  on that day or before it is already in the balance the person typed or it is not, so it is never added. */
export function livePay(input: ForecastInput): CountedPay[] {
  return (input.pay ?? []).filter((entry) => entry.on > input.snapshot.asOf)
}

/** A pay day the calendar marks. `first` is true for an income's first pay day, which opens its month as a grid.
 *  `cents` is the amount a payment that counts adds on `date`, and is absent for pay that is not counted; a counted
 *  payment is marked on the day it can be used, the later of its pay day and its usable day. */
export type PayMark = { date: LocalDate; first: boolean; cents?: Cents }

/** Every pay day of every income through the 180 days counted from `first`, Day 1, in the order of the incomes. A date
 *  is listed once for each income paid on it. The calendar marks those it draws. With `bankCounted` given, a payment
 *  that counts is marked on its credited day and carries its amount; without it nothing counts. */
export function payMarks(
  incomes: readonly IncomeExpectation[],
  first: LocalDate,
  bankCounted: boolean = false,
): PayMark[] {
  const last = addDays(first, LOOK_AHEAD_DAYS - 1)
  return incomes.flatMap((income) => {
    const firstPay = income.expectedOn.kind === 'known' ? income.expectedOn.date : null
    const listed = payDays(income, last, first).map((date): PayMark => ({ date, first: date === firstPay }))
    if (income.amount.kind !== 'known' || !countsInFigures(income, bankCounted)) return listed
    // A payment that counts is marked on the day it can be used, with its amount. A payment that cannot count, and a pay
    // day with no payment, stay marked on their own day and are not counted.
    const cents = income.amount.cents
    const list = payments(income, first)
    const marks = list.map((p): PayMark => ({
      date: p.day,
      first: p.payDay === firstPay,
      ...(canBeCounted(p, first) ? { cents } : {}),
    }))
    const covered = new Set(list.flatMap((p) => (p.payDay === null ? [] : [p.payDay])))
    return [...marks, ...listed.filter((mark) => !covered.has(mark.date))]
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
