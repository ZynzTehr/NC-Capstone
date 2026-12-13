// src/packages/domain/return-values.ts
import { apply } from './apply'
import { assertNever } from './assert-never'
import { addDays } from './dates'
import { monthlyClamped, monthlyDates, monthlyNext } from './monthly'
import { emptySession } from './session'
import { findTimingRequest, installmentsInEffect, sameInstallments } from './timing-request'
import { weeklyDates, weeklyNext } from './weekly'
import type {
  ActionId,
  ActionRecord,
  Amount,
  ApplyResult,
  AssignedPocket,
  BankFunds,
  CardAccess,
  Cents,
  Command,
  ConfirmedHardship,
  CostKind,
  DailyLast,
  DatedCost,
  HardshipQuestionId,
  HardshipStatus,
  IncomeExpectation,
  Installment,
  IssuerRelation,
  LocalDate,
  Monthly,
  PermittedMethod,
  Rejection,
  ReportedExtra,
  ReportedFact,
  ResponseKind,
  Schedule,
  Session,
  StillOwed,
  TimingStatus,
  Tri,
  Weekly,
} from './types'

export type ReturnSchedule =
  | { kind: 'once'; on: LocalDate }
  | { kind: 'noDate' }
  | { kind: 'daily'; first: LocalDate; last: DailyLast }
  | { kind: 'weekly'; first: LocalDate; last?: LocalDate }
  /** `dayOfMonth` is set only when `first` is a clamped date, the last day of a shorter month, so the day of the month
   *  cannot be read from it. The key is absent otherwise, so every other line is as it was. */
  | { kind: 'monthly'; first: LocalDate; last?: LocalDate; dayOfMonth?: number }

/** Line 7. A withdrawal that the printed balances do not include yet. */
export type ReturnWithdrawal = { on: LocalDate; cashReceived: Cents; fee: Amount }

/** Lines 9 and on. One line for each cost still owed. */
export type ReturnCost = {
  line: number
  label: string
  amount: Amount // known or unknown
  schedule: ReturnSchedule
  permitted: PermittedMethod
  assigned: AssignedPocket
  kind: CostKind
  issuer: IssuerRelation
  stillOwed?: StillOwed[] // absent when none
}

export type ReturnInstallment = { on: LocalDate; cents: Cents; paid: boolean }

/** One block for each request, on the cost's line. */
export type ReturnTimingRequest = {
  line: number // the line of the COST the request names. Not the number the block prints on the sheet; ticket 17's returnLineNumbers gives that
  status: TimingStatus
  proposed: Installment[] // one or two
  /** The installments in effect for the status, each with its paid mark: the original for drafted, asked,
   *  refused and noAnswer, the proposed ones for agreedInFull, the agreed ones for agreedInPart. */
  inEffect: ReturnInstallment[]
}

/** The hardship request, on the line of its cost. Paper has no way to say "not entered", so a proposed amount or an
 *  extra's amount of kind notEntered is written as unknown. */
export type ReturnHardship = {
  /** The line of the COST the request names. Not the number the block prints; `returnLineNumbers(values).hardship` gives that. */
  line: number
  status: HardshipStatus
  proposed: Amount
  confirmed: ConfirmedHardship | null
  /** True when the cost's one date is marked paid. False when the cost has no date. */
  paid: boolean
  extras: ReportedExtra[]
  unknownTerms: HardshipQuestionId[]
}

/** One chosen action record on the return block. `line` is this entry's own printed number. It is not a cost line.
 *  It has no id and no note. */
export type ReturnAction = {
  line: number
  subject: ActionRecord['subject']
  routeId: string | null
  channel: string | null
  started: ReportedFact
  submitted: ReportedFact
  evidenceHeld: boolean
  verificationRequested: ReportedFact
  response: ReportedFact
  responseKind?: ResponseKind
  issued: Tri
  usable: Tri
  access: CardAccess | 'notApplicable'
}
/** The parts the person chose to print. */
export type ChosenParts = { actionIds?: readonly ActionId[] }

export type ReturnValues = {
  planStart: LocalDate // line 1
  planLength: number // line 2
  countedOn: LocalDate // line 3
  countedTime: string | null // line 3. Printed, never typed, never read back
  cash: Amount // line 4: known or unknown
  card: Amount // line 5: known, unknown, or notApplicable for "No card"
  cardAccess: CardAccess | null // line 6: null when there is no card
  withdrawals: ReturnWithdrawal[] // line 7: empty when no withdrawal has a line
  income: IncomeExpectation | null // line 8
  /** The second and later incomes, each on its own line 8 after the first, in order. Absent when there are none. */
  moreIncome?: IncomeExpectation[]
  costs: ReturnCost[] // lines 9 and on, numbered from 9
  timingRequests?: ReturnTimingRequest[] // absent when the session has no request
  hardshipRequest?: ReturnHardship // absent when the session has no request
  /** One line for each account that exists, checking first, after the cost and request lines and before the action
   *  summaries. Absent when the session has no bank account, so every other line number is as it was. */
  bank?: BankFunds
  actionSummaries?: ReturnAction[] // absent when no record is chosen
}

/** `item` counts from 0 among the lines that share a number: it is set for an income of a list of two or more. */
export type ReturnError = { line: number; item?: number; rejection: Rejection }
export type FromReturnResult = { ok: true; session: Session } | { ok: false; errors: ReturnError[] }

const FIRST_COST_LINE = 9

/** Paper has no way to say "not entered". */
function onPaper(amount: Amount): Amount {
  return amount.kind === 'notEntered' ? { kind: 'unknown' } : amount
}

function copy<T>(value: T): T {
  const result: T = JSON.parse(JSON.stringify(value))
  return result
}

/** True when a request names the cost, so its line stays on paper even when its date is marked paid. */
function keepsLine(session: Session, costId: string): boolean {
  return findTimingRequest(session, costId) !== undefined || session.hardshipRequest?.costId === costId
}

type CommonLine = Omit<ReturnCost, 'line' | 'schedule' | 'stillOwed'>

/** The lines of a monthly cost. An unpaid due date before the count day is its own one-day line, so Continue's "Still
 *  owed" flow reads it as a one-time cost. The unpaid due dates from the count day on are grouped into runs of
 *  consecutive due dates, and each run is one monthly line that starts at its first due date. A run ends where a paid
 *  due date breaks it: every run but the last has a `last` that is its own last due date, and the last run is
 *  open-ended unless the cost itself has a last due date. When a run's first date is a clamped one, the line also says
 *  the day of the month, so a rebuilt cost has the same later due dates and the same date owed later as the original.
 *  A plan of 14 or 21 days holds at most one due date before the count day and one on or after it, so it prints as it
 *  always did. */
function monthlyLines(
  cost: DatedCost,
  schedule: Monthly,
  common: CommonLine,
  asOf: LocalDate,
  planEnd: LocalDate,
): Omit<ReturnCost, 'line'>[] {
  const lines: Omit<ReturnCost, 'line'>[] = []
  for (const date of monthlyDates(schedule, addDays(asOf, -1))) {
    if (cost.paid.includes(date)) continue
    const inForce = (cost.stillOwed ?? []).filter((e) => e.date === date && e.on >= asOf)
    lines.push({
      ...common,
      schedule: { kind: 'once', on: date },
      ...(inForce.length > 0 ? { stillOwed: inForce.map((e) => ({ date: e.date, on: e.on })) } : {}),
    })
  }
  const monthlyLine = (first: LocalDate, last: LocalDate | undefined): Omit<ReturnCost, 'line'> => ({
    ...common,
    schedule: {
      kind: 'monthly',
      first,
      ...(last === undefined ? {} : { last }),
      ...(monthlyClamped(first, schedule.dayOfMonth) ? { dayOfMonth: schedule.dayOfMonth } : {}),
    },
  })
  // A paid mark can sit only inside the plan, so every due date past this one is unpaid.
  const horizon = cost.paid.reduce((latest, date) => (date > latest ? date : latest), planEnd)
  let open: LocalDate | null = null
  let previous: LocalDate | null = null
  let cursor = monthlyNext(schedule, addDays(asOf, -1))
  while (cursor !== null && cursor <= horizon) {
    if (cost.paid.includes(cursor)) {
      if (open !== null && previous !== null) lines.push(monthlyLine(open, previous))
      open = null
    } else if (open === null) open = cursor
    previous = cursor
    cursor = monthlyNext(schedule, cursor)
  }
  if (open === null) open = cursor
  if (open !== null) lines.push(monthlyLine(open, schedule.last))
  return lines
}

function weeklyLines(
  cost: DatedCost,
  schedule: Weekly,
  common: CommonLine,
  asOf: LocalDate,
  planEnd: LocalDate,
): Omit<ReturnCost, 'line'>[] {
  const lines: Omit<ReturnCost, 'line'>[] = []
  for (const date of weeklyDates(schedule, addDays(asOf, -1))) {
    if (cost.paid.includes(date)) continue
    const inForce = (cost.stillOwed ?? []).filter((e) => e.date === date && e.on >= asOf)
    lines.push({
      ...common,
      schedule: { kind: 'once', on: date },
      ...(inForce.length > 0 ? { stillOwed: inForce.map((e) => ({ date: e.date, on: e.on })) } : {}),
    })
  }
  const weeklyLine = (first: LocalDate, last: LocalDate | undefined): Omit<ReturnCost, 'line'> => ({
    ...common,
    schedule: { kind: 'weekly', first, ...(last === undefined ? {} : { last }) },
  })
  const horizon = cost.paid.reduce((latest, date) => (date > latest ? date : latest), planEnd)
  let open: LocalDate | null = null
  let previous: LocalDate | null = null
  let cursor = weeklyNext(schedule, addDays(asOf, -1))
  while (cursor !== null && cursor <= horizon) {
    if (cost.paid.includes(cursor)) {
      if (open !== null && previous !== null) lines.push(weeklyLine(open, previous))
      open = null
    } else if (open === null) open = cursor
    previous = cursor
    cursor = weeklyNext(schedule, cursor)
  }
  if (open === null) open = cursor
  if (open !== null) lines.push(weeklyLine(open, schedule.last))
  return lines
}

function costLines(
  cost: DatedCost,
  asOf: LocalDate,
  planEnd: LocalDate,
  keepLine: boolean,
): Omit<ReturnCost, 'line'>[] {
  const common = {
    label: cost.label,
    amount: onPaper(cost.amount),
    permitted: cost.permitted,
    assigned: cost.assigned,
    kind: cost.kind,
    issuer: cost.issuer,
  }
  const { schedule } = cost
  if (schedule.kind === 'once') {
    if (schedule.on.kind === 'unknown') return [{ ...common, schedule: { kind: 'noDate' } }]
    if (!keepLine && cost.paid.includes(schedule.on.date)) return []
    const inForce = (cost.stillOwed ?? []).filter((e) => e.date < asOf && !cost.paid.includes(e.date) && e.on >= asOf)
    return [
      {
        ...common,
        schedule: { kind: 'once', on: schedule.on.date },
        ...(inForce.length > 0 ? { stillOwed: inForce.map((e) => ({ date: e.date, on: e.on })) } : {}),
      },
    ]
  }
  if (schedule.kind === 'weekly') return weeklyLines(cost, schedule, common, asOf, planEnd)
  if (schedule.kind === 'monthly') return monthlyLines(cost, schedule, common, asOf, planEnd)
  const lastDay = schedule.last.kind === 'date' ? schedule.last.date : planEnd
  const runs: { first: LocalDate; end: LocalDate }[] = []
  const firstDay = schedule.first > asOf ? schedule.first : asOf
  for (let date = firstDay; date <= lastDay; date = addDays(date, 1)) {
    if (cost.paid.includes(date)) continue
    const open = runs.at(-1)
    if (open !== undefined && open.end === addDays(date, -1)) open.end = date
    else runs.push({ first: date, end: date })
  }
  return runs.map((run) => ({
    ...common,
    schedule: {
      kind: 'daily',
      first: run.first,
      last: run.end === lastDay ? copy(schedule.last) : { kind: 'date', date: run.end },
    },
  }))
}

function actionEntry(record: ActionRecord, line: number): ReturnAction {
  return {
    line,
    subject: record.subject,
    routeId: record.routeId,
    channel: record.channel,
    started: copy(record.started),
    submitted: copy(record.submitted),
    evidenceHeld: record.evidenceHeld,
    verificationRequested: copy(record.verificationRequested),
    response: copy(record.response),
    ...(record.responseKind === undefined ? {} : { responseKind: record.responseKind }),
    issued: record.issued,
    usable: record.usable,
    access: record.access,
  }
}

/** Null when the session has no plan or no snapshot. `chosen` names the action records that print. */
export function toReturnValues(session: Session, chosen: ChosenParts = {}): ReturnValues | null {
  const { plan, snapshot } = session
  if (plan === null || snapshot === null) return null
  const hasCard = snapshot.card.amount.kind !== 'notApplicable'
  const planEnd = addDays(plan.start, plan.lengthDays - 1)
  const withdrawals: ReturnWithdrawal[] =
    hasCard && snapshot.card.access === 'available'
      ? session.withdrawals
          .filter((w) => !w.reflected && w.on >= snapshot.asOf)
          .map((w) => ({ on: w.on, cashReceived: w.cashReceived, fee: onPaper(w.fee) }))
      : []
  const costs: ReturnCost[] = []
  const lineOfCost = new Map<string, number>()
  for (const cost of session.costs) {
    for (const entry of costLines(cost, snapshot.asOf, planEnd, keepsLine(session, cost.id))) {
      const line = FIRST_COST_LINE + costs.length
      costs.push({ ...entry, line })
      lineOfCost.set(cost.id, line)
    }
  }
  const timingRequests: ReturnTimingRequest[] = []
  for (const request of session.timingRequests) {
    const line = lineOfCost.get(request.costId)
    const cost = session.costs.find((c) => c.id === request.costId)
    if (line === undefined || cost === undefined)
      throw new RangeError('toReturnValues: the request for ' + request.costId + ' names a cost with no line on paper')
    timingRequests.push({
      line,
      status: request.status,
      proposed: request.proposed.map((i) => ({ on: i.on, cents: i.cents })),
      inEffect: installmentsInEffect(request).map((i) => ({ ...i, paid: cost.paid.includes(i.on) })),
    })
  }
  timingRequests.sort((a, b) => a.line - b.line)
  let hardshipRequest: ReturnHardship | undefined
  if (session.hardshipRequest !== null) {
    const req = session.hardshipRequest
    const cost = session.costs.find((c) => c.id === req.costId)
    const line = lineOfCost.get(req.costId)
    if (cost !== undefined && cost.schedule.kind === 'once' && line !== undefined) {
      hardshipRequest = {
        line,
        status: req.status,
        proposed: onPaper(req.proposed),
        confirmed: copy(req.confirmed),
        paid: cost.schedule.on.kind === 'known' && cost.paid.includes(cost.schedule.on.date),
        extras: req.reportedExtras.map((extra) => ({ amount: onPaper(extra.amount), on: copy(extra.on) })),
        unknownTerms: [...req.unknownTerms],
      }
    }
  }
  const values: ReturnValues = {
    planStart: plan.start,
    planLength: plan.lengthDays,
    countedOn: snapshot.asOf,
    countedTime: snapshot.time,
    cash: onPaper(snapshot.cash),
    card: onPaper(snapshot.card.amount),
    cardAccess: hasCard ? snapshot.card.access : null,
    withdrawals: copy(withdrawals),
    income: copy(session.income),
    ...(session.moreIncome === undefined ? {} : { moreIncome: copy(session.moreIncome) }),
    costs: copy(costs),
    ...(timingRequests.length > 0 ? { timingRequests: copy(timingRequests) } : {}),
    ...(hardshipRequest === undefined ? {} : { hardshipRequest: copy(hardshipRequest) }),
    ...(snapshot.bank === undefined ? {} : { bank: copy(snapshot.bank) }),
  }
  const picked = session.actionRecords.filter((record) => (chosen.actionIds ?? []).includes(record.id))
  if (picked.length === 0) return values
  const first = returnLineNumbers(values).next
  return { ...values, actionSummaries: picked.map((record, index) => actionEntry(record, first + index)) }
}

export type ReturnLineNumbers = { timing: number[]; hardship: number | null; bank: number[]; next: number }

/** The accounts that print, in the order of their lines. */
export function bankLinesOf(bank: BankFunds | undefined): ('checking' | 'savings')[] {
  return (['checking', 'savings'] as const).filter((name) => bank?.[name] !== undefined)
}

/** The numbers the return block prints after the cost lines. `timing[i]` is the number of `values.timingRequests[i]`.
 *  `hardship` is the number of `values.hardshipRequest`, or null. `bank[i]` is the number of the i-th account of
 *  `bankLinesOf(values.bank)`. `next` is the first number no line uses yet. */
export function returnLineNumbers(
  values: Pick<ReturnValues, 'costs' | 'timingRequests' | 'hardshipRequest' | 'bank'>,
): ReturnLineNumbers {
  const first = FIRST_COST_LINE + values.costs.length
  const timing = (values.timingRequests ?? []).map((_, index) => first + index)
  const afterTiming = first + timing.length
  const hardship = values.hardshipRequest === undefined ? null : afterTiming
  const afterHardship = afterTiming + (hardship === null ? 0 : 1)
  const bank = bankLinesOf(values.bank).map((_, index) => afterHardship + index)
  return { timing, hardship, bank, next: afterHardship + bank.length }
}

/** Sends the card bill hardship block. Returns the first rejection, or null when rebuilt. */
function sendHardshipBlock(
  block: ReturnHardship,
  costId: string,
  send: (command: Command) => ApplyResult,
  stored: () => Session,
): Rejection | null {
  const added = send({
    type: 'addHardshipRequest',
    costId,
    terms: {
      proposed: copy(block.proposed),
      unknownTerms: [...block.unknownTerms],
      reportedExtras: copy(block.extras),
      confirmed: copy(block.confirmed),
    },
  })
  if (!added.ok) return added.rejection
  if (block.status !== 'drafted') {
    const set = send({ type: 'setHardshipStatus', status: block.status })
    if (!set.ok) return set.rejection
  }
  if (block.paid) {
    const cost = stored().costs.find((c) => c.id === costId)
    if (cost === undefined || cost.schedule.kind !== 'once' || cost.schedule.on.kind !== 'known') {
      return { kind: 'notAnOccurrence' }
    }
    const marked = send({ type: 'markPaid', costId, on: cost.schedule.on.date })
    if (!marked.ok) return marked.rejection
  }
  return null
}

/** Sends one request block. Returns the first rejection, or null when the block was rebuilt. */
function sendTimingBlock(
  block: ReturnTimingRequest,
  costId: string,
  send: (command: Command) => ApplyResult,
  stored: () => Session,
): Rejection | null {
  const asInstallments = block.inEffect.map((i) => ({ on: i.on, cents: i.cents }))
  const commands: Command[] = [{ type: 'addTimingRequest', costId, proposed: copy(block.proposed) }]
  if (block.status === 'agreedInPart') commands.push({ type: 'setTimingAgreedInPart', costId, agreed: asInstallments })
  else if (block.status !== 'drafted') commands.push({ type: 'setTimingStatus', costId, status: block.status })
  for (const command of commands) {
    const sent = send(command)
    if (!sent.ok) return sent.rejection
  }
  const request = findTimingRequest(stored(), costId)
  if (request === undefined || !sameInstallments(installmentsInEffect(request), asInstallments))
    return { kind: 'timingInstallmentShape' }
  for (const entry of block.inEffect) {
    if (!entry.paid) continue
    const marked = send({ type: 'markPaid', costId, on: entry.on })
    if (!marked.ok) return marked.rejection
  }
  return null
}

/** The stored schedule a printed line is sent as. A monthly line takes its day of the month from its first due date. */
function scheduleOfLine(line: ReturnSchedule): Schedule {
  switch (line.kind) {
    case 'daily':
      return { kind: 'daily', first: line.first, last: copy(line.last) }
    case 'weekly':
      return { kind: 'weekly', first: line.first, ...(line.last === undefined ? {} : { last: line.last }) }
    case 'monthly':
      return {
        kind: 'monthly',
        dayOfMonth: line.dayOfMonth ?? Number(line.first.slice(8, 10)),
        first: line.first,
        ...(line.last === undefined ? {} : { last: line.last }),
      }
    case 'once':
      return { kind: 'once', on: { kind: 'known', date: line.on } }
    case 'noDate':
      return { kind: 'once', on: { kind: 'unknown' } }
    default:
      return assertNever(line)
  }
}

/** The line of the first printed account that apply refuses, found by trying each alone. */
function bankLineOf(session: Session, values: ReturnValues): number {
  const numbers = returnLineNumbers(values).bank
  const names = bankLinesOf(values.bank)
  for (const [index, name] of names.entries()) {
    const account = values.bank?.[name]
    if (account === undefined) continue
    const alone = apply(session, {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: copy(values.cash),
        card: { amount: copy(values.card), access: values.cardAccess ?? 'unknown' },
        bank: { [name]: copy(account) },
      },
    })
    if (!alone.ok) return numbers[index] ?? 4
  }
  return numbers[0] ?? 4
}

export type ReturnReplay = { result: FromReturnResult; commands: Command[] }

/** fromReturnValues, plus the commands it sent and apply accepted, in the order sent. `commands` is empty when a line was rejected. */
export function replayReturnValues(values: ReturnValues): ReturnReplay {
  const errors: ReturnError[] = []
  const recorded: Command[] = []
  let session: Session = copy(emptySession)
  const send = (command: Command): ApplyResult => {
    const result = apply(session, command)
    if (result.ok) {
      session = result.session
      recorded.push(command)
    }
    return result
  }
  const failed = (): ReturnReplay => ({
    result: { ok: false, errors: errors.toSorted((a, b) => a.line - b.line) },
    commands: [],
  })

  const plan = send({ type: 'setPlan', start: values.planStart, lengthDays: values.planLength })
  if (!plan.ok) {
    errors.push({ line: plan.rejection.kind === 'planLengthOutOfRange' ? 2 : 1, rejection: plan.rejection })
    return failed()
  }
  if (values.cardAccess === null && values.card.kind !== 'notApplicable') {
    errors.push({ line: 6, rejection: { kind: 'amountInvalid', field: 'card' } })
    return failed()
  }
  const snapshot = {
    time: null,
    cash: copy(values.cash),
    card: { amount: copy(values.card), access: values.cardAccess ?? 'unknown' },
    ...(values.bank === undefined ? {} : { bank: copy(values.bank) }),
  } as const
  const first = send({ type: 'setSnapshot', snapshot })
  if (!first.ok) {
    const { rejection } = first
    const field = 'field' in rejection ? rejection.field : null
    const line = field === 'card' ? 5 : field === 'bank' ? bankLineOf(session, values) : 4
    errors.push({ line, rejection })
    return failed()
  }
  let countPlaced = true
  if (values.countedOn !== values.planStart) {
    const moved = send({ type: 'replaceSnapshot', asOf: values.countedOn, snapshot })
    if (!moved.ok) {
      errors.push({ line: 3, rejection: moved.rejection })
      countPlaced = false
    }
  }
  const idOfLine = new Map<number, string>()
  const rejectedLines = new Set<number>()
  for (const cost of values.costs.toSorted((a, b) => a.line - b.line)) {
    const schedule = scheduleOfLine(cost.schedule)
    const added = send({
      type: 'addCost',
      cost: {
        label: cost.label,
        amount: copy(cost.amount),
        schedule,
        permitted: cost.permitted,
        assigned: cost.assigned,
        kind: cost.kind,
        issuer: cost.issuer,
      },
    })
    if (!added.ok) {
      errors.push({ line: cost.line, rejection: added.rejection })
      rejectedLines.add(cost.line)
    } else if (added.createdId !== null) idOfLine.set(cost.line, added.createdId)
  }
  for (const block of values.timingRequests ?? []) {
    if (rejectedLines.has(block.line)) continue
    const costId = idOfLine.get(block.line)
    if (costId === undefined) {
      errors.push({ line: block.line, rejection: { kind: 'unknownCost' } })
      continue
    }
    const rejection = sendTimingBlock(block, costId, send, () => session)
    if (rejection !== null) errors.push({ line: block.line, rejection })
  }
  if (values.hardshipRequest !== undefined) {
    const block = values.hardshipRequest
    if (!rejectedLines.has(block.line)) {
      const costId = idOfLine.get(block.line)
      if (costId === undefined) {
        errors.push({ line: block.line, rejection: { kind: 'unknownCost' } })
      } else {
        const rejection = sendHardshipBlock(block, costId, send, () => session)
        if (rejection !== null) errors.push({ line: block.line, rejection })
      }
    }
  }
  for (const cost of values.costs.toSorted((a, b) => a.line - b.line)) {
    if (!countPlaced || rejectedLines.has(cost.line)) continue
    const costId = idOfLine.get(cost.line)
    if (costId === undefined) continue
    for (const entry of cost.stillOwed ?? []) {
      const answered = send({
        type: 'answerPast',
        costId,
        date: entry.date,
        answer: { kind: 'stillOwed', on: entry.on },
      })
      if (!answered.ok) {
        errors.push({ line: cost.line, rejection: answered.rejection })
        break
      }
    }
  }
  for (const w of values.withdrawals) {
    const added = send({
      type: 'addWithdrawal',
      withdrawal: { on: w.on, cashReceived: w.cashReceived, fee: copy(w.fee), reflected: false },
    })
    if (!added.ok) errors.push({ line: 7, rejection: added.rejection })
  }
  // One command for the whole list, as Enter sends: setIncome for one income, setIncomes for two or more.
  const incomes = values.income === null ? [] : [values.income, ...(values.moreIncome ?? [])]
  if (incomes.length === 1 && values.income !== null) {
    const set = send({ type: 'setIncome', income: copy(values.income) })
    if (!set.ok) errors.push({ line: 8, rejection: set.rejection })
  } else if (incomes.length > 1) {
    const set = send({ type: 'setIncomes', incomes: copy(incomes) })
    if (!set.ok) {
      const { rejection } = set
      errors.push(
        rejection.kind === 'incomeInvalid'
          ? { line: 8, item: rejection.item, rejection: rejection.because }
          : { line: 8, rejection },
      )
    }
  }
  for (const entry of (values.actionSummaries ?? []).toSorted((a, b) => a.line - b.line)) {
    const { line, ...fields } = entry
    const added = send({ type: 'addAction', action: { ...copy(fields), note: null } })
    if (!added.ok) errors.push({ line, rejection: added.rejection })
  }
  if (errors.length > 0) return failed()
  send({ type: 'lockDayOne' })
  return { result: { ok: true, session }, commands: recorded }
}

/** Builds a session by sending commands through apply. No session is returned when any line is rejected. */
export function fromReturnValues(values: ReturnValues): FromReturnResult {
  return replayReturnValues(values).result
}
