// src/ui/screens/record/record-form.ts
// The draft behind the Record what happened screen and the pure functions that turn it into session commands.
// No React import. A typed note lives only in the screen's state: it is never in the session before it is saved, the
// history state, the title or a message.
import {
  register,
  route,
  routes,
  sourceIndexOf,
  type OfficialLink,
  type Register,
  type RouteRecord,
} from '../../../packages/content/index'
import {
  apply,
  describeAction,
  dayOf,
  isLocalDate,
  MAX_ACTIONS,
  MAX_NOTE_LENGTH,
  type ActionId,
  type ActionInput,
  type ActionRecord,
  type CardAccess,
  type Command,
  type DateValue,
  type PlanWindow,
  type ReportedFact,
  type ResponseKind,
  type Session,
  type Tri,
} from '../../../packages/domain'
import { actionLabel } from '../../../packages/sheets/index'
import type { DayDraft } from '../../parts/field-values'
import type { FieldError } from '../enter/entry-form'
import { recordWords } from './record-words'

export type ChannelDraft = { kind: 'none' } | { kind: 'notSure' } | { kind: 'channel'; id: string }
export type FactKey = 'started' | 'submitted' | 'verificationRequested' | 'response'
export type FactDraft = { reported: boolean; on: DayDraft }
export type RecordDraft = {
  /** null for a record not saved yet. */
  id: ActionId | null
  subject: 'assistance' | 'cardBalanceReturn' | null
  routeId: string | null
  channel: ChannelDraft
  started: FactDraft
  submitted: FactDraft
  evidenceHeld: boolean
  verificationRequested: FactDraft
  response: FactDraft
  /** null reads Not written down. */
  responseKind: ResponseKind | null
  issued: Tri
  usable: Tri
  access: CardAccess
  note: string
}
export type RecordSubmit =
  | { ok: true; session: Session; commands: Command[]; id: ActionId }
  | { ok: false; errors: FieldError[] }
export type RouteOption = { value: string; label: string }

export const NOT_SURE = 'not-sure'
const FORM_FIELD = 'rec:form'
const FACT_ID: Record<FactKey, string> = {
  started: 'started',
  submitted: 'submitted',
  verificationRequested: 'verification',
  response: 'response',
}
const FACT_ORDER: FactKey[] = ['started', 'submitted', 'verificationRequested', 'response']

const noDay = (): FactDraft => ({ reported: false, on: { kind: 'none' } })

export function newRecordDraft(): RecordDraft {
  return {
    id: null,
    subject: null,
    routeId: null,
    channel: { kind: 'none' },
    started: noDay(),
    submitted: noDay(),
    evidenceHeld: false,
    verificationRequested: noDay(),
    response: noDay(),
    responseKind: null,
    issued: 'unknown',
    usable: 'unknown',
    access: 'unknown',
    note: '',
  }
}

function dayDraftOf(fact: ReportedFact, plan: PlanWindow | null): FactDraft {
  if (!fact.reported) return noDay()
  const { on } = fact
  if (on.kind === 'unknown') return { reported: true, on: { kind: 'unknown' } }
  const inside = plan !== null && dayOf(plan, on.date) !== null
  return { reported: true, on: inside ? { kind: 'day', date: on.date } : { kind: 'other', date: on.date } }
}

/** The reverse of the input a valid draft builds. */
export function draftOfRecord(record: ActionRecord, plan: PlanWindow | null): RecordDraft {
  const assistance = record.subject === 'assistance'
  return {
    id: record.id,
    subject: record.subject,
    routeId: assistance ? record.routeId : null,
    channel: !assistance
      ? { kind: 'none' }
      : record.channel === null
        ? { kind: 'notSure' }
        : { kind: 'channel', id: record.channel },
    started: dayDraftOf(record.started, plan),
    submitted: dayDraftOf(record.submitted, plan),
    evidenceHeld: record.evidenceHeld,
    verificationRequested: dayDraftOf(record.verificationRequested, plan),
    response: dayDraftOf(record.response, plan),
    responseKind: record.responseKind ?? null,
    issued: record.issued,
    usable: record.usable,
    access: record.access === 'notApplicable' ? 'unknown' : record.access,
    note: record.note ?? '',
  }
}

/** Clears the place, the channel and the card access, which depend on the subject. */
export function setSubject(draft: RecordDraft, subject: 'assistance' | 'cardBalanceReturn'): RecordDraft {
  return { ...draft, subject, routeId: null, channel: { kind: 'none' }, access: 'unknown' }
}

/** Clears the channel, which depends on the place. */
export function setRoute(draft: RecordDraft, routeId: string): RecordDraft {
  return { ...draft, routeId, channel: { kind: 'none' } }
}

/** A fact that is not reported has no day, and an answer that is not reported has no kind. Reporting a fact leaves the day to choose. */
export function setReported(draft: RecordDraft, fact: FactKey, reported: boolean): RecordDraft {
  const next = { ...draft, [fact]: { reported, on: { kind: 'none' } } as FactDraft }
  return fact === 'response' && !reported ? { ...next, responseKind: null } : next
}

function dayError(fact: FactKey, draft: FactDraft, hasPlan: boolean): FieldError | null {
  if (!draft.reported) return null
  const field = `rec:${FACT_ID[fact]}:on`
  const { on } = draft
  switch (on.kind) {
    case 'unknown':
    case 'day':
      return null
    case 'other':
      if (on.date === '') return { field, message: recordWords.errDateEmpty }
      return isLocalDate(on.date) ? null : { field, message: recordWords.errDateReal }
    case 'none':
    case 'planEnd':
      return { field, message: hasPlan ? recordWords.errDayPlan : recordWords.errDayNoPlan }
    default:
      return { field, message: recordWords.errDayPlan }
  }
}

/** The faults of a draft, in the order of the fields. `hasPlan` picks the wording of a missing day. */
export function recordErrors(draft: RecordDraft, hasPlan = true): FieldError[] {
  const errors: FieldError[] = []
  if (draft.subject === null) {
    errors.push({ field: 'rec:subject', message: recordWords.errSubject })
    return errors
  }
  if (draft.subject === 'assistance') {
    if (draft.routeId === null) errors.push({ field: 'rec:route', message: recordWords.errRoute })
    else if (draft.channel.kind === 'none') errors.push({ field: 'rec:channel', message: recordWords.errChannel })
  }
  for (const fact of FACT_ORDER) {
    const found = dayError(fact, draft[fact], hasPlan)
    if (found !== null) errors.push(found)
  }
  if (draft.note.trim().length > MAX_NOTE_LENGTH) errors.push({ field: 'rec:note', message: recordWords.errNote })
  return errors
}

function factOf(draft: FactDraft): ReportedFact {
  if (!draft.reported) return { reported: false, on: { kind: 'unknown' } }
  const { on } = draft
  const date: DateValue =
    on.kind === 'day' || on.kind === 'other' ? { kind: 'known', date: on.date } : { kind: 'unknown' }
  return { reported: true, on: date }
}

/** The input a valid draft builds. */
export function actionInputOf(draft: RecordDraft): ActionInput {
  const assistance = draft.subject === 'assistance'
  const subject = assistance ? 'assistance' : 'cardBalanceReturn'
  return {
    subject,
    routeId: assistance ? draft.routeId : null,
    channel: assistance && draft.channel.kind === 'channel' ? draft.channel.id : null,
    started: factOf(draft.started),
    submitted: factOf(draft.submitted),
    evidenceHeld: draft.evidenceHeld,
    verificationRequested: factOf(draft.verificationRequested),
    response: factOf(draft.response),
    ...(draft.response.reported && draft.responseKind !== null ? { responseKind: draft.responseKind } : {}),
    issued: draft.issued,
    usable: draft.usable,
    access: assistance ? 'notApplicable' : draft.access,
    // As typed, which apply trims. Nothing typed is no note.
    note: draft.note === '' ? null : draft.note,
  }
}

/** The same record in one fixed order, so two records compare by their facts alone. The note is trimmed. */
function canonical(record: ActionInput): string {
  return JSON.stringify([
    record.subject,
    record.routeId,
    record.channel,
    record.started,
    record.submitted,
    record.evidenceHeld,
    record.verificationRequested,
    record.response,
    record.responseKind ?? null,
    record.issued,
    record.usable,
    record.access,
    (record.note ?? '').trim() === '' ? null : (record.note ?? '').trim(),
  ])
}

const rejected: RecordSubmit = { ok: false, errors: [{ field: FORM_FIELD, message: recordWords.formError }] }

/** Checks the draft, then sends addAction for a new record and editAction for a saved one. It sends nothing for a saved
 *  record that has not changed. Any rejection is the one error `rec:form`, which never carries a typed value. */
export function submitRecord(draft: RecordDraft, session: Session): RecordSubmit {
  const errors = recordErrors(draft, session.plan !== null)
  if (errors.length > 0) return { ok: false, errors }
  const input = actionInputOf(draft)
  const command: Command =
    draft.id === null ? { type: 'addAction', action: input } : { type: 'editAction', id: draft.id, action: input }
  if (draft.id !== null) {
    const stored = session.actionRecords.find((record) => record.id === draft.id)
    if (stored !== undefined && canonical(stored) === canonical(input)) {
      return { ok: true, session, commands: [], id: draft.id }
    }
  }
  const result = apply(session, command)
  if (!result.ok) return rejected
  const id = draft.id ?? result.createdId
  if (id === null) return rejected
  return { ok: true, session: result.session, commands: [command], id }
}

export function canAdd(session: Session): boolean {
  return session.actionRecords.length < MAX_ACTIONS
}

function routeRecords(from: Register): RouteRecord[] {
  return from.filter((record): record is RouteRecord => record.kind === 'route')
}

/** The places a new record can name, in register order. A saved record's closed place is added last, so its choice shows. */
export function routeOptions(today: string, keep: string | null, from: Register = register): RouteOption[] {
  const options = routes(today, from).map((choice) => ({ value: choice.id, label: choice.place }))
  if (keep === null) return options
  const view = route(keep, today, from)
  if (view === null || !('notice' in view)) return options
  return [...options, { value: keep, label: recordWords.closedToNewUse.replaceAll('{place}', view.head.place) }]
}

/** The channels of a place in register order, then Not sure. With no place, or one the register lacks, Not sure alone. */
export function channelOptions(routeId: string | null, from: Register = register): RouteOption[] {
  const record = routeRecords(from).find((candidate) => candidate.id === routeId)
  const own =
    record === undefined ? [] : record.channels.map((channel) => ({ value: channel.id, label: channel.label }))
  return [...own, { value: NOT_SURE, label: recordWords.notSure }]
}

export type RecordRow = {
  n: number
  label: string
  text: string
  notice: string | null
  sources: OfficialLink[]
}

/** One saved record in words. A record of a place closed to new use keeps its row, with the notice and the sources. */
export function recordRow(
  record: ActionRecord,
  n: number,
  plan: PlanWindow | null,
  today: string,
  from: Register = register,
): RecordRow {
  const view = record.routeId === null ? null : route(record.routeId, today, from)
  const found = routeRecords(from).find((candidate) => candidate.id === record.routeId)
  return {
    n,
    label: actionLabel(record, from),
    text: describeAction(record, plan),
    notice: view !== null && 'notice' in view ? view.notice : null,
    sources: view !== null && 'notice' in view && found !== undefined ? sourceIndexOf(found) : [],
  }
}
