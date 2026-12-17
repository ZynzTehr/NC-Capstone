// src/design/primitives/calendar-grid-math.ts
// Pure LocalDate calendar arithmetic, month-grid builders, and accessible date labels for CustomCalendarPicker.
import { daysBetween, type LocalDate } from '../../domain'
import { swipeDirection } from '../layout/use-swipe'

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
] as const

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
export const WEEKDAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export function partsOf(iso: LocalDate): { year: number; month: number; day: number } {
  return {
    year: Number(iso.slice(0, 4)),
    month: Number(iso.slice(5, 7)),
    day: Number(iso.slice(8, 10)),
  }
}

export function makeIso(year: number, month: number, day: number): LocalDate {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function weekdayOf(iso: LocalDate): number {
  const { year, month, day } = partsOf(iso)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function clampLocalDate(date: LocalDate, min?: LocalDate, max?: LocalDate): LocalDate {
  if (min !== undefined && daysBetween(min, date) < 0) return min
  if (max !== undefined && daysBetween(date, max) < 0) return max
  return date
}

export function shiftMonth(iso: LocalDate, delta: number, min?: LocalDate, max?: LocalDate): LocalDate {
  const { year, month, day } = partsOf(iso)
  const total = year * 12 + (month - 1) + delta
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  const clampedDay = Math.min(day, daysInMonth(nextYear, nextMonth))
  return clampLocalDate(makeIso(nextYear, nextMonth, clampedDay), min, max)
}

export function formatReadableDate(iso: LocalDate): string {
  const { year, month, day } = partsOf(iso)
  return `${SHORT_MONTHS[month - 1] ?? ''} ${day}, ${year}`
}

export function formatFullDateLabel(iso: LocalDate): string {
  const { year, month, day } = partsOf(iso)
  const weekday = WEEKDAYS_FULL[weekdayOf(iso)] ?? ''
  return `${weekday}, ${MONTHS[month - 1] ?? ''} ${day}, ${year}`
}

export function formatMonthHeading(iso: LocalDate): string {
  const { year, month } = partsOf(iso)
  return `${MONTHS[month - 1] ?? ''} ${year}`
}

export function monthGridState(
  cursor: LocalDate,
  min?: LocalDate,
  max?: LocalDate,
): { cells: (LocalDate | null)[]; canGoEarlier: boolean; canGoLater: boolean } {
  const { year, month } = partsOf(cursor)
  const firstWeekday = weekdayOf(makeIso(year, month, 1))
  const totalDays = daysInMonth(year, month)
  const prevLastDay = makeIso(
    month === 1 ? year - 1 : year,
    month === 1 ? 12 : month - 1,
    daysInMonth(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1),
  )
  const nextFirstDay = makeIso(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1)
  const cells: (LocalDate | null)[] = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let d = 1; d <= totalDays; d += 1) cells.push(makeIso(year, month, d))
  return {
    cells,
    canGoEarlier: min === undefined || daysBetween(min, prevLastDay) >= 0,
    canGoLater: max === undefined || daysBetween(nextFirstDay, max) >= 0,
  }
}

export function gridKeyOffset(key: string, cursor: LocalDate): number | null {
  const dayOfWeek = weekdayOf(cursor)
  if (key === 'ArrowLeft') return -1
  if (key === 'ArrowRight') return 1
  if (key === 'ArrowUp') return -7
  if (key === 'ArrowDown') return 7
  if (key === 'Home') return -dayOfWeek
  if (key === 'End') return 6 - dayOfWeek
  return null
}

export const swipeMonthDirection = swipeDirection
