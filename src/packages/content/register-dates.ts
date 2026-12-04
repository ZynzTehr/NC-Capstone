// src/packages/content/register-dates.ts
// Date helpers for tests. The app never imports this file, and index.ts does not export it. It holds no copy of the
// freshness rule: it asks isStale.
import { isContentDate, isStale } from './dates.ts'
import { register } from './register.ts'
import type { ContentDate, Register } from './types.ts'

/** The checked date of the record with that id, for a record of any kind. */
export function checkedDate(id: string, from: Register = register): ContentDate {
  const found = from.find((record) => record.id === id)
  if (found === undefined) throw new Error(`no record named ${id}`)
  return found.checked
}

/** The calendar day that many days after a date, or before it when days is negative. UTC arithmetic. */
export function addDays(date: ContentDate, days: number): ContentDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!isContentDate(date) || match === null) throw new Error(`not a date: ${date}`)
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/** The first day on which isStale is true for the record, found by stepping from its checked date. */
export function firstStaleDay(id: string, from: Register = register): ContentDate {
  const checked = checkedDate(id, from)
  let day = checked
  while (!isStale(checked, day)) day = addDays(day, 1)
  return day
}

/** The last day on which the record is current: the day before its first stale day. */
export function lastCurrentDay(id: string, from: Register = register): ContentDate {
  return addDays(firstStaleDay(id, from), -1)
}
