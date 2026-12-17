// src/design/primitives/forms/income-draft.ts
// Shared expected-income draft state, control ids, validation, and command conversion.
import {
  repeatOf,
  sourceOf,
  type IncomeExpectation,
  type IncomeSource,
  type PayMethod,
  type PayRepeat,
  type PlanWindow,
  type Tri,
} from '../../../domain'
import { draftOfAmount, type DayDraft, type MoneyDraft } from '../field-values'
import {
  amountError,
  amountOf,
  dateOf,
  dayDraftOfValue,
  dayError,
  sameAmount,
  sameDate,
  type FieldError,
  type FieldKey,
} from './field-errors'
import { MESSAGE_CHOOSE_HOW_OFTEN, MESSAGE_CHOOSE_KIND } from './income-words'

/** One expected income on the form. `source` and `repeats` are null until the person chooses them. */
export type IncomeDraft = {
  source: IncomeSource | null
  repeats: PayRepeat | null
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
  confirmed: Tri
}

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

/** The errors left after the income at `index` is removed: its own go, and later incomes shift down one place. */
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

/** The draft of a stored income. */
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

/** The checks on the expected incomes, in the order of the fields of each. */
export function incomeErrors(incomes: readonly IncomeDraft[], errors: FieldError[]): void {
  incomes.forEach((income, index) => {
    if (income.source === null) errors.push({ field: payField(index, 'source'), message: MESSAGE_CHOOSE_KIND })
    if (income.repeats === null) errors.push({ field: payField(index, 'repeats'), message: MESSAGE_CHOOSE_HOW_OFTEN })
    dayError(payField(index, 'expectedOn'), income.expectedOn, errors, null)
    amountError(payField(index, 'amount'), income.amount, errors)
    dayError(payField(index, 'usableOn'), income.usableOn, errors, null)
  })
}

/** The income a draft that passed its checks holds. */
export function incomeOfDraft(draft: IncomeDraft): IncomeExpectation {
  if (draft.source === null || draft.repeats === null) {
    throw new Error('income-draft: an income without a kind or How often reached the commands')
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

export function sameIncome(stored: IncomeExpectation | undefined, next: IncomeExpectation): boolean {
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
