// src/domain/plan-format.ts
// Pure short date, weekday, label, and signed balance formatters for spending plans and Wren live math.
import { weekdayOf } from './dates'
import { formatAmount } from './format-amount'
import { formatMoney } from './format-money'
import type { Cents, CostId, IncomeSource, LocalDate, Missing, PayMethod, Projected } from './types'

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const LONG_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

const SOURCE_LABELS: Record<IncomeSource, string> = {
  job: 'Job',
  socialSecurity: 'Social Security',
  unemployment: 'Unemployment',
  other: 'Other pay',
}

const METHOD_LABELS: Record<PayMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  directDeposit: 'Direct deposit',
  payCard: 'Pay card',
  other: 'Other',
  unknown: 'Method unknown',
}

/** Short month + day label such as "Dec 13". */
export function shortDate(iso: LocalDate): string {
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
  return `${SHORT_MONTHS[month - 1] ?? ''} ${day}`
}

/** Full weekday + short month + day such as "Friday, Dec 18". */
export function longDayHeading(iso: LocalDate): string {
  return `${LONG_WEEKDAYS[weekdayOf(iso)] ?? ''}, ${shortDate(iso)}`
}

/** Short weekday + comma + short month + day such as "Sun, Dec 13". */
export function shortDayHeading(iso: LocalDate): string {
  return `${SHORT_WEEKDAYS[weekdayOf(iso)] ?? ''}, ${shortDate(iso)}`
}

export function incomeSourceLabel(source?: IncomeSource): string {
  return SOURCE_LABELS[source ?? 'job']
}

export function payMethodLabel(method: PayMethod): string {
  return METHOD_LABELS[method]
}

/** Dollar string from signed or non-negative integer cents via domain formatter. */
export function dollarsOf(cents: Cents): string {
  return cents < 0 ? `−${formatAmount({ kind: 'known', cents: -cents })}` : formatAmount({ kind: 'known', cents })
}

const STARTING_MONEY_MISSING = new Set<Missing['reason']>([
  'cashAmountMissing',
  'cardAmountMissing',
  'cardAccessUnavailable',
  'cardAccessUnconfirmed',
  'bankAmountMissing',
])

/** Signed human-readable balance label matching the guide ("$66 left", "$11 short", "no figure yet").
 *  Uses "Up to" / "At least" only when all omitted items are outflows/costs (never when starting money is omitted). */
export function balancePhrase(value: Projected, labelOf: (id: CostId) => string): string {
  if (value.kind === 'complete' || value.kind === 'partial') {
    const outflowOnly =
      value.kind === 'partial' && value.missing.every((item) => !STARTING_MONEY_MISSING.has(item.reason))
    const prefix = outflowOnly ? (value.cents < 0 ? 'At least ' : 'Up to ') : ''
    if (value.cents < 0) return `${prefix}${dollarsOf(-value.cents)} short`
    return `${prefix}${dollarsOf(value.cents)} left`
  }
  return formatMoney(value, labelOf).figure
}

/** Short signed value for calendar cells and compact rows ("$66", "−$11"). */
export function compactBalance(value: Projected): string {
  if (value.kind === 'complete' || value.kind === 'partial') {
    if (value.cents < 0) return `−${dollarsOf(-value.cents)}`
    return dollarsOf(value.cents)
  }
  return '—'
}

export function isShort(value: Projected): boolean {
  return (value.kind === 'complete' || value.kind === 'partial') && value.cents < 0
}
