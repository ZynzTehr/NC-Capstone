// src/packages/domain/return-values.ts
import { apply } from './apply'
import { addDays } from './dates'
import { emptySession } from './session'
import type {
  Amount,
  ApplyResult,
  AssignedPocket,
  CardAccess,
  Cents,
  Command,
  CostKind,
  DailyLast,
  DatedCost,
  IncomeExpectation,
  IssuerRelation,
  LocalDate,
  PermittedMethod,
  Rejection,
  Session,
} from './types'

export type ReturnSchedule =
  | { kind: 'once'; on: LocalDate }
  | { kind: 'noDate' }
  | { kind: 'daily'; first: LocalDate; last: DailyLast }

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
}

export type ReturnValues = {
  planStart: LocalDate // line 1
  planLength: 14 | 21 // line 2
  countedOn: LocalDate // line 3
  countedTime: string | null // line 3. Printed, never typed, never read back
  cash: Amount // line 4: known or unknown
  card: Amount // line 5: known, unknown, or notApplicable for "No card"
  cardAccess: CardAccess | null // line 6: null when there is no card
  withdrawals: ReturnWithdrawal[] // line 7: empty when no withdrawal has a line
  income: IncomeExpectation | null // line 8
  costs: ReturnCost[] // lines 9 and on, numbered from 9
}

export type ReturnError = { line: number; rejection: Rejection }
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

function costLines(cost: DatedCost, asOf: LocalDate, planEnd: LocalDate): Omit<ReturnCost, 'line'>[] {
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
    if (cost.paid.includes(schedule.on.date)) return []
    return [{ ...common, schedule: { kind: 'once', on: schedule.on.date } }]
  }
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

/** Null when the session has no plan or no snapshot. */
export function toReturnValues(session: Session): ReturnValues | null {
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
  const costs: ReturnCost[] = session.costs
    .flatMap((cost) => costLines(cost, snapshot.asOf, planEnd))
    .map((cost, index) => ({ ...cost, line: FIRST_COST_LINE + index }))
  return {
    planStart: plan.start,
    planLength: plan.lengthDays,
    countedOn: snapshot.asOf,
    countedTime: snapshot.time,
    cash: onPaper(snapshot.cash),
    card: onPaper(snapshot.card.amount),
    cardAccess: hasCard ? snapshot.card.access : null,
    withdrawals: copy(withdrawals),
    income: copy(session.income),
    costs: copy(costs),
  }
}

/** Builds a session by sending commands through apply. No session is returned when any line is rejected. */
export function fromReturnValues(values: ReturnValues): FromReturnResult {
  const errors: ReturnError[] = []
  let session: Session = copy(emptySession)
  const send = (command: Command): ApplyResult => {
    const result = apply(session, command)
    if (result.ok) session = result.session
    return result
  }
  const failed = (): FromReturnResult => ({ ok: false, errors: errors.toSorted((a, b) => a.line - b.line) })

  const plan = send({ type: 'setPlan', start: values.planStart, lengthDays: values.planLength })
  if (!plan.ok) {
    errors.push({ line: 1, rejection: plan.rejection })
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
  } as const
  const first = send({ type: 'setSnapshot', snapshot })
  if (!first.ok) {
    const { rejection } = first
    const onCard = 'field' in rejection && rejection.field === 'card'
    errors.push({ line: onCard ? 5 : 4, rejection })
    return failed()
  }
  if (values.countedOn !== values.planStart) {
    const moved = send({ type: 'replaceSnapshot', asOf: values.countedOn, snapshot })
    if (!moved.ok) errors.push({ line: 3, rejection: moved.rejection })
  }
  for (const cost of values.costs.toSorted((a, b) => a.line - b.line)) {
    const schedule: Session['costs'][number]['schedule'] =
      cost.schedule.kind === 'daily'
        ? { kind: 'daily', first: cost.schedule.first, last: copy(cost.schedule.last) }
        : {
            kind: 'once',
            on: cost.schedule.kind === 'once' ? { kind: 'known', date: cost.schedule.on } : { kind: 'unknown' },
          }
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
    if (!added.ok) errors.push({ line: cost.line, rejection: added.rejection })
  }
  for (const w of values.withdrawals) {
    const added = send({
      type: 'addWithdrawal',
      withdrawal: { on: w.on, cashReceived: w.cashReceived, fee: copy(w.fee), reflected: false },
    })
    if (!added.ok) errors.push({ line: 7, rejection: added.rejection })
  }
  if (values.income !== null) {
    const set = send({ type: 'setIncome', income: copy(values.income) })
    if (!set.ok) errors.push({ line: 8, rejection: set.rejection })
  }
  if (errors.length > 0) return failed()
  send({ type: 'lockDayOne' })
  return { ok: true, session }
}
