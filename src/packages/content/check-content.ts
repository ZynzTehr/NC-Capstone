// src/packages/content/check-content.ts
import { daysFrom, isContentDate, isStale } from './dates.ts'
import { register } from './register.ts'
import type { ContentDate, Problem, Register } from './types.ts'
import { validateRegister } from './validate-register.ts'

/** The problems of validateRegister, then stale for each record not withdrawn, then checkedAfterToday, then expired
 *  for a limits record whose last valid day has passed. */
export function checkContent(today: ContentDate, from: Register = register): Problem[] {
  const problems = validateRegister(from)
  const dated = from.filter((record) => isContentDate(record.checked))
  for (const record of dated) {
    const daysOld = daysFrom(record.checked, today)
    if (isStale(record.checked, today) && !record.withdrawn) {
      problems.push({ kind: 'stale', id: record.id, checked: record.checked, daysOld })
    }
  }
  for (const record of dated) {
    if (daysFrom(record.checked, today) < 0) problems.push({ kind: 'checkedAfterToday', id: record.id })
  }
  for (const record of from) {
    // A figure past its last valid day is never shown as current, whether or not the record is withdrawn.
    if (record.kind === 'calfreshLimits' && isContentDate(record.validThrough)) {
      if (daysFrom(record.validThrough, today) > 0) {
        problems.push({ kind: 'expired', id: record.id, validThrough: record.validThrough })
      }
    }
  }
  return problems
}
