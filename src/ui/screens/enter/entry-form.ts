// src/ui/screens/enter/entry-form.ts
// The draft behind the Enter money and costs screen and the pure functions that turn it into session commands.
import {
  addDays,
  apply,
  dayOf,
  isLocalDate,
  type Amount,
  type CardAccess,
  type Command,
  type DateValue,
  type IncomeExpectation,
  type LocalDate,
  type PayMethod,
  type PlanWindow,
  type Rejection,
  type Session,
  type Tri,
  type Withdrawal,
  type WithdrawalId,
} from '../../../packages/domain'
import { amountOfDraft, draftOfAmount, type DayDraft, type MoneyDraft } from '../../parts/field-values'

export type WithdrawalDraft = {
  id: WithdrawalId | null // null for one not saved yet
  key: string // the id, or 'new1', 'new2' and so on for an unsaved one
  on: DayDraft
  cashReceived: MoneyDraft
  fee: MoneyDraft
  reflected: boolean | null // null means not answered
}
export type IncomeDraft = {
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
  confirmed: Tri
}
export type EntryDraft = {
  planLocked: boolean
  start: string // the DateField value. '' while empty
  lengthDays: 14 | 21
  time: string
  asOf: LocalDate | null // the stored snapshot's as-of date, or null when there is no snapshot
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null // null means not answered
  withdrawals: WithdrawalDraft[]
  income: IncomeDraft | null
}

export type FieldKey = string
export type FieldError = { field: FieldKey; message: string }
export type SubmitResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }

const BLANK: MoneyDraft = { text: '', choice: 'typed' }

function dayDraftOfDate(plan: PlanWindow | null, date: LocalDate): DayDraft {
  return plan !== null && dayOf(plan, date) !== null ? { kind: 'day', date } : { kind: 'other', date }
}

function dayDraftOfValue(plan: PlanWindow | null, value: DateValue): DayDraft {
  return value.kind === 'unknown' ? { kind: 'unknown' } : dayDraftOfDate(plan, value.date)
}

export function toEntryDraft(session: Session, today: LocalDate): EntryDraft {
  const { plan, snapshot } = session
  const asOf = snapshot === null ? null : snapshot.asOf
  const withdrawals: WithdrawalDraft[] = session.withdrawals.map((stored) => ({
    id: stored.id,
    key: stored.id,
    on:
      plan !== null && dayOf(plan, stored.on) !== null && asOf !== null && stored.on >= asOf
        ? { kind: 'day', date: stored.on }
        : { kind: 'other', date: stored.on },
    cashReceived: draftOfAmount({ kind: 'known', cents: stored.cashReceived }),
    fee: draftOfAmount(stored.fee),
    reflected: stored.reflected,
  }))
  const { income } = session
  return {
    planLocked: plan === null ? false : session.dayOneLocked,
    start: plan === null ? today : plan.start,
    lengthDays: plan === null ? 14 : plan.lengthDays,
    time: snapshot === null ? '' : (snapshot.time ?? ''),
    asOf,
    cash: snapshot === null ? { ...BLANK } : draftOfAmount(snapshot.cash),
    card: snapshot === null ? { ...BLANK } : draftOfAmount(snapshot.card.amount),
    cardAccess: snapshot === null || snapshot.card.amount.kind === 'notApplicable' ? null : snapshot.card.access,
    withdrawals,
    income:
      income === null
        ? null
        : {
            expectedOn: dayDraftOfValue(plan, income.expectedOn),
            amount: draftOfAmount(income.amount),
            usableOn: dayDraftOfValue(plan, income.usableOn),
            method: income.method,
            confirmed: income.confirmed,
          },
  }
}

function keepIfInside(plan: PlanWindow | null, value: DayDraft): DayDraft {
  if (value.kind !== 'day') return value
  return plan !== null && dayOf(plan, value.date) !== null ? value : { kind: 'none' }
}

/** The as-of date for a draft, given the start of the stored plan or null when there is none. */
function asOfFor(draft: EntryDraft, storedStart: string | null): string {
  if (draft.asOf === null) return draft.start
  if (!draft.planLocked && storedStart !== null && draft.asOf === storedStart) return draft.start
  return draft.asOf
}

/** The answer a withdrawal holds once its date and the as-of date are known. The saved answer stands when both
 *  are back at their saved values. A date that is the as-of date otherwise starts unanswered. */
function answerAfter(
  w: WithdrawalDraft,
  date: string | null,
  asOf: string,
  session: Session | undefined,
): boolean | null {
  const saved = w.id === null || session === undefined ? undefined : session.withdrawals.find((e) => e.id === w.id)
  if (saved !== undefined && date === saved.on && session?.snapshot?.asOf === asOf) return saved.reflected
  return date !== null && date === asOf ? null : w.reflected
}

/** Pass the session the draft was built from, so a change of Day 1 that moves the as-of date can clear the
 *  "already included" answers it makes stale. */
export function setDraftPlan(draft: EntryDraft, start: string, lengthDays: 14 | 21, session?: Session): EntryDraft {
  const plan: PlanWindow | null = isLocalDate(start) ? { start, lengthDays } : null
  const storedStart = session?.plan?.start ?? null
  const before = asOfFor(draft, storedStart)
  const after = asOfFor({ ...draft, start, lengthDays }, storedStart)
  return {
    ...draft,
    start,
    lengthDays,
    withdrawals: draft.withdrawals.map((w) => {
      const on = keepIfInside(plan, w.on)
      if (before === after) return { ...w, on }
      return { ...w, on, reflected: answerAfter(w, dayOfDraft(on), after, session) }
    }),
    income:
      draft.income === null
        ? null
        : {
            ...draft.income,
            expectedOn: keepIfInside(plan, draft.income.expectedOn),
            usableOn: keepIfInside(plan, draft.income.usableOn),
          },
  }
}

/** The form's as-of date. Day 1 and the first count are one field until the count is moved on its own. */
export function formAsOf(draft: EntryDraft, session: Session): string {
  return asOfFor(draft, session.plan === null ? null : session.plan.start)
}

/** The date a withdrawal draft holds, picked or typed, or null when it holds none. */
function dayOfDraft(on: DayDraft): string | null {
  return on.kind === 'day' || on.kind === 'other' ? on.date : null
}

/** True while the "already include" question is showing: the chosen date, picked or typed, is the form's as-of date. */
export function asksReflected(draft: EntryDraft, session: Session, w: WithdrawalDraft): boolean {
  const date = dayOfDraft(w.on)
  return date !== null && date !== '' && date === formAsOf(draft, session)
}

/** Sets a withdrawal's day. Moving back to the saved date restores the saved answer. A new date that is the
 *  as-of date starts unanswered. Any other date keeps the answer. */
export function setWithdrawalDay(draft: EntryDraft, session: Session, key: string, on: DayDraft): EntryDraft {
  const date = dayOfDraft(on)
  const asOf = formAsOf(draft, session)
  return {
    ...draft,
    withdrawals: draft.withdrawals.map((w) =>
      w.key === key ? { ...w, on, reflected: answerAfter(w, date, asOf, session) } : w,
    ),
  }
}

export function errorSummary(count: number): string {
  return count === 1 ? '1 thing to fix. Nothing was saved yet.' : `${count} things to fix. Nothing was saved yet.`
}

const MESSAGE_NOT_A_NUMBER = 'Enter an amount in dollars, such as 12 or 12.50.'
const MESSAGE_NEGATIVE = 'Enter an amount of $0 or more.'
const MESSAGE_DECIMALS = 'Use no more than two digits after the point.'
const MESSAGE_LARGE = 'Enter an amount up to $999,999.99.'
const MESSAGE_RANGE = 'Enter an amount from $0 to $999,999.99.'
const MESSAGE_START_IN_USE =
  'Day 1 cannot change while costs or withdrawals are listed. Remove them first, or clear my work and start again.'
const MESSAGE_REFLECTED = 'Say whether the balances already include this withdrawal.'
const MESSAGE_GENERIC = 'This could not be saved. Check this part and try again.'

function parseMessage(error: 'notANumber' | 'negative' | 'tooManyDecimals' | 'tooLarge'): string {
  switch (error) {
    case 'notANumber':
      return MESSAGE_NOT_A_NUMBER
    case 'negative':
      return MESSAGE_NEGATIVE
    case 'tooManyDecimals':
      return MESSAGE_DECIMALS
    case 'tooLarge':
      return MESSAGE_LARGE
    default:
      throw new Error('entry-form: unrecognised parse error')
  }
}

function amountError(field: FieldKey, draft: MoneyDraft, errors: FieldError[]): void {
  const parsed = amountOfDraft(draft)
  if (!parsed.ok) errors.push({ field, message: parseMessage(parsed.error) })
}

function dayError(field: FieldKey, value: DayDraft, errors: FieldError[], choose: string | null): void {
  if (value.kind === 'none' && choose !== null) errors.push({ field, message: choose })
  if (value.kind === 'other' && value.date === '') errors.push({ field, message: 'Enter the date.' })
}

function formErrors(draft: EntryDraft, session: Session): FieldError[] {
  const errors: FieldError[] = []
  if (!draft.planLocked && draft.start === '') errors.push({ field: 'start', message: 'Enter the date for Day 1.' })
  amountError('cash', draft.cash, errors)
  amountError('card', draft.card, errors)
  for (const w of draft.withdrawals) {
    const base = `w:${w.key}`
    dayError(`${base}:on`, w.on, errors, 'Choose the day of the withdrawal.')
    const received = amountOfDraft(w.cashReceived)
    if (!received.ok) errors.push({ field: `${base}:cashReceived`, message: parseMessage(received.error) })
    else if (received.amount.kind !== 'known')
      errors.push({ field: `${base}:cashReceived`, message: 'Enter the cash received.' })
    amountError(`${base}:fee`, w.fee, errors)
    if (w.reflected === null && asksReflected(draft, session, w)) {
      errors.push({ field: `${base}:reflected`, message: MESSAGE_REFLECTED })
    }
  }
  if (draft.income !== null) {
    dayError('pay:expectedOn', draft.income.expectedOn, errors, null)
    amountError('pay:amount', draft.income.amount, errors)
    dayError('pay:usableOn', draft.income.usableOn, errors, null)
  }
  return errors
}

function sameAmount(a: Amount, b: Amount): boolean {
  if (a.kind === 'known') return b.kind === 'known' && a.cents === b.cents
  return a.kind === b.kind
}

function sameDate(a: DateValue, b: DateValue): boolean {
  if (a.kind === 'known') return b.kind === 'known' && a.date === b.date
  return b.kind === 'unknown'
}

function amountOf(draft: MoneyDraft): Amount {
  const parsed = amountOfDraft(draft)
  if (!parsed.ok) throw new Error('entry-form: an amount that failed its check reached the commands')
  return parsed.amount
}

function dateOf(value: DayDraft): DateValue {
  switch (value.kind) {
    case 'day':
    case 'other':
      return { kind: 'known', date: value.date }
    case 'none':
    case 'unknown':
    case 'planEnd': // no pay picker offers it, so it can only mean no date
      return { kind: 'unknown' }
    default:
      throw new Error('entry-form: unrecognised day draft')
  }
}

function knownDay(value: DayDraft): LocalDate {
  if (value.kind === 'day' || value.kind === 'other') return value.date
  throw new Error('entry-form: a withdrawal without a day reached the commands')
}

type Origin = { part: 'plan' } | { part: 'snapshot' } | { part: 'withdrawal'; key: string } | { part: 'income' }

function cashReceivedOf(w: WithdrawalDraft): number {
  const amount = amountOf(w.cashReceived)
  if (amount.kind !== 'known') throw new Error('entry-form: a withdrawal without cash received reached the commands')
  return amount.cents
}

function storedTime(time: string | null): string | null {
  if (time === null) return null
  const trimmed = time.trim()
  return trimmed === '' ? null : trimmed
}

function buildCommands(draft: EntryDraft, session: Session): { commands: Command[]; origins: Origin[] } {
  const commands: Command[] = []
  const origins: Origin[] = []
  const add = (command: Command, origin: Origin): void => {
    commands.push(command)
    origins.push(origin)
  }

  const kept = new Set(draft.withdrawals.flatMap((w) => (w.id === null ? [] : [w.id])))
  for (const stored of session.withdrawals) {
    if (!kept.has(stored.id)) add({ type: 'removeWithdrawal', id: stored.id }, { part: 'withdrawal', key: stored.id })
  }

  const { plan } = session
  if (!draft.planLocked && (plan === null || plan.start !== draft.start || plan.lengthDays !== draft.lengthDays)) {
    add({ type: 'setPlan', start: draft.start, lengthDays: draft.lengthDays }, { part: 'plan' })
  }

  const cash = amountOf(draft.cash)
  const cardAmount = amountOf(draft.card)
  const access: CardAccess = draft.cardAccess === null || draft.card.choice === 'noCard' ? 'unknown' : draft.cardAccess
  const time = storedTime(draft.time)
  const { snapshot } = session
  if (
    snapshot === null ||
    storedTime(snapshot.time) !== time ||
    !sameAmount(snapshot.cash, cash) ||
    !sameAmount(snapshot.card.amount, cardAmount) ||
    snapshot.card.access !== access
  ) {
    add(
      {
        type: 'setSnapshot',
        snapshot: { time: time === null ? null : draft.time, cash, card: { amount: cardAmount, access } },
      },
      { part: 'snapshot' },
    )
  }

  for (const w of draft.withdrawals) {
    const withdrawal = {
      on: knownDay(w.on),
      cashReceived: cashReceivedOf(w),
      fee: amountOf(w.fee),
      reflected: w.reflected,
    }
    if (w.id === null) {
      add({ type: 'addWithdrawal', withdrawal }, { part: 'withdrawal', key: w.key })
      continue
    }
    const stored = session.withdrawals.find((entry: Withdrawal) => entry.id === w.id)
    if (
      stored === undefined ||
      stored.on !== withdrawal.on ||
      stored.cashReceived !== withdrawal.cashReceived ||
      !sameAmount(stored.fee, withdrawal.fee) ||
      (withdrawal.reflected !== null && stored.reflected !== withdrawal.reflected)
    ) {
      add({ type: 'editWithdrawal', id: w.id, withdrawal }, { part: 'withdrawal', key: w.key })
    }
  }

  if (draft.income === null) {
    if (session.income !== null) add({ type: 'clearIncome' }, { part: 'income' })
  } else {
    const income: IncomeExpectation = {
      amount: amountOf(draft.income.amount),
      expectedOn: dateOf(draft.income.expectedOn),
      usableOn: dateOf(draft.income.usableOn),
      method: draft.income.method,
      confirmed: draft.income.confirmed,
    }
    const stored = session.income
    if (
      stored === null ||
      !sameAmount(stored.amount, income.amount) ||
      !sameDate(stored.expectedOn, income.expectedOn) ||
      !sameDate(stored.usableOn, income.usableOn) ||
      stored.method !== income.method ||
      stored.confirmed !== income.confirmed
    ) {
      add({ type: 'setIncome', income }, { part: 'income' })
    }
  }
  return { commands, origins }
}

function firstField(origin: Origin): FieldKey {
  switch (origin.part) {
    case 'plan':
      return 'start'
    case 'snapshot':
      return 'cash'
    case 'withdrawal':
      return `w:${origin.key}:on`
    case 'income':
      return 'pay:expectedOn'
    default:
      throw new Error('entry-form: unrecognised origin')
  }
}

function fieldOfName(origin: Origin, name: string): FieldKey {
  switch (name) {
    case 'start':
      return 'start'
    case 'time':
      return 'time'
    case 'cash':
      return 'cash'
    case 'card':
      return 'card'
    case 'amount':
      return 'pay:amount'
    case 'expectedOn':
      return 'pay:expectedOn'
    case 'usableOn':
      return 'pay:usableOn'
    case 'on':
    case 'fee':
    case 'cashReceived':
      return origin.part === 'withdrawal' ? `w:${origin.key}:${name}` : firstField(origin)
    default:
      return firstField(origin)
  }
}

function countIsLate(session: Session, start: string): boolean {
  const { snapshot } = session
  return snapshot !== null && isLocalDate(start) && snapshot.asOf > addDays(start, 13)
}

function at(field: FieldKey, message: string): FieldError {
  return { field, message }
}

function rejectionError(rejection: Rejection, origin: Origin, command: Command, session: Session): FieldError {
  const withdrawalField = (part: string): FieldKey =>
    origin.part === 'withdrawal' ? `w:${origin.key}:${part}` : firstField(origin)
  switch (rejection.kind) {
    case 'dateInvalid':
      return at(fieldOfName(origin, rejection.field), 'Enter a real date.')
    case 'amountInvalid':
      return rejection.field === 'cashReceived'
        ? at(fieldOfName(origin, 'cashReceived'), 'Enter the cash received as an amount above $0.')
        : at(fieldOfName(origin, rejection.field), MESSAGE_RANGE)
    case 'timeTooLong':
      return at('time', 'Keep the time to 20 characters or fewer.')
    case 'planStartInUse':
      return at('start', MESSAGE_START_IN_USE)
    case 'planLengthInUse':
      return command.type === 'setPlan' && countIsLate(session, command.start)
        ? at('lengthDays', 'My latest count is dated after Day 14. A count cannot be removed, so keep 21 days.')
        : at(
            'lengthDays',
            'A cost or withdrawal is dated after Day 14. Change or remove it first, then choose 14 days.',
          )
    case 'dateBeforePlanStart':
      if (origin.part !== 'plan') return at(firstField(origin), MESSAGE_GENERIC)
      // apply checks the early cost before it checks that a stored plan is in use. A stored plan with a cost
      // dated before the new Day 1 is also a plan in use, so the message for Day 1 in use is the true one.
      return session.plan === null
        ? at('start', 'A cost is dated before this Day 1. Change that cost first.')
        : at('start', MESSAGE_START_IN_USE)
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
    default:
      return at(firstField(origin), MESSAGE_GENERIC)
  }
}

export function submitEntry(draft: EntryDraft, session: Session): SubmitResult {
  const errors = formErrors(draft, session)
  if (errors.length > 0) return { ok: false, errors }
  const { commands, origins } = buildCommands(draft, session)
  let current = session
  for (const [index, command] of commands.entries()) {
    const result = apply(current, command)
    if (!result.ok) {
      const origin = origins[index]
      if (origin === undefined) throw new Error('entry-form: a command has no origin')
      return { ok: false, errors: [rejectionError(result.rejection, origin, command, session)] }
    }
    current = result.session
  }
  return { ok: true, session: current, commands }
}
