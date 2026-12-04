// src/packages/sheets/action-summaries.ts
// The action summaries section of the week sheet, and the words that name a record's place. No clock and no side effect.
import { agencyLine, register, route, type Register, type RouteRecord } from '../content/index'
import {
  cardAccessWords,
  describeFact,
  responseKindWords,
  triWords,
  type ActionRecord,
  type PlanWindow,
  type ReturnAction,
} from '../domain'
import type { Block, ContentVersion, FieldRow, SheetSection } from './types'

export const actionSummariesHeading = 'Action summaries'
export const actionSummariesIntro = 'Self-reported. Nothing here shows that an agency received or accepted anything.'
export const actionSummariesClosing = 'Money that becomes usable counts only after I count my balances again.'
export const nextStepHeadingPrefix = 'Next official step: '
export const cardReturnLabel = 'Card balance return'
export const unlistedPlaceLabel = 'A place no longer listed'

type Placed = Pick<ReturnAction, 'subject' | 'routeId' | 'channel'>

/** The record of a route id. A record of another kind never matches. */
function routeRecord(routeId: string | null, from: Register): RouteRecord | undefined {
  const found = from.find((record) => record.kind === 'route' && record.id === routeId)
  return found !== undefined && found.kind === 'route' ? found : undefined
}

/** The label of a record's place and channel, as the return block and the section both print it. */
export function actionLabel(action: Placed, from: Register = register): string {
  if (action.subject === 'cardBalanceReturn') return cardReturnLabel
  const record = routeRecord(action.routeId, from)
  if (record === undefined) return unlistedPlaceLabel
  const channel = action.channel === null ? undefined : record.channels.find((entry) => entry.id === action.channel)
  return channel === undefined ? record.place : `${record.place}, ${channel.label}`
}

/** The route records the assistance entries name that the register holds, once each, in order of first appearance. */
function distinctRoutes(actions: readonly Pick<ReturnAction, 'subject' | 'routeId'>[], from: Register): RouteRecord[] {
  const found: RouteRecord[] = []
  for (const action of actions) {
    if (action.subject !== 'assistance') continue
    const record = routeRecord(action.routeId, from)
    if (record !== undefined && !found.includes(record)) found.push(record)
  }
  return found
}

/** `{ id, version }` of each route the assistance entries name, once each, in order of first appearance. */
export function routeVersions(
  actions: readonly Pick<ReturnAction, 'subject' | 'routeId'>[],
  from: Register = register,
): ContentVersion[] {
  return distinctRoutes(actions, from).map((record) => ({ id: record.id, version: record.version }))
}

const text = (value: string) => ({ kind: 'text', text: value }) as const
const row = (label: string, value: string): FieldRow => ({ label, hint: null, cell: text(value) })
const paragraph = (value: string): Block => ({ kind: 'paragraph', text: value })

function factRows(record: ActionRecord, plan: PlanWindow, withNote: boolean): FieldRow[] {
  const rows = [
    row('Started', describeFact(record.started, plan)),
    row('Reported submitted', describeFact(record.submitted, plan)),
    row('Evidence held', record.evidenceHeld ? 'Yes' : 'No'),
    row('Verification requested', describeFact(record.verificationRequested, plan)),
    row('Response', describeFact(record.response, plan)),
  ]
  if (record.responseKind !== undefined) rows.push(row('Response said', responseKindWords[record.responseKind]))
  rows.push(row('Issued', triWords[record.issued]), row('Usable', triWords[record.usable]))
  if (record.subject === 'cardBalanceReturn') {
    rows.push(row('Card access', cardAccessWords[record.access === 'notApplicable' ? 'unknown' : record.access]))
  }
  if (withNote && record.note !== null) rows.push(row('Note', record.note))
  return rows
}

/** The next official step of one route: its checked line, any warning or notice, its primary source and the agency line. */
function nextStep(record: RouteRecord, printDate: string, from: Register): Block[] {
  const view = route(record.id, printDate, from)
  if (view === null) return []
  const blocks: Block[] = [
    { kind: 'fields', heading: `${nextStepHeadingPrefix}${view.head.place}`, rows: [] },
    paragraph(view.head.checkedLine),
  ]
  // A stale route and a stale entry-only route carry a warning, and a withdrawn route a notice.
  if ('warning' in view && view.warning !== null) blocks.push(paragraph(view.warning))
  else if ('notice' in view) blocks.push(paragraph(view.notice))
  const primary = view.sourceIndex[0]
  if (primary !== undefined) blocks.push({ kind: 'source', label: primary.label, url: primary.url })
  blocks.push(paragraph(agencyLine))
  return blocks
}

/** The records in the order given, then the next official step of each place, then the closing line. */
export function actionSummariesSection(
  records: readonly ActionRecord[],
  plan: PlanWindow,
  noteIds: readonly string[],
  printDate: string,
  from: Register = register,
): SheetSection {
  const blocks: Block[] = [paragraph(actionSummariesIntro)]
  for (const record of records) {
    blocks.push({
      kind: 'fields',
      heading: actionLabel(record, from),
      rows: factRows(record, plan, noteIds.includes(record.id)),
    })
  }
  for (const place of distinctRoutes(records, from)) blocks.push(...nextStep(place, printDate, from))
  blocks.push(paragraph(actionSummariesClosing))
  return {
    id: 'actionSummaries',
    heading: actionSummariesHeading,
    boxed: false,
    copyByHand: false,
    blocks,
  }
}
