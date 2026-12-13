// src/packages/domain/weekly.ts
// The due dates of a weekly cost. Every date steps by exact local calendar weeks (+7 days) from `first`.
import { addDays, daysBetween, weekdayOf } from './dates'
import type { LocalDate, Weekly } from './types'

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

/** The occurrences from `first` through `through`, and through `last` when it exists, in date order. */
export function weeklyDates(schedule: Weekly, through: LocalDate): LocalDate[] {
  const end = schedule.last !== undefined && schedule.last < through ? schedule.last : through
  if (schedule.first > end) return []
  const dates: LocalDate[] = []
  for (let date = schedule.first; date <= end; date = addDays(date, 7)) dates.push(date)
  return dates
}

/** The first occurrence after `after`, or null when `last` is before it. */
export function weeklyNext(schedule: Weekly, after: LocalDate): LocalDate | null {
  let candidate: LocalDate
  if (schedule.first > after) {
    candidate = schedule.first
  } else {
    const gap = daysBetween(schedule.first, after)
    const weeks = Math.floor(gap / 7) + 1
    candidate = addDays(schedule.first, weeks * 7)
  }
  return schedule.last !== undefined && candidate > schedule.last ? null : candidate
}

/** True when `date` is an occurrence of the weekly schedule. */
export function weeklyOn(schedule: Weekly, date: LocalDate): boolean {
  if (date < schedule.first || (schedule.last !== undefined && date > schedule.last)) return false
  return daysBetween(schedule.first, date) % 7 === 0
}

/** Full weekday name for a local date (e.g. "Monday"). */
export function weeklyDayName(date: LocalDate): string {
  return WEEKDAY_NAMES[weekdayOf(date)] ?? ''
}
