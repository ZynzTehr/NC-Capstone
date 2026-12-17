// src/features/spending-plan/entry-rejection.ts
// Maps domain Rejection values from apply() back to Enter form FieldErrors.
import {
  addDays,
  isLocalDate,
  MAX_PLAN_DAYS,
  planEndWords,
  type Command,
  type Rejection,
  type Session,
} from '../../domain'
import {
  MESSAGE_GENERIC,
  MESSAGE_RANGE,
  type FieldError,
  type FieldKey,
} from '../../design/primitives/forms/field-errors'
import { payField } from '../../design/primitives/forms/income-draft'

export const MESSAGE_START_IN_USE =
  'Day 1 cannot change while costs or withdrawals are listed. Remove them first, or clear my work and start again.'
export const MESSAGE_REFLECTED = 'Say whether the balances already include this withdrawal.'

export type CommandOrigin =
  | { part: 'plan' }
  | { part: 'snapshot' }
  | { part: 'withdrawal'; key: string }
  | { part: 'income'; item?: number }
  | { part: 'cost'; key: string }

const latestEnd = (start: string): string => addDays(start, MAX_PLAN_DAYS - 1)
const itemOf = (origin: CommandOrigin): number => (origin.part === 'income' ? (origin.item ?? 0) : 0)
const at = (field: FieldKey, message: string): FieldError => ({ field, message })

function firstField(origin: CommandOrigin): FieldKey {
  switch (origin.part) {
    case 'plan':
      return 'start'
    case 'snapshot':
      return 'cash'
    case 'withdrawal':
      return `w:${origin.key}:on`
    case 'income':
      return payField(itemOf(origin), 'expectedOn')
    case 'cost':
      return `c:${origin.key}:label`
    default:
      throw new Error('entry-rejection: unrecognised origin')
  }
}

function fieldOfName(origin: CommandOrigin, name: string): FieldKey {
  switch (name) {
    case 'start':
    case 'time':
    case 'cash':
    case 'card':
      return name
    case 'bank':
      return 'bank:checking'
    case 'amount':
      return origin.part === 'cost' ? `c:${origin.key}:amount` : payField(itemOf(origin), 'amount')
    case 'expectedOn':
      return payField(itemOf(origin), 'expectedOn')
    case 'usableOn':
      return payField(itemOf(origin), 'usableOn')
    case 'on':
      if (origin.part === 'cost') return `c:${origin.key}:on`
      return origin.part === 'withdrawal' ? `w:${origin.key}:on` : firstField(origin)
    case 'fee':
    case 'cashReceived':
      return origin.part === 'withdrawal' ? `w:${origin.key}:${name}` : firstField(origin)
    case 'first':
    case 'last':
      return origin.part === 'cost' ? `c:${origin.key}:${name}` : firstField(origin)
    default:
      return firstField(origin)
  }
}

function countIsLate(session: Session, start: string, lengthDays: number): boolean {
  const { snapshot } = session
  return snapshot !== null && isLocalDate(start) && snapshot.asOf > addDays(start, lengthDays - 1)
}

function monthlyFieldOf(command: Command, origin: CommandOrigin, name: string): FieldKey | null {
  if (origin.part !== 'cost') return null
  if ((command.type !== 'addCost' && command.type !== 'editCost') || command.cost.schedule.kind !== 'monthly')
    return null
  return name === 'first' ? `c:${origin.key}:due` : name === 'last' ? `c:${origin.key}:dueLast` : null
}

export function rejectionError(
  rejection: Rejection,
  origin: CommandOrigin,
  command: Command,
  session: Session,
): FieldError {
  if (rejection.kind === 'incomeInvalid') {
    return rejectionError(rejection.because, { part: 'income', item: rejection.item }, command, session)
  }
  const withdrawalField = (part: string): FieldKey =>
    origin.part === 'withdrawal' ? `w:${origin.key}:${part}` : firstField(origin)
  switch (rejection.kind) {
    case 'dateInvalid':
      return at(
        monthlyFieldOf(command, origin, rejection.field) ?? fieldOfName(origin, rejection.field),
        'Enter a real date.',
      )
    case 'amountInvalid':
      return rejection.field === 'cashReceived'
        ? at(fieldOfName(origin, 'cashReceived'), 'Enter the cash received as an amount above $0.')
        : at(fieldOfName(origin, rejection.field), MESSAGE_RANGE)
    case 'timeTooLong':
      return at('time', 'Keep the time to 20 characters or fewer.')
    case 'planStartInUse':
      return at('start', MESSAGE_START_IN_USE)
    case 'planLengthInUse':
      if (command.type === 'setPlan' && command.unsure === true) return at('end-unsure', planEndWords.unsureInUse)
      return command.type === 'setPlan' &&
        session.snapshot !== null &&
        countIsLate(session, command.start, command.lengthDays)
        ? at('end', planEndWords.countAfterEnd(session.snapshot.asOf))
        : at('end', planEndWords.costAfterEnd)
    case 'planLengthOutOfRange':
      return at('end', command.type === 'setPlan' ? planEndWords.afterLimit(latestEnd(command.start)) : MESSAGE_GENERIC)
    case 'dateBeforePlanStart':
      if (origin.part === 'cost') {
        return at(
          monthlyFieldOf(command, origin, 'first') ?? `c:${origin.key}:on`,
          'This date is before Day 1. Choose Day 1 or later.',
        )
      }
      if (origin.part !== 'plan') return at(firstField(origin), MESSAGE_GENERIC)
      if (session.plan === null) {
        const hardshipCost =
          session.hardshipRequest === null
            ? undefined
            : session.costs.find((cost) => cost.id === session.hardshipRequest?.costId)
        if (
          hardshipCost !== undefined &&
          command.type === 'setPlan' &&
          hardshipCost.schedule.kind === 'once' &&
          hardshipCost.schedule.on.kind === 'known' &&
          hardshipCost.schedule.on.date < command.start
        ) {
          return at(
            'start',
            'The card bill is dated before this Day 1. Open Ask about my card bill and remove the request, or choose an earlier Day 1.',
          )
        }
        return at('start', 'A cost is dated before this Day 1. Change that cost first.')
      }
      return at('start', MESSAGE_START_IN_USE)
    case 'dayOneLocked':
      return at('start', 'The plan dates are fixed because a sheet was printed with them.')
    case 'withdrawalAfterPlanEnd':
      return at(withdrawalField('on'), 'This date is after the plan ends. Choose a day inside the plan.')
    case 'withdrawalNoCard':
      return at(withdrawalField('on'), 'A withdrawal needs a card. The card line says No card.')
    case 'withdrawalCardNotUsable':
      return at(
        withdrawalField('on'),
        'A withdrawal needs a card that can be used. Card access is not marked Available.',
      )
    case 'reflectedNotAnswered':
      return at(withdrawalField('reflected'), MESSAGE_REFLECTED)
    case 'costHasHardshipRequest':
      return at(
        origin.part === 'cost' ? `c:${origin.key}:label` : firstField(origin),
        'This bill has a card bill request. Its amount, date, kind and who it is from cannot change here. Open Ask about my card bill and remove the request first.',
      )
    case 'labelEmpty':
      return at(firstField(origin), 'Write what this cost is.')
    case 'labelTooLong':
      return at(firstField(origin), 'Keep this to 60 characters or fewer.')
    case 'dayOutsidePlan':
      return at(fieldOfName(origin, rejection.field === 'last' ? 'last' : 'first'), 'Choose a day inside the plan.')
    case 'rangeReversed':
      return at(
        origin.part === 'cost'
          ? (monthlyFieldOf(command, origin, 'last') ?? `c:${origin.key}:last`)
          : firstField(origin),
        'The last day is before the first day.',
      )
    case 'assignmentNotPermitted':
      return at(
        origin.part === 'cost' ? `c:${origin.key}:assigned` : firstField(origin),
        'This cost cannot be paid from that pocket. Choose again.',
      )
    default:
      return at(firstField(origin), MESSAGE_GENERIC)
  }
}
