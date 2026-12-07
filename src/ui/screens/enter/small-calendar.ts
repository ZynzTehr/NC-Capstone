// src/ui/screens/enter/small-calendar.ts
// The small month calendar of the "Assets so far" card (ticket 56, rows E25): Day 1 filled, the plan's last day with a bar and a
// dot on each day that holds a one-off cost. It is a picture of facts the page already states in words, read from the draft
// only. No figure is in it.
import { addDays, daysBetween, isLocalDate, planWindow, weekdayOf, type LocalDate } from '../../../packages/domain'
import type { EntryDraft } from './entry-form'

export type SmallCell = {
  date: LocalDate
  /** The day of the month, written '1' to '31'. */
  text: string
  inPlan: boolean
  day1: boolean
  /** The plan's last day. Never true while "I'm not sure" is ticked. */
  planEnd: boolean
  oneOff: boolean
}

export type SmallCalendar = {
  /** 'December 2026', or 'December 2026 to January 2027' when the plan runs into the next month. */
  caption: string
  weeks: SmallCell[][]
  /** The key under the calendar. It leaves the bar out while the plan end is not known. */
  key: string
}

export const SMALL_KEY = 'Filled: Day 1. Dot: a one-off cost. Bar: plan ends.'
export const SMALL_KEY_UNSURE = 'Filled: Day 1. Dot: a one-off cost.'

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

const month = (date: LocalDate): string => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`

/** The days a one-off cost is on, as the draft holds them: a day picked from the plan, or a typed date that is real. */
function oneOffDays(draft: EntryDraft): Set<string> {
  const days = new Set<string>()
  for (const cost of draft.costs) {
    if (cost.when !== 'once') continue
    if ((cost.on.kind === 'day' || cost.on.kind === 'other') && isLocalDate(cost.on.date)) days.add(cost.on.date)
  }
  return days
}

/** The calendar of the draft's plan, from the week of Day 1 to the week of the last day, or null while Day 1 is not a date. */
export function smallCalendar(draft: EntryDraft): SmallCalendar | null {
  if (!isLocalDate(draft.start)) return null
  const plan = planWindow({ start: draft.start, lengthDays: draft.lengthDays })
  const first = addDays(plan.start, -weekdayOf(plan.start))
  const last = addDays(plan.end, 6 - weekdayOf(plan.end))
  const count = (daysBetween(first, last) + 1) / 7
  const once = oneOffDays(draft)
  const weeks: SmallCell[][] = []
  for (let week = 0; week < count; week += 1) {
    const cells: SmallCell[] = []
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = addDays(first, week * 7 + weekday)
      const day = daysBetween(plan.start, date) + 1
      const inPlan = day >= 1 && day <= plan.lengthDays
      cells.push({
        date,
        text: String(Number(date.slice(8, 10))),
        inPlan,
        day1: day === 1,
        planEnd: !draft.unsure && day === plan.lengthDays,
        oneOff: inPlan && once.has(date),
      })
    }
    weeks.push(cells)
  }
  const caption =
    plan.start.slice(0, 7) === plan.end.slice(0, 7) ? month(plan.start) : `${month(plan.start)} to ${month(plan.end)}`
  return { caption, weeks, key: draft.unsure ? SMALL_KEY_UNSURE : SMALL_KEY }
}
