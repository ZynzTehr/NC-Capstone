// src/packages/domain/monthly.ts
// The due dates of a monthly cost. Every date is worked out from `dayOfMonth` and the month, never from the month
// before, so a 31st does not drift to the 28th. It works on LocalDate text and never builds a Date from local time.
import type { LocalDate, Monthly } from './types'

function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this one. UTC, so no time zone moves it.
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

const pad = (value: number, width: number): string => String(value).padStart(width, '0')

/** The date with day `dayOfMonth` in the month of year and month (1 to 12), or the month's last day when it is shorter. */
function clampedDate(year: number, month: number, dayOfMonth: number): LocalDate {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(Math.min(dayOfMonth, daysInMonth(year, month)), 2)}`
}

/** The occurrences from `first` through `through`, and through `last` when it exists, in date order. */
export function monthlyDates(schedule: Monthly, through: LocalDate): LocalDate[] {
  const end = schedule.last !== undefined && schedule.last < through ? schedule.last : through
  const dates: LocalDate[] = []
  let year = Number(schedule.first.slice(0, 4))
  let month = Number(schedule.first.slice(5, 7))
  for (;;) {
    const date = clampedDate(year, month, schedule.dayOfMonth)
    if (date > end) return dates
    if (date >= schedule.first) dates.push(date)
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
}

/** The first occurrence after `after`, or null when `last` is before it. */
export function monthlyNext(schedule: Monthly, after: LocalDate): LocalDate | null {
  let year = Number(after.slice(0, 4))
  let month = Number(after.slice(5, 7))
  // The month of `after` and the month after it are enough: an occurrence falls in every month.
  for (let step = 0; step < 3; step++) {
    const date = clampedDate(year, month, schedule.dayOfMonth)
    if (date > after && date >= schedule.first) return schedule.last !== undefined && date > schedule.last ? null : date
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  // `first` is more than a month after `after`: the first occurrence is `first` itself.
  return schedule.last !== undefined && schedule.first > schedule.last ? null : schedule.first
}

/** True when `date` is an occurrence of the schedule. */
export function monthlyOn(schedule: Monthly, date: LocalDate): boolean {
  if (date < schedule.first || (schedule.last !== undefined && date > schedule.last)) return false
  return clampedDate(Number(date.slice(0, 4)), Number(date.slice(5, 7)), schedule.dayOfMonth) === date
}

/** True when `first` is a date the day of the month can name: an integer from 1 to 31 whose date in the month of `first`
 *  is `first`. That is the day of `first` itself, or the last day of a shorter month when the day is larger. The second
 *  case is how a sheet that prints a clamped due date, for example the 31st from Feb 28, is read back. */
export function monthlyFirstFits(dayOfMonth: number, first: LocalDate): boolean {
  if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) return false
  return clampedDate(Number(first.slice(0, 4)), Number(first.slice(5, 7)), dayOfMonth) === first
}

/** True when the occurrence's day is not `dayOfMonth`: it fell on the last day of a shorter month. */
export function monthlyClamped(date: LocalDate, dayOfMonth: number): boolean {
  return Number(date.slice(8, 10)) !== dayOfMonth
}

/** `1st`, `2nd`, `3rd`, `4th` to `20th`, `21st`, `22nd`, `23rd`, `24th` to `30th`, `31st`. The teens take `th`. */
export function ordinal(day: number): string {
  const teen = day % 100 >= 11 && day % 100 <= 13
  const end = teen ? 'th' : (({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[day % 10] ?? 'th')
  return `${day}${end}`
}
