// src/design/primitives/forms/field-errors.ts
// Shared form error messages, field-key types, and pure MoneyDraft/DayDraft helpers.
import { dayOf, type Amount, type DateValue, type LocalDate, type PlanWindow } from '../../../domain'
import { amountOfDraft, type DayDraft, type MoneyDraft } from '../field-values'

export type FieldKey = string
export type FieldError = { field: FieldKey; message: string }

export const BLANK_MONEY: MoneyDraft = { text: '', choice: 'typed' }

export function errorSummary(count: number): string {
  return count === 1 ? '1 thing to fix. Nothing is kept yet.' : `${count} things to fix. Nothing is kept yet.`
}

const MESSAGE_NOT_A_NUMBER = 'Enter an amount in dollars, such as 12 or 12.50.'
const MESSAGE_NEGATIVE = 'Enter an amount of $0 or more.'
const MESSAGE_DECIMALS = 'Use no more than two digits after the point.'
const MESSAGE_LARGE = 'Enter an amount up to $999,999.99.'
export const MESSAGE_RANGE = 'Enter an amount from $0 to $999,999.99.'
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
      throw new Error('field-errors: unrecognised parse error')
  }
}

export function amountError(field: FieldKey, draft: MoneyDraft, errors: FieldError[]): void {
  const parsed = amountOfDraft(draft)
  if (!parsed.ok) errors.push({ field, message: parseMessage(parsed.error) })
}

export function dayError(field: FieldKey, value: DayDraft, errors: FieldError[], choose: string | null): void {
  if (value.kind === 'none' && choose !== null) errors.push({ field, message: choose })
  if (value.kind === 'other' && value.date === '') errors.push({ field, message: 'Enter the date.' })
}

export function dayDraftOfDate(plan: PlanWindow | null, date: LocalDate): DayDraft {
  return plan !== null && dayOf(plan, date) !== null ? { kind: 'day', date } : { kind: 'other', date }
}

export function dayDraftOfValue(plan: PlanWindow | null, value: DateValue): DayDraft {
  return value.kind === 'unknown' ? { kind: 'unknown' } : dayDraftOfDate(plan, value.date)
}

export function pickedDay(value: DayDraft): LocalDate | null {
  return value.kind === 'day' || value.kind === 'other' ? value.date : null
}

export function sameAmount(a: Amount, b: Amount): boolean {
  if (a.kind === 'known') return b.kind === 'known' && a.cents === b.cents
  return a.kind === b.kind
}

export function sameDate(a: DateValue, b: DateValue): boolean {
  if (a.kind === 'known') return b.kind === 'known' && a.date === b.date
  return b.kind === 'unknown'
}

export function amountOf(draft: MoneyDraft): Amount {
  const parsed = amountOfDraft(draft)
  if (!parsed.ok) throw new Error('field-errors: an amount that failed its check reached the commands')
  return parsed.amount
}

export function dateOf(value: DayDraft): DateValue {
  switch (value.kind) {
    case 'day':
    case 'other':
      return { kind: 'known', date: value.date }
    case 'none':
    case 'unknown':
    case 'planEnd':
      return { kind: 'unknown' }
    default:
      throw new Error('field-errors: unrecognised day draft')
  }
}
