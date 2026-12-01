import { addDays, daysBetween, formatDate } from './dates'
import type { LocalDate, PlanWindow } from './types'

export function planWindow(plan: PlanWindow): {
  start: LocalDate
  end: LocalDate
  lengthDays: 14 | 21
  days: { day: number; date: LocalDate }[]
} {
  const days = Array.from({ length: plan.lengthDays }, (_, i) => ({ day: i + 1, date: addDays(plan.start, i) }))
  return { start: plan.start, end: addDays(plan.start, plan.lengthDays - 1), lengthDays: plan.lengthDays, days }
}

/** 1 to lengthDays, or null outside the plan. */
export function dayOf(plan: PlanWindow, date: LocalDate): number | null {
  const day = daysBetween(plan.start, date) + 1
  return day >= 1 && day <= plan.lengthDays ? day : null
}

export function dateOf(plan: PlanWindow, day: number): LocalDate {
  return addDays(plan.start, day - 1)
}

export function dayLabel(plan: PlanWindow, date: LocalDate): string {
  const day = dayOf(plan, date)
  return day === null ? `${formatDate(date)}, ${date.slice(0, 4)}` : `Day ${day}, ${formatDate(date)}`
}
