// src/domain/day-receipt.ts
// Formats one day's balances, pay events, pocket balances, and costs for the Day Detail serrated receipt.
import { formatDate } from './dates'
import { formatMoney } from './format-money'
import { livePay } from './income'
import { longDayHeading } from './plan-format'
import {
  costsOnDate,
  startBalanceOfDay,
  type CostOccurrence,
  type DayPayEvent,
  type PocketBalanceRow,
  type SpendingPlanData,
} from './spending-plan'
import type { Cents, DayBalances, LocalDate, MoneyText, Projected, Session } from './types'

export type DayReceiptData = {
  date: LocalDate
  dayNumber: number
  heading: string
  longHeading: string
  startCents: Cents | null
  payCountedCents: Cents | null
  payEvents: DayPayEvent[]
  costs: CostOccurrence[]
  hasBills: boolean
  endBalance: Projected
  endText: MoneyText
  pocketBalances: PocketBalanceRow[]
}

/** Formats day balances, pay events, pocket balances, and costs for the Day Detail serrated receipt. */
export function dayReceipt(
  data: SpendingPlanData,
  session: Session,
  date: LocalDate,
  withPay: boolean,
): DayReceiptData | null {
  const active = withPay && data.hasCountedPay ? data.withPay : data.withoutPay
  const index = active.days.findIndex((day: DayBalances) => day.date === date)
  if (index < 0) return null
  const entry = active.days[index]
  if (entry === undefined) return null
  const payCountedCents =
    withPay && data.hasCountedPay
      ? livePay(data.input)
          .filter((p) => p.on === date)
          .reduce((sum, p) => sum + p.cents, 0)
      : 0
  const costs = data.costsByDate.get(date) ?? costsOnDate(session, data.input, date)
  const hasBills = costs.some((item) => {
    const cost = session.costs.find((c) => c.id === item.costId)
    return cost !== undefined && cost.schedule.kind !== 'daily'
  })
  const pocketBalances: PocketBalanceRow[] = []
  if (entry.cash.kind === 'complete' || entry.cash.kind === 'partial') {
    pocketBalances.push({ pocket: 'cash', label: 'Cash', balance: entry.cash })
  }
  if (entry.card.kind === 'complete' || entry.card.kind === 'partial') {
    pocketBalances.push({ pocket: 'card', label: 'Release card', balance: entry.card })
  }
  if (entry.bank !== undefined && (entry.bank.kind === 'complete' || entry.bank.kind === 'partial')) {
    pocketBalances.push({ pocket: 'bank', label: 'Bank', balance: entry.bank })
  }
  return {
    date,
    dayNumber: entry.day,
    heading: formatDate(date),
    longHeading: longDayHeading(date),
    startCents: startBalanceOfDay(active, index),
    payCountedCents: payCountedCents > 0 ? payCountedCents : null,
    payEvents: data.payEventsByDate.get(date) ?? [],
    costs,
    hasBills,
    endBalance: entry.combined,
    endText: formatMoney(entry.combined, data.labelOf),
    pocketBalances,
  }
}
