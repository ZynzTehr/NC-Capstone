// src/ui/screens/continue/continue-form.ts
// The draft behind the Continue my work screen and the pure functions that turn it into return values. No React import.
// Nothing is parsed from printed text: every box is filled by hand, one value at a time.
import {
  MAX_PLAN_DAYS,
  dayOf,
  hardshipQuestionIds,
  isLocalDate,
  replayReturnValues,
  returnLineNumbers,
  updateQuestions,
  type Amount,
  type CardAccess,
  type Command,
  type CostId,
  type CostInput,
  type DateValue,
  type ExampleId,
  type HardshipQuestionId,
  type HardshipStatus,
  type Installment,
  type IncomeExpectation,
  type LocalDate,
  type PastAnswer,
  type PastOccurrence,
  type PlanWindow,
  type Rejection,
  type ReturnAction,
  type ReturnCost,
  type ReturnError,
  type ReturnHardship,
  type ReturnInstallment,
  type ReturnReplay,
  type ReturnTimingRequest,
  type ReturnValues,
  type Session,
  type TimingStatus,
} from '../../../packages/domain'
import { amountOfDraft, type DayDraft, type MoneyDraft } from '../../parts/field-values'
import {
  BANK_NAMES,
  bankErrors,
  bankHolds,
  bankOfDraft,
  blankBank,
  costInputOf,
  newIncomeDraft,
  parseMessage,
  payField,
  type BankDrafts,
  type CostDraft,
  type FieldError,
  type IncomeDraft,
} from '../enter/entry-form'
import { MESSAGE_CHOOSE_HOW_OFTEN, MESSAGE_CHOOSE_KIND } from '../enter/income-words'
import { actionInputOf, newRecordDraft, recordErrors, type RecordDraft } from '../record/record-form'
import { continueWords } from './continue-words'

export type WithdrawalRow = { key: string; on: DayDraft; cashReceived: MoneyDraft; fee: MoneyDraft }
export type StillOwedRow = { key: string; costKey: string | null; due: DayDraft; on: DayDraft }
export type Shape = 'split' | 'move' | null
export type TimingBlock = {
  key: string
  costKey: string | null
  status: TimingStatus | null
  shape: Shape
  /** Read when shape is 'split': the part paid on the original day. */
  first: MoneyDraft
  /** The later day. */
  later: DayDraft
  /** Read when status is 'agreedInPart'. */
  agreedShape: Shape
  agreedFirst: MoneyDraft
  agreedLater: DayDraft
  /** The paid mark of the first and of the second installment in effect. */
  paid: [boolean, boolean]
}
export type ExtraRow = { key: string; amount: MoneyDraft; on: DayDraft }
export type HardshipBlock = {
  costKey: string | null
  status: HardshipStatus | null
  proposed: MoneyDraft
  /** Blank means the sheet says None. */
  confirmedPayment: MoneyDraft
  confirmedFrom: DayDraft
  confirmedThrough: DayDraft
  confirmedOn: DayDraft
  paid: boolean
  /** At most 2. */
  extras: ExtraRow[]
  unknownTerms: HardshipQuestionId[]
}
export type ActionBlock = { key: string; record: RecordDraft }
export type ContinueDraft = {
  start: string
  lengthDays: number // 1 to 180: the last length `lengthText` read as
  lengthText: string // the text of line 2, as typed
  asOf: DayDraft
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  bank: BankDrafts
  withdrawals: WithdrawalRow[]
  /** The expected incomes, one for each line 8 of the sheet, in the order printed. */
  incomes: IncomeDraft[]
  costs: CostDraft[]
  stillOwed: StillOwedRow[]
  timing: TimingBlock[]
  hardship: HardshipBlock | null
  actions: ActionBlock[]
}
export type PastAnswerDraft = { kind: 'paid' } | { kind: 'stillOwed'; on: DayDraft } | { kind: 'drop' }
export type AnswerKey = string
export type RebuildResult =
  | { ok: true; values: ReturnValues; replay: ReturnReplay; questions: PastOccurrence[] }
  | { ok: false; errors: FieldError[] }
/** `line` is the cost's number on the sheet, from 9. */
export type CostChoice = { key: string; line: number; label: string }

const BLANK: MoneyDraft = { text: '', choice: 'typed' }
const NO_DAY: DayDraft = { kind: 'none' }
const FIRST_COST_LINE = 9

/** A new line 8. It starts on Pay from a job and Just once, because that is what the sheet says when it prints no Kind and no
 *  How often; the person changes either to what the line says. */
export function newContinueIncome(): IncomeDraft {
  return { ...newIncomeDraft(), source: 'job', repeats: 'once' }
}

export function newContinueDraft(): ContinueDraft {
  return {
    start: '',
    lengthDays: 14,
    lengthText: '14',
    asOf: { kind: 'none' },
    cash: { text: '', choice: 'typed' },
    card: { text: '', choice: 'typed' },
    cardAccess: null,
    bank: blankBank(),
    withdrawals: [],
    incomes: [],
    costs: [],
    stillOwed: [],
    timing: [],
    hardship: null,
    actions: [],
  }
}

/** `<prefix><n>` with n one more than the highest number among the used keys of the same prefix. */
export function nextKey(prefix: 'w' | 's' | 't' | 'x' | 'a', used: readonly string[]): string {
  let highest = 0
  const shape = new RegExp(`^${prefix}(\\d+)$`)
  for (const key of used) {
    const match = shape.exec(key)
    if (match?.[1] !== undefined) highest = Math.max(highest, Number(match[1]))
  }
  return `${prefix}${highest + 1}`
}

export function planOf(draft: ContinueDraft): PlanWindow | null {
  return isLocalDate(draft.start) ? { start: draft.start, lengthDays: draft.lengthDays } : null
}

export function newTimingBlock(key: string): TimingBlock {
  return {
    key,
    costKey: null,
    status: null,
    shape: null,
    first: { ...BLANK },
    later: NO_DAY,
    agreedShape: null,
    agreedFirst: { ...BLANK },
    agreedLater: NO_DAY,
    paid: [false, false],
  }
}

export function newExtraRow(key: string): ExtraRow {
  return { key, amount: { ...BLANK }, on: NO_DAY }
}

export function newHardshipBlock(): HardshipBlock {
  return {
    costKey: null,
    status: null,
    proposed: { ...BLANK },
    confirmedPayment: { ...BLANK },
    confirmedFrom: NO_DAY,
    confirmedThrough: NO_DAY,
    confirmedOn: NO_DAY,
    paid: false,
    extras: [],
    unknownTerms: [],
  }
}

export function newActionBlock(key: string): ActionBlock {
  return { key, record: newRecordDraft() }
}

function insidePlan(plan: PlanWindow | null) {
  return (value: DayDraft): DayDraft =>
    value.kind === 'day' && (plan === null || dayOf(plan, value.date) === null) ? { kind: 'none' } : value
}

/** The number of days line 2 reads as, or null when it is not a whole number from 1 to 180. It takes what the sheet
 *  prints: spaces around it and a trailing day or days, as in `14 days`. */
export function lengthOfText(text: string): number | null {
  const found = /^(\d{1,3})(?: days?)?$/i.exec(text.trim())
  if (found?.[1] === undefined) return null
  const days = Number(found[1])
  return days >= 1 && days <= MAX_PLAN_DAYS ? days : null
}

/** Types line 2. A whole number from 1 to 180 sets the length; any other text is kept as typed and refused by
 *  `continueErrors`, and the length stays where it was. No other answer is changed while it is typed: a day the plan no
 *  longer holds is reported by `continueErrors`. */
export function setContinueLength(draft: ContinueDraft, text: string): ContinueDraft {
  const days = lengthOfText(text)
  return { ...draft, lengthDays: days ?? draft.lengthDays, lengthText: text }
}

export function setContinuePlan(draft: ContinueDraft, start: string, lengthDays: number): ContinueDraft {
  const plan = isLocalDate(start) ? { start, lengthDays } : null
  const keep = insidePlan(plan)
  const fact = (value: RecordDraft['started']): RecordDraft['started'] => ({ ...value, on: keep(value.on) })
  return {
    ...draft,
    start,
    lengthDays,
    asOf: keep(draft.asOf),
    withdrawals: draft.withdrawals.map((w) => ({ ...w, on: keep(w.on) })),
    incomes: draft.incomes.map((income) => ({
      ...income,
      expectedOn: keep(income.expectedOn),
      usableOn: keep(income.usableOn),
    })),
    costs: draft.costs.map((c) => ({ ...c, on: keep(c.on), first: keep(c.first), last: keep(c.last) })),
    stillOwed: draft.stillOwed.map((s) => ({ ...s, due: keep(s.due), on: keep(s.on) })),
    timing: draft.timing.map((t) => ({ ...t, later: keep(t.later), agreedLater: keep(t.agreedLater) })),
    hardship:
      draft.hardship === null
        ? null
        : {
            ...draft.hardship,
            confirmedFrom: keep(draft.hardship.confirmedFrom),
            confirmedThrough: keep(draft.hardship.confirmedThrough),
            confirmedOn: keep(draft.hardship.confirmedOn),
            extras: draft.hardship.extras.map((x) => ({ ...x, on: keep(x.on) })),
          },
    actions: draft.actions.map((a) => ({
      ...a,
      record: {
        ...a.record,
        started: fact(a.record.started),
        submitted: fact(a.record.submitted),
        verificationRequested: fact(a.record.verificationRequested),
        response: fact(a.record.response),
      },
    })),
  }
}

function dateOfDay(value: DayDraft): LocalDate | null {
  return value.kind === 'day' || value.kind === 'other' ? value.date : null
}

/** The day and the whole cents of a cost row that is on one known day with a known amount, or null. */
function onceTerms(row: CostDraft): { on: LocalDate; cents: number } | null {
  const built = costInputOf(row)
  if (!built.ok) return null
  const { schedule, amount } = built.input
  if (schedule.kind !== 'once' || schedule.on.kind !== 'known' || amount.kind !== 'known') return null
  return { on: schedule.on.date, cents: amount.cents }
}

function choice(draft: ContinueDraft, row: CostDraft): CostChoice {
  return { key: row.key, line: FIRST_COST_LINE + draft.costs.indexOf(row), label: row.label }
}

export function eligibleTiming(draft: ContinueDraft, forBlock: string | null): CostChoice[] {
  const taken = new Set(draft.timing.filter((t) => t.key !== forBlock && t.costKey !== null).map((t) => t.costKey))
  return draft.costs
    .filter((row) => {
      if (taken.has(row.key)) return false
      const built = costInputOf(row)
      if (!built.ok || built.input.kind !== 'voluntaryHousehold') return false
      const terms = onceTerms(row)
      return terms !== null && terms.cents >= 1
    })
    .map((row) => choice(draft, row))
}

export function eligibleHardship(draft: ContinueDraft): CostChoice[] {
  return draft.costs
    .filter((row) => {
      const built = costInputOf(row)
      return (
        built.ok &&
        built.input.kind === 'currentCardMinimum' &&
        built.input.issuer === 'original' &&
        built.input.schedule.kind === 'once'
      )
    })
    .map((row) => choice(draft, row))
}

export function isHardshipDated(draft: ContinueDraft, costKey: string | null): boolean {
  if (costKey === null) return false
  const row = draft.costs.find((c) => c.key === costKey)
  return row !== undefined && isOnceDated(row)
}

export function eligibleOwed(draft: ContinueDraft): CostChoice[] {
  return draft.costs.filter(isOnceDated).map((row) => choice(draft, row))
}

function isOnceDated(row: CostDraft): boolean {
  const built = costInputOf(row)
  return built.ok && built.input.schedule.kind === 'once' && built.input.schedule.on.kind === 'known'
}

function resetTiming(block: TimingBlock): TimingBlock {
  return {
    ...block,
    costKey: null,
    shape: null,
    first: { ...BLANK },
    later: NO_DAY,
    agreedShape: null,
    agreedFirst: { ...BLANK },
    agreedLater: NO_DAY,
    paid: [false, false],
  }
}

function onceDay(row: CostDraft | undefined): LocalDate | null {
  if (row === undefined || row.when !== 'once') return null
  return dateOfDay(row.on)
}

function amountCents(row: CostDraft | undefined): number | null {
  if (row === undefined) return null
  const parsed = amountOfDraft(row.amount)
  return parsed.ok && parsed.amount.kind === 'known' ? parsed.amount.cents : null
}

export function changeCostRow(draft: ContinueDraft, next: CostDraft): ContinueDraft {
  const before = draft.costs.find((c) => c.key === next.key)
  const costs = draft.costs.map((c) => (c.key === next.key ? next : c))
  const moved = { ...draft, costs }
  const dayChanged = onceDay(before) !== onceDay(next)
  const amountChanged = amountCents(before) !== amountCents(next)
  return {
    ...moved,
    timing: draft.timing.map((block) => {
      if (block.costKey !== next.key) return block
      if (!eligibleTiming(moved, block.key).some((c) => c.key === next.key)) return resetTiming(block)
      return {
        ...block,
        ...(dayChanged ? { later: NO_DAY, agreedLater: NO_DAY } : {}),
        ...(amountChanged ? { first: { ...BLANK }, agreedFirst: { ...BLANK } } : {}),
      }
    }),
    hardship:
      draft.hardship === null || draft.hardship.costKey !== next.key
        ? draft.hardship
        : !eligibleHardship(moved).some((c) => c.key === next.key)
          ? { ...draft.hardship, costKey: null, paid: false }
          : !isOnceDated(next)
            ? { ...draft.hardship, paid: false }
            : draft.hardship,
    stillOwed: draft.stillOwed.map((row) => {
      if (row.costKey !== next.key) return row
      if (!eligibleOwed(moved).some((c) => c.key === next.key))
        return { ...row, costKey: null, due: NO_DAY, on: NO_DAY }
      return dayChanged ? { ...row, due: NO_DAY } : row
    }),
  }
}

export function removeCostRow(draft: ContinueDraft, key: string): ContinueDraft {
  return {
    ...draft,
    costs: draft.costs.filter((c) => c.key !== key),
    timing: draft.timing.map((block) => (block.costKey === key ? resetTiming(block) : block)),
    hardship:
      draft.hardship !== null && draft.hardship.costKey === key
        ? { ...draft.hardship, costKey: null, paid: false }
        : draft.hardship,
    stillOwed: draft.stillOwed.map((row) =>
      row.costKey === key ? { ...row, costKey: null, due: NO_DAY, on: NO_DAY } : row,
    ),
  }
}

// ---------------------------------------------------------------- the checks

function isBlank(value: MoneyDraft): boolean {
  return value.choice === 'typed' && value.text.trim() === ''
}

/** Pushes the parse message of a typed amount that fails parseMoney. Returns false when it did. */
function parseFails(field: string, value: MoneyDraft, errors: FieldError[]): boolean {
  const parsed = amountOfDraft(value)
  if (parsed.ok) return false
  errors.push({ field, message: parseMessage(parsed.error) })
  return true
}

/** A required day: none gives `choose`, an empty typed date `Enter the date.` and a false one `Enter a real date.`. */
function dayChecks(field: string, value: DayDraft, choose: string, errors: FieldError[]): void {
  if (value.kind === 'none') errors.push({ field, message: choose })
  else if (value.kind === 'other') {
    if (value.date === '') errors.push({ field, message: 'Enter the date.' })
    else if (!isLocalDate(value.date)) errors.push({ field, message: 'Enter a real date.' })
  }
}

function realDay(value: DayDraft): LocalDate | null {
  if (value.kind === 'day') return value.date
  return value.kind === 'other' && isLocalDate(value.date) ? value.date : null
}

function amountChecks(field: string, value: MoneyDraft, blankMessage: string, errors: FieldError[]): void {
  if (isBlank(value)) errors.push({ field, message: blankMessage })
  else parseFails(field, value, errors)
}

const MESSAGE_CARD_NONE = 'A withdrawal needs a card. The card line says No card.'
const MESSAGE_CARD_UNUSABLE = 'A withdrawal needs a card that can be used. Card access is not marked Available.'

function withdrawalErrors(draft: ContinueDraft, errors: FieldError[]): void {
  for (const w of draft.withdrawals) {
    const base = `w:${w.key}`
    const before = errors.length
    dayChecks(`${base}:on`, w.on, 'Choose the day of the withdrawal.', errors)
    const dayFailed = errors.length > before
    if (isBlank(w.cashReceived)) errors.push({ field: `${base}:cashReceived`, message: 'Enter the cash received.' })
    else if (!parseFails(`${base}:cashReceived`, w.cashReceived, errors)) {
      const parsed = amountOfDraft(w.cashReceived)
      if (parsed.ok && parsed.amount.kind === 'known' && parsed.amount.cents === 0)
        errors.push({ field: `${base}:cashReceived`, message: 'Enter the cash received as an amount above $0.' })
    }
    amountChecks(`${base}:fee`, w.fee, "Enter the fee, or choose I don't know.", errors)
    if (!dayFailed) {
      if (draft.card.choice === 'noCard') errors.push({ field: `${base}:on`, message: MESSAGE_CARD_NONE })
      else if (draft.cardAccess !== 'available') errors.push({ field: `${base}:on`, message: MESSAGE_CARD_UNUSABLE })
    }
  }
}

function payErrors(incomes: readonly IncomeDraft[], errors: FieldError[]): void {
  const choose = "Choose the day, or choose I don't know."
  incomes.forEach((income, index) => {
    if (income.source === null) errors.push({ field: payField(index, 'source'), message: MESSAGE_CHOOSE_KIND })
    if (income.repeats === null) errors.push({ field: payField(index, 'repeats'), message: MESSAGE_CHOOSE_HOW_OFTEN })
    dayChecks(payField(index, 'expectedOn'), income.expectedOn, choose, errors)
    amountChecks(payField(index, 'amount'), income.amount, "Enter the amount, or choose I don't know.", errors)
    dayChecks(payField(index, 'usableOn'), income.usableOn, choose, errors)
  })
}

function costErrors(draft: ContinueDraft, errors: FieldError[]): void {
  const plan = planOf(draft)
  for (const row of draft.costs) {
    const base = `c:${row.key}`
    if (row.label.trim() === '') errors.push({ field: `${base}:label`, message: 'Write what this cost is.' })
    const blank = isBlank(row.amount)
    if (blank) errors.push({ field: `${base}:amount`, message: "Enter the amount, or choose I don't know." })
    const built = costInputOf(row)
    if (!built.ok)
      for (const error of built.errors) if (!(blank && error.field === `${base}:amount`)) errors.push(error)
    if (row.when === 'once' && row.on.kind === 'other' && row.on.date !== '') {
      if (!isLocalDate(row.on.date)) errors.push({ field: `${base}:on`, message: 'Enter a real date.' })
      else if (plan !== null && row.on.date < plan.start)
        errors.push({ field: `${base}:on`, message: 'This date is before Day 1. Choose Day 1 or later.' })
    }
    if (row.when === 'monthly' && plan !== null && isLocalDate(row.due) && row.due < plan.start)
      errors.push({ field: `${base}:due`, message: 'This date is before Day 1. Choose Day 1 or later.' })
  }
}

function owedErrors(draft: ContinueDraft, asOf: LocalDate | null, errors: FieldError[]): void {
  const seen = new Set<string>()
  const pending: FieldError[] = []
  for (const row of draft.stillOwed) {
    const base = `s:${row.key}`
    const eligible = eligibleOwed(draft)
    if (row.costKey === null || !eligible.some((c) => c.key === row.costKey))
      errors.push({ field: `${base}:cost`, message: 'Choose the cost line.' })
    if (row.due.kind === 'none') errors.push({ field: `${base}:due`, message: 'Choose the day it was due.' })
    const due = realDay(row.due)
    if (due !== null && asOf !== null && due >= asOf)
      errors.push({ field: `${base}:due`, message: 'Choose a day before the day I counted.' })
    const on = row.on
    if (on.kind === 'none') errors.push({ field: `${base}:on`, message: 'Choose the day it counts on.' })
    else if (on.kind === 'other' && on.date === '') errors.push({ field: `${base}:on`, message: 'Enter the date.' })
    else if (on.kind === 'other' && !isLocalDate(on.date))
      errors.push({ field: `${base}:on`, message: 'Enter a real date.' })
    else {
      const day = realDay(on)
      if (day !== null && asOf !== null && day < asOf)
        errors.push({ field: `${base}:on`, message: 'Choose the day I counted, or a later day.' })
    }
    if (row.costKey !== null && due !== null) {
      const id = `${row.costKey}|${due}`
      if (seen.has(id)) pending.push({ field: `${base}:due`, message: 'This day is already listed for this cost.' })
      seen.add(id)
    }
  }
  errors.push(...pending)
}

function termsChecks(
  base: string,
  agreed: boolean,
  shape: Shape,
  first: MoneyDraft,
  later: DayDraft,
  original: { on: LocalDate; cents: number },
  errors: FieldError[],
): void {
  const f = (name: string): string => `${base}:${agreed ? 'agreed' + name[0]?.toUpperCase() + name.slice(1) : name}`
  if (shape === null) {
    errors.push({
      field: f('shape'),
      message: agreed ? 'Choose how part of it was agreed.' : 'Choose how it was proposed.',
    })
  }
  if (shape === 'split') {
    const field = f('first')
    if (isBlank(first)) {
      errors.push({
        field,
        message: agreed
          ? 'Enter the agreed amount paid on the original day.'
          : 'Enter the amount paid on the original day.',
      })
    } else if (!parseFails(field, first, errors)) {
      const parsed = amountOfDraft(first)
      if (parsed.ok && parsed.amount.kind === 'known') {
        if (parsed.amount.cents < 1) errors.push({ field, message: 'Enter an amount above $0.' })
        else if (parsed.amount.cents >= original.cents)
          errors.push({ field, message: 'Enter an amount less than the cost.' })
      }
    }
  }
  if (shape !== null) {
    const field = f('later')
    const before = errors.length
    dayChecks(field, later, agreed ? 'Choose the agreed later day.' : 'Choose the later day.', errors)
    if (errors.length === before) {
      const day = realDay(later)
      if (day !== null && day <= original.on)
        errors.push({ field, message: "The later day must be after the cost's day." })
    }
  }
}

function timingErrors(draft: ContinueDraft, errors: FieldError[]): void {
  for (const block of draft.timing) {
    const base = `t:${block.key}`
    const row = draft.costs.find((c) => c.key === block.costKey)
    const original = row === undefined ? null : onceTerms(row)
    if (
      row === undefined ||
      original === null ||
      !eligibleTiming(draft, block.key).some((c) => c.key === block.costKey)
    ) {
      errors.push({ field: `${base}:cost`, message: 'Choose the cost line for this request.' })
      continue
    }
    if (block.status === null) errors.push({ field: `${base}:status`, message: 'Choose the status on my sheet.' })
    termsChecks(base, false, block.shape, block.first, block.later, original, errors)
    if (block.status === 'agreedInPart')
      termsChecks(base, true, block.agreedShape, block.agreedFirst, block.agreedLater, original, errors)
  }
}

function hardshipErrors(draft: ContinueDraft, errors: FieldError[]): void {
  const block = draft.hardship
  if (block === null) return
  if (block.costKey === null || !eligibleHardship(draft).some((c) => c.key === block.costKey)) {
    errors.push({ field: 'h:cost', message: 'Choose the cost line for this request.' })
    return
  }
  if (block.status === null) errors.push({ field: 'h:status', message: 'Choose the status on my sheet.' })
  amountChecks('h:proposed', block.proposed, "Enter the proposed payment, or choose I don't know.", errors)
  if (isBlank(block.confirmedPayment)) {
    if (block.status === 'confirmedEffective')
      errors.push({ field: 'h:payment', message: 'Enter the confirmed payment for this status.' })
  } else {
    parseFails('h:payment', block.confirmedPayment, errors)
    dayChecks('h:from', block.confirmedFrom, 'Choose the day the confirmed payment starts.', errors)
    const beforeThrough = errors.length
    dayChecks('h:through', block.confirmedThrough, "Choose the day, or choose I don't know.", errors)
    if (errors.length === beforeThrough) {
      const from = realDay(block.confirmedFrom)
      const through = realDay(block.confirmedThrough)
      if (from !== null && through !== null && through < from)
        errors.push({ field: 'h:through', message: 'The last day is before the first day.' })
    }
    dayChecks('h:on', block.confirmedOn, "Choose the day, or choose I don't know.", errors)
  }
  for (const extra of block.extras) {
    amountChecks(`h:x:${extra.key}:amount`, extra.amount, "Enter the amount, or choose I don't know.", errors)
    dayChecks(`h:x:${extra.key}:on`, extra.on, "Choose the day, or choose I don't know.", errors)
  }
}

function actionErrors(draft: ContinueDraft, errors: FieldError[]): void {
  for (const block of draft.actions) {
    for (const error of recordErrors({ ...block.record, note: '' }, planOf(draft) !== null))
      errors.push({ field: error.field.replace(/^rec:/, `act:${block.key}:`), message: error.message })
  }
}

/** Every check of the form, in screen order. */
export function continueErrors(draft: ContinueDraft): FieldError[] {
  const errors: FieldError[] = []
  const plan = planOf(draft)
  if (lengthOfText(draft.lengthText) === null) errors.push({ field: 'lengthDays', message: continueWords.lengthError })
  if (draft.start === '') errors.push({ field: 'start', message: 'Enter the date for Day 1.' })
  else if (plan === null) errors.push({ field: 'start', message: 'Enter a real date.' })
  if (plan !== null && draft.asOf.kind === 'none') errors.push({ field: 'asOf', message: 'Choose the day for line 3.' })
  else if (plan !== null && draft.asOf.kind === 'day' && dayOf(plan, draft.asOf.date) === null)
    errors.push({ field: 'asOf', message: 'Choose a day inside the plan.' })
  amountChecks('cash', draft.cash, "Enter the amount for line 4, or choose I don't know.", errors)
  amountChecks('card', draft.card, "Enter the amount for line 5, or choose I don't know or No card.", errors)
  if (draft.card.choice !== 'noCard' && draft.cardAccess === null)
    errors.push({ field: 'cardAccess', message: 'Choose what line 6 says.' })
  bankErrors(draft.bank, errors)
  withdrawalErrors(draft, errors)
  payErrors(draft.incomes, errors)
  costErrors(draft, errors)
  owedErrors(draft, realDay(draft.asOf), errors)
  timingErrors(draft, errors)
  hardshipErrors(draft, errors)
  actionErrors(draft, errors)
  return errors
}

// ---------------------------------------------------------------- the values

function knownAmount(value: MoneyDraft): Amount {
  const parsed = amountOfDraft(value)
  if (!parsed.ok || parsed.amount.kind === 'notEntered')
    throw new Error('continue-form: an amount that failed its check reached the values')
  return parsed.amount
}

function dateValue(value: DayDraft): DateValue {
  const date = realDay(value)
  return date === null ? { kind: 'unknown' } : { kind: 'known', date }
}

function requireDay(value: DayDraft): LocalDate {
  const date = realDay(value)
  if (date === null) throw new Error('continue-form: a day that failed its check reached the values')
  return date
}

function installmentsFor(
  shape: Shape,
  original: { on: LocalDate; cents: number },
  first: MoneyDraft,
  later: DayDraft,
): Installment[] {
  const on = requireDay(later)
  if (shape === 'move') return [{ on, cents: original.cents }]
  const amount = knownAmount(first)
  if (amount.kind !== 'known') throw new Error('continue-form: a part that failed its check reached the values')
  return [
    { on: original.on, cents: amount.cents },
    { on, cents: original.cents - amount.cents },
  ]
}

/** The original, and the proposed and in effect installments of a block, each null while its boxes fail their checks. Null
 *  when the block names no request-eligible cost. */
export function timingInstallments(
  draft: ContinueDraft,
  block: TimingBlock,
): { original: Installment; proposed: Installment[] | null; inEffect: Installment[] | null } | null {
  const row = draft.costs.find((c) => c.key === block.costKey)
  const terms = row === undefined ? null : onceTerms(row)
  if (terms === null || block.status === null) return null
  const original: Installment = { on: terms.on, cents: terms.cents }
  const clean = (shape: Shape, first: MoneyDraft, later: DayDraft): Installment[] | null => {
    const found: FieldError[] = []
    termsChecks('x', false, shape, first, later, terms, found)
    return found.length > 0 || shape === null ? null : installmentsFor(shape, terms, first, later)
  }
  const proposed = clean(block.shape, block.first, block.later)
  let inEffect: Installment[] | null
  if (block.status === 'agreedInFull') inEffect = proposed
  else if (block.status === 'agreedInPart') inEffect = clean(block.agreedShape, block.agreedFirst, block.agreedLater)
  else inEffect = [original]
  return { original, proposed, inEffect }
}

function timingValues(draft: ContinueDraft, block: TimingBlock, line: number): ReturnTimingRequest {
  const row = draft.costs.find((c) => c.key === block.costKey)
  const original = row === undefined ? null : onceTerms(row)
  if (original === null || block.status === null)
    throw new Error('continue-form: a request that failed its check reached the values')
  const proposed = installmentsFor(block.shape, original, block.first, block.later)
  const base: Installment = { on: original.on, cents: original.cents }
  let inEffectList: Installment[]
  switch (block.status) {
    case 'agreedInFull':
      inEffectList = proposed
      break
    case 'agreedInPart':
      inEffectList = installmentsFor(block.agreedShape, original, block.agreedFirst, block.agreedLater)
      break
    default:
      inEffectList = [base]
  }
  const inEffect: ReturnInstallment[] = inEffectList.map((i, index) => ({ ...i, paid: block.paid[index] === true }))
  return { line, status: block.status, proposed, inEffect }
}

/** What one line 8 holds. Pay from a job and Just once leave no key, so a plain line rebuilds the five-key income it prints. */
function incomeValues(income: IncomeDraft): IncomeExpectation {
  return {
    amount: knownAmount(income.amount),
    expectedOn: dateValue(income.expectedOn),
    usableOn: dateValue(income.usableOn),
    method: income.method,
    confirmed: income.confirmed,
    ...(income.source === null || income.source === 'job' ? {} : { source: income.source }),
    ...(income.repeats === null || income.repeats === 'once' ? {} : { repeats: income.repeats }),
  }
}

function returnScheduleOf(schedule: CostInput['schedule']): ReturnCost['schedule'] {
  if (schedule.kind === 'daily') return { kind: 'daily', first: schedule.first, last: schedule.last }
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

function costValues(draft: ContinueDraft): ReturnCost[] {
  return draft.costs.map((row, index) => {
    const built = costInputOf(row)
    if (!built.ok) throw new Error('continue-form: a cost that failed its check reached the values')
    const { input } = built
    const schedule = returnScheduleOf(input.schedule)
    const owed = draft.stillOwed
      .filter((s) => s.costKey === row.key)
      .map((s) => ({ date: requireDay(s.due), on: requireDay(s.on) }))
      .toSorted((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    return {
      line: FIRST_COST_LINE + index,
      label: input.label,
      amount: input.amount,
      schedule,
      permitted: input.permitted,
      assigned: input.assigned,
      kind: input.kind,
      issuer: input.issuer,
      ...(owed.length > 0 ? { stillOwed: owed } : {}),
    }
  })
}

/** `income` is the first line 8 and `moreIncome` the rest, absent when there are none. */
function incomeLines(draft: ContinueDraft): Pick<ReturnValues, 'income' | 'moreIncome'> {
  const [first, ...rest] = draft.incomes.map(incomeValues)
  return { income: first ?? null, ...(rest.length === 0 ? {} : { moreIncome: rest }) }
}

function hardshipValues(draft: ContinueDraft, block: HardshipBlock, line: number): ReturnHardship {
  if (block.status === null)
    throw new Error('continue-form: a card bill request that failed its check reached the values')
  let confirmed: ReturnHardship['confirmed'] = null
  if (!isBlank(block.confirmedPayment)) {
    const payment = knownAmount(block.confirmedPayment)
    if (payment.kind !== 'known')
      throw new Error('continue-form: a confirmed payment that failed its check reached the values')
    confirmed = {
      confirmedOn: dateValue(block.confirmedOn),
      from: requireDay(block.confirmedFrom),
      through: dateValue(block.confirmedThrough),
      payment: payment.cents,
    }
  }
  return {
    line,
    status: block.status,
    proposed: knownAmount(block.proposed),
    confirmed,
    paid: isHardshipDated(draft, block.costKey) && block.paid,
    extras: block.extras.map((extra) => ({ amount: knownAmount(extra.amount), on: dateValue(extra.on) })),
    unknownTerms: hardshipQuestionIds.filter((id) => block.unknownTerms.includes(id)),
  }
}

/** Precondition: continueErrors(draft) is empty. */
export function returnValuesOf(draft: ContinueDraft): ReturnValues {
  if (continueErrors(draft).length > 0) throw new Error('continue-form: the draft has errors')
  const costs = costValues(draft)
  const timingRequests = draft.timing.map((block) => {
    const index = draft.costs.findIndex((c) => c.key === block.costKey)
    return timingValues(draft, block, FIRST_COST_LINE + index)
  })
  const hardshipRequest =
    draft.hardship === null
      ? undefined
      : hardshipValues(
          draft,
          draft.hardship,
          FIRST_COST_LINE + draft.costs.findIndex((c) => c.key === draft.hardship?.costKey),
        )
  const bank = bankOfDraft(draft.bank)
  const next = returnLineNumbers({
    costs,
    ...(timingRequests.length > 0 ? { timingRequests } : {}),
    ...(hardshipRequest === undefined ? {} : { hardshipRequest }),
    ...(bank === undefined ? {} : { bank }),
  }).next
  const actionSummaries: ReturnAction[] = draft.actions.map((block, index) => {
    const { note: _note, ...fields } = actionInputOf(block.record)
    return { line: next + index, ...fields }
  })
  return {
    planStart: draft.start,
    planLength: draft.lengthDays,
    countedOn: requireDay(draft.asOf),
    countedTime: null,
    cash: knownAmount(draft.cash),
    card: knownAmount(draft.card),
    cardAccess: draft.card.choice === 'noCard' ? null : draft.cardAccess,
    withdrawals: draft.withdrawals.map((w) => {
      const cash = knownAmount(w.cashReceived)
      if (cash.kind !== 'known') throw new Error('continue-form: a withdrawal without cash reached the values')
      return { on: requireDay(w.on), cashReceived: cash.cents, fee: knownAmount(w.fee) }
    }),
    ...incomeLines(draft),
    costs,
    ...(timingRequests.length > 0 ? { timingRequests } : {}),
    ...(hardshipRequest === undefined ? {} : { hardshipRequest }),
    ...(bank === undefined ? {} : { bank }),
    ...(actionSummaries.length > 0 ? { actionSummaries } : {}),
  }
}

// ---------------------------------------------------------------- the rebuild

const generic = (field: string): FieldError => ({ field, message: continueWords.generic })

function ownerOf(rejection: Rejection): 'timing' | 'hardship' | 'owed' | 'cost' {
  const { kind } = rejection
  if (kind.startsWith('timing') || kind === 'costHasRequest' || kind === 'unknownTimingRequest') return 'timing'
  if (
    kind.startsWith('hardship') ||
    kind === 'confirmationMissing' ||
    kind === 'extraInvalid' ||
    kind === 'tooManyExtras' ||
    (kind === 'amountInvalid' && (rejection.field === 'proposed' || rejection.field === 'payment'))
  )
    return 'hardship'
  if (['notPastOccurrence', 'stillOwedBeforeCount', 'dropNotAllowed', 'answerRepeated'].includes(kind)) return 'owed'
  return 'cost'
}

function mapRejection(
  draft: ContinueDraft,
  line: number,
  rejection: Rejection,
  bankFirst: number,
  next: number,
  item = 0,
): FieldError {
  const RANGE = 'Enter an amount from $0 to $999,999.99.'
  switch (line) {
    case 1:
      return rejection.kind === 'dateInvalid' ? { field: 'start', message: 'Enter a real date.' } : generic('start')
    case 2:
      return rejection.kind === 'planLengthOutOfRange'
        ? { field: 'lengthDays', message: continueWords.lengthError }
        : generic('lengthDays')
    case 3:
      return rejection.kind === 'asOfOutsidePlan'
        ? { field: 'asOf', message: 'Choose a day inside the plan.' }
        : generic('asOf')
    case 4:
      return rejection.kind === 'amountInvalid' || rejection.kind === 'notApplicableNotAllowed'
        ? { field: 'cash', message: RANGE }
        : generic('cash')
    case 5:
      return rejection.kind === 'amountInvalid' || rejection.kind === 'notApplicableNotAllowed'
        ? { field: 'card', message: RANGE }
        : generic('card')
    case 6:
      return generic('cardAccess')
    case 7: {
      const field = `w:${draft.withdrawals[0]?.key ?? 'w1'}:on`
      if (rejection.kind === 'withdrawalAfterPlanEnd')
        return { field, message: 'This date is after the plan ends. Choose a day inside the plan.' }
      if (rejection.kind === 'withdrawalNoCard') return { field, message: MESSAGE_CARD_NONE }
      if (rejection.kind === 'withdrawalCardNotUsable') return { field, message: MESSAGE_CARD_UNUSABLE }
      return generic(field)
    }
    case 8:
      return generic(payField(item, 'expectedOn'))
    default:
      break
  }
  if (line >= bankFirst && line < next) {
    const name = BANK_NAMES.filter((each) => bankHolds(draft.bank[each]))[line - bankFirst]
    return { field: `bank:${name ?? 'checking'}`, message: RANGE }
  }
  if (line >= next) {
    const block = draft.actions[line - next]
    return generic(`act:${block?.key ?? 'a1'}:subject`)
  }
  const row = draft.costs[line - FIRST_COST_LINE]
  const key = row?.key ?? 'newc1'
  const which =
    rejection.kind === 'unknownCost' && draft.hardship !== null && draft.hardship.costKey === key
      ? 'hardship'
      : ownerOf(rejection)
  if (which === 'timing') {
    const block = draft.timing.find((t) => t.costKey === key)
    if (block !== undefined) {
      const base = `t:${block.key}`
      if (rejection.kind === 'timingTotalMismatch')
        return { field: `${base}:first`, message: 'Enter an amount less than the cost.' }
      if (rejection.kind === 'timingLaterNotAfter')
        return { field: `${base}:later`, message: "The later day must be after the cost's day." }
      if (rejection.kind === 'timingInstallmentShape')
        return { field: `${base}:shape`, message: 'Choose how it was proposed.' }
      return { field: `${base}:cost`, message: 'Choose the cost line for this request.' }
    }
  }
  if (which === 'hardship' && draft.hardship !== null) {
    if (
      rejection.kind === 'hardshipKindNotAllowed' ||
      rejection.kind === 'hardshipIssuerNotAllowed' ||
      rejection.kind === 'hardshipRequestExists' ||
      rejection.kind === 'unknownCost'
    )
      return { field: 'h:cost', message: 'Choose the cost line for this request.' }
    if (rejection.kind === 'hardshipTermInvalid') return generic('h:unknownTerms')
    if (rejection.kind === 'amountInvalid' && rejection.field === 'proposed')
      return { field: 'h:proposed', message: RANGE }
    if (rejection.kind === 'amountInvalid' && rejection.field === 'payment')
      return { field: 'h:payment', message: RANGE }
    if (rejection.kind === 'confirmationMissing')
      return { field: 'h:payment', message: 'Enter the confirmed payment for this status.' }
    if (rejection.kind === 'extraInvalid') {
      const extraKey = draft.hardship.extras[rejection.index]?.key ?? 'x1'
      return {
        field: `h:x:${extraKey}:${rejection.field}`,
        message: rejection.field === 'on' ? 'Enter a real date.' : RANGE,
      }
    }
    if (rejection.kind === 'tooManyExtras') return generic('h:add-extra')
    return generic('h:cost')
  }
  if (which === 'owed') {
    const owed = draft.stillOwed.find((s) => s.costKey === key)
    if (owed !== undefined) {
      if (rejection.kind === 'stillOwedBeforeCount')
        return { field: `s:${owed.key}:on`, message: 'Choose the day I counted, or a later day.' }
      return {
        field: `s:${owed.key}:due`,
        message: 'This is not a day that cost was due before the day I counted.',
      }
    }
  }
  const base = `c:${key}`
  const monthly = row?.when === 'monthly'
  switch (rejection.kind) {
    case 'labelEmpty':
      return { field: `${base}:label`, message: 'Write what this cost is.' }
    case 'labelTooLong':
      return { field: `${base}:label`, message: 'Keep this to 60 characters or fewer.' }
    case 'amountInvalid':
      return { field: `${base}:amount`, message: RANGE }
    case 'dateInvalid':
      return {
        field: `${base}:${monthly ? (rejection.field === 'last' ? 'dueLast' : 'due') : 'on'}`,
        message: 'Enter a real date.',
      }
    case 'dateBeforePlanStart':
      return {
        field: `${base}:${monthly ? 'due' : 'on'}`,
        message: 'This date is before Day 1. Choose Day 1 or later.',
      }
    case 'dayOutsidePlan':
      return {
        field: `${base}:${rejection.field === 'last' ? 'last' : 'first'}`,
        message: 'Choose a day inside the plan.',
      }
    case 'rangeReversed':
      return { field: `${base}:${monthly ? 'dueLast' : 'last'}`, message: 'The last day is before the first day.' }
    case 'assignmentNotPermitted':
      return { field: `${base}:assigned`, message: 'This cost cannot be paid from that pocket. Choose again.' }
    default:
      return generic(`${base}:label`)
  }
}

export function mapReturnErrors(draft: ContinueDraft, errors: readonly ReturnError[]): FieldError[] {
  const costs = costValues(draft)
  const timingCount = draft.timing.length
  const hardshipCount = draft.hardship === null ? 0 : 1
  const bankFirst = FIRST_COST_LINE + costs.length + timingCount + hardshipCount
  const next = bankFirst + BANK_NAMES.filter((name) => bankHolds(draft.bank[name])).length
  const found = errors.map((e) => mapRejection(draft, e.line, e.rejection, bankFirst, next, e.item))
  const seen = new Set<string>()
  return found.filter((e) => (seen.has(e.field) ? false : (seen.add(e.field), true)))
}

export function rebuild(draft: ContinueDraft): RebuildResult {
  const errors = continueErrors(draft)
  if (errors.length > 0) return { ok: false, errors }
  const values = returnValuesOf(draft)
  const replay = replayReturnValues(values)
  if (!replay.result.ok) return { ok: false, errors: mapReturnErrors(draft, replay.result.errors) }
  const questions = updateQuestions(replay.result.session, values.countedOn).past
  return { ok: true, values, replay, questions }
}

// ---------------------------------------------------------------- the questions

export function answerKey(question: { costId: CostId; date: LocalDate }): AnswerKey {
  return `${question.costId}|${question.date}`
}

export function answerError(draft: PastAnswerDraft, asOf: LocalDate): string | null {
  if (draft.kind !== 'stillOwed' || draft.on.kind !== 'other') return null
  if (draft.on.date === '') return null
  if (!isLocalDate(draft.on.date)) return 'Enter a real date.'
  if (draft.on.date < asOf) return 'Choose the day I counted, or a later day.'
  return null
}

function asOfOf(commands: readonly Command[]): LocalDate | null {
  for (const command of commands) if (command.type === 'replaceSnapshot') return command.asOf
  const plan = commands.find((c) => c.type === 'setPlan')
  return plan?.type === 'setPlan' ? plan.start : null
}

function pastAnswerOf(answer: PastAnswerDraft, asOf: LocalDate | null): PastAnswer | null {
  switch (answer.kind) {
    case 'paid':
      return { kind: 'paid' }
    case 'drop':
      return { kind: 'drop' }
    case 'stillOwed': {
      if (answer.on.kind === 'none') return { kind: 'stillOwed', on: null }
      if (answer.on.kind === 'day') return { kind: 'stillOwed', on: answer.on.date }
      if (answer.on.kind !== 'other' || asOf === null) return null
      if (answer.on.date === '' || answerError(answer, asOf) !== null) return null
      return { kind: 'stillOwed', on: answer.on.date }
    }
    default:
      return null
  }
}

export function commandsFor(
  commands: readonly Command[],
  questions: readonly PastOccurrence[],
  answers: ReadonlyMap<AnswerKey, PastAnswerDraft>,
  fictional: ExampleId | null = null,
): Command[] {
  const asOf = asOfOf(commands)
  // A code that holds an example's mark keeps it: the mark goes in right after the clear, so every screen and the paper say the
  // figures are made up (ticket 61, stage 3a, D1).
  const list: Command[] = [
    { type: 'clear' },
    ...(fictional === null ? [] : [{ type: 'markFictional', example: fictional } as const]),
    ...commands,
  ]
  for (const question of questions) {
    const given = answers.get(answerKey(question))
    if (given === undefined) continue
    const answer = pastAnswerOf(given, asOf)
    if (answer === null) continue
    list.push({ type: 'answerPast', costId: question.costId, date: question.date, answer })
  }
  return list
}

/** The labels that two or more cost lines of the session share, trimmed and compared without regard to case, each once. */
export function repeatedNames(session: Session): string[] {
  const counts = new Map<string, { label: string; count: number }>()
  for (const cost of session.costs) {
    const name = cost.label.trim()
    const key = name.toLowerCase()
    const seen = counts.get(key)
    if (seen === undefined) counts.set(key, { label: name, count: 1 })
    else seen.count += 1
  }
  return [...counts.values()].filter((entry) => entry.count > 1).map((entry) => entry.label)
}

/** The questions whose cost is on one known day with a known amount but has no request block here. The kind is not read:
 *  a retyped cost starts as Everyday. A request left off the paper would
 *  otherwise drop the part of the cost that moved to a later day. */
export function questionsWithoutRequest(
  draft: ContinueDraft,
  session: Session,
  questions: readonly PastOccurrence[],
): Map<string, CostChoice> {
  const found = new Map<string, CostChoice>()
  for (const question of questions) {
    const index = session.costs.findIndex((c) => c.id === question.costId)
    const row = draft.costs[index]
    if (row === undefined || onceTerms(row) === null) continue
    if (draft.timing.some((t) => t.costKey === row.key)) continue
    if (draft.hardship?.costKey === row.key) continue
    found.set(question.costId, choice(draft, row))
  }
  return found
}
