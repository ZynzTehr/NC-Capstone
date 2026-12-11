// src/packages/content/hardship.ts
import { isStale, longDate } from './dates.ts'
import { linkOf, sourceIndexOf } from './links.ts'
import { register } from './register.ts'
import { checkedLine, staleHardshipWarning, withdrawnHardshipNotice } from './strings.ts'
import type { ContentDate, HardshipRecord, HardshipView, Register, TemplateHead } from './types.ts'

const fillDate = (template: string, checked: ContentDate): string => template.replaceAll('{date}', longDate(checked))

function headOf(record: HardshipRecord): TemplateHead {
  return {
    id: record.id,
    version: record.version,
    checked: record.checked,
    checkedLine: fillDate(checkedLine, record.checked),
  }
}

/** The card bill request wording, reasons, questions and official links, or null when no record exists. */
export function hardshipTemplate(today: ContentDate, from: Register = register): HardshipView | null {
  const record = from.find((entry): entry is HardshipRecord => entry.kind === 'hardshipTemplate')
  if (record === undefined) return null
  const head = headOf(record)
  const sourceIndex = sourceIndexOf(record)
  if (record.withdrawn) return { view: 'withdrawn', head, notice: withdrawnHardshipNotice, sourceIndex }
  const warning = isStale(record.checked, today) ? fillDate(staleHardshipWarning, record.checked) : null
  return {
    view: 'ready',
    head,
    warning,
    title: record.title,
    intro: record.intro,
    defaultWording: record.defaultWording,
    reasons: record.reasons,
    questions: record.questions,
    otherBill: record.otherBill,
    help: record.help,
    cardLink: linkOf(record, record.cardLink),
    helpLinks: record.helpLinks.map((id) => linkOf(record, id)),
    sourceIndex,
  }
}
