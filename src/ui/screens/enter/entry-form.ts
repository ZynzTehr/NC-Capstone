// src/ui/screens/enter/entry-form.ts
// The draft behind the Enter money and costs screen and the pure functions that turn it into session commands.
import {
  addDays,
  apply,
  assignedWords,
  dayLabel,
  formatAmount,
  ordinal,
  permittedWords,
  planEndWords,
  repeatOf,
  sourceOf,
  dayOf,
  describeCost,
  daysBetween,
  incomesOf,
  isLocalDate,
  MAX_PLAN_DAYS,
  monthlyFirstFits,
  type Amount,
  type AssignedPocket,
  type BankFunds,
  type CardAccess,
  type Command,
  type CostId,
  type CostInput,
  type CostKind,
  type DatedCost,
  type DateValue,
  type IncomeExpectation,
  type IncomeSource,
  type LocalDate,
  type PayRepeat,
  type PayMethod,
  type PermittedMethod,
  type PlanWindow,
  type Rejection,
  type ReturnSchedule,
  type Schedule,
  type Session,
  type Tri,
  type Withdrawal,
  type WithdrawalId,
} from '../../../packages/domain'
import { amountOfDraft, draftOfAmount, type DayDraft, type MoneyDraft } from '../../parts/field-values'
import { MESSAGE_CHOOSE_HOW_OFTEN, MESSAGE_CHOOSE_KIND } from './income-words'

export type WithdrawalDraft = {
  id: WithdrawalId | null // null for one not saved yet
  key: string // the id, or 'new1', 'new2' and so on for an unsaved one
  on: DayDraft
  cashReceived: MoneyDraft
  fee: MoneyDraft
  reflected: boolean | null // null means not answered
}
/** One expected income on the form. `source` and `repeats` are null until the person chooses them: a new income is not
 *  guessed (ticket 54, decision 19). */
export type IncomeDraft = {
  source: IncomeSource | null
  repeats: PayRepeat | null
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
  confirmed: Tri
}
export type CostDraft = {
  id: CostId | null // null for one not saved yet
  key: string // the id, or 'newc1', 'newc2' and so on for an unsaved one
  label: string
  amount: MoneyDraft
  when: 'once' | 'daily' | 'weekly' | 'monthly' | 'noDate'
  on: DayDraft // read when `when` is 'once'
  first: DayDraft // read when `when` is 'daily'
  last: DayDraft // read when `when` is 'daily'
  due: string // the first due date, a date field value. '' while empty. Read when `when` is 'monthly'
  dueLast: string // the last due date. '' means the cost goes on. Read when `when` is 'monthly'
  /** The day of the month, only when it is not the day of the first due date: a sheet that prints a clamped first due
   *  date says, for example, the 31st from Feb 28. Absent or '' means the day of the first due date. */
  dueDay?: string
  permitted: PermittedMethod | null // null means not chosen yet
  assigned: AssignedPocket // read when permitted is 'either'
  kind: CostKind
  issuer: 'original' | 'other' | 'unknown' | null // read when kind is 'currentCardMinimum'
}
/** One bank account on the form. It exists when an amount is typed or I don't know is chosen. */
export type BankDraft = { amount: MoneyDraft; counted: boolean }
export type BankName = 'checking' | 'savings'
export const BANK_NAMES: readonly BankName[] = ['checking', 'savings']
export type BankDrafts = Record<BankName, BankDraft>
export type EntryDraft = {
  planLocked: boolean
  start: string // the DateField value. '' while empty
  lengthDays: number // 1 to 180. The plan the draft sends; a typed end date that is not a real, allowed date does not move it
  end: string // the plan end date field's text. '' while empty. Day 1 plus lengthDays less one when the draft is built
  unsure: boolean // "I'm not sure" is ticked; the plan is 14 days. A saved session says so in `planLengthUnsure`
  time: string
  asOf: LocalDate | null // the stored snapshot's as-of date, or null when there is no snapshot
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null // null means not answered
  bank: BankDrafts
  withdrawals: WithdrawalDraft[]
  /** The expected incomes in the order entered: up to six. The first is `session.income`, the rest `moreIncome`. */
  incomes: IncomeDraft[]
  costs: CostDraft[]
}

/** The kinds of request that lock a cost. */
export type CostLockKind = 'hardship'

/** The costs that cannot change their amount, day or kind, each with the kind of lock. A cost is a key exactly when it has a request. */
export function lockedByRequest(session: Session): ReadonlyMap<CostId, CostLockKind> {
  const locked = new Map<CostId, CostLockKind>()
  if (session.hardshipRequest !== null) locked.set(session.hardshipRequest.costId, 'hardship')
  return locked
}

export type FieldKey = string

/** The fields of one expected income, in the order they are asked. */
export const PAY_FIELDS = ['source', 'repeats', 'expectedOn', 'amount', 'usableOn', 'method', 'confirmed'] as const
export type PayField = (typeof PAY_FIELDS)[number]
/** The start of the id of every control of the income at `index`: `pay` for the first, `pay2` for the second. */
export const payBase = (index: number): string => (index === 0 ? 'pay' : `pay${index + 1}`)
/** The id of one control of the income at `index`, such as `pay2:amount`. A control keeps its id whatever its place. */
export const payField = (index: number, name: PayField): FieldKey => `${payBase(index)}:${name}`
/** The income and the field a control id names, or null when it is not an income's. */
export function payFieldOf(field: string): { index: number; name: string } | null {
  const found = /^pay(\d*):(\w+)$/.exec(field)
  if (found?.[2] === undefined) return null
  return { index: found[1] === '' || found[1] === undefined ? 0 : Number(found[1]) - 1, name: found[2] }
}
/** The errors left after the income at `index` is removed: its own go, and those of the incomes after it move down one
 *  place with their incomes. Every other error stays. */
export function errorsAfterPayRemoval(errors: ReadonlyMap<string, string>, index: number): Map<string, string> {
  const rest = new Map<string, string>()
  for (const [field, message] of errors) {
    const found = payFieldOf(field)
    if (found === null) {
      rest.set(field, message)
      continue
    }
    if (found.index === index) continue
    rest.set(found.index > index ? `${payBase(found.index - 1)}:${found.name}` : field, message)
  }
  return rest
}
export type FieldError = { field: FieldKey; message: string }
export type SubmitResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }

const BLANK: MoneyDraft = { text: '', choice: 'typed' }

/** Both accounts blank and unticked, as a new draft starts. */
export function blankBank(): BankDrafts {
  return {
    checking: { amount: { ...BLANK }, counted: false },
    savings: { amount: { ...BLANK }, counted: false },
  }
}

/** The draft of the accounts a snapshot holds. */
export function bankDraftOf(bank: BankFunds | undefined): BankDrafts {
  const drafts = blankBank()
  for (const name of BANK_NAMES) {
    const account = bank?.[name]
    if (account !== undefined) drafts[name] = { amount: draftOfAmount(account.amount), counted: account.counted }
  }
  return drafts
}

/** True when the account has an amount typed or I don't know chosen, so it is an account and not a blank. */
export function bankHolds(draft: BankDraft): boolean {
  if (draft.amount.choice === 'unknown') return true
  const parsed = amountOfDraft(draft.amount)
  return !parsed.ok || parsed.amount.kind === 'known'
}

/** True when some account holds an answer and its tick is on: some bank money is counted. */
export function bankCounted(bank: BankDrafts): boolean {
  return BANK_NAMES.some((name) => bank[name].counted && bankHolds(bank[name]))
}

/** N1, N2 and N23 of ticket 46: the Bank accounts heading, its line, and the money line once an account exists. */
export const BANK_HEADING = 'Bank accounts'
export const BANK_LINE = 'Each account is kept apart from cash and card. Only an account I count is in my usable money.'
export const MONEY_LINE_BANK = 'Cash, card and bank are kept apart.'
export const MESSAGE_BANK_NEEDS_AMOUNT = "Enter an amount for this account, or choose I don't know."
/** N5. Under an account's tick when it holds an amount, or I don't know, and the tick is off. */
export const BANK_NOT_COUNTED_NOTE = 'Not counted. This money is listed and is in no figure.'
/** N11. On a cost set to Bank only while no bank money is counted. */
export const BANK_COST_NOTE = 'Bank money is not counted, so it cannot pay this yet.'

export function bankNote(draft: EntryDraft, name: BankName): string | null {
  const account = draft.bank[name]
  return bankHolds(account) && !account.counted ? BANK_NOT_COUNTED_NOTE : null
}

/** The accounts the draft holds, or undefined when it holds none. Call it only on a draft that passed its checks. */
export function bankOfDraft(bank: BankDrafts): BankFunds | undefined {
  const funds: BankFunds = {}
  for (const name of BANK_NAMES) {
    const account = bank[name]
    if (!bankHolds(account)) continue
    funds[name] = { amount: amountOf(account.amount), counted: account.counted }
  }
  return funds.checking === undefined && funds.savings === undefined ? undefined : funds
}

function sameBank(stored: BankFunds | undefined, next: BankFunds | undefined): boolean {
  return BANK_NAMES.every((name) => {
    const a = stored?.[name]
    const b = next?.[name]
    if (a === undefined || b === undefined) return a === b
    return a.counted === b.counted && sameAmount(a.amount, b.amount)
  })
}

/** The words of a bank amount that could not be taken. */
export function bankErrors(bank: BankDrafts, errors: FieldError[]): void {
  for (const name of BANK_NAMES) {
    const account = bank[name]
    const field = `bank:${name}`
    amountError(field, account.amount, errors)
    if (account.counted && !bankHolds(account)) errors.push({ field, message: MESSAGE_BANK_NEEDS_AMOUNT })
  }
}

/** The pockets a cost can be paid from, in the order Enter lists them. */
export const PERMITTED_ORDER: PermittedMethod[] = ['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown']

function dayDraftOfDate(plan: PlanWindow | null, date: LocalDate): DayDraft {
  return plan !== null && dayOf(plan, date) !== null ? { kind: 'day', date } : { kind: 'other', date }
}

function dayDraftOfValue(plan: PlanWindow | null, value: DateValue): DayDraft {
  return value.kind === 'unknown' ? { kind: 'unknown' } : dayDraftOfDate(plan, value.date)
}

export function newCostDraft(key: string): CostDraft {
  return {
    id: null,
    key,
    label: '',
    amount: { ...BLANK },
    when: 'once',
    on: { kind: 'none' },
    first: { kind: 'none' },
    last: { kind: 'planEnd' },
    due: '',
    dueLast: '',
    permitted: null,
    assigned: 'unassigned',
    kind: 'everyday',
    issuer: null,
  }
}

/** The cost "Add a cost on this day" opens: One day chosen and that day filled in, a day of the plan picked from the list and a
 *  day outside it typed as a date. A date that is not a real date leaves the day empty. Nothing else is chosen. */
export function newCostOnDay(draft: EntryDraft, key: string, date: string | null): CostDraft {
  const fresh = newCostDraft(key)
  if (date === null || !isLocalDate(date)) return fresh
  const plan: PlanWindow | null = isLocalDate(draft.start) ? { start: draft.start, lengthDays: draft.lengthDays } : null
  const inside = plan !== null && dayOf(plan, date) !== null
  return { ...fresh, when: 'once', on: inside ? { kind: 'day', date } : { kind: 'other', date } }
}

export type CostWhen = CostDraft['when']
/** The fields whose shown error goes away when When changes. */
const WHEN_CLEARS = ['when', 'on', 'first', 'last', 'due', 'dueLast', 'dueDay'] as const

/** Sets When on a cost. What was typed in the other choices stays. `clear` lists the fields whose shown error goes away. */
export function setCostWhen(cost: CostDraft, when: CostWhen): { cost: CostDraft; clear: string[] } {
  return { cost: { ...cost, when }, clear: WHEN_CLEARS.map((name) => `c:${cost.key}:${name}`) }
}

/** A fresh Pay I expect box, as Add pay I expect starts it. */
export function newIncomeDraft(): IncomeDraft {
  return {
    source: null,
    repeats: null,
    expectedOn: { kind: 'none' },
    amount: { text: '', choice: 'typed' },
    usableOn: { kind: 'none' },
    method: 'unknown',
    confirmed: 'unknown',
  }
}

/** The key the next unsaved cost takes: 'newc1', then 'newc2' and so on, never one already in the draft. */
export function nextCostKey(costs: CostDraft[]): string {
  let highest = 0
  for (const cost of costs) {
    const match = /^newc(\d+)$/.exec(cost.key)
    if (match?.[1] !== undefined) highest = Math.max(highest, Number(match[1]))
  }
  return `newc${highest + 1}`
}

export function setCostPermitted(cost: CostDraft, permitted: PermittedMethod): CostDraft {
  return { ...cost, permitted, assigned: 'unassigned' }
}

export function setCostKind(cost: CostDraft, kind: CostKind): CostDraft {
  return { ...cost, kind, issuer: kind === 'currentCardMinimum' ? cost.issuer : null }
}

function costDraftOf(plan: PlanWindow | null, stored: DatedCost): CostDraft {
  const { schedule } = stored
  let when: CostDraft['when'] = 'noDate'
  let on: DayDraft = { kind: 'none' }
  let first: DayDraft = { kind: 'none' }
  let last: DayDraft = { kind: 'planEnd' }
  let due = ''
  let dueLast = ''
  let dueDay: string | undefined
  if (schedule.kind === 'once') {
    if (schedule.on.kind === 'known') {
      when = 'once'
      on = dayDraftOfDate(plan, schedule.on.date)
    }
  } else if (schedule.kind === 'daily') {
    when = 'daily'
    first = dayDraftOfDate(plan, schedule.first)
    last = schedule.last.kind === 'planEnd' ? { kind: 'planEnd' } : dayDraftOfDate(plan, schedule.last.date)
  } else if (schedule.kind === 'weekly') {
    when = 'weekly'
    due = schedule.first
    dueLast = schedule.last ?? ''
  } else {
    when = 'monthly'
    due = schedule.first
    dueLast = schedule.last ?? ''
    if (schedule.dayOfMonth !== Number(schedule.first.slice(8, 10))) dueDay = String(schedule.dayOfMonth)
  }
  return {
    id: stored.id,
    key: stored.id,
    label: stored.label,
    amount: draftOfAmount(stored.amount),
    when,
    on,
    first,
    last,
    due,
    dueLast,
    ...(dueDay === undefined ? {} : { dueDay }),
    permitted: stored.permitted,
    assigned: stored.assigned,
    kind: stored.kind,
    issuer: stored.issuer === 'notApplicable' ? null : stored.issuer,
  }
}

/** The draft of a stored income. One with no `source` key is Pay from a job and one with no `repeats` key is paid just
 *  once, so a stored income always shows both chosen. */
export function incomeDraftOf(plan: PlanWindow | null, income: IncomeExpectation): IncomeDraft {
  return {
    source: sourceOf(income),
    repeats: repeatOf(income),
    expectedOn: dayDraftOfValue(plan, income.expectedOn),
    amount: draftOfAmount(income.amount),
    usableOn: dayDraftOfValue(plan, income.usableOn),
    method: income.method,
    confirmed: income.confirmed,
  }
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
    cash: snapshot === null ? { ...BLANK } : draftOfAmount(snapshot.cash),
    card: snapshot === null ? { ...BLANK } : draftOfAmount(snapshot.card.amount),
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

/** The latest end date a plan starting on `start` can have: Day 180. */
const latestEnd = (start: string): string => addDays(start, MAX_PLAN_DAYS - 1)

/** True when `end` is a real date from `start` through Day 180 of a plan that starts on `start`. */
const allowedEnd = (start: string, end: string): boolean =>
  isLocalDate(start) && isLocalDate(end) && end >= start && end <= latestEnd(start)

/** Types or picks the plan end date. A real date from Day 1 through Day 180 sets the length and ends "I'm not sure";
 *  any other text is kept as typed, so Review reports it, and the length stays where it was. Days a cost, a withdrawal or
 *  the pay hold are never changed here: one that the new end leaves outside the plan is reported at Review. */
export function setDraftEnd(draft: EntryDraft, text: string): EntryDraft {
  if (allowedEnd(draft.start, text)) {
    return { ...draft, lengthDays: daysBetween(draft.start, text) + 1, end: text, unsure: false }
  }
  return { ...draft, end: text }
}

/** The "I'm not sure" tick. On, the plan is 14 days with the flag and the date field keeps the date it had. Off, the
 *  length comes from that date again. */
export function setDraftUnsure(draft: EntryDraft, on: boolean): EntryDraft {
  if (on) return { ...draft, lengthDays: 14, unsure: true }
  return setDraftEnd({ ...draft, unsure: false }, draft.end)
}

/** Pass the session the draft was built from, so a change of Day 1 that moves the as-of date can clear the
 *  "already included" answers it makes stale. The end date follows Day 1 only when it was an allowed date for the old
 *  Day 1; a half-typed or out of range end is kept, so its error stays. */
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
  return count === 1 ? '1 thing to fix. Nothing is kept yet.' : `${count} things to fix. Nothing is kept yet.`
}

const MESSAGE_NOT_A_NUMBER = 'Enter an amount in dollars, such as 12 or 12.50.'
const MESSAGE_NEGATIVE = 'Enter an amount of $0 or more.'
const MESSAGE_DECIMALS = 'Use no more than two digits after the point.'
const MESSAGE_LARGE = 'Enter an amount up to $999,999.99.'
export const MESSAGE_RANGE = 'Enter an amount from $0 to $999,999.99.'
const MESSAGE_START_IN_USE =
  'Day 1 cannot change while costs or withdrawals are listed. Remove them first, or clear my work and start again.'
export const MESSAGE_REFLECTED = 'Say whether the balances already include this withdrawal.'
export const MESSAGE_GENERIC = 'This did not work. Check this part and try again.'

export function parseMessage(error: 'notANumber' | 'negative' | 'tooManyDecimals' | 'tooLarge'): string {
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

/** The message for a plan end date typed against Day 1, or null when it is a real date from Day 1 through Day 180. */
export function planEndError(start: string, end: string): string | null {
  if (end === '') return planEndWords.empty
  if (!isLocalDate(end)) return planEndWords.notReal
  if (!isLocalDate(start)) return null
  if (end < start) return planEndWords.beforeDay1
  if (end > latestEnd(start)) return planEndWords.afterLimit(latestEnd(start))
  return null
}

/** The checks on the expected incomes, in the order of the fields of each: the kind and How often must be chosen, and a
 *  day or an amount that is typed must be readable. */
function incomeErrors(incomes: readonly IncomeDraft[], errors: FieldError[]): void {
  incomes.forEach((income, index) => {
    if (income.source === null) errors.push({ field: payField(index, 'source'), message: MESSAGE_CHOOSE_KIND })
    if (income.repeats === null) errors.push({ field: payField(index, 'repeats'), message: MESSAGE_CHOOSE_HOW_OFTEN })
    dayError(payField(index, 'expectedOn'), income.expectedOn, errors, null)
    amountError(payField(index, 'amount'), income.amount, errors)
    dayError(payField(index, 'usableOn'), income.usableOn, errors, null)
  })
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
  // Page order: Enter draws "Pay I expect" above the withdrawals, and review() focuses the first error.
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

function pickedDay(value: DayDraft): LocalDate | null {
  return value.kind === 'day' || value.kind === 'other' ? value.date : null
}

/** The monthly schedule a draft holds, or null with the errors of its two date fields. The day of the month is the day
 *  of the first due date, so no second control can disagree with it. */
function monthlyScheduleOf(cost: CostDraft, base: string, errors: FieldError[]): Schedule | null {
  const before = errors.length
  if (cost.due === '') errors.push({ field: `${base}:due`, message: 'Choose the first due date.' })
  else if (!isLocalDate(cost.due)) errors.push({ field: `${base}:due`, message: 'Enter a real date.' })
  if (cost.dueLast !== '' && !isLocalDate(cost.dueLast))
    errors.push({ field: `${base}:dueLast`, message: 'Enter a real date.' })
  else if (cost.dueLast !== '' && isLocalDate(cost.due) && cost.dueLast < cost.due)
    errors.push({ field: `${base}:dueLast`, message: 'The last day is before the first day.' })
  const named = cost.dueDay ?? ''
  const dayOfMonth = named === '' ? Number(cost.due.slice(8, 10)) : Number(named)
  if (named !== '' && isLocalDate(cost.due) && (!/^\d{1,2}$/.test(named) || !monthlyFirstFits(dayOfMonth, cost.due)))
    errors.push({ field: `${base}:dueDay`, message: 'This day does not fit the first due date.' })
  if (errors.length > before) return null
  return cost.dueLast === ''
    ? { kind: 'monthly', dayOfMonth, first: cost.due }
    : { kind: 'monthly', dayOfMonth, first: cost.due, last: cost.dueLast }
}

function weeklyScheduleOf(cost: CostDraft, base: string, errors: FieldError[]): Schedule | null {
  const before = errors.length
  if (cost.due === '') errors.push({ field: `${base}:due`, message: 'Choose the first due date.' })
  else if (!isLocalDate(cost.due)) errors.push({ field: `${base}:due`, message: 'Enter a real date.' })
  if (cost.dueLast !== '' && !isLocalDate(cost.dueLast))
    errors.push({ field: `${base}:dueLast`, message: 'Enter a real date.' })
  else if (cost.dueLast !== '' && isLocalDate(cost.due) && cost.dueLast < cost.due)
    errors.push({ field: `${base}:dueLast`, message: 'The last day is before the first day.' })
  if (errors.length > before) return null
  return cost.dueLast === ''
    ? { kind: 'weekly', first: cost.due }
    : { kind: 'weekly', first: cost.due, last: cost.dueLast }
}

/** The checks on one cost that need no session, in the order of the fields, and the input they build. */
export function costInputOf(cost: CostDraft): { ok: true; input: CostInput } | { ok: false; errors: FieldError[] } {
  const base = `c:${cost.key}`
  const errors: FieldError[] = []
  const amount = amountOfDraft(cost.amount)
  if (!amount.ok) errors.push({ field: `${base}:amount`, message: parseMessage(amount.error) })
  let schedule: Schedule | null = null
  if (cost.when === 'noDate') {
    schedule = { kind: 'once', on: { kind: 'unknown' } }
  } else if (cost.when === 'once') {
    const date = pickedDay(cost.on)
    if (cost.on.kind === 'other' && cost.on.date === '')
      errors.push({ field: `${base}:on`, message: 'Enter the date.' })
    else if (date === null) errors.push({ field: `${base}:on`, message: 'Choose the day, or choose No date yet.' })
    else schedule = { kind: 'once', on: { kind: 'known', date } }
  } else if (cost.when === 'weekly') {
    schedule = weeklyScheduleOf(cost, base, errors)
  } else if (cost.when === 'monthly') {
    schedule = monthlyScheduleOf(cost, base, errors)
  } else {
    const first = pickedDay(cost.first)
    if (first === null) errors.push({ field: `${base}:first`, message: 'Choose the first day.' })
    const lastDay = pickedDay(cost.last)
    if (cost.last.kind !== 'planEnd' && lastDay === null)
      errors.push({ field: `${base}:last`, message: 'Choose the last day.' })
    if (first !== null && (cost.last.kind === 'planEnd' || lastDay !== null)) {
      schedule = {
        kind: 'daily',
        first,
        last: cost.last.kind === 'planEnd' || lastDay === null ? { kind: 'planEnd' } : { kind: 'date', date: lastDay },
      }
    }
  }
  if (cost.permitted === null) errors.push({ field: `${base}:permitted`, message: 'Choose how this can be paid.' })
  if (!amount.ok || schedule === null || cost.permitted === null) return { ok: false, errors }
  let assigned: AssignedPocket = 'unassigned'
  if (cost.permitted === 'cash') assigned = 'cash'
  else if (cost.permitted === 'card') assigned = 'card'
  else if (cost.permitted === 'bank') assigned = 'bank'
  else if (cost.permitted === 'either') assigned = cost.assigned
  return {
    ok: true,
    input: {
      label: cost.label,
      amount: amount.amount,
      schedule,
      permitted: cost.permitted,
      assigned,
      kind: cost.kind,
      issuer: cost.kind === 'currentCardMinimum' ? (cost.issuer ?? 'unknown') : 'notApplicable',
    },
  }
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

type Origin =
  | { part: 'plan' }
  | { part: 'snapshot' }
  | { part: 'withdrawal'; key: string }
  | { part: 'income'; item?: number }
  | { part: 'cost'; key: string }

function sameSchedule(a: Schedule, b: Schedule): boolean {
  if (a.kind === 'once') return b.kind === 'once' && sameDate(a.on, b.on)
  if (a.kind === 'weekly') return b.kind === 'weekly' && a.first === b.first && a.last === b.last
  if (a.kind === 'monthly') {
    return b.kind === 'monthly' && a.dayOfMonth === b.dayOfMonth && a.first === b.first && a.last === b.last
  }
  if (b.kind !== 'daily' || a.first !== b.first) return false
  return a.last.kind === 'planEnd' ? b.last.kind === 'planEnd' : b.last.kind === 'date' && a.last.date === b.last.date
}

function sameCost(stored: DatedCost, input: CostInput): boolean {
  return (
    stored.label === input.label.trim() &&
    sameAmount(stored.amount, input.amount) &&
    sameSchedule(stored.schedule, input.schedule) &&
    stored.permitted === input.permitted &&
    stored.assigned === input.assigned &&
    stored.kind === input.kind &&
    stored.issuer === input.issuer
  )
}

/** The income a draft that passed its checks holds. A kind that is Pay from a job and a schedule that is Just once leave no
 *  key, so such an income is the five-key income it has always been. */
function incomeOfDraft(draft: IncomeDraft): IncomeExpectation {
  if (draft.source === null || draft.repeats === null) {
    throw new Error('entry-form: an income without a kind or How often reached the commands')
  }
  return {
    amount: amountOf(draft.amount),
    expectedOn: dateOf(draft.expectedOn),
    usableOn: dateOf(draft.usableOn),
    method: draft.method,
    confirmed: draft.confirmed,
    ...(draft.source === 'job' ? {} : { source: draft.source }),
    ...(draft.repeats === 'once' ? {} : { repeats: draft.repeats }),
  }
}

function sameIncome(stored: IncomeExpectation | undefined, next: IncomeExpectation): boolean {
  return (
    stored !== undefined &&
    sameAmount(stored.amount, next.amount) &&
    sameDate(stored.expectedOn, next.expectedOn) &&
    sameDate(stored.usableOn, next.usableOn) &&
    stored.method === next.method &&
    stored.confirmed === next.confirmed &&
    sourceOf(stored) === sourceOf(next) &&
    repeatOf(stored) === repeatOf(next)
  )
}

function costInputOrThrow(cost: CostDraft): CostInput {
  const built = costInputOf(cost)
  if (!built.ok) throw new Error('entry-form: a cost that failed its check reached the commands')
  return built.input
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

function buildCommands(draft: EntryDraft, session: Session): { commands: Command[]; origins: Origin[] } {
  const commands: Command[] = []
  const origins: Origin[] = []
  const add = (command: Command, origin: Origin): void => {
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

  // The whole list is one command: clearIncome for none, setIncome for one and setIncomes for two or more. Nothing is sent
  // when the list is the stored one, in the same order.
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

/** The place of an income in the list: 0 for the first. Any other origin names no income. */
const itemOf = (origin: Origin): number => (origin.part === 'income' ? (origin.item ?? 0) : 0)

function firstField(origin: Origin): FieldKey {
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

function at(field: FieldKey, message: string): FieldError {
  return { field, message }
}

/** The field of a monthly cost that a rejection about `first` or `last` is shown at, or null for any other command. */
function monthlyFieldOf(command: Command, origin: Origin, name: string): FieldKey | null {
  if (origin.part !== 'cost') return null
  if ((command.type !== 'addCost' && command.type !== 'editCost') || command.cost.schedule.kind !== 'monthly')
    return null
  return name === 'first' ? `c:${origin.key}:due` : name === 'last' ? `c:${origin.key}:dueLast` : null
}

function rejectionError(rejection: Rejection, origin: Origin, command: Command, session: Session): FieldError {
  // setIncomes names the income it refused: the error is the one setIncome would give that income, at that income's place.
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
      // With "I'm not sure" ticked the date field is not on the screen, so the error sits beside the tick.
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
        const field = monthlyFieldOf(command, origin, 'first') ?? `c:${origin.key}:on`
        return at(field, 'This date is before Day 1. Choose Day 1 or later.')
      }
      if (origin.part !== 'plan') return at(firstField(origin), MESSAGE_GENERIC)
      // apply checks the early cost before it checks that a stored plan is in use. A stored plan with a cost
      // dated before the new Day 1 is also a plan in use, so the message for Day 1 in use is the true one.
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

/** The session `submitEntry` would produce for this draft, or null when it would not accept the form. It runs the same
 *  commands the Review button runs on a copy, dispatches nothing and changes nothing. */
export function tryReview(draft: EntryDraft, session: Session): Session | null {
  const result = submitEntry(draft, session)
  return result.ok ? result.session : null
}

function returnScheduleOf(schedule: Schedule): ReturnSchedule {
  if (schedule.kind === 'daily') return schedule
  if (schedule.kind === 'weekly') {
    return { kind: 'weekly', first: schedule.first, ...(schedule.last === undefined ? {} : { last: schedule.last }) }
  }
  if (schedule.kind === 'monthly') {
    return {
      kind: 'monthly',
      first: schedule.first,
      ...(schedule.last === undefined ? {} : { last: schedule.last }),
      ...(schedule.dayOfMonth === Number(schedule.first.slice(8, 10)) ? {} : { dayOfMonth: schedule.dayOfMonth }),
    }
  }
  return schedule.on.kind === 'known' ? { kind: 'once', on: schedule.on.date } : { kind: 'noDate' }
}

/** The words of a closed cost row: `describeCost` for the input the draft builds, or `not finished` when the draft
 *  fails its checks or the plan has no valid Day 1. */
export function costSummary(cost: CostDraft, plan: PlanWindow | null): string {
  const built = costInputOf(cost)
  if (!built.ok || plan === null) return 'not finished'
  const { input } = built
  return describeCost({ ...input, schedule: returnScheduleOf(input.schedule) }, plan)
}

/** A closed cost row's short line (ticket 56, rows E19): the amount, how often and what can pay it, joined by a middle dot,
 *  for example `$6 every day · Cash or card`. A cost with one day names that day, and a monthly one the day of the month.
 *  Where Paid from is chosen, its pocket takes the place of what can pay it. It leaves out the days a daily cost runs from
 *  and through, the kind, who the bill is from and what is still owed. `costSummary` keeps all of those, and the row hands
 *  that line to assistive technology as its description. Words come from the app's own tables. */
export function costOneLine(cost: CostDraft, plan: PlanWindow | null): string {
  const built = costInputOf(cost)
  if (!built.ok || plan === null) return 'not finished'
  const { input } = built
  const { schedule } = input
  let when: string
  if (schedule.kind === 'daily') when = 'every day'
  else if (schedule.kind === 'weekly') when = `every week from ${dayLabel(plan, schedule.first)}`
  else if (schedule.kind === 'monthly')
    when = `every month on the ${ordinal(schedule.dayOfMonth ?? Number(schedule.first.slice(8, 10)))}`
  else when = schedule.on.kind === 'known' ? `on ${dayLabel(plan, schedule.on.date)}` : 'with no date'
  const pocket = input.permitted === 'either' && input.assigned !== 'unassigned' ? assignedWords[input.assigned] : null
  // Words for an amount that is not known would run into the rest of the line, so they are set apart by the same dot.
  const amount = formatAmount(input.amount)
  const head = input.amount.kind === 'known' ? `${amount} ${when}` : `${amount} · ${when}`
  return `${head} · ${pocket ?? permittedWords[input.permitted]}`
}

/** True for a cost row that has no pocket chosen yet, which the row marks with a badge once its line is built. Only a cost
 *  that can be paid by cash or card has a Paid from choice to make, so no other cost carries the badge. */
export function costNeedsPocket(cost: CostDraft, plan: PlanWindow | null): boolean {
  const built = costInputOf(cost)
  return built.ok && plan !== null && built.input.permitted === 'either' && built.input.assigned === 'unassigned'
}

/** The badge's words: `Paid from: not decided`, from the app's own words. */
export const NO_POCKET_BADGE = `Paid from: ${assignedWords.unassigned.toLowerCase()}`
