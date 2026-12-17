// src/features/spending-plan/entry-form.ts
// EntryDraft orchestration and pure functions that turn the Enter screen draft into session commands.
import {
  addDays,
  apply,
  dayOf,
  daysBetween,
  incomesOf,
  isLocalDate,
  MAX_PLAN_DAYS,
  planEndWords,
  type CardAccess,
  type Command,
  type LocalDate,
  type PlanWindow,
  type Session,
  type Withdrawal,
  type WithdrawalId,
} from '../../domain'
import { amountOfDraft, draftOfAmount, type DayDraft, type MoneyDraft } from '../../design/primitives/field-values'
import {
  BANK_NOT_COUNTED_NOTE,
  bankDraftOf,
  bankErrors,
  bankHolds,
  bankOfDraft,
  sameBank,
  type BankDrafts,
  type BankName,
} from '../../design/primitives/forms/bank-draft'
import {
  costDraftOf,
  costInputOf,
  costInputOrThrow,
  lockedByRequest,
  newCostDraft,
  sameCost,
  type CostDraft,
} from '../../design/primitives/forms/cost-draft'
import {
  amountError,
  amountOf,
  BLANK_MONEY,
  dayError,
  parseMessage,
  sameAmount,
  type FieldError,
} from '../../design/primitives/forms/field-errors'
import {
  incomeDraftOf,
  incomeErrors,
  incomeOfDraft,
  sameIncome,
  type IncomeDraft,
} from '../../design/primitives/forms/income-draft'
import { MESSAGE_REFLECTED, rejectionError, type CommandOrigin } from './entry-rejection'

export * from '../../design/primitives/forms/bank-draft'
export * from '../../design/primitives/forms/cost-draft'
export * from '../../design/primitives/forms/field-errors'
export * from '../../design/primitives/forms/income-draft'
export { MESSAGE_REFLECTED } from './entry-rejection'

export type WithdrawalDraft = {
  id: WithdrawalId | null
  key: string
  on: DayDraft
  cashReceived: MoneyDraft
  fee: MoneyDraft
  reflected: boolean | null
}

export type EntryDraft = {
  planLocked: boolean
  start: string
  lengthDays: number
  end: string
  unsure: boolean
  time: string
  asOf: LocalDate | null
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  bank: BankDrafts
  withdrawals: WithdrawalDraft[]
  incomes: IncomeDraft[]
  costs: CostDraft[]
}

export type SubmitResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }

export function bankNote(draft: EntryDraft, name: BankName): string | null {
  const account = draft.bank[name]
  return bankHolds(account) && !account.counted ? BANK_NOT_COUNTED_NOTE : null
}

export function newCostOnDay(draft: EntryDraft, key: string, date: string | null): CostDraft {
  const fresh = newCostDraft(key)
  if (date === null || !isLocalDate(date)) return fresh
  const plan: PlanWindow | null = isLocalDate(draft.start) ? { start: draft.start, lengthDays: draft.lengthDays } : null
  const inside = plan !== null && dayOf(plan, date) !== null
  return { ...fresh, when: 'once', on: inside ? { kind: 'day', date } : { kind: 'other', date } }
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
  return {
    planLocked: plan === null ? false : session.dayOneLocked,
    start: plan === null ? today : plan.start,
    lengthDays: plan === null ? 14 : plan.lengthDays,
    end: addDays(plan === null ? today : plan.start, (plan === null ? 14 : plan.lengthDays) - 1),
    unsure: session.planLengthUnsure,
    time: snapshot === null ? '' : (snapshot.time ?? ''),
    asOf,
    cash: snapshot === null ? { ...BLANK_MONEY } : draftOfAmount(snapshot.cash),
    card: snapshot === null ? { ...BLANK_MONEY } : draftOfAmount(snapshot.card.amount),
    cardAccess: snapshot === null || snapshot.card.amount.kind === 'notApplicable' ? null : snapshot.card.access,
    bank: bankDraftOf(snapshot?.bank),
    withdrawals,
    incomes: incomesOf(session).map((income) => incomeDraftOf(plan, income)),
    costs: session.costs.map((stored) => costDraftOf(plan, stored)),
  }
}

function keepIfInside(plan: PlanWindow | null, value: DayDraft): DayDraft {
  if (value.kind !== 'day') return value
  return plan !== null && dayOf(plan, value.date) !== null ? value : { kind: 'none' }
}

function asOfFor(draft: EntryDraft, storedStart: string | null): string {
  if (draft.asOf === null) return draft.start
  if (!draft.planLocked && storedStart !== null && draft.asOf === storedStart) return draft.start
  return draft.asOf
}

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

const latestEnd = (start: string): string => addDays(start, MAX_PLAN_DAYS - 1)
const allowedEnd = (start: string, end: string): boolean =>
  isLocalDate(start) && isLocalDate(end) && end >= start && end <= latestEnd(start)

export function setDraftEnd(draft: EntryDraft, text: string): EntryDraft {
  if (allowedEnd(draft.start, text)) {
    return { ...draft, lengthDays: daysBetween(draft.start, text) + 1, end: text, unsure: false }
  }
  return { ...draft, end: text }
}

export function setDraftUnsure(draft: EntryDraft, on: boolean): EntryDraft {
  if (on) return { ...draft, lengthDays: 14, unsure: true }
  return setDraftEnd({ ...draft, unsure: false }, draft.end)
}

export function setDraftPlan(draft: EntryDraft, start: string, lengthDays: number, session?: Session): EntryDraft {
  const plan: PlanWindow | null = isLocalDate(start) ? { start, lengthDays } : null
  const storedStart = session?.plan?.start ?? null
  const before = asOfFor(draft, storedStart)
  const after = asOfFor({ ...draft, start, lengthDays }, storedStart)
  const follows =
    isLocalDate(start) && (isLocalDate(draft.start) ? allowedEnd(draft.start, draft.end) : isLocalDate(draft.end))
  const locked = session === undefined ? null : lockedByRequest(session)
  return {
    ...draft,
    start,
    lengthDays,
    end: follows ? addDays(start, lengthDays - 1) : draft.end,
    withdrawals: draft.withdrawals.map((w) => {
      const on = keepIfInside(plan, w.on)
      if (before === after) return { ...w, on }
      return { ...w, on, reflected: answerAfter(w, dayOfDraft(on), after, session) }
    }),
    incomes: draft.incomes.map((income) => ({
      ...income,
      expectedOn: keepIfInside(plan, income.expectedOn),
      usableOn: keepIfInside(plan, income.usableOn),
    })),
    costs: draft.costs.map((cost) =>
      cost.id !== null && locked?.has(cost.id) === true
        ? cost
        : {
            ...cost,
            on: keepIfInside(plan, cost.on),
            first: keepIfInside(plan, cost.first),
            last: keepIfInside(plan, cost.last),
          },
    ),
  }
}

export function formAsOf(draft: EntryDraft, session: Session): string {
  return asOfFor(draft, session.plan === null ? null : session.plan.start)
}

function dayOfDraft(on: DayDraft): string | null {
  return on.kind === 'day' || on.kind === 'other' ? on.date : null
}

export function asksReflected(draft: EntryDraft, session: Session, w: WithdrawalDraft): boolean {
  const date = dayOfDraft(w.on)
  return date !== null && date !== '' && date === formAsOf(draft, session)
}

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

export function planEndError(start: string, end: string): string | null {
  if (end === '') return planEndWords.empty
  if (!isLocalDate(end)) return planEndWords.notReal
  if (!isLocalDate(start)) return null
  if (end < start) return planEndWords.beforeDay1
  if (end > latestEnd(start)) return planEndWords.afterLimit(latestEnd(start))
  return null
}

function formErrors(draft: EntryDraft, session: Session): FieldError[] {
  const errors: FieldError[] = []
  if (!draft.planLocked && draft.start === '') errors.push({ field: 'start', message: 'Enter the date for Day 1.' })
  if (!draft.planLocked && !draft.unsure) {
    const end = planEndError(draft.start, draft.end)
    if (end !== null) errors.push({ field: 'end', message: end })
  }
  amountError('cash', draft.cash, errors)
  amountError('card', draft.card, errors)
  bankErrors(draft.bank, errors)
  incomeErrors(draft.incomes, errors)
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
  for (const cost of draft.costs) {
    const built = costInputOf(cost)
    if (!built.ok) errors.push(...built.errors)
  }
  return errors
}

function knownDay(value: DayDraft): LocalDate {
  if (value.kind === 'day' || value.kind === 'other') return value.date
  throw new Error('entry-form: a withdrawal without a day reached the commands')
}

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

function buildCommands(draft: EntryDraft, session: Session): { commands: Command[]; origins: CommandOrigin[] } {
  const commands: Command[] = []
  const origins: CommandOrigin[] = []
  const add = (command: Command, origin: CommandOrigin): void => {
    commands.push(command)
    origins.push(origin)
  }

  const keptCosts = new Set(draft.costs.flatMap((c) => (c.id === null ? [] : [c.id])))
  for (const stored of session.costs) {
    if (!keptCosts.has(stored.id)) add({ type: 'removeCost', id: stored.id }, { part: 'cost', key: stored.id })
  }
  const kept = new Set(draft.withdrawals.flatMap((w) => (w.id === null ? [] : [w.id])))
  for (const stored of session.withdrawals) {
    if (!kept.has(stored.id)) add({ type: 'removeWithdrawal', id: stored.id }, { part: 'withdrawal', key: stored.id })
  }

  const { plan } = session
  if (
    !draft.planLocked &&
    (plan === null ||
      plan.start !== draft.start ||
      plan.lengthDays !== draft.lengthDays ||
      session.planLengthUnsure !== draft.unsure)
  ) {
    add(
      draft.unsure
        ? { type: 'setPlan', start: draft.start, lengthDays: draft.lengthDays, unsure: true }
        : { type: 'setPlan', start: draft.start, lengthDays: draft.lengthDays },
      { part: 'plan' },
    )
  }

  const cash = amountOf(draft.cash)
  const cardAmount = amountOf(draft.card)
  const access: CardAccess = draft.cardAccess === null || draft.card.choice === 'noCard' ? 'unknown' : draft.cardAccess
  const bank = bankOfDraft(draft.bank)
  const time = storedTime(draft.time)
  const { snapshot } = session
  if (
    snapshot === null ||
    storedTime(snapshot.time) !== time ||
    !sameAmount(snapshot.cash, cash) ||
    !sameAmount(snapshot.card.amount, cardAmount) ||
    snapshot.card.access !== access ||
    !sameBank(snapshot.bank, bank)
  ) {
    add(
      {
        type: 'setSnapshot',
        snapshot: {
          time: time === null ? null : draft.time,
          cash,
          card: { amount: cardAmount, access },
          ...(bank === undefined ? {} : { bank }),
        },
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

  for (const cost of draft.costs) {
    if (cost.id === null) continue
    const input = costInputOrThrow(cost)
    const stored = session.costs.find((entry) => entry.id === cost.id)
    if (stored === undefined || !sameCost(stored, input)) {
      add({ type: 'editCost', id: cost.id, cost: input }, { part: 'cost', key: cost.key })
    }
  }
  for (const cost of draft.costs) {
    if (cost.id === null) add({ type: 'addCost', cost: costInputOrThrow(cost) }, { part: 'cost', key: cost.key })
  }

  const incomes = draft.incomes.map(incomeOfDraft)
  const stored = incomesOf(session)
  if (incomes.length !== stored.length || incomes.some((income, index) => !sameIncome(stored[index], income))) {
    const [first] = incomes
    if (first === undefined) add({ type: 'clearIncome' }, { part: 'income' })
    else if (incomes.length === 1) add({ type: 'setIncome', income: first }, { part: 'income' })
    else add({ type: 'setIncomes', incomes }, { part: 'income' })
  }
  return { commands, origins }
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

export function tryReview(draft: EntryDraft, session: Session): Session | null {
  const result = submitEntry(draft, session)
  return result.ok ? result.session : null
}
