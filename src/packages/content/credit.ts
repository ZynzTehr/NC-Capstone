// src/packages/content/credit.ts
// The views of the credit section (ticket 57): the question's choices, a route and the reader, with the stale and withdrawn
// rules of routes.ts. The register holds the words; this file holds no sentence of its own beyond the chrome of
// credit-strings.ts.
import { creditQuestionWords, creditStaleWarnings } from './credit-strings.ts'
import { isStale, longDate } from './dates.ts'
import { linkOf, sourceIndexOf } from './links.ts'
import { register } from './register.ts'
import { checkedLine, withdrawnNotice } from './strings.ts'
import type {
  ContentDate,
  CreditChoice,
  CreditGo,
  CreditHead,
  CreditReaderRecord,
  CreditReaderView,
  CreditRouteRecord,
  CreditRouteView,
  CreditStep,
  CreditStepView,
  Register,
} from './types.ts'

function creditRecords(from: Register): CreditRouteRecord[] {
  return from.filter((record): record is CreditRouteRecord => record.kind === 'creditRoute')
}

function readerRecord(from: Register): CreditReaderRecord | undefined {
  return from.find((record): record is CreditReaderRecord => record.kind === 'creditReader')
}

/** True when the id names a credit route record, withdrawn or not. The route screen can show it, so its notice can be drawn. */
export function isCreditRouteId(id: string | null, from: Register = register): boolean {
  return id !== null && creditRecords(from).some((record) => record.id === id)
}

/** True when at least one credit route is not withdrawn. With none, the question has nothing to offer. */
export function hasLiveCreditRoute(from: Register = register): boolean {
  return creditRecords(from).some((record) => !record.withdrawn)
}

/** One choice for each credit route that is not withdrawn, in the order of the question. A stale route is still listed. */
export function creditChoices(today: ContentDate, from: Register = register): CreditChoice[] {
  void today
  const live = new Set(
    creditRecords(from)
      .filter((record) => !record.withdrawn)
      .map((record) => record.id),
  )
  return creditQuestionWords.choices
    .filter((choice) => live.has(choice.id))
    .map((choice) => ({
      id: choice.id,
      label: choice.label,
      line: choice.line,
      tag: choice.id === 'credit-support' ? creditQuestionWords.tagCalifornia : null,
    }))
}

function headOf(record: CreditRouteRecord): CreditHead {
  return {
    id: record.id,
    version: record.version,
    title: record.title,
    tag: record.tag ?? null,
    checked: record.checked,
    checkedLine: checkedLine.replaceAll('{date}', longDate(record.checked)),
  }
}

/** The reader's view, or null when the register holds no reader record. */
export function creditReader(today: ContentDate, from: Register = register): CreditReaderView | null {
  const record = readerRecord(from)
  if (record === undefined) return null
  const index = sourceIndexOf(record)
  if (record.withdrawn) return { view: 'withdrawn', notice: withdrawnNotice, sourceIndex: index }
  if (isStale(record.checked, today)) {
    return {
      view: 'staleFallback',
      warning: creditStaleWarnings.reader.replaceAll('{date}', longDate(record.checked)),
      sourceIndex: index,
    }
  }
  return {
    view: 'ready',
    id: record.id,
    version: record.version,
    checkedLine: checkedLine.replaceAll('{date}', longDate(record.checked)),
    sample: record.sample,
    words: record.words,
    wordsNote: record.wordsNote,
    sourceIndex: index,
  }
}

const labelOf = (id: string): string => creditQuestionWords.choices.find((choice) => choice.id === id)?.label ?? id

function stepView(
  record: CreditRouteRecord,
  step: CreditStep,
  today: ContentDate,
  from: Register,
  open: (route: string) => boolean,
): CreditStepView {
  const sideways = (step.sideways ?? []).filter((go) => open(go.route))
  const prompt = sideways.length === 0 ? null : (step.prompt ?? null)
  if (step.kind !== 'text') {
    const reader = creditReader(today, from) ?? {
      view: 'staleFallback' as const,
      warning: creditStaleWarnings.reader.replaceAll('{date}', ''),
      sourceIndex: [],
    }
    return { kind: step.kind, heading: step.heading, lines: step.lines, prompt, sideways, reader }
  }
  return {
    kind: 'text',
    heading: step.heading,
    lines: step.lines,
    list: step.list ?? null,
    caution: step.caution ?? null,
    fold: step.fold ?? null,
    box:
      step.box === undefined
        ? null
        : {
            agency: step.box.agency,
            what: step.box.what,
            linkText: step.box.linkText,
            link: linkOf(record, step.box.link),
          },
    prompt,
    sideways,
  }
}

/** Null for an id that is not a credit route. Otherwise the view: withdrawn first, then stale, then ready. A sideways button,
 *  its prompt and a related route are left out when the route they open is withdrawn; a stale target is still offered. */
export function creditRoute(id: string, today: ContentDate, from: Register = register): CreditRouteView | null {
  const records = creditRecords(from)
  const record = records.find((candidate) => candidate.id === id)
  if (record === undefined) return null
  const head = headOf(record)
  const index = sourceIndexOf(record)
  if (record.withdrawn) return { view: 'withdrawn', head, notice: withdrawnNotice, sourceIndex: index }
  if (isStale(record.checked, today)) {
    return {
      view: 'staleFallback',
      head,
      warning: creditStaleWarnings.route.replaceAll('{date}', longDate(record.checked)),
      sourceIndex: index,
    }
  }
  const open = (route: string): boolean => records.some((other) => other.id === route && !other.withdrawn)
  const related: CreditGo[] = record.related.filter(open).map((route) => ({ label: labelOf(route), route, step: 1 }))
  return {
    view: 'ready',
    head,
    doneWhat: record.doneWhat,
    steps: record.steps.map((step) => stepView(record, step, today, from, open)),
    related,
    sourceIndex: index,
  }
}
