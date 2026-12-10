// src/packages/sheets/timing-request-sheet.ts
// The sheet of one timing request. It prints full dates only: no day number, no plan line and no section `plan`,
// so printing it fixes no plan date. It reads no clock and changes no input.
import { timingRequestWords, type ReadyTimingTemplate, type RequestRoleId, type TimingWording } from '../content/index'
import {
  describeInstallmentDates,
  describePaidInstallmentDates,
  findTimingRequest,
  formatAmount,
  formatDate,
  installmentsInEffect,
  timingStatusWords,
  type CostId,
  type Installment,
  type LocalDate,
  type Session,
} from '../domain'
import type { Block, FieldRow, SheetFooter, SheetModel, SheetSection } from './types'
import { requestBranches } from './week-sheet'

const fullDate = (date: LocalDate): string => `${formatDate(date)}, ${date.slice(0, 4)}`
const money = (cents: number): string => formatAmount({ kind: 'known', cents })

/** The suggested words for the terms. Two installments fill `split`, one fills `move` and none gives ''. A day is the
 *  full date, never a day number, because the words go to a person who does not know the plan's days. */
export function defaultRequestWording(
  original: Installment,
  proposed: readonly Installment[],
  wording: TimingWording,
): string {
  const first = proposed[0]
  const last = proposed.at(-1)
  if (first === undefined || last === undefined) return ''
  const template = proposed.length === 2 ? wording.split : wording.move
  const values: Record<string, string> = {
    total: money(original.cents),
    original: fullDate(original.on),
    first: money(first.cents),
    rest: money(last.cents),
    later: fullDate(last.on),
  }
  return template.replaceAll(/\{([a-z]+)\}/g, (whole, name: string) =>
    Object.hasOwn(values, name) ? (values[name] ?? whole) : whole,
  )
}

const text = (value: string): FieldRow['cell'] => ({ kind: 'text', text: value })
const row = (label: string, cell: FieldRow['cell']): FieldRow => ({ label, hint: null, cell })
const paragraph = (value: string): Block => ({ kind: 'paragraph', text: value })
const section = (id: string, heading: string, blocks: Block[]): SheetSection => ({
  id,
  heading,
  boxed: false,
  copyByHand: false,
  blocks,
})

/** Null when the session has no request for the cost, no cost has that id, or there is no plan. */
export function timingRequestSheet(
  session: Session,
  costId: CostId,
  inputs: { role: RequestRoleId | null; wording: string | null },
  template: ReadyTimingTemplate,
  footer: SheetFooter,
): SheetModel | null {
  const request = findTimingRequest(session, costId)
  const cost = session.costs.find((candidate) => candidate.id === costId)
  if (request === undefined || cost === undefined || session.plan === null) return null
  const role = template.roles.find((candidate) => candidate.id === inputs.role)
  const words = inputs.wording ?? defaultRequestWording(request.original, request.proposed, template.wording)
  const lines = words
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
  const branches = requestBranches(session, costId, request.proposed)

  const payment: Block[] = []
  if (template.warning !== null) payment.push(paragraph(template.warning))
  payment.push({
    kind: 'fields',
    heading: null,
    rows: [
      row(timingRequestWords.sheetWho, role === undefined ? { kind: 'blank' } : text(role.label)),
      row(timingRequestWords.sheetOriginal, text(describeInstallmentDates([request.original]))),
      row(timingRequestWords.sheetAsking, text(describeInstallmentDates(request.proposed))),
      row(timingRequestWords.sheetStatus, { kind: 'tag', word: timingStatusWords[request.status] }),
      row(
        timingRequestWords.sheetInEffect,
        text(
          describePaidInstallmentDates(
            installmentsInEffect(request).map((item) => ({ ...item, paid: cost.paid.includes(item.on) })),
          ),
        ),
      ),
    ],
  })
  payment.push(paragraph(timingRequestWords.sheetTotal))

  const wording: Block[] =
    lines.length === 0
      ? [{ kind: 'writeIn', label: timingRequestWords.sheetWordsWriteIn, lines: 4 }]
      : lines.map(paragraph)

  const changes: Block[] = [
    {
      kind: 'fields',
      heading: null,
      rows:
        branches === null
          ? []
          : [
              row(timingRequestWords.ifNothing, text(branches.originalDates)),
              row(timingRequestWords.ifAgreed, text(branches.proposedDates)),
            ],
    },
  ]
  if (branches !== null && branches.zeroLine !== null) changes.push(paragraph(branches.zeroLine))
  if (branches !== null && branches.payNote !== null) changes.push(paragraph(branches.payNote.paper))

  const answer: Block[] = [
    { kind: 'checklist', items: [...timingRequestWords.sheetAnswers] },
    { kind: 'writeIn', label: timingRequestWords.sheetWriteIn, lines: 2 },
    paragraph(timingRequestWords.sheetClosing),
  ]

  return {
    kind: 'timingRequest',
    title: timingRequestWords.sheetTitle,
    fictional: session.fictional !== null,
    footer,
    pages: null,
    sections: [
      section('payment', timingRequestWords.paymentHeading, payment),
      section('wording', timingRequestWords.sheetWordingHeading, wording),
      section('changes', timingRequestWords.changesHeading, changes),
      section('answer', timingRequestWords.sheetAnswerHeading, answer),
    ],
  }
}
