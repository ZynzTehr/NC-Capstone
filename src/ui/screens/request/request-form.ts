// src/ui/screens/request/request-form.ts
// The draft behind the Prepare my request screen and the pure functions that turn it into session commands.
// No React import. The role and the wording are typed words: they live in the request holder, never in a command,
// the session, the history state or a message.
import { timingRejectionWords, type RequestRoleId, type TimingWording } from '../../../packages/content/index'
import {
  apply,
  dayOf,
  findTimingRequest,
  isLocalDate,
  sameInstallments,
  timingOriginal,
  type Command,
  type CostId,
  type DatedCost,
  type Installment,
  type LocalDate,
  type Rejection,
  type Session,
  type TimingStatus,
} from '../../../packages/domain'
import { defaultRequestWording } from '../../../packages/sheets/index'
import { amountOfDraft, draftOfAmount, type DayDraft, type MoneyDraft } from '../../parts/field-values'
import type { Memory } from '../../shell/memory'
import type { RequestDraftSlot } from '../../shell/request-slot'
import { parseMessage, type FieldError } from '../enter/entry-form'

export type RequestShape = 'split' | 'moveAll'
export type TermsDraft = { shape: RequestShape | null; first: MoneyDraft; later: DayDraft }
export type RequestDraft = {
  costId: CostId
  role: RequestRoleId | null
  /** What I am asking for. */
  terms: TermsDraft
  /** `text` is read only when `edited`. */
  wording: { edited: boolean; text: string }
  answer: TimingStatus
  /** Read when `answer` is 'agreedInPart'. */
  agreed: TermsDraft
}
export type RequestState =
  | { kind: 'form'; cost: DatedCost; original: Installment }
  | { kind: 'refused'; cost: DatedCost; rejection: Rejection }
export type RequestSubmit = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }

export const MAX_WORDING_LENGTH = 600
export const MAX_WORDING_LINES = 12

const BLANK_MONEY: MoneyDraft = { text: '', choice: 'typed' }

/** The precondition of the screen: a cost id is held, the session has a plan, and the cost is a household payment. */
export function requestCanShow(memory: Memory): boolean {
  const { costId } = memory.subject
  if (costId === null || memory.session.plan === null) return false
  return memory.session.costs.some((cost) => cost.id === costId && cost.kind === 'voluntaryHousehold')
}

/** Null when the cost does not exist or is not a household payment. */
export function requestState(session: Session, costId: CostId): RequestState | null {
  const cost = session.costs.find((candidate) => candidate.id === costId)
  if (cost === undefined || cost.kind !== 'voluntaryHousehold') return null
  const saved = findTimingRequest(session, costId)
  if (saved !== undefined) return { kind: 'form', cost, original: saved.original }
  const found = timingOriginal(cost)
  return found.ok
    ? { kind: 'form', cost, original: found.original }
    : { kind: 'refused', cost, rejection: found.rejection }
}

export function emptyTerms(): TermsDraft {
  return { shape: null, first: { ...BLANK_MONEY }, later: { kind: 'none' } }
}

/** Sets the shape and clears the amount. The day is kept. */
export function setShape(terms: TermsDraft, shape: RequestShape): TermsDraft {
  return { ...terms, shape, first: { ...BLANK_MONEY } }
}

function laterDraft(session: Session, date: LocalDate): DayDraft {
  const { plan } = session
  return plan !== null && dayOf(plan, date) !== null ? { kind: 'day', date } : { kind: 'other', date }
}

function termsOfList(session: Session, list: readonly Installment[]): TermsDraft {
  const last = list.at(-1)
  const first = list[0]
  if (first === undefined || last === undefined) return emptyTerms()
  if (list.length === 2) {
    return {
      shape: 'split',
      first: draftOfAmount({ kind: 'known', cents: first.cents }),
      later: laterDraft(session, last.on),
    }
  }
  return { shape: 'moveAll', first: { ...BLANK_MONEY }, later: laterDraft(session, last.on) }
}

/** The draft the session gives: the stored request, or nothing. The role and the wording are never in the session. */
export function draftOfSession(session: Session, costId: CostId): RequestDraft {
  const saved = findTimingRequest(session, costId)
  if (saved === undefined) {
    return {
      costId,
      role: null,
      terms: emptyTerms(),
      wording: { edited: false, text: '' },
      answer: 'drafted',
      agreed: emptyTerms(),
    }
  }
  return {
    costId,
    role: null,
    terms: termsOfList(session, saved.proposed),
    wording: { edited: false, text: '' },
    answer: saved.status,
    agreed: saved.agreedInPart === null ? emptyTerms() : termsOfList(session, saved.agreedInPart),
  }
}

/** The draft to start the screen with. A held draft built for this same session is used as it is. A held draft built for
 *  another session keeps its role and wording, and the terms and the answer follow the session. */
export function startingDraft(session: Session, costId: CostId, held: RequestDraftSlot | null): RequestDraft {
  const base = draftOfSession(session, costId)
  if (held === null) return base
  if (held.session === session) return held.draft
  return { ...base, role: held.draft.role, wording: held.draft.wording }
}

function knownFirst(terms: TermsDraft): number | null {
  const parsed = amountOfDraft(terms.first)
  return parsed.ok && parsed.amount.kind === 'known' ? parsed.amount.cents : null
}

function laterDate(terms: TermsDraft): LocalDate | null {
  const { later } = terms
  return later.kind === 'day' || later.kind === 'other' ? later.date : null
}

/** Null when `termsErrors` finds something. */
export function installmentsOf(terms: TermsDraft, original: Installment): Installment[] | null {
  if (termsErrors(terms, original, 'proposed').length > 0) return null
  const on = laterDate(terms)
  if (on === null) return null
  if (terms.shape === 'moveAll') return [{ on, cents: original.cents }]
  const first = knownFirst(terms)
  if (first === null) return null
  return [
    { on: original.on, cents: first },
    { on, cents: original.cents - first },
  ]
}

/** In the order of the fields. The field ids are `req:shape`, `req:first` and `req:later`, and the same with
 *  `req:agreed:` for the agreed terms. No message holds what was typed. */
export function termsErrors(terms: TermsDraft, original: Installment, who: 'proposed' | 'agreed'): FieldError[] {
  const prefix = who === 'proposed' ? 'req:' : 'req:agreed:'
  const errors: FieldError[] = []
  if (terms.shape === null) {
    return [
      {
        field: `${prefix}shape`,
        message: who === 'proposed' ? 'Choose how I would pay.' : 'Choose what they agreed to.',
      },
    ]
  }
  if (terms.shape === 'split') {
    const field = `${prefix}first`
    const parsed = amountOfDraft(terms.first)
    if (!parsed.ok) {
      errors.push({ field, message: parseMessage(parsed.error) })
    } else if (parsed.amount.kind !== 'known') {
      errors.push({
        field,
        message:
          who === 'proposed'
            ? 'Enter the part I can pay on the original day.'
            : 'Enter the part they agreed to on the original day.',
      })
    } else if (parsed.amount.cents < 1 || parsed.amount.cents >= original.cents) {
      errors.push({ field, message: 'Enter an amount above $0 and below the original amount.' })
    }
  }
  const field = `${prefix}later`
  const { later } = terms
  if (later.kind === 'day') {
    if (later.date <= original.on) errors.push({ field, message: 'Choose a day after the original day.' })
  } else if (later.kind === 'other') {
    if (later.date === '') errors.push({ field, message: 'Enter the date.' })
    else if (!isLocalDate(later.date)) errors.push({ field, message: 'Enter a real date.' })
    else if (later.date <= original.on) errors.push({ field, message: 'Choose a day after the original day.' })
  } else {
    errors.push({ field, message: 'Choose the day.' })
  }
  return errors
}

/** True when the request is agreed in full and the answer still says so: the terms are then read-only text. */
export function termsLocked(draft: RequestDraft, session: Session): boolean {
  const saved = findTimingRequest(session, draft.costId)
  return saved !== undefined && saved.status === 'agreedInFull' && draft.answer === 'agreedInFull'
}

/** The words the box shows: the person's own text when edited, else the suggestion for the current terms. */
export function wordingOf(
  draft: RequestDraft,
  original: Installment,
  proposed: readonly Installment[] | null,
  suggested: TimingWording,
): string {
  if (draft.wording.edited) return draft.wording.text
  return proposed === null ? '' : defaultRequestWording(original, proposed, suggested)
}

/** The line for a rejection the screen can meet. */
export function rejectionMessage(rejection: Rejection): string {
  switch (rejection.kind) {
    case 'amountInvalid':
      return rejection.field === 'amount' ? timingRejectionWords.timingAmountZero : timingRejectionWords.saveFailed
    case 'dateInvalid':
      return 'Enter a real date.'
    case 'timingKindNotAllowed':
    case 'timingCostDaily':
    case 'timingCostMonthly':
    case 'timingAmountUnknown':
    case 'timingDateUnknown':
    case 'timingRequestExists':
    case 'unknownTimingRequest':
    case 'timingInstallmentShape':
    case 'timingLaterNotAfter':
    case 'timingTotalMismatch':
    case 'timingAgreedMissing':
    case 'timingRequestAgreed':
    case 'costHasRequest':
    case 'unknownCost':
      return timingRejectionWords[rejection.kind]
    default:
      return timingRejectionWords.saveFailed
  }
}

/** A rejection that reached the screen. The checks run first, so no control the person can reach produces these. */
export function requestRejectionError(rejection: Rejection, origin: 'terms' | 'agreed' | 'status'): FieldError {
  const message = rejectionMessage(rejection)
  if (origin === 'status') return { field: 'req:answer', message }
  const prefix = origin === 'terms' ? 'req:' : 'req:agreed:'
  switch (rejection.kind) {
    case 'timingInstallmentShape':
      return { field: `${prefix}shape`, message }
    case 'timingLaterNotAfter':
    case 'timingTotalMismatch':
    case 'dateInvalid':
      return { field: `${prefix}later`, message }
    case 'amountInvalid':
      return { field: `${prefix}first`, message }
    default:
      return { field: 'req:answer', message }
  }
}

/** Every error of the form, in the order of the screen. */
export function requestErrors(draft: RequestDraft, session: Session, mode: 'print' | 'save'): FieldError[] {
  const state = requestState(session, draft.costId)
  if (state === null) return [{ field: 'req:answer', message: timingRejectionWords.unknownCost }]
  if (state.kind !== 'form') return [{ field: 'req:answer', message: rejectionMessage(state.rejection) }]
  const errors: FieldError[] = []
  if (mode === 'print' && draft.role === null) errors.push({ field: 'req:role', message: 'Choose who I am asking.' })
  if (!termsLocked(draft, session)) errors.push(...termsErrors(draft.terms, state.original, 'proposed'))
  if (mode === 'print' && draft.wording.edited && draft.wording.text.trim() === '') {
    errors.push({
      field: 'req:wording',
      message: 'Write what I want to say, or use the suggested wording again.',
    })
  }
  if (draft.answer === 'agreedInPart') errors.push(...termsErrors(draft.agreed, state.original, 'agreed'))
  return errors
}

type Sent = { command: Command; origin: 'terms' | 'agreed' | 'status' }

function commandsOf(draft: RequestDraft, session: Session, original: Installment): Sent[] {
  const saved = findTimingRequest(session, draft.costId)
  const locked = termsLocked(draft, session)
  const proposed = locked && saved !== undefined ? saved.proposed : installmentsOf(draft.terms, original)
  if (proposed === null) throw new Error('request-form: terms that failed their check reached the commands')
  const { costId } = draft
  const sent: Sent[] = []
  let status: TimingStatus
  if (saved === undefined) {
    sent.push({ command: { type: 'addTimingRequest', costId, proposed }, origin: 'terms' })
    status = 'drafted'
  } else {
    status = saved.status
    if (!sameInstallments(saved.proposed, proposed)) {
      if (status === 'agreedInFull') {
        status = draft.answer === 'agreedInPart' ? 'drafted' : draft.answer
        sent.push({ command: { type: 'setTimingStatus', costId, status }, origin: 'status' })
      }
      sent.push({ command: { type: 'editTimingRequest', costId, proposed }, origin: 'terms' })
    }
  }
  if (draft.answer === 'agreedInPart') {
    const agreed = installmentsOf(draft.agreed, original)
    if (agreed === null) throw new Error('request-form: agreed terms that failed their check reached the commands')
    const same =
      status === 'agreedInPart' &&
      saved !== undefined &&
      saved.agreedInPart !== null &&
      sameInstallments(saved.agreedInPart, agreed)
    if (!same) sent.push({ command: { type: 'setTimingAgreedInPart', costId, agreed }, origin: 'agreed' })
  } else if (status !== draft.answer) {
    sent.push({ command: { type: 'setTimingStatus', costId, status: draft.answer }, origin: 'status' })
  }
  return sent
}

/** Checks the form, then sends each command through `apply` in order. The first rejection stops it and nothing is returned. */
export function submitRequest(draft: RequestDraft, session: Session, mode: 'print' | 'save'): RequestSubmit {
  const errors = requestErrors(draft, session, mode)
  if (errors.length > 0) return { ok: false, errors }
  const state = requestState(session, draft.costId)
  if (state === null || state.kind !== 'form') return { ok: false, errors: [] }
  const sent = commandsOf(draft, session, state.original)
  let current = session
  for (const { command, origin } of sent) {
    const result = apply(current, command)
    if (!result.ok) return { ok: false, errors: [requestRejectionError(result.rejection, origin)] }
    current = result.session
  }
  return { ok: true, session: current, commands: sent.map((entry) => entry.command) }
}

/** Removes the request of the cost. A cost with none gives no command and the same session. */
export function removeRequest(session: Session, costId: CostId): RequestSubmit {
  if (findTimingRequest(session, costId) === undefined) return { ok: true, session, commands: [] }
  const command: Command = { type: 'removeTimingRequest', costId }
  const result = apply(session, command)
  if (!result.ok) return { ok: false, errors: [requestRejectionError(result.rejection, 'status')] }
  return { ok: true, session: result.session, commands: [command] }
}
