// src/packages/sheets/hardship-request.ts
// The card bill request sheet and the hardship summary blocks for the week sheet. Pure: reads no clock, changes nothing.
import {
  debtOwedNote,
  hardshipTemplate,
  notReliefHeading,
  notReliefLines,
  register,
  sourcesHeading,
  unknownTermsLine,
  zeroBufferLine,
  type Register,
} from '../content/index'
import {
  addDays,
  dayLabel,
  endsAtZero,
  forecast,
  formatAmount,
  formatDate,
  hardshipInputs,
  hardshipQuestionIds,
  hardshipStatusWords,
  hardshipTopicWords,
  hasWorkedBranch,
  livePay,
  PAY_DID_NOT_COME,
  PAY_DID_NOT_COME_SCREEN,
  toForecastInput,
  type Amount,
  type DatedCost,
  type ForecastInput,
  type HardshipRequest,
  type LocalDate,
  type MoneyText,
  type PlanWindow,
  type Session,
} from '../domain'
import type { Block, Cell, FieldRow, SheetModel, SheetSection } from './types'
import { figuresOf } from './week-sheet'

export const requestSheetTitle = 'My card bill request'
export const branchHeadings = {
  original: 'With the original minimum',
  proposed: 'If the issuer confirms my proposed payment',
  confirmed: 'With the confirmed payment',
} as const
export const originalStays = 'The original minimum stays in my plan.'
export const noPlanYet = 'Enter my balances to see what this does to my plan.'
export const allAnswered = 'Every question has an answer.'
export const notInEffect = ' (not in effect)'
export const amountNotEntered = 'Not entered yet'

export type HardshipWording = { text: string; reasonId: string | null }
export type BranchRow = {
  heading: string
  endLabel: string
  end: MoneyText
  firstShort: string
  zeroBuffer: boolean
}

const text = (value: string): Cell => ({ kind: 'text', text: value })
const paragraph = (value: string): Block => ({ kind: 'paragraph', text: value })
const row = (label: string, cell: Cell): FieldRow => ({ label, hint: null, cell })
const withYear = (date: LocalDate): string => `${formatDate(date)}, ${date.slice(0, 4)}`

function amountText(amount: Amount): string {
  return amount.kind === 'notEntered' ? amountNotEntered : formatAmount(amount)
}

function dateText(plan: PlanWindow | null, date: LocalDate): string {
  return plan !== null ? dayLabel(plan, date) : withYear(date)
}

function dueText(cost: DatedCost, plan: PlanWindow | null): string {
  const { schedule } = cost
  if (schedule.kind === 'once') return schedule.on.kind === 'known' ? dateText(plan, schedule.on.date) : 'No date yet'
  if (schedule.kind === 'daily') {
    const end = schedule.last.kind === 'planEnd' ? 'plan end' : dateText(plan, schedule.last.date)
    return `Every day from ${dateText(plan, schedule.first)} through ${end}`
  }
  if (schedule.kind === 'weekly') {
    const end = schedule.last === undefined ? '' : ` through ${dateText(plan, schedule.last)}`
    return `Every week from ${dateText(plan, schedule.first)}${end}`
  }
  const end = schedule.last === undefined ? '' : ` through ${dateText(plan, schedule.last)}`
  return `Every month from ${dateText(plan, schedule.first)}${end}`
}

function billRows(req: HardshipRequest, cost: DatedCost, plan: PlanWindow | null): FieldRow[] {
  return [
    row('Status', { kind: 'tag', word: hardshipStatusWords[req.status] }),
    row('Bill', text(cost.label)),
    row('Minimum due', text(amountText(cost.amount))),
    row('Due on', text(dueText(cost, plan))),
  ]
}

function termRows(req: HardshipRequest, plan: PlanWindow | null): FieldRow[] {
  const suffix = req.status === 'confirmedEffective' ? '' : notInEffect
  const confirmed = req.confirmed
  const rows: FieldRow[] = [
    row('Proposed payment', text(amountText(req.proposed))),
    row(
      'Confirmed payment',
      text(confirmed === null ? 'None yet' : `${formatAmount({ kind: 'known', cents: confirmed.payment })}${suffix}`),
    ),
    row('Confirmed from', text(confirmed === null ? 'None yet' : `${dateText(plan, confirmed.from)}${suffix}`)),
    row(
      'Confirmed through',
      text(
        confirmed === null
          ? 'None yet'
          : `${confirmed.through.kind === 'known' ? dateText(plan, confirmed.through.date) : "I don't know"}${suffix}`,
      ),
    ),
    row(
      'Confirmed on',
      text(
        confirmed === null
          ? 'None yet'
          : `${confirmed.confirmedOn.kind === 'known' ? dateText(plan, confirmed.confirmedOn.date) : "I don't know"}${suffix}`,
      ),
    ),
  ]
  if (req.reportedExtras.length === 0) {
    rows.push(row('Fee or catch-up amount', text('None reported')))
  } else {
    for (const extra of req.reportedExtras) {
      const when = extra.on.kind === 'known' ? dateText(plan, extra.on.date) : "I don't know"
      rows.push(row('Fee or catch-up amount', text(`${amountText(extra.amount)}; ${when}`)))
    }
  }
  return rows
}

/** Counted expected pay disclosure when counted pay enters the plan window, or null. */
export function hardshipPayNote(session: Session): { screen: string; paper: string } | null {
  const input = toForecastInput(session)
  if (input === null) return null
  const planEnd = addDays(input.window.start, input.window.lengthDays - 1)
  let first: LocalDate | null = null
  for (const entry of livePay(input)) {
    if (entry.on <= planEnd && (first === null || entry.on < first)) first = entry.on
  }
  if (first === null) return null
  return {
    screen: `These figures count the pay I expect, from ${formatDate(first)}. ${PAY_DID_NOT_COME_SCREEN}`,
    paper: `These figures count the pay I expect, from ${withYear(first)}. ${PAY_DID_NOT_COME}`,
  }
}

/** Worked branches for a session's card bill request, or [] when there is no request, plan, snapshot or cost. */
export function hardshipBranchRows(session: Session): BranchRow[] {
  const req = session.hardshipRequest
  const inputs = hardshipInputs(session)
  if (req === null || inputs === null) return []
  const buildRow = (heading: string, input: ForecastInput, allowZero = true): BranchRow | null => {
    const result = forecast(input)
    const figures = figuresOf(session, result)
    if (figures === null) return null
    return {
      heading,
      endLabel: figures.endLabel,
      end: figures.end,
      firstShort: figures.firstShort,
      zeroBuffer: allowZero && endsAtZero(result),
    }
  }
  const list: BranchRow[] = []
  if (req.status === 'confirmedEffective') {
    const confirmed = buildRow(branchHeadings.confirmed, inputs.now)
    if (confirmed !== null) list.push(confirmed)
    return list
  }
  const original = buildRow(branchHeadings.original, inputs.original, false)
  if (original !== null) list.push(original)
  if (hasWorkedBranch(req.status) && inputs.proposed !== null) {
    const proposed = buildRow(branchHeadings.proposed, inputs.proposed)
    if (proposed !== null) list.push(proposed)
  }
  return list
}

function branchBlocksOf(session: Session, branches: readonly BranchRow[], includePayNote: boolean): Block[] {
  const req = session.hardshipRequest
  if (req === null) return []
  if (branches.length === 0) return [paragraph(noPlanYet)]
  const blocks: Block[] = []
  for (const branch of branches) {
    blocks.push({
      kind: 'fields',
      heading: branch.heading,
      rows: [row(branch.endLabel, { kind: 'money', ...branch.end }), row('First short day', text(branch.firstShort))],
    })
    if (branch.zeroBuffer) blocks.push(paragraph(zeroBufferLine))
  }
  if (req.status === 'refused' || req.status === 'noAnswer') blocks.push(paragraph(originalStays))
  if (includePayNote) {
    const pay = hardshipPayNote(session)
    if (pay !== null) blocks.push(paragraph(pay.paper))
  }
  return blocks
}

/** Summary blocks for the week sheet's Requests section. Empty when there is no request or its cost is missing. */
export function hardshipSummaryBlocks(session: Session): Block[] {
  const req = session.hardshipRequest
  if (req === null) return []
  const cost = session.costs.find((candidate) => candidate.id === req.costId)
  if (cost === undefined) return []
  const branches = hardshipBranchRows(session)
  const topics = hardshipQuestionIds.filter((id) => req.unknownTerms.includes(id)).map((id) => hardshipTopicWords[id])
  return [
    {
      kind: 'fields',
      heading: 'Card bill request',
      rows: [...billRows(req, cost, session.plan), ...termRows(req, session.plan)],
    },
    ...notReliefLines.map(paragraph),
    paragraph(debtOwedNote),
    paragraph(unknownTermsLine),
    ...branchBlocksOf(session, branches, false),
    paragraph(topics.length === 0 ? allAnswered : `Questions still unanswered: ${topics.join('; ')}`),
  ]
}

/** The printable card bill request sheet, or null when the template is missing/withdrawn or the session has no request. */
export function hardshipRequestSheet(
  session: Session,
  wording: HardshipWording | null,
  input: { siteUrl: string; printDate: string },
  from: Register = register,
): SheetModel | null {
  const view = hardshipTemplate(input.printDate, from)
  if (view === null || !('reasons' in view)) return null
  const req = session.hardshipRequest
  if (req === null) return null
  const cost = session.costs.find((candidate) => candidate.id === req.costId)
  if (cost === undefined) return null

  const rawWording = wording !== null ? wording.text : view.defaultWording
  const wordingLines = rawWording
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  const reason =
    wording !== null && wording.reasonId !== null
      ? view.reasons.find((candidate) => candidate.id === wording.reasonId)
      : undefined

  const requestBlocks: Block[] = [
    paragraph(view.head.checkedLine),
    ...(view.warning === null ? [] : [paragraph(view.warning)]),
    { kind: 'fields', heading: null, rows: billRows(req, cost, session.plan) },
    ...wordingLines.map(paragraph),
    ...(reason === undefined ? [] : [paragraph(`Reason I may give: ${reason.text}`)]),
  ]

  const termsBlocks: Block[] = [
    ...notReliefLines.map(paragraph),
    { kind: 'fields', heading: null, rows: termRows(req, session.plan) },
    paragraph(debtOwedNote),
    paragraph(unknownTermsLine),
  ]

  const branches = hardshipBranchRows(session)
  const sections: SheetSection[] = [
    { id: 'request', heading: 'Request', boxed: false, copyByHand: false, blocks: requestBlocks },
    { id: 'terms', heading: notReliefHeading, boxed: false, copyByHand: false, blocks: termsBlocks },
  ]
  if (branches.length > 0) {
    sections.push({
      id: 'branches',
      heading: 'What this does to my plan',
      boxed: false,
      copyByHand: false,
      blocks: branchBlocksOf(session, branches, true),
    })
  }

  const unanswered = hardshipQuestionIds.filter((id) => req.unknownTerms.includes(id))
  const questionText = (id: (typeof hardshipQuestionIds)[number]): string =>
    view.questions.find((q) => q.id === id)?.text ?? hardshipTopicWords[id]
  const questionBlocks: Block[] =
    unanswered.length === 0
      ? [paragraph(allAnswered)]
      : [
          {
            kind: 'table',
            caption: 'Questions still unanswered',
            columns: ['Question', 'What the issuer said'],
            rows: unanswered.map((id) => [text(questionText(id)), { kind: 'blank' }]),
          },
        ]
  sections.push(
    {
      id: 'questions',
      heading: 'Questions to ask the issuer',
      boxed: false,
      copyByHand: false,
      blocks: questionBlocks,
    },
    {
      id: 'sources',
      heading: sourcesHeading,
      boxed: false,
      copyByHand: false,
      blocks: [
        { kind: 'source', label: view.cardLink.label, url: view.cardLink.url },
        paragraph('You contact the issuer through its official channels. This site does not send or negotiate.'),
      ],
    },
    {
      id: 'notes',
      heading: 'My notes',
      boxed: false,
      copyByHand: false,
      blocks: [
        { kind: 'writeIn', label: 'The day I asked, and how:', lines: 1 },
        { kind: 'writeIn', label: 'What the issuer said:', lines: 3 },
      ],
    },
  )

  return {
    kind: 'hardshipRequest',
    title: requestSheetTitle,
    fictional: session.fictional !== null,
    pages: null,
    footer: {
      siteUrl: input.siteUrl,
      printDate: input.printDate,
      versions: [{ id: view.head.id, version: view.head.version }],
    },
    sections,
  }
}
