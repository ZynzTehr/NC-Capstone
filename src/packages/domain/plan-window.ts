import { addDays, daysBetween, formatDate } from './dates'
import type { LocalDate, PlanWindow } from './types'

/** The longest plan, in days. Equal to the look-ahead of how-long.ts, which a test pins. */
export const MAX_PLAN_DAYS = 180

/** A plan length is a whole number of days from 1 to MAX_PLAN_DAYS. */
export function isPlanLength(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_PLAN_DAYS
}

export function planWindow(plan: PlanWindow): {
  start: LocalDate
  end: LocalDate
  lengthDays: number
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

/** `Day 15, Tue Dec 15` for any date from Day 1 on, past the plan end too. Used by a calendar that runs on past the
 *  plan, where every day it draws keeps its number. */
export function numberedDayLabel(plan: PlanWindow, date: LocalDate): string {
  return `Day ${daysBetween(plan.start, date) + 1}, ${formatDate(date)}`
}

export function dayLabel(plan: PlanWindow, date: LocalDate): string {
  const day = dayOf(plan, date)
  return day === null ? `${formatDate(date)}, ${date.slice(0, 4)}` : `Day ${day}, ${formatDate(date)}`
}
