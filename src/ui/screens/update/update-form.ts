// src/ui/screens/update/update-form.ts
// The draft behind the Update from today screen and the pure functions that turn it into session commands.
// No React import. It reads no clock and changes no session it is given.
import {
  addDays,
  apply,
  dayLabel,
  dateWithYear,
  dayOf,
  daysBetween,
  describePay,
  effectiveInstallmentsOf,
  formatAmount,
  incomesOf,
  isLocalDate,
  MAX_PLAN_DAYS,
  onceOccurrences,
  updateDayState,
  updateQuestions,
  type Amount,
  type CardAccess,
  type Command,
  type CostId,
  type LocalDate,
  type PastAnswerInput,
  type PlanWindow,
  type Rejection,
  type Session,
  type UpdateDay,
  type WithdrawalId,
} from '../../../packages/domain'
import { withdrawalNotCounted } from '../../../packages/sheets/index'
import { amountOfDraft, type DayDraft, type MoneyDraft } from '../../parts/field-values'
import {
  BANK_NAMES,
  bankErrors,
  bankHolds,
  bankOfDraft,
  blankBank,
  MESSAGE_GENERIC,
  MESSAGE_RANGE,
  MESSAGE_REFLECTED,
  parseMessage,
  type BankDrafts,
  type FieldError,
} from '../enter/entry-form'
import { updateWords } from './update-words'

export type PastChoice = 'paid' | 'stillOwed' | 'drop' // 'Not sure yet' is the absence of an entry
export type PastDraft = {
  key: string // occurrenceKey(costId, date)
  choice: PastChoice
  counts: 'countDay' | 'otherDay' // read when choice is 'stillOwed'. countDay at first
  on: DayDraft // read when counts is 'otherDay'. { kind: 'none' } at first
}
export type UpdateDraft = {
  day: DayDraft
  time: string
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null // null means not answered
  bank: BankDrafts // blank at first; a new count replaces the stored accounts with what is entered here
  replace: boolean // the box for a count on the same day as the last one
  extend: boolean // the choice to extend the plan to a later date
  extendEnd: string // the date field of "Extend my plan to". '' while empty
  sameDay: { id: WithdrawalId; reflected: boolean }[] // the answered ones
  future: { id: WithdrawalId; keep: boolean }[] // the answered ones
  past: PastDraft[] // the answered ones, never 'Not sure yet'
  paid: string[] // the keys of today's occurrences that are ticked
}

export type SameDayRow = { id: WithdrawalId; legend: string }
export type FutureRow = { id: WithdrawalId; legend: string; hint: string }
export type PastRow = { key: string; costId: CostId; date: LocalDate; legend: string; dropAllowed: boolean }
export type TodayRow = { key: string; costId: CostId; date: LocalDate; label: string; paid: boolean }
export type UpdateRows = {
  plan: PlanWindow // the plan the form works on: the stored one, or the extended one when draft.extend is true and the date is a valid one
  previous: LocalDate // the stored count's as-of date
  asOf: LocalDate | null // the chosen day, when it is a real date
  storedState: UpdateDay | null // updateDayState against the stored plan
  state: UpdateDay | null // updateDayState against `plan`
  asksReplace: boolean // state is 'inside' and asOf equals previous
  sameDay: SameDayRow[]
  future: FutureRow[]
  past: PastRow[]
  today: TodayRow[]
}
export type UpdateResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }

const MESSAGE_NO_DAY = 'Choose the day I counted this money.'
const MESSAGE_NO_DATE = 'Enter the date.'
const MESSAGE_REAL_DATE = 'Enter a real date.'
const MESSAGE_TIME = 'Keep the time to 20 characters or fewer.'
/** `Day 180, Sat May 29, 2027`: the latest end a plan starting on `start` can have. */
export const planLimitLabel = (start: LocalDate): string =>
  `Day ${MAX_PLAN_DAYS}, ${dateWithYear(addDays(start, MAX_PLAN_DAYS - 1))}`
const afterEndMessage = (limit: string): string =>
  `This day is after the plan ends, and a plan can run only up to ${limit}. Start a new plan.`
const MESSAGE_CAN_EXTEND = 'This day is after the plan ends. Choose Yes to extend the plan, or start a new plan.'
const MESSAGE_EXTEND_EMPTY = 'Choose the day I want my plan to end.'
const extendNotAfterMessage = (end: string): string => `Choose a day after ${end}.`
const extendTooFarMessage = (limit: string): string =>
  `A plan can run up to ${limit}. Choose that day or an earlier one.`
const extendNotReachMessage = (day: string): string =>
  `The plan must reach the day of this count. Choose ${day} or later.`
/** N20. An account in the last count needs a new amount, or I don't know. */
const bankNeedsAmountMessage = (name: string): string => `Enter the ${name} amount, or choose I don't know.`
const MESSAGE_NO_FUTURE_ANSWER = 'Choose what to do with this withdrawal.'
const MESSAGE_NO_ON = 'Choose the day it counts.'
const MESSAGE_ON_BEFORE = 'That day is before the day of this count. Choose that day or a later one.'
const MESSAGE_NO_CARD = 'A withdrawal needs a card. The card line says No card.'
const MESSAGE_CARD_NOT_USABLE = 'A withdrawal needs a card that can be used. Card access is not marked Available.'

const beforePreviousMessage = (label: string): string =>
  `That day is before my last count, ${label}. Choose that day or a later one.`
const replaceMessage = (label: string): string =>
  `Tick the box to replace my count from ${label}, or choose another day.`

/** Every message this file writes, so a test can read them all. The two that carry a day label are functions. */
export const updateMessages = {
  noDay: MESSAGE_NO_DAY,
  noDate: MESSAGE_NO_DATE,
  realDate: MESSAGE_REAL_DATE,
  time: MESSAGE_TIME,
  afterEnd: afterEndMessage,
  canExtend: MESSAGE_CAN_EXTEND,
  extendEmpty: MESSAGE_EXTEND_EMPTY,
  extendNotAfter: extendNotAfterMessage,
  extendTooFar: extendTooFarMessage,
  extendNotReach: extendNotReachMessage,
  bankNeedsAmount: bankNeedsAmountMessage,
  noFutureAnswer: MESSAGE_NO_FUTURE_ANSWER,
  noOn: MESSAGE_NO_ON,
  onBefore: MESSAGE_ON_BEFORE,
  noCard: MESSAGE_NO_CARD,
  cardNotUsable: MESSAGE_CARD_NOT_USABLE,
  beforePrevious: beforePreviousMessage,
  replace: replaceMessage,
}

const BLANK: MoneyDraft = { text: '', choice: 'typed' }
const NONE: DayDraft = { kind: 'none' }

function needCount(session: Session): { plan: PlanWindow; previous: LocalDate } {
  const { plan, snapshot } = session
  if (plan === null || snapshot === null) throw new RangeError('update-form: the session has no plan or no count')
  return { plan, previous: snapshot.asOf }
}

export function occurrenceKey(costId: CostId, date: LocalDate): string {
  return `${costId}-${date}`
}

export function chosenDay(day: DayDraft): LocalDate | null {
  if ((day.kind === 'day' || day.kind === 'other') && isLocalDate(day.date)) return day.date
  return null
}

export function cardUsable(draft: Pick<UpdateDraft, 'card' | 'cardAccess'>): boolean {
  return draft.card.choice !== 'noCard' && draft.cardAccess === 'available'
}

export function openDay(session: Session, today: LocalDate): DayDraft {
  const { plan, snapshot } = session
  if (plan === null || snapshot === null) return NONE
  if (!isLocalDate(today) || dayOf(plan, today) === null || today < snapshot.asOf) return NONE
  return { kind: 'day', date: today }
}

export function newUpdateDraft(session: Session, today: LocalDate): UpdateDraft {
  const empty: UpdateDraft = {
    day: NONE,
    time: '',
    cash: { ...BLANK },
    card: { ...BLANK },
    cardAccess: null,
    bank: blankBank(),
    replace: false,
    extend: false,
    extendEnd: '',
    sameDay: [],
    future: [],
    past: [],
    paid: [],
  }
  return setUpdateDay(empty, session, openDay(session, today))
}

/** The length the plan has after the extension, or null when it is not chosen or its date is not one the plan can end
 *  on: a real date after the stored end and no later than Day 180. */
export function extendedLength(draft: Pick<UpdateDraft, 'extend' | 'extendEnd'>, stored: PlanWindow): number | null {
  if (!draft.extend || !isLocalDate(draft.extendEnd)) return null
  const lengthDays = daysBetween(stored.start, draft.extendEnd) + 1
  return lengthDays > stored.lengthDays && lengthDays <= MAX_PLAN_DAYS ? lengthDays : null
}

/** The stored session, or the session after the extension when it is chosen with a date the plan can end on. */
export function workingSession(draft: UpdateDraft, session: Session): Session {
  const { plan } = needCount(session)
  const lengthDays = extendedLength(draft, plan)
  if (lengthDays === null) return session
  const done = apply(session, { type: 'extendPlan', lengthDays })
  if (!done.ok) throw new RangeError('update-form: the plan could not be extended')
  return done.session
}

const amountText = (amount: Amount): string =>
  amount.kind === 'known' ? formatAmount(amount) : updateWords.amountNotKnown

export function updateRows(draft: UpdateDraft, session: Session): UpdateRows {
  const { previous } = needCount(session)
  const working = workingSession(draft, session)
  const { plan } = needCount(working)
  const stored = needCount(session).plan
  const asOf = chosenDay(draft.day)
  const storedState = asOf === null ? null : updateDayState(stored, previous, asOf)
  const state = asOf === null ? null : updateDayState(plan, previous, asOf)
  const rows: UpdateRows = {
    plan,
    previous,
    asOf,
    storedState,
    state,
    asksReplace: false,
    sameDay: [],
    future: [],
    past: [],
    today: [],
  }
  if (asOf === null || state !== 'inside') return rows
  rows.asksReplace = asOf === previous
  const q = updateQuestions(working, asOf)
  const costLabel = (id: CostId): string => working.costs.find((c) => c.id === id)?.label ?? id
  for (const id of q.sameDayWithdrawals) {
    const w = working.withdrawals.find((x) => x.id === id)
    if (w === undefined) continue
    rows.sameDay.push({
      id,
      legend: updateWords.sameDayLegend(formatAmount({ kind: 'known', cents: w.cashReceived }), dayLabel(plan, w.on)),
    })
  }
  if (!cardUsable(draft)) {
    for (const w of working.withdrawals) {
      if (w.on <= asOf || w.reflected) continue
      const line = withdrawalNotCounted(plan, w.on)
      rows.future.push({
        id: w.id,
        legend: updateWords.futureLegend(formatAmount({ kind: 'known', cents: w.cashReceived }), dayLabel(plan, w.on)),
        hint: `${line.label}: ${line.value}`,
      })
    }
  }
  for (const o of q.past) {
    rows.past.push({
      key: occurrenceKey(o.costId, o.date),
      costId: o.costId,
      date: o.date,
      legend: updateWords.pastLegend(costLabel(o.costId), amountText(o.amount), dayLabel(plan, o.date)),
      dropAllowed: o.dropAllowed,
    })
  }
  const installments = effectiveInstallmentsOf(working)
  for (const o of q.today) {
    const cost = working.costs.find((c) => c.id === o.costId)
    if (cost === undefined) continue
    let amount: Amount = cost.amount
    if (cost.schedule.kind === 'once') {
      const found = onceOccurrences([cost], installments).find((x) => x.date === o.date)
      if (found !== undefined) amount = found.amount
    }
    rows.today.push({
      key: occurrenceKey(o.costId, o.date),
      costId: o.costId,
      date: o.date,
      label: `${cost.label}, ${amountText(amount)}`,
      paid: o.paid,
    })
  }
  return rows
}

export function setUpdateDay(draft: UpdateDraft, session: Session, day: DayDraft): UpdateDraft {
  const next: UpdateDraft = { ...draft, day, replace: false, sameDay: [], future: [] }
  const rows = updateRows(next, session)
  const keys = new Set(rows.past.map((row) => row.key))
  const past = draft.past
    .filter((entry) => keys.has(entry.key))
    .map((entry) => (entry.choice === 'stillOwed' && entry.counts === 'otherDay' ? { ...entry, on: NONE } : entry))
  return { ...next, past, paid: rows.today.filter((row) => row.paid).map((row) => row.key) }
}

export function setExtend(draft: UpdateDraft, session: Session, extend: boolean): UpdateDraft {
  return reconcileExtension({ ...draft, extend }, session)
}

/** Types or picks the date of "Extend my plan to". */
export function setExtendEnd(draft: UpdateDraft, session: Session, extendEnd: string): UpdateDraft {
  return reconcileExtension({ ...draft, extendEnd }, session)
}

/** What the extension changes is what the plan holds, so no answer is dropped here: a past or today answer for a day the
 *  plan does not hold is ignored at Review, and a still-owed day picked from the list that the plan does not hold is
 *  reported there. Typing the date can pass through dates that are not allowed without losing what was answered. */
function reconcileExtension(next: UpdateDraft, _session: Session): UpdateDraft {
  return next
}

export function setCardLine(draft: UpdateDraft, patch: Partial<Pick<UpdateDraft, 'card' | 'cardAccess'>>): UpdateDraft {
  const next: UpdateDraft = { ...draft, ...patch }
  return cardUsable(next) === cardUsable(draft) ? next : { ...next, future: [] }
}

export function setPastChoice(draft: UpdateDraft, key: string, choice: PastChoice | 'notSure'): UpdateDraft {
  const others = draft.past.filter((entry) => entry.key !== key)
  if (choice === 'notSure') return { ...draft, past: others }
  const entry: PastDraft = { key, choice, counts: 'countDay', on: NONE }
  const exists = draft.past.some((held) => held.key === key)
  return {
    ...draft,
    past: exists ? draft.past.map((held) => (held.key === key ? entry : held)) : [...draft.past, entry],
  }
}

export function setPastWhen(draft: UpdateDraft, key: string, counts: 'countDay' | 'otherDay'): UpdateDraft {
  if (!draft.past.some((entry) => entry.key === key)) return draft
  return { ...draft, past: draft.past.map((entry) => (entry.key === key ? { ...entry, counts, on: NONE } : entry)) }
}

export function setPastOn(draft: UpdateDraft, key: string, on: DayDraft): UpdateDraft {
  if (!draft.past.some((entry) => entry.key === key)) return draft
  return { ...draft, past: draft.past.map((entry) => (entry.key === key ? { ...entry, on } : entry)) }
}

export function setSameDayAnswer(draft: UpdateDraft, id: WithdrawalId, reflected: boolean): UpdateDraft {
  const held = draft.sameDay.some((entry) => entry.id === id)
  return {
    ...draft,
    sameDay: held
      ? draft.sameDay.map((entry) => (entry.id === id ? { id, reflected } : entry))
      : [...draft.sameDay, { id, reflected }],
  }
}

export function setFutureAnswer(draft: UpdateDraft, id: WithdrawalId, keep: boolean): UpdateDraft {
  const held = draft.future.some((entry) => entry.id === id)
  return {
    ...draft,
    future: held
      ? draft.future.map((entry) => (entry.id === id ? { id, keep } : entry))
      : [...draft.future, { id, keep }],
  }
}

export function setPaidKeys(draft: UpdateDraft, keys: string[]): UpdateDraft {
  return { ...draft, paid: keys }
}

function dayErrorOf(draft: UpdateDraft, rows: UpdateRows, stored: Session): FieldError | null {
  const { plan } = needCount(stored)
  if (rows.asOf === null) {
    if (draft.day.kind === 'other') return { field: 'day', message: MESSAGE_NO_DATE }
    return { field: 'day', message: MESSAGE_NO_DAY }
  }
  switch (rows.state) {
    case 'beforePrevious':
      return { field: 'day', message: beforePreviousMessage(dayLabel(plan, rows.previous)) }
    case 'afterEnd':
      return { field: 'day', message: afterEndMessage(planLimitLabel(plan.start)) }
    case 'afterEndCanExtend':
      // With the extension chosen, the date field says what is wrong with it.
      return draft.extend ? null : { field: 'extend', message: MESSAGE_CAN_EXTEND }
    default:
      return null
  }
}

/** What is wrong with the date of "Extend my plan to", or null when it is fine or the extension is not chosen. */
function extendEndError(draft: UpdateDraft, stored: PlanWindow, asOf: LocalDate | null): string | null {
  if (!draft.extend) return null
  const end = addDays(stored.start, stored.lengthDays - 1)
  if (draft.extendEnd === '') return MESSAGE_EXTEND_EMPTY
  if (!isLocalDate(draft.extendEnd)) return MESSAGE_REAL_DATE
  if (draft.extendEnd <= end) return extendNotAfterMessage(dayLabel(stored, end))
  if (extendedLength(draft, stored) === null) return extendTooFarMessage(planLimitLabel(stored.start))
  if (asOf !== null && asOf > draft.extendEnd) return extendNotReachMessage(dateWithYear(asOf))
  return null
}

/** An account in the last count needs a new amount. Any other account is optional, as on Enter. */
function bankUpdateErrors(draft: UpdateDraft, session: Session): FieldError[] {
  const errors: FieldError[] = []
  const stored = session.snapshot?.bank
  bankErrors(draft.bank, errors)
  for (const name of BANK_NAMES) {
    if (stored?.[name] === undefined || bankHolds(draft.bank[name])) continue
    const field = `bank:${name}`
    const at = errors.findIndex((error) => error.field === field)
    const needed: FieldError = { field, message: bankNeedsAmountMessage(name) }
    if (at === -1) errors.push(needed)
    else errors[at] = needed
  }
  return errors.toSorted((a, b) => BANK_ORDER.indexOf(a.field) - BANK_ORDER.indexOf(b.field))
}
const BANK_ORDER = ['bank:checking', 'bank:savings']

/** The errors of the draft in page order, or an empty list. */
function updateErrors(draft: UpdateDraft, session: Session): FieldError[] {
  const rows = updateRows(draft, session)
  const stored = needCount(session).plan
  const errors: FieldError[] = []
  const dayError = dayErrorOf(draft, rows, session)
  if (dayError !== null && dayError.field === 'day') errors.push(dayError)
  if (rows.asOf !== null && rows.state === 'inside' && rows.asksReplace && !draft.replace)
    errors.push({ field: 'replace', message: replaceMessage(dayLabel(stored, rows.previous)) })
  if (draft.time.trim().length > 20) errors.push({ field: 'time', message: MESSAGE_TIME })
  if (dayError !== null && dayError.field === 'extend') errors.push(dayError)
  const extendError = extendEndError(draft, stored, rows.asOf)
  if (extendError !== null) errors.push({ field: 'extendEnd', message: extendError })
  for (const field of ['cash', 'card'] as const) {
    const parsed = amountOfDraft(draft[field])
    if (!parsed.ok) errors.push({ field, message: parseMessage(parsed.error) })
  }
  errors.push(...bankUpdateErrors(draft, session))
  if (rows.asOf === null || rows.state !== 'inside') return errors
  const usable = cardUsable(draft)
  for (const row of rows.sameDay) {
    const answer = draft.sameDay.find((entry) => entry.id === row.id)
    const field = `w:${row.id}:reflected`
    if (answer === undefined) errors.push({ field, message: MESSAGE_REFLECTED })
    else if (!answer.reflected && !usable)
      errors.push({ field, message: draft.card.choice === 'noCard' ? MESSAGE_NO_CARD : MESSAGE_CARD_NOT_USABLE })
  }
  for (const row of rows.future) {
    if (!draft.future.some((entry) => entry.id === row.id))
      errors.push({ field: `w:${row.id}:keep`, message: MESSAGE_NO_FUTURE_ANSWER })
  }
  for (const row of rows.past) {
    const entry = draft.past.find((held) => held.key === row.key)
    if (entry === undefined || entry.choice !== 'stillOwed' || entry.counts !== 'otherDay') continue
    const field = `p:${row.key}:on`
    const date = chosenDay(entry.on)
    if (entry.on.kind === 'none') errors.push({ field, message: MESSAGE_NO_ON })
    else if (entry.on.kind === 'day' && dayOf(rows.plan, entry.on.date) === null)
      errors.push({ field, message: MESSAGE_NO_ON })
    else if (date === null) errors.push({ field, message: MESSAGE_NO_DATE })
    else if (date < rows.asOf) errors.push({ field, message: MESSAGE_ON_BEFORE })
  }
  return errors
}

function pastAnswers(draft: UpdateDraft, rows: UpdateRows): PastAnswerInput[] {
  const list: PastAnswerInput[] = []
  for (const row of rows.past) {
    const entry = draft.past.find((held) => held.key === row.key)
    if (entry === undefined) continue
    const base = { costId: row.costId, date: row.date }
    if (entry.choice === 'paid') list.push({ ...base, answer: { kind: 'paid' } })
    else if (entry.choice === 'drop') list.push({ ...base, answer: { kind: 'drop' } })
    else if (entry.counts === 'countDay') list.push({ ...base, answer: { kind: 'stillOwed', on: null } })
    else {
      const on = chosenDay(entry.on)
      list.push({ ...base, answer: { kind: 'stillOwed', on } })
    }
  }
  return list
}

/** The commands for a draft with no error, in the order the screen sends them. */
function commandsOf(draft: UpdateDraft, session: Session, asOf: LocalDate, rows: UpdateRows): Command[] {
  const commands: Command[] = []
  const lengthDays = extendedLength(draft, needCount(session).plan)
  if (lengthDays !== null) commands.push({ type: 'extendPlan', lengthDays })
  const cash = amountOfDraft(draft.cash)
  const card = amountOfDraft(draft.card)
  if (!cash.ok || !card.ok) throw new RangeError('update-form: an amount did not parse')
  commands.push({
    type: 'updateFromToday',
    asOf,
    snapshot: {
      time: draft.time.trim() === '' ? null : draft.time,
      cash: cash.amount,
      card: { amount: card.amount, access: draft.card.choice === 'noCard' ? null : draft.cardAccess },
      ...(bankOfDraft(draft.bank) === undefined ? {} : { bank: bankOfDraft(draft.bank) }),
    },
    withdrawals: rows.sameDay.flatMap((row) => {
      const answer = draft.sameDay.find((entry) => entry.id === row.id)
      return answer === undefined ? [] : [{ id: row.id, reflected: answer.reflected }]
    }),
    past: pastAnswers(draft, rows),
  })
  for (const row of rows.today) {
    const ticked = draft.paid.includes(row.key)
    if (ticked && !row.paid) commands.push({ type: 'markPaid', costId: row.costId, on: asOf })
    else if (!ticked && row.paid) commands.push({ type: 'unmarkPaid', costId: row.costId, on: asOf })
  }
  for (const row of rows.future) {
    const answer = draft.future.find((entry) => entry.id === row.id)
    if (answer !== undefined && !answer.keep) commands.push({ type: 'removeWithdrawal', id: row.id })
  }
  return commands
}

export function submitUpdate(draft: UpdateDraft, session: Session): UpdateResult {
  const errors = updateErrors(draft, session)
  if (errors.length > 0) return { ok: false, errors }
  const rows = updateRows(draft, session)
  if (rows.asOf === null) throw new RangeError('update-form: no day was chosen')
  const commands = commandsOf(draft, session, rows.asOf, rows)
  let working = session
  for (const command of commands) {
    const done = apply(working, command)
    if (!done.ok) return { ok: false, errors: [updateRejectionError(done.rejection, command, session)] }
    working = done.session
  }
  return { ok: true, session: working, commands }
}

export function updateRejectionError(rejection: Rejection, command: Command, session: Session): FieldError {
  switch (command.type) {
    case 'updateFromToday':
      switch (rejection.kind) {
        case 'asOfOutsidePlan':
          return { field: 'day', message: afterEndMessage(planLimitLabel(needCount(session).plan.start)) }
        case 'asOfBeforePrevious': {
          const { plan, previous } = needCount(session)
          return { field: 'day', message: beforePreviousMessage(dayLabel(plan, previous)) }
        }
        case 'dateInvalid':
          return rejection.field === 'asOf'
            ? { field: 'day', message: MESSAGE_REAL_DATE }
            : { field: 'day', message: MESSAGE_GENERIC }
        case 'timeTooLong':
          return { field: 'time', message: MESSAGE_TIME }
        case 'amountInvalid':
          if (rejection.field === 'cash') return { field: 'cash', message: MESSAGE_RANGE }
          if (rejection.field === 'card') return { field: 'card', message: MESSAGE_RANGE }
          if (rejection.field === 'bank') return { field: 'bank:checking', message: MESSAGE_RANGE }
          return { field: 'day', message: MESSAGE_GENERIC }
        default:
          return { field: 'day', message: MESSAGE_GENERIC }
      }
    case 'extendPlan':
      return { field: 'extend', message: MESSAGE_GENERIC }
    case 'markPaid':
    case 'unmarkPaid':
      return { field: 'paid', message: MESSAGE_GENERIC }
    case 'removeWithdrawal':
      return { field: `w:${command.id}:keep`, message: MESSAGE_GENERIC }
    default:
      return { field: 'day', message: MESSAGE_GENERIC }
  }
}

/** The lines of the expected pay part, with days labelled on `plan`, the plan the form works on: one for each income,
 *  in order, or the line that says none is recorded. Expected pay is not asked and not changed here. */
export function payLinesOf(session: Session, plan: PlanWindow): string[] {
  const incomes = incomesOf(session)
  if (incomes.length === 0) return [updateWords.payNone]
  return incomes.map((income) => updateWords.payRecorded(describePay(income, plan)))
}
