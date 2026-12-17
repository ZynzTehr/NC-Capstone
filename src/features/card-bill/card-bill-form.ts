// src/features/card-bill/card-bill-form.ts
// Drafts and pure validation/command builders for Ask about my card bill. No React import.
import {
  apply,
  dayOf,
  hardshipQuestionIds,
  normalizedTerms,
  type Amount,
  type AssignedPocket,
  type Command,
  type ConfirmedHardship,
  type CostId,
  type CostKind,
  type DatedCost,
  type DateValue,
  type HardshipStatus,
  type HardshipTermsInput,
  type LocalDate,
  type PermittedMethod,
  type PlanWindow,
  type Rejection,
  type ReportedExtra,
  type Session,
} from '../../domain'
import { amountOfDraft, draftOfAmount, type DayDraft, type MoneyDraft } from '../../design/primitives/field-values'
import { costInputOf, newCostDraft, type CostDraft } from '../../design/primitives/forms/cost-draft'
import {
  MESSAGE_GENERIC,
  MESSAGE_RANGE,
  parseMessage,
  type FieldError,
} from '../../design/primitives/forms/field-errors'
import { billLabels, type BillKindOption } from './card-bill-words'

export type BillDraft = {
  id: CostId | null // null for one not kept yet
  kind: CostKind | null // null means not chosen
  issuer: 'original' | 'other' | 'unknown' | null
  amount: MoneyDraft
  due: DayDraft // none, day, other or unknown
  permitted: PermittedMethod | null
  assigned: AssignedPocket
}

export type ExtraDraft = { key: string; amount: MoneyDraft; on: DayDraft }

export type TermsDraft = {
  proposed: MoneyDraft
  status: HardshipStatus
  unknownTerms: string[] // ids, in hardshipQuestionIds order
  confirmedPayment: MoneyDraft
  confirmedFrom: DayDraft
  confirmedThrough: DayDraft
  confirmedOn: DayDraft
  extras: ExtraDraft[]
}

export type CardBillDraft = { bill: BillDraft; terms: TermsDraft }

export type BillResult =
  | { ok: true; session: Session; commands: Command[]; costId: CostId }
  | { ok: false; errors: FieldError[] }

export type TermsResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }

const BLANK: MoneyDraft = { text: '', choice: 'typed' }
const VALID_QUESTIONS: ReadonlySet<string> = new Set(hardshipQuestionIds)

function dayDraftOfDate(plan: PlanWindow | null, date: LocalDate): DayDraft {
  return plan !== null && dayOf(plan, date) !== null ? { kind: 'day', date } : { kind: 'other', date }
}

function dayDraftOfValue(plan: PlanWindow | null, value: DateValue): DayDraft {
  return value.kind === 'unknown' ? { kind: 'unknown' } : dayDraftOfDate(plan, value.date)
}

function isBillKind(kind: CostKind): kind is BillKindOption {
  return kind in billLabels
}

export function toCardBillDraft(session: Session, bill: DatedCost | null): CardBillDraft {
  const { plan } = session
  const billDraft: BillDraft =
    bill === null
      ? {
          id: null,
          kind: null,
          issuer: null,
          amount: { ...BLANK },
          due: plan === null ? { kind: 'other', date: '' } : { kind: 'none' },
          permitted: null,
          assigned: 'unassigned',
        }
      : {
          id: bill.id,
          kind: bill.kind,
          issuer: bill.issuer === 'notApplicable' ? null : bill.issuer,
          amount: draftOfAmount(bill.amount),
          due:
            bill.schedule.kind === 'once'
              ? bill.schedule.on.kind === 'known'
                ? dayDraftOfDate(plan, bill.schedule.on.date)
                : { kind: 'unknown' }
              : { kind: 'unknown' },
          permitted: bill.permitted,
          assigned: bill.assigned,
        }

  const req = session.hardshipRequest
  const terms: TermsDraft =
    req === null
      ? {
          proposed: { ...BLANK },
          status: 'drafted',
          unknownTerms: [...hardshipQuestionIds],
          confirmedPayment: { ...BLANK },
          confirmedFrom: { kind: 'none' },
          confirmedThrough: { kind: 'unknown' },
          confirmedOn: { kind: 'unknown' },
          extras: [],
        }
      : {
          proposed: draftOfAmount(req.proposed),
          status: req.status,
          unknownTerms: [...req.unknownTerms],
          confirmedPayment:
            req.confirmed === null ? { ...BLANK } : draftOfAmount({ kind: 'known', cents: req.confirmed.payment }),
          confirmedFrom: req.confirmed === null ? { kind: 'none' } : dayDraftOfDate(plan, req.confirmed.from),
          confirmedThrough: req.confirmed === null ? { kind: 'unknown' } : dayDraftOfValue(plan, req.confirmed.through),
          confirmedOn: req.confirmed === null ? { kind: 'unknown' } : dayDraftOfValue(plan, req.confirmed.confirmedOn),
          extras: req.reportedExtras.map((extra, index) => ({
            key: `x${index + 1}`,
            amount: draftOfAmount(extra.amount),
            on: dayDraftOfValue(plan, extra.on),
          })),
        }

  return { bill: billDraft, terms }
}

export function nextExtraKey(extras: ExtraDraft[]): string {
  let highest = 0
  for (const extra of extras) {
    const match = /^x(\d+)$/.exec(extra.key)
    if (match?.[1] !== undefined) highest = Math.max(highest, Number(match[1]))
  }
  return `x${highest + 1}`
}

function billRejectionError(rejection: Rejection): FieldError {
  switch (rejection.kind) {
    case 'dateBeforePlanStart':
      return { field: 'c:bill:on', message: 'This date is before Day 1. Choose Day 1 or later.' }
    case 'dateInvalid':
      return { field: 'c:bill:on', message: 'Enter a real date.' }
    case 'amountInvalid':
      return { field: 'c:bill:amount', message: MESSAGE_RANGE }
    case 'assignmentNotPermitted':
      return { field: 'c:bill:assigned', message: 'This bill cannot be paid from that pocket. Choose again.' }
    default:
      return { field: 'c:bill:kind', message: MESSAGE_GENERIC }
  }
}

export function submitBill(draft: BillDraft, session: Session): BillResult {
  const errors: FieldError[] = []
  if (draft.kind === null) {
    errors.push({ field: 'c:bill:kind', message: 'Choose what kind of bill this is.' })
  }
  if (draft.kind === 'currentCardMinimum' && draft.issuer === null) {
    errors.push({ field: 'c:bill:issuer', message: 'Choose who the bill is from.' })
  }

  let dueError: string | null = null
  if (session.plan !== null) {
    if (draft.due.kind === 'none') dueError = 'Choose the day, or choose Date not known.'
    else if (draft.due.kind === 'other' && draft.due.date === '') dueError = 'Enter the date.'
  }

  const knownDue =
    dueError === null && (draft.due.kind === 'day' || (draft.due.kind === 'other' && draft.due.date !== ''))
  const kind = draft.kind ?? 'currentCardMinimum'
  const label = isBillKind(kind) ? billLabels[kind] : billLabels.currentCardMinimum
  const costDraft: CostDraft = {
    ...newCostDraft('bill'),
    id: draft.id,
    label,
    amount: draft.amount,
    when: knownDue ? 'once' : 'noDate',
    on: knownDue ? draft.due : { kind: 'none' },
    permitted: draft.permitted,
    assigned: draft.assigned,
    kind,
    issuer: kind === 'currentCardMinimum' ? draft.issuer : null,
  }
  const built = costInputOf(costDraft)
  if (!built.ok) errors.push(...built.errors)
  if (dueError !== null) errors.push({ field: 'c:bill:on', message: dueError })
  if (errors.length > 0 || !built.ok) return { ok: false, errors }

  const costId: CostId = draft.id ?? `c${session.nextId}`
  const commands: Command[] = [
    draft.id === null ? { type: 'addCost', cost: built.input } : { type: 'editCost', id: draft.id, cost: built.input },
  ]
  if (draft.kind === 'currentCardMinimum' && draft.issuer === 'original' && session.hardshipRequest === null) {
    commands.push({
      type: 'addHardshipRequest',
      costId,
      terms: {
        proposed: { kind: 'notEntered' },
        unknownTerms: [...hardshipQuestionIds],
        reportedExtras: [],
        confirmed: null,
      },
    })
  }

  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) return { ok: false, errors: [billRejectionError(result.rejection)] }
    current = result.session
  }
  return { ok: true, session: current, commands, costId }
}

function sameAmount(a: Amount, b: Amount): boolean {
  if (a.kind === 'known') return b.kind === 'known' && a.cents === b.cents
  return a.kind === b.kind
}

function sameDateValue(a: DateValue, b: DateValue): boolean {
  if (a.kind === 'known') return b.kind === 'known' && a.date === b.date
  return b.kind === 'unknown'
}

function sameConfirmed(a: ConfirmedHardship | null, b: ConfirmedHardship | null): boolean {
  if (a === null || b === null) return a === b
  return (
    a.from === b.from &&
    a.payment === b.payment &&
    sameDateValue(a.through, b.through) &&
    sameDateValue(a.confirmedOn, b.confirmedOn)
  )
}

function sameExtras(a: readonly ReportedExtra[], b: readonly ReportedExtra[]): boolean {
  return (
    a.length === b.length &&
    a.every((entry, index) => {
      const other = b[index]
      return other !== undefined && sameAmount(entry.amount, other.amount) && sameDateValue(entry.on, other.on)
    })
  )
}

function sameTerms(a: HardshipTermsInput, b: HardshipTermsInput): boolean {
  return (
    sameAmount(a.proposed, b.proposed) &&
    a.unknownTerms.length === b.unknownTerms.length &&
    a.unknownTerms.every((id, index) => id === b.unknownTerms[index]) &&
    sameExtras(a.reportedExtras, b.reportedExtras) &&
    sameConfirmed(a.confirmed, b.confirmed)
  )
}

function copyConfirmed(confirmed: ConfirmedHardship | null): ConfirmedHardship | null {
  if (confirmed === null) return null
  return {
    confirmedOn:
      confirmed.confirmedOn.kind === 'known'
        ? { kind: 'known', date: confirmed.confirmedOn.date }
        : { kind: 'unknown' },
    from: confirmed.from,
    through: confirmed.through.kind === 'known' ? { kind: 'known', date: confirmed.through.date } : { kind: 'unknown' },
    payment: confirmed.payment,
  }
}

function dateValueOf(draft: DayDraft): DateValue {
  if (draft.kind === 'day') return { kind: 'known', date: draft.date }
  if (draft.kind === 'other' && draft.date !== '') return { kind: 'known', date: draft.date }
  return { kind: 'unknown' }
}

function termsRejectionError(rejection: Rejection, extras: readonly ExtraDraft[]): FieldError {
  switch (rejection.kind) {
    case 'amountInvalid':
      return {
        field: rejection.field === 'payment' ? 'confirmed:payment' : 'proposed',
        message: MESSAGE_RANGE,
      }
    case 'dateInvalid': {
      const field =
        rejection.field === 'from'
          ? 'confirmed:from'
          : rejection.field === 'through'
            ? 'confirmed:through'
            : 'confirmed:on'
      return { field, message: 'Enter a real date.' }
    }
    case 'rangeReversed':
      return { field: 'confirmed:through', message: 'The last day is before the first day.' }
    case 'extraInvalid': {
      const key = extras[rejection.index]?.key ?? `x${rejection.index + 1}`
      return rejection.field === 'amount'
        ? { field: `extra:${key}:amount`, message: MESSAGE_RANGE }
        : { field: `extra:${key}:on`, message: 'Enter a real date.' }
    }
    case 'confirmationMissing':
      return { field: 'confirmed:payment', message: 'Enter the confirmed payment and the day it starts.' }
    default:
      return { field: 'status', message: MESSAGE_GENERIC }
  }
}

export function submitTerms(draft: TermsDraft, session: Session): TermsResult {
  const existing = session.hardshipRequest
  if (existing === null) return { ok: false, errors: [{ field: 'status', message: MESSAGE_GENERIC }] }

  const hasPlan = session.plan !== null
  const errors: FieldError[] = []

  const proposedParsed = amountOfDraft(draft.proposed)
  if (!proposedParsed.ok) {
    errors.push({ field: 'proposed', message: parseMessage(proposedParsed.error) })
  }

  let confirmed: ConfirmedHardship | null = copyConfirmed(existing.confirmed)
  if (draft.status === 'confirmedEffective') {
    const paymentParsed = amountOfDraft(draft.confirmedPayment)
    let paymentCents: number | null = null
    if (!paymentParsed.ok) {
      errors.push({ field: 'confirmed:payment', message: parseMessage(paymentParsed.error) })
    } else if (paymentParsed.amount.kind !== 'known') {
      errors.push({ field: 'confirmed:payment', message: 'Enter the confirmed payment.' })
    } else {
      paymentCents = paymentParsed.amount.cents
    }

    let fromDate: LocalDate | null = null
    if (draft.confirmedFrom.kind === 'none') {
      errors.push({ field: 'confirmed:from', message: 'Choose the day the confirmed payment starts.' })
    } else if (draft.confirmedFrom.kind === 'other' && draft.confirmedFrom.date === '') {
      errors.push({ field: 'confirmed:from', message: 'Enter the date.' })
    } else if (draft.confirmedFrom.kind === 'day' || draft.confirmedFrom.kind === 'other') {
      fromDate = draft.confirmedFrom.date
    } else {
      errors.push({ field: 'confirmed:from', message: 'Choose the day the confirmed payment starts.' })
    }

    if (draft.confirmedThrough.kind === 'none') {
      errors.push({ field: 'confirmed:through', message: 'Choose the last day, or choose End date not known.' })
    } else if (hasPlan && draft.confirmedThrough.kind === 'other' && draft.confirmedThrough.date === '') {
      errors.push({ field: 'confirmed:through', message: 'Enter the date.' })
    }

    if (hasPlan && draft.confirmedOn.kind === 'other' && draft.confirmedOn.date === '') {
      errors.push({ field: 'confirmed:on', message: 'Enter the date.' })
    }

    if (paymentCents !== null && fromDate !== null) {
      confirmed = {
        confirmedOn: dateValueOf(draft.confirmedOn),
        from: fromDate,
        through: dateValueOf(draft.confirmedThrough),
        payment: paymentCents,
      }
    }
  }

  const reportedExtras: ReportedExtra[] = []
  for (const extra of draft.extras) {
    const parsed = amountOfDraft(extra.amount)
    if (!parsed.ok) {
      errors.push({ field: `extra:${extra.key}:amount`, message: parseMessage(parsed.error) })
    } else if (parsed.amount.kind === 'notEntered') {
      errors.push({ field: `extra:${extra.key}:amount`, message: "Enter the amount, or choose I don't know." })
    }

    if (extra.on.kind === 'none' && hasPlan) {
      errors.push({ field: `extra:${extra.key}:on`, message: 'Choose the day, or choose Date not known.' })
    } else if (hasPlan && extra.on.kind === 'other' && extra.on.date === '') {
      errors.push({ field: `extra:${extra.key}:on`, message: 'Enter the date.' })
    }

    if (parsed.ok && parsed.amount.kind !== 'notEntered') {
      reportedExtras.push({ amount: parsed.amount, on: dateValueOf(extra.on) })
    }
  }

  if (errors.length > 0 || !proposedParsed.ok) return { ok: false, errors }

  const knownSet = new Set(draft.unknownTerms)
  const orderedKnown = hardshipQuestionIds.filter((id) => knownSet.has(id))
  const invalidIds = draft.unknownTerms.filter((id) => !VALID_QUESTIONS.has(id))
  const unknownTerms = [...orderedKnown, ...invalidIds]

  const terms: HardshipTermsInput = {
    proposed: proposedParsed.amount,
    unknownTerms,
    reportedExtras,
    confirmed,
  }
  const storedTerms: HardshipTermsInput = {
    proposed: existing.proposed,
    unknownTerms: existing.unknownTerms,
    reportedExtras: existing.reportedExtras,
    confirmed: existing.confirmed,
  }
  const termsChanged = invalidIds.length > 0 || !sameTerms(normalizedTerms(terms), normalizedTerms(storedTerms))
  const statusChanged = draft.status !== existing.status

  const commands: Command[] = []
  if (statusChanged && draft.status === 'confirmedEffective') {
    if (termsChanged) commands.push({ type: 'editHardshipRequest', terms })
    commands.push({ type: 'setHardshipStatus', status: draft.status })
  } else if (statusChanged) {
    commands.push({ type: 'setHardshipStatus', status: draft.status })
    if (termsChanged) commands.push({ type: 'editHardshipRequest', terms })
  } else if (termsChanged) {
    commands.push({ type: 'editHardshipRequest', terms })
  }

  if (commands.length === 0) return { ok: true, session, commands: [] }

  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) return { ok: false, errors: [termsRejectionError(result.rejection, draft.extras)] }
    current = result.session
  }
  return { ok: true, session: current, commands }
}
