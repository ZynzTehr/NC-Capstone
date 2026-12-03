// src/packages/content/dates.ts
import type { ContentDate } from './types.ts'

const MONTHS = [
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
const DAY_MS = 86_400_000

function parts(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (match === null) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const real = new Date(Date.UTC(year, month - 1, day))
  const same = real.getUTCFullYear() === year && real.getUTCMonth() === month - 1 && real.getUTCDate() === day
  return same ? { year, month, day } : null
}

/** True only for a real calendar date in the form YYYY-MM-DD. */
export function isContentDate(value: string): boolean {
  return parts(value) !== null
}

function utcDay(date: ContentDate): number {
  const found = parts(date)
  if (found === null) return Number.NaN
  return Date.UTC(found.year, found.month - 1, found.day)
}

/** to minus from, in whole days. UTC arithmetic, never local time. */
export function daysFrom(from: ContentDate, to: ContentDate): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS)
}

/** 'November 25 2026': the month name, the day with no leading zero and the year, with no comma. */
export function longDate(date: ContentDate): string {
  const found = parts(date)
  if (found === null) return date
  return `${MONTHS[found.month - 1] ?? ''} ${found.day} ${found.year}`
}

/** True when checked is more than 30 days before today. A date that is not a real date is stale. */
export function isStale(checked: ContentDate, today: ContentDate): boolean {
  return !(daysFrom(checked, today) < 31)
}
