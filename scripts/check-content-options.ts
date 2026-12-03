// scripts/check-content-options.ts
// The options of scripts/check-content.ts, kept apart so a test imports them without running the script.
import { checkContent, daysFrom, isContentDate, isStale, type Register } from '../src/packages/content/index.ts'

export type Options = { due: boolean; today: string | null } | { error: string }

/** Reads --due and --today=YYYY-MM-DD. Any other argument is an error. */
export function parseArgs(argv: string[]): Options {
  let due = false
  let today: string | null = null
  for (const argument of argv) {
    if (argument === '--due') {
      due = true
    } else if (argument.startsWith('--today=')) {
      const value = argument.slice('--today='.length)
      if (!isContentDate(value)) return { error: `check-content: not a date ${value}` }
      today = value
    } else {
      return { error: `check-content: unknown option ${argument}` }
    }
  }
  return { due, today }
}

export type DueRow = { id: string; checked: string; lastCurrent: string; daysLeft: number; due: boolean }

/** The days left at or under which a record is marked. This is the cycle's lead time, not the 30 day rule. */
const LEAD_DAYS = 9

/** The calendar day after a date. Date arithmetic only. */
function nextDay(date: string): string {
  const moved = new Date(`${date}T00:00:00Z`)
  moved.setUTCDate(moved.getUTCDate() + 1)
  return moved.toISOString().slice(0, 10)
}

/** The last day for which isStale is false, found by stepping from the checked date. A date that is not real has none. */
function lastCurrentOf(checked: string): string {
  if (!isContentDate(checked)) return checked
  let day = checked
  while (!isStale(checked, nextDay(day))) day = nextDay(day)
  return day
}

/** One row for each record, fewest days left first, a tie in register order. */
export function dueRows(register: Register, today: string): DueRow[] {
  const rows = register.map((record): DueRow => {
    const lastCurrent = lastCurrentOf(record.checked)
    const daysLeft = daysFrom(today, lastCurrent)
    return { id: record.id, checked: record.checked, lastCurrent, daysLeft, due: daysLeft <= LEAD_DAYS }
  })
  return rows.toSorted((a, b) => a.daysLeft - b.daysLeft)
}

/** '<id>  <checked>  <lastCurrent>  <daysLeft> days left', then two spaces and DUE when due. */
export function dueLine(row: DueRow): string {
  const line = `${row.id}  ${row.checked}  ${row.lastCurrent}  ${row.daysLeft} days left`
  return row.due ? `${line}  DUE` : line
}

/** What scripts/check-content.ts prints and exits with. */
export function runCheckContent(
  argv: string[],
  register: Register,
  localToday: string,
): { code: number; out: string[]; err: string[] } {
  const options = parseArgs(argv)
  if ('error' in options) return { code: 2, out: [], err: [options.error] }
  const today = options.today ?? localToday
  if (options.due) return { code: 0, out: dueRows(register, today).map(dueLine), err: [] }
  const problems = checkContent(today, register)
  if (problems.length === 0) return { code: 0, out: [`check-content: the register is current on ${today}`], err: [] }
  return {
    code: 1,
    out: [],
    err: problems.map((problem) => `check-content: ${problem.id} ${JSON.stringify(problem)}`),
  }
}
