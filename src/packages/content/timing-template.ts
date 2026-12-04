// src/packages/content/timing-template.ts
import { isStale, longDate } from './dates.ts'
import { register } from './register.ts'
import { authoredCheckedLine, staleTimingWarning, withdrawnTimingNotice } from './timing-request.ts'
import type { ContentDate, Register, TemplateHead, TimingTemplateRecord, TimingTemplateView } from './types.ts'

/** The view of the record of kind timingTemplate, or null when `from` has none. Withdrawn wins over stale. */
export function timingTemplate(today: ContentDate, from: Register = register): TimingTemplateView | null {
  const record = from.find((candidate): candidate is TimingTemplateRecord => candidate.kind === 'timingTemplate')
  if (record === undefined) return null
  const date = longDate(record.checked)
  const head: TemplateHead = {
    id: record.id,
    version: record.version,
    checked: record.checked,
    checkedLine: authoredCheckedLine.replaceAll('{date}', date),
  }
  const sourceNote = record.source.statement
  if (record.withdrawn) return { view: 'withdrawn', head, notice: withdrawnTimingNotice, sourceNote }
  return {
    view: 'ready',
    head,
    warning: isStale(record.checked, today) ? staleTimingWarning.replaceAll('{date}', date) : null,
    roles: record.roles,
    wording: record.wording,
    sourceNote,
  }
}
