import { addDays, isLocalDate } from './dates'
import { monthlyDates, monthlyFirstFits, monthlyOn } from './monthly'
import { applyPayReceipt } from './receipt'
import { weeklyDates, weeklyOn } from './weekly'
import { dayOf, isPlanLength } from './plan-window'
import { exampleSessions } from './example-sessions'
import { emptySession } from './session'
import { assertNever } from './assert-never'
import { hardshipTermsFault, normalizedTerms } from './hardship'
import { dropForbidden, onceOccurrences } from './return-update'
import {
  effectiveInstallmentsOf,
  findTimingRequest,
  installmentsInEffect,
  sameInstallments,
  timingInstallmentsRejection,
  timingOriginal,
} from './timing-request'
import { MAX_ACTIONS, MAX_CENTS, MAX_INCOMES, MAX_NOTE_LENGTH } from './types'
import type {
  ActionInput,
  ActionRecord,
  Amount,
  ApplyResult,
  AssignedPocket,
  BankFunds,
  Command,
  CostId,
  CostInput,
  DatedCost,
  FieldName,
  IncomeExpectation,
  Installment,
  LocalDate,
  MoneySnapshot,
  PastAnswer,
  PastAnswerInput,
  PlanWindow,
  Rejection,
  Schedule,
  Session,
  StillOwed,
  TimingRequest,
  UpdateSnapshotInput,
  Withdrawal,
  WithdrawalAnswer,
  WithdrawalInput,
} from './types'

class Reject {
  rejection: Rejection
  constructor(rejection: Rejection) {
    this.rejection = rejection
  }
}

function fail(rejection: Rejection): never {
  throw new Reject(rejection)
}

function deepCopy<T>(value: T): T {
  const copy: T = JSON.parse(JSON.stringify(value))
  return copy
}

function isValidAmount(amount: Amount): boolean {
  if (amount.kind !== 'known') return true
  return Number.isInteger(amount.cents) && amount.cents >= 0 && amount.cents <= MAX_CENTS
}

/** An amount that may not be notApplicable. */
function checkAmount(amount: Amount, field: FieldName): void {
  if (amount.kind === 'notApplicable') fail({ kind: 'notApplicableNotAllowed', field })
  if (!isValidAmount(amount)) fail({ kind: 'amountInvalid', field })
}

function checkDate(date: LocalDate, field: FieldName): void {
  if (!isLocalDate(date)) fail({ kind: 'dateInvalid', field })
}

function planEnd(plan: PlanWindow): LocalDate {
  return addDays(plan.start, plan.lengthDays - 1)
}

/** The occurrence dates of a cost under a plan. */
function occurrenceDates(cost: Pick<DatedCost, 'schedule'>, plan: PlanWindow | null): LocalDate[] {
  const { schedule } = cost
  if (schedule.kind === 'once') return schedule.on.kind === 'known' ? [schedule.on.date] : []
  if (schedule.kind === 'weekly') return plan === null ? [] : weeklyDates(schedule, planEnd(plan))
  if (schedule.kind === 'monthly') return plan === null ? [] : monthlyDates(schedule, planEnd(plan))
  let last: LocalDate
  if (schedule.last.kind === 'date') last = schedule.last.date
  else if (plan === null) return []
  else last = planEnd(plan)
  const dates: LocalDate[] = []
  for (let date = schedule.first; date <= last; date = addDays(date, 1)) dates.push(date)
  return dates
}

function checkTime(time: string | null): string | null {
  if (time === null) return null
  const trimmed = time.trim()
  if (trimmed.length > 20) fail({ kind: 'timeTooLong' })
  return trimmed === '' ? null : trimmed
}

/** The bank accounts to store: a copy of the accounts that exist, or undefined when neither does. An amount is known
 *  within range or unknown. */
function checkBank(bank: BankFunds | undefined): BankFunds | undefined {
  if (bank === undefined) return undefined
  const stored: BankFunds = {}
  for (const name of ['checking', 'savings'] as const) {
    const account = bank[name]
    if (account === undefined) continue
    if (account.amount.kind === 'notApplicable') fail({ kind: 'notApplicableNotAllowed', field: 'bank' })
    if (account.amount.kind === 'notEntered' || !isValidAmount(account.amount) || typeof account.counted !== 'boolean')
      fail({ kind: 'amountInvalid', field: 'bank' })
    stored[name] = { amount: deepCopy(account.amount), counted: account.counted }
  }
  return stored.checking === undefined && stored.savings === undefined ? undefined : stored
}

/** The `bank` key of a snapshot: present only when an account exists. */
const bankKey = (bank: BankFunds | undefined): { bank?: BankFunds } => (bank === undefined ? {} : { bank })

function checkSnapshot(input: { time: string | null; cash: Amount; card: { amount: Amount }; bank?: BankFunds }): {
  time: string | null
  bank: BankFunds | undefined
} {
  const time = checkTime(input.time)
  checkAmount(input.cash, 'cash')
  if (!isValidAmount(input.card.amount)) fail({ kind: 'amountInvalid', field: 'card' })
  return { time, bank: checkBank(input.bank) }
}

function pocketOf(permitted: CostInput['permitted'], assigned: AssignedPocket): AssignedPocket {
  const allowed: Record<CostInput['permitted'], AssignedPocket[]> = {
    cash: ['cash', 'unassigned'],
    card: ['card', 'unassigned'],
    either: ['cash', 'card', 'unassigned'],
    bank: ['bank', 'unassigned'],
    otherOrBank: ['unassigned'],
    unknown: ['unassigned'],
  }
  if (!allowed[permitted].includes(assigned)) fail({ kind: 'assignmentNotPermitted' })
  if (assigned === 'unassigned') {
    if (permitted === 'cash') return 'cash'
    if (permitted === 'card') return 'card'
    if (permitted === 'bank') return 'bank'
  }
  return assigned
}

/** Runs the cost checks in order and returns the cost fields to store. */
function checkCost(session: Session, input: CostInput): CostInput {
  const label = input.label.trim()
  if (label === '') fail({ kind: 'labelEmpty' })
  if (label.length > 60) fail({ kind: 'labelTooLong' })
  checkAmount(input.amount, 'amount')
  const { plan } = session
  const { schedule } = input
  if (schedule.kind === 'once') {
    if (schedule.on.kind === 'known') {
      checkDate(schedule.on.date, 'on')
      if (plan !== null && schedule.on.date < plan.start) fail({ kind: 'dateBeforePlanStart' })
    }
  } else if (schedule.kind === 'weekly') {
    if (plan === null) fail({ kind: 'noPlan' })
    checkDate(schedule.first, 'first')
    if (schedule.first < plan.start) fail({ kind: 'dateBeforePlanStart' })
    if (schedule.last !== undefined) {
      checkDate(schedule.last, 'last')
      if (schedule.last < schedule.first) fail({ kind: 'rangeReversed' })
    }
  } else if (schedule.kind === 'monthly') {
    if (plan === null) fail({ kind: 'noPlan' })
    checkDate(schedule.first, 'first')
    const { dayOfMonth } = schedule
    if (!monthlyFirstFits(dayOfMonth, schedule.first)) fail({ kind: 'dateInvalid', field: 'first' })
    if (schedule.first < plan.start) fail({ kind: 'dateBeforePlanStart' })
    if (schedule.last !== undefined) {
      checkDate(schedule.last, 'last')
      if (schedule.last < schedule.first) fail({ kind: 'rangeReversed' })
    }
  } else {
    if (plan === null) fail({ kind: 'noPlan' })
    checkDate(schedule.first, 'first')
    if (schedule.last.kind === 'date') checkDate(schedule.last.date, 'last')
    const end = planEnd(plan)
    if (schedule.first < plan.start || schedule.first > end) fail({ kind: 'dayOutsidePlan', field: 'first' })
    if (schedule.last.kind === 'date') {
      if (schedule.last.date < plan.start || schedule.last.date > end) fail({ kind: 'dayOutsidePlan', field: 'last' })
      if (schedule.last.date < schedule.first) fail({ kind: 'rangeReversed' })
    }
  }
  const assigned = pocketOf(input.permitted, input.assigned)
  if (input.kind === 'currentCardMinimum') {
    if (input.issuer === 'notApplicable') fail({ kind: 'issuerNotPermitted' })
  } else if (input.issuer !== 'notApplicable') {
    fail({ kind: 'issuerNotPermitted' })
  }
  return { ...deepCopy(input), label, assigned }
}

function findCost(session: Session, id: string): DatedCost {
  const found = session.costs.find((c) => c.id === id)
  if (found === undefined) fail({ kind: 'unknownCost' })
  return found
}

function pocketCheck(snapshot: MoneySnapshot): void {
  if (snapshot.card.amount.kind === 'notApplicable') fail({ kind: 'withdrawalNoCard' })
  if (snapshot.card.access !== 'available') fail({ kind: 'withdrawalCardNotUsable' })
}

function findWithdrawal(session: Session, id: string): Withdrawal {
  const found = session.withdrawals.find((w) => w.id === id)
  if (found === undefined) fail({ kind: 'unknownWithdrawal' })
  return found
}

/** Runs the withdrawal checks in order and returns the withdrawal fields to store. */
function checkWithdrawal(session: Session, input: WithdrawalInput): Omit<Withdrawal, 'id'> {
  const { plan, snapshot } = session
  if (plan === null) fail({ kind: 'noPlan' })
  if (snapshot === null) fail({ kind: 'noSnapshot' })
  checkDate(input.on, 'on')
  if (!Number.isInteger(input.cashReceived) || input.cashReceived < 1 || input.cashReceived > MAX_CENTS)
    fail({ kind: 'amountInvalid', field: 'cashReceived' })
  checkAmount(input.fee, 'fee')
  if (input.on > planEnd(plan)) fail({ kind: 'withdrawalAfterPlanEnd' })
  let reflected: boolean
  if (input.on < snapshot.asOf) reflected = true
  else if (input.on === snapshot.asOf) {
    if (input.reflected === null) fail({ kind: 'reflectedNotAnswered' })
    reflected = input.reflected
  } else reflected = false
  if (!reflected) pocketCheck(snapshot)
  return { on: input.on, cashReceived: input.cashReceived, fee: deepCopy(input.fee), reflected }
}

function findRequest(session: Session, costId: CostId): TimingRequest {
  const found = findTimingRequest(session, costId)
  if (found === undefined) fail({ kind: 'unknownTimingRequest' })
  return found
}

function copyInstallments(list: readonly Installment[]): Installment[] {
  return list.map((i) => ({ on: i.on, cents: i.cents }))
}

/** True when the edit changes the amount, the date or the kind of a cost that has a request. */
function changesTimedTerms(existing: DatedCost, input: CostInput): boolean {
  const sameAmount =
    input.amount.kind === 'known' && existing.amount.kind === 'known' && input.amount.cents === existing.amount.cents
  const sameDate =
    input.schedule.kind === 'once' &&
    input.schedule.on.kind === 'known' &&
    existing.schedule.kind === 'once' &&
    existing.schedule.on.kind === 'known' &&
    input.schedule.on.date === existing.schedule.on.date
  return !(sameAmount && sameDate && input.kind === 'voluntaryHousehold')
}

function sameAmountValue(a: Amount, b: Amount): boolean {
  if (a.kind !== b.kind) return false
  return a.kind !== 'known' || (b.kind === 'known' && a.cents === b.cents)
}

function sameScheduleValue(a: Schedule, b: Schedule): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'once' && b.kind === 'once') {
    if (a.on.kind !== b.on.kind) return false
    return a.on.kind !== 'known' || (b.on.kind === 'known' && a.on.date === b.on.date)
  }
  if (a.kind === 'daily' && b.kind === 'daily') {
    if (a.first !== b.first || a.last.kind !== b.last.kind) return false
    return a.last.kind !== 'date' || (b.last.kind === 'date' && a.last.date === b.last.date)
  }
  if (a.kind === 'weekly' && b.kind === 'weekly') {
    return a.first === b.first && a.last === b.last
  }
  if (a.kind === 'monthly' && b.kind === 'monthly') {
    return a.dayOfMonth === b.dayOfMonth && a.first === b.first && a.last === b.last
  }
  return false
}

/** True when the edit changes the amount, schedule, kind or issuer of a cost that has a hardship request. */
function changesHardshipTerms(existing: DatedCost, input: CostInput): boolean {
  return (
    !sameAmountValue(existing.amount, input.amount) ||
    !sameScheduleValue(existing.schedule, input.schedule) ||
    existing.kind !== input.kind ||
    existing.issuer !== input.issuer
  )
}

/** Replaces or removes one request. The cost's paid marks are cleared when the installments in effect change. */
function storeRequest(session: Session, old: TimingRequest, next: TimingRequest | null): Session {
  const before = installmentsInEffect(old)
  const after = next === null ? [{ on: old.original.on, cents: old.original.cents }] : installmentsInEffect(next)
  const timingRequests =
    next === null
      ? session.timingRequests.filter((r) => r.costId !== old.costId)
      : session.timingRequests.map((r) => (r.costId === old.costId ? next : r))
  const costs = sameInstallments(before, after)
    ? session.costs
    : session.costs.map((c) => (c.id === old.costId ? { ...withoutStillOwed(c), paid: [] } : c))
  return { ...session, timingRequests, costs }
}

/** The cost with its stillOwed key removed. */
function withoutStillOwed(cost: DatedCost): DatedCost {
  const copy: DatedCost = { ...cost }
  delete copy.stillOwed
  return copy
}

/** The cost with the given still owed list, in date order, and no key when the list is empty. */
function withStillOwed(cost: DatedCost, list: readonly StillOwed[]): DatedCost {
  const base = withoutStillOwed(cost)
  if (list.length === 0) return base
  const sorted = list.map((s) => ({ date: s.date, on: s.on })).toSorted((a, b) => a.date.localeCompare(b.date))
  return { ...base, stillOwed: sorted }
}

/** The still owed entries a cost keeps after an accepted edit. */
function keptStillOwed(session: Session, existing: DatedCost, stored: DatedCost): StillOwed[] {
  const entries = existing.stillOwed ?? []
  if (stored.schedule.kind === 'daily') return []
  if (findTimingRequest(session, existing.id) !== undefined || session.hardshipRequest?.costId === existing.id)
    return entries
  const { schedule } = stored
  // An occurrence of a monthly cost keeps its answer for as long as that date is still one of its due dates.
  if (schedule.kind === 'weekly') return entries.filter((e) => weeklyOn(schedule, e.date))
  if (schedule.kind === 'monthly') return entries.filter((e) => monthlyOn(schedule, e.date))
  if (schedule.kind !== 'once' || schedule.on.kind !== 'known') return []
  const date = schedule.on.date
  return entries.filter((e) => e.date === date)
}

function setCost(session: Session, cost: DatedCost): Session {
  return { ...session, costs: session.costs.map((c) => (c.id === cost.id ? cost : c)) }
}

/** The answer to one past occurrence. It reads the count day from the stored snapshot. */
function answerPast(session: Session, costId: CostId, date: LocalDate, answer: PastAnswer): Session {
  const { plan, snapshot } = session
  if (plan === null) fail({ kind: 'noPlan' })
  if (snapshot === null) fail({ kind: 'noSnapshot' })
  const existing = findCost(session, costId)
  checkDate(date, 'on')
  const count = snapshot.asOf
  const occurrences = onceOccurrences([existing], effectiveInstallmentsOf(session), planEnd(plan))
  if (!occurrences.some((o) => o.date === date) || date >= count) fail({ kind: 'notPastOccurrence' })
  let on = count
  if (answer.kind === 'stillOwed') {
    if (answer.on !== null) {
      checkDate(answer.on, 'on')
      on = answer.on
    }
    if (on < count) fail({ kind: 'stillOwedBeforeCount' })
  } else if (answer.kind === 'drop') {
    if (dropForbidden(session, costId)) fail({ kind: 'dropNotAllowed' })
  }
  const entries = (existing.stillOwed ?? []).filter((e) => e.date !== date)
  switch (answer.kind) {
    case 'paid': {
      const paid = [...new Set([...existing.paid, date])].toSorted()
      return setCost(session, withStillOwed({ ...existing, paid }, entries))
    }
    case 'stillOwed': {
      const paid = existing.paid.filter((d) => d !== date)
      return setCost(session, withStillOwed({ ...existing, paid }, [...entries, { date, on }]))
    }
    case 'drop':
      return { ...session, costs: session.costs.filter((c) => c.id !== existing.id) }
    default:
      return assertNever(answer)
  }
}

/** One new count: it replaces the starting point, answers the saved withdrawals and the past costs, all or nothing. */
function updateFromToday(
  session: Session,
  asOf: LocalDate,
  input: UpdateSnapshotInput,
  withdrawals: readonly WithdrawalAnswer[],
  past: readonly PastAnswerInput[],
): Session {
  const { plan, snapshot: current } = session
  if (plan === null) fail({ kind: 'noPlan' })
  if (current === null) fail({ kind: 'noSnapshot' })
  checkDate(asOf, 'asOf')
  if (dayOf(plan, asOf) === null) fail({ kind: 'asOfOutsidePlan' })
  if (asOf < current.asOf) fail({ kind: 'asOfBeforePrevious' })
  const { time, bank } = checkSnapshot(input)
  const card: MoneySnapshot['card'] =
    input.card.amount.kind === 'notApplicable'
      ? { amount: deepCopy(input.card.amount), access: 'unknown' }
      : { amount: deepCopy(input.card.amount), access: input.card.access ?? 'unknown' }
  const answers = new Map<string, boolean>()
  for (const entry of withdrawals) {
    const stored = findWithdrawal(session, entry.id)
    if (answers.has(entry.id)) fail({ kind: 'answerRepeated' })
    answers.set(entry.id, entry.reflected)
    if (stored.on !== asOf) fail({ kind: 'reflectedFixedByDate' })
    if (!entry.reflected) {
      if (card.amount.kind === 'notApplicable') fail({ kind: 'withdrawalNoCard' })
      if (card.access !== 'available') fail({ kind: 'withdrawalCardNotUsable' })
    }
  }
  for (const w of session.withdrawals) {
    if (w.on === asOf && !answers.has(w.id)) fail({ kind: 'reflectedNotAnswered' })
  }
  let working: Session = {
    ...session,
    snapshot: { asOf, time, cash: deepCopy(input.cash), card, ...bankKey(bank) },
    withdrawals: session.withdrawals.map((w) => {
      if (w.on < asOf) return { ...w, reflected: true }
      if (w.on === asOf) return { ...w, reflected: answers.get(w.id) ?? w.reflected }
      return w
    }),
  }
  const seen = new Set<string>()
  for (const entry of past) {
    const key = JSON.stringify([entry.costId, entry.date])
    if (seen.has(key)) fail({ kind: 'answerRepeated' })
    seen.add(key)
    working = answerPast(working, entry.costId, entry.date, entry.answer)
  }
  return working
}

/** The income to store. Pay from a job and just once are the defaults and are never stored, so an income of today keeps
 *  its five keys. */
function checkIncome(income: IncomeExpectation): IncomeExpectation {
  checkAmount(income.amount, 'amount')
  if (income.expectedOn.kind === 'known') checkDate(income.expectedOn.date, 'expectedOn')
  if (income.usableOn.kind === 'known') checkDate(income.usableOn.date, 'usableOn')
  const { source, repeats, ...rest } = deepCopy(income)
  return {
    ...rest,
    ...(source === undefined || source === 'job' ? {} : { source }),
    ...(repeats === undefined || repeats === 'once' ? {} : { repeats }),
  }
}

/** The session with this list of incomes: the first in `income`, the rest in `moreIncome`, whose key is absent when
 *  there are none. */
function withIncomes(session: Session, incomes: IncomeExpectation[]): Session {
  const { moreIncome: _dropped, ...rest } = session
  const [first, ...more] = incomes
  return more.length === 0 ? { ...rest, income: first ?? null } : { ...rest, income: first ?? null, moreIncome: more }
}

const ROUTE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MAX_ROUTE_ID = 40

function validRouteId(value: string): boolean {
  return value.length <= MAX_ROUTE_ID && ROUTE_ID.test(value)
}

function findAction(session: Session, id: string): ActionRecord {
  const found = session.actionRecords.find((record) => record.id === id)
  if (found === undefined) fail({ kind: 'unknownAction' })
  return found
}

const ACTION_DATES = ['started', 'submitted', 'verificationRequested', 'response'] as const

/** Runs the action checks in order and returns the record fields to store. */
function checkAction(input: ActionInput): ActionInput {
  if (input.subject === 'assistance') {
    const { routeId, channel } = input
    if (routeId === null || !validRouteId(routeId) || (channel !== null && !validRouteId(channel)))
      fail({ kind: 'actionRouteInvalid' })
    if (input.access !== 'notApplicable') fail({ kind: 'actionAccessMismatch' })
  } else {
    if (input.routeId !== null || input.channel !== null) fail({ kind: 'actionRouteNotAllowed' })
    if (input.access === 'notApplicable') fail({ kind: 'actionAccessMismatch' })
  }
  for (const field of ACTION_DATES) {
    const fact = input[field]
    if (!fact.reported && fact.on.kind === 'known') fail({ kind: 'dateWithoutReport', field })
    if (fact.on.kind === 'known') checkDate(fact.on.date, field)
  }
  if (input.responseKind !== undefined && !input.response.reported) fail({ kind: 'responseKindWithoutResponse' })
  const note = input.note === null ? '' : input.note.trim()
  if (note.length > MAX_NOTE_LENGTH) fail({ kind: 'noteTooLong' })
  return { ...deepCopy(input), note: note === '' ? null : note }
}

function setPlan(session: Session, start: LocalDate, lengthDays: number, unsure: boolean): Session {
  if (!isPlanLength(lengthDays)) fail({ kind: 'planLengthOutOfRange' })
  checkDate(start, 'start')
  if (session.dayOneLocked) fail({ kind: 'dayOneLocked' })
  const current = session.plan
  const startChanged = current === null || current.start !== start
  if (startChanged) {
    const early = session.costs.some(
      (c) =>
        (c.schedule.kind === 'once' && c.schedule.on.kind === 'known' && c.schedule.on.date < start) ||
        (c.schedule.kind === 'weekly' && c.schedule.first < start) ||
        (c.schedule.kind === 'monthly' && c.schedule.first < start),
    )
    if (early) fail({ kind: 'dateBeforePlanStart' })
  }
  if (current !== null && startChanged) {
    const inUse =
      session.costs.length > 0 ||
      session.withdrawals.length > 0 ||
      session.timingRequests.length > 0 ||
      (session.snapshot !== null && session.snapshot.asOf !== current.start)
    if (inUse) fail({ kind: 'planStartInUse' })
  }
  if (current !== null && lengthDays < current.lengthDays) {
    const end = addDays(start, lengthDays - 1)
    const dailyAfter = session.costs.some(
      (c) =>
        c.schedule.kind === 'daily' &&
        (c.schedule.first > end || (c.schedule.last.kind === 'date' && c.schedule.last.date > end)),
    )
    const withdrawalAfter = session.withdrawals.some((w) => w.on > end)
    const snapshotAfter = session.snapshot !== null && session.snapshot.asOf > end
    if (dailyAfter || withdrawalAfter || snapshotAfter) fail({ kind: 'planLengthInUse' })
  }
  const snapshot: MoneySnapshot | null =
    startChanged && session.snapshot !== null ? { ...session.snapshot, asOf: start } : session.snapshot
  return { ...session, plan: { start, lengthDays }, planLengthUnsure: unsure && lengthDays === 14, snapshot }
}

function run(session: Session, command: Command): { session: Session; createdId: string | null } {
  switch (command.type) {
    case 'setPlan':
      return { session: setPlan(session, command.start, command.lengthDays, command.unsure === true), createdId: null }
    case 'lockDayOne':
      if (session.plan === null) fail({ kind: 'noPlan' })
      return { session: { ...session, dayOneLocked: true }, createdId: null }
    case 'setSnapshot': {
      if (session.plan === null) fail({ kind: 'noPlan' })
      const { time, bank } = checkSnapshot(command.snapshot)
      const card = deepCopy(command.snapshot.card)
      if (card.amount.kind === 'notApplicable') card.access = 'unknown'
      const asOf = session.snapshot?.asOf ?? session.plan.start
      return {
        session: {
          ...session,
          snapshot: { asOf, time, cash: deepCopy(command.snapshot.cash), card, ...bankKey(bank) },
        },
        createdId: null,
      }
    }
    case 'addCost': {
      const stored = checkCost(session, command.cost)
      const id = 'c' + session.nextId
      return {
        session: { ...session, costs: [...session.costs, { ...stored, id, paid: [] }], nextId: session.nextId + 1 },
        createdId: id,
      }
    }
    case 'editCost': {
      const existing = findCost(session, command.id)
      const hasRequest = findTimingRequest(session, existing.id) !== undefined
      if (hasRequest && changesTimedTerms(existing, command.cost)) fail({ kind: 'costHasRequest' })
      if (session.hardshipRequest?.costId === existing.id && changesHardshipTerms(existing, command.cost))
        fail({ kind: 'costHasHardshipRequest' })
      const stored = checkCost(session, command.cost)
      const dates = new Set(occurrenceDates(stored, session.plan))
      const edited: DatedCost = {
        ...stored,
        id: existing.id,
        paid: hasRequest ? existing.paid : existing.paid.filter((d) => dates.has(d)),
      }
      return {
        session: setCost(session, withStillOwed(edited, keptStillOwed(session, existing, edited))),
        createdId: null,
      }
    }
    case 'removeCost': {
      findCost(session, command.id)
      if (findTimingRequest(session, command.id) !== undefined) fail({ kind: 'costHasRequest' })
      if (session.hardshipRequest?.costId === command.id) fail({ kind: 'costHasHardshipRequest' })
      return { session: { ...session, costs: session.costs.filter((c) => c.id !== command.id) }, createdId: null }
    }
    case 'markPaid': {
      const existing = findCost(session, command.costId)
      checkDate(command.on, 'on')
      const request = findTimingRequest(session, existing.id)
      const markable =
        request === undefined ? occurrenceDates(existing, session.plan) : installmentsInEffect(request).map((i) => i.on)
      if (!markable.includes(command.on)) fail({ kind: 'notAnOccurrence' })
      const paid = [...new Set([...existing.paid, command.on])].toSorted()
      const entries = (existing.stillOwed ?? []).filter((e) => e.date !== command.on)
      return { session: setCost(session, withStillOwed({ ...existing, paid }, entries)), createdId: null }
    }
    case 'unmarkPaid': {
      const existing = findCost(session, command.costId)
      const paid = existing.paid.filter((d) => d !== command.on)
      return {
        session: { ...session, costs: session.costs.map((c) => (c.id === existing.id ? { ...c, paid } : c)) },
        createdId: null,
      }
    }
    case 'addTimingRequest': {
      const cost = findCost(session, command.costId)
      const original = timingOriginal(cost)
      if (!original.ok) fail(original.rejection)
      if (findTimingRequest(session, cost.id) !== undefined) fail({ kind: 'timingRequestExists' })
      const rejection = timingInstallmentsRejection(original.original, command.proposed)
      if (rejection !== null) fail(rejection)
      const request: TimingRequest = {
        costId: cost.id,
        original: original.original,
        proposed: copyInstallments(command.proposed),
        agreedInPart: null,
        status: 'drafted',
      }
      return { session: { ...session, timingRequests: [...session.timingRequests, request] }, createdId: null }
    }
    case 'editTimingRequest': {
      const existing = findRequest(session, command.costId)
      if (existing.status === 'agreedInFull') fail({ kind: 'timingRequestAgreed' })
      const rejection = timingInstallmentsRejection(existing.original, command.proposed)
      if (rejection !== null) fail(rejection)
      const next: TimingRequest = { ...existing, proposed: copyInstallments(command.proposed) }
      return { session: storeRequest(session, existing, next), createdId: null }
    }
    case 'setTimingStatus': {
      const existing = findRequest(session, command.costId)
      if (command.status === 'agreedInPart' && existing.agreedInPart === null) fail({ kind: 'timingAgreedMissing' })
      return { session: storeRequest(session, existing, { ...existing, status: command.status }), createdId: null }
    }
    case 'setTimingAgreedInPart': {
      const existing = findRequest(session, command.costId)
      const rejection = timingInstallmentsRejection(existing.original, command.agreed)
      if (rejection !== null) fail(rejection)
      const next: TimingRequest = {
        ...existing,
        agreedInPart: copyInstallments(command.agreed),
        status: 'agreedInPart',
      }
      return { session: storeRequest(session, existing, next), createdId: null }
    }
    case 'removeTimingRequest': {
      const existing = findRequest(session, command.costId)
      return { session: storeRequest(session, existing, null), createdId: null }
    }
    case 'addHardshipRequest': {
      if (session.hardshipRequest !== null) fail({ kind: 'hardshipRequestExists' })
      const cost = findCost(session, command.costId)
      if (cost.kind !== 'currentCardMinimum') fail({ kind: 'hardshipKindNotAllowed' })
      if (cost.issuer !== 'original') fail({ kind: 'hardshipIssuerNotAllowed' })
      const fault = hardshipTermsFault(command.terms)
      if (fault !== null) fail(fault)
      return {
        session: {
          ...session,
          hardshipRequest: { costId: cost.id, ...normalizedTerms(command.terms), status: 'drafted' },
        },
        createdId: null,
      }
    }
    case 'editHardshipRequest': {
      const existing = session.hardshipRequest
      if (existing === null) fail({ kind: 'noHardshipRequest' })
      const fault = hardshipTermsFault(command.terms)
      if (fault !== null) fail(fault)
      if (existing.status === 'confirmedEffective' && command.terms.confirmed === null)
        fail({ kind: 'confirmationMissing' })
      return {
        session: {
          ...session,
          hardshipRequest: { costId: existing.costId, ...normalizedTerms(command.terms), status: existing.status },
        },
        createdId: null,
      }
    }
    case 'setHardshipStatus': {
      const existing = session.hardshipRequest
      if (existing === null) fail({ kind: 'noHardshipRequest' })
      if (command.status === 'confirmedEffective' && existing.confirmed === null) fail({ kind: 'confirmationMissing' })
      return {
        session: { ...session, hardshipRequest: { ...existing, status: command.status } },
        createdId: null,
      }
    }
    case 'removeHardshipRequest': {
      if (session.hardshipRequest === null) fail({ kind: 'noHardshipRequest' })
      return { session: { ...session, hardshipRequest: null }, createdId: null }
    }
    case 'setIncome':
      return { session: withIncomes(session, [checkIncome(command.income)]), createdId: null }
    case 'setIncomes': {
      if (command.incomes.length > MAX_INCOMES) fail({ kind: 'tooManyIncomes' })
      const stored = command.incomes.map((income, item) => {
        try {
          return checkIncome(income)
        } catch (error) {
          if (error instanceof Reject) fail({ kind: 'incomeInvalid', item, because: error.rejection })
          throw error
        }
      })
      return { session: withIncomes(session, stored), createdId: null }
    }
    case 'clearIncome':
      return { session: withIncomes(session, []), createdId: null }
    case 'addAction': {
      if (session.actionRecords.length >= MAX_ACTIONS) fail({ kind: 'tooManyActions' })
      const stored = checkAction(command.action)
      const id = 'a' + session.nextId
      return {
        session: {
          ...session,
          actionRecords: [...session.actionRecords, { ...stored, id }],
          nextId: session.nextId + 1,
        },
        createdId: id,
      }
    }
    case 'editAction': {
      const existing = findAction(session, command.id)
      const stored = checkAction(command.action)
      return {
        session: {
          ...session,
          actionRecords: session.actionRecords.map((r) => (r.id === existing.id ? { ...stored, id: existing.id } : r)),
        },
        createdId: null,
      }
    }
    case 'removeAction': {
      findAction(session, command.id)
      return {
        session: { ...session, actionRecords: session.actionRecords.filter((r) => r.id !== command.id) },
        createdId: null,
      }
    }
    case 'updateFromToday':
      return {
        session: updateFromToday(session, command.asOf, command.snapshot, command.withdrawals, command.past),
        createdId: null,
      }
    case 'answerPast':
      return { session: answerPast(session, command.costId, command.date, command.answer), createdId: null }
    case 'extendPlan': {
      const { plan } = session
      if (plan === null) fail({ kind: 'noPlan' })
      if (!isPlanLength(command.lengthDays)) fail({ kind: 'planLengthOutOfRange' })
      if (command.lengthDays <= plan.lengthDays) fail({ kind: 'planAlreadyLong' })
      return {
        session: { ...session, plan: { start: plan.start, lengthDays: command.lengthDays }, planLengthUnsure: false },
        createdId: null,
      }
    }
    case 'loadExample':
      return {
        session: deepCopy(exampleSessions[command.example]),
        createdId: null,
      }
    case 'markFictional':
      return { session: { ...session, fictional: command.example }, createdId: null }
    case 'clear':
      return { session: deepCopy(emptySession), createdId: null }
    case 'assignCost': {
      const existing = findCost(session, command.id)
      const assigned = pocketOf(existing.permitted, command.assigned)
      return {
        session: { ...session, costs: session.costs.map((c) => (c.id === existing.id ? { ...c, assigned } : c)) },
        createdId: null,
      }
    }
    case 'replaceSnapshot': {
      const { plan, snapshot: current } = session
      if (plan === null) fail({ kind: 'noPlan' })
      if (current === null) fail({ kind: 'noSnapshot' })
      checkDate(command.asOf, 'asOf')
      if (dayOf(plan, command.asOf) === null) fail({ kind: 'asOfOutsidePlan' })
      if (command.asOf < current.asOf) fail({ kind: 'asOfBeforePrevious' })
      const { time, bank } = checkSnapshot(command.snapshot)
      const card = deepCopy(command.snapshot.card)
      if (card.amount.kind === 'notApplicable') card.access = 'unknown'
      return {
        session: {
          ...session,
          snapshot: { asOf: command.asOf, time, cash: deepCopy(command.snapshot.cash), card, ...bankKey(bank) },
          withdrawals: session.withdrawals.map((w) => (w.on < command.asOf ? { ...w, reflected: true } : w)),
        },
        createdId: null,
      }
    }
    case 'addWithdrawal': {
      const stored = checkWithdrawal(session, command.withdrawal)
      const id = 'w' + session.nextId
      return {
        session: {
          ...session,
          withdrawals: [...session.withdrawals, { ...stored, id }],
          nextId: session.nextId + 1,
        },
        createdId: id,
      }
    }
    case 'editWithdrawal': {
      const existing = findWithdrawal(session, command.id)
      const stored = checkWithdrawal(session, command.withdrawal)
      return {
        session: {
          ...session,
          withdrawals: session.withdrawals.map((w) => (w.id === existing.id ? { ...stored, id: existing.id } : w)),
        },
        createdId: null,
      }
    }
    case 'removeWithdrawal': {
      findWithdrawal(session, command.id)
      return {
        session: { ...session, withdrawals: session.withdrawals.filter((w) => w.id !== command.id) },
        createdId: null,
      }
    }
    case 'setWithdrawalReflected': {
      const existing = findWithdrawal(session, command.id)
      const { snapshot } = session
      if (snapshot === null) fail({ kind: 'noSnapshot' })
      if (existing.on !== snapshot.asOf) fail({ kind: 'reflectedFixedByDate' })
      if (!command.reflected) pocketCheck(snapshot)
      return {
        session: {
          ...session,
          withdrawals: session.withdrawals.map((w) =>
            w.id === existing.id ? { ...w, reflected: command.reflected } : w,
          ),
        },
        createdId: null,
      }
    }
    case 'recordPayReceipt': {
      const done = applyPayReceipt(session, {
        incomeIndex: command.incomeIndex,
        receivedCents: command.receivedCents,
        pocket: command.pocket,
        alreadyIncluded: command.alreadyIncluded,
        keepRemaining: command.keepRemaining,
        remainingUsableOn: command.remainingUsableOn,
      })
      if (!done.ok) fail(done.rejection)
      return { session: done.session, createdId: null }
    }
    default:
      return assertNever(command)
  }
}

/** Returns a new session. It never changes the session it is given, and a rejection returns the same object. */
export function apply(session: Session, command: Command): ApplyResult {
  try {
    const result = run(session, command)
    return { ok: true, session: result.session, createdId: result.createdId }
  } catch (error) {
    if (error instanceof Reject) return { ok: false, session, rejection: error.rejection }
    throw error
  }
}
