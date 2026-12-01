// src/ui/parts/field-values.ts
// The values the shared field parts hold. No React import.
import { formatAmount, parseMoney, type Amount, type LocalDate, type MoneyParseError } from '../../packages/domain'

export type MoneyDraft = { text: string; choice: 'typed' | 'unknown' | 'noCard' }
export type DayDraft =
  | { kind: 'none' } // nothing chosen yet
  | { kind: 'day'; date: LocalDate } // picked from the list of plan days
  | { kind: 'other'; date: string } // typed in a DateField. '' while empty
  | { kind: 'unknown' } // the "I don't know" or "No date" option
  | { kind: 'planEnd' } // the "Through plan end" option

/** typed: parseMoney(text). unknown: ok with { kind: 'unknown' }. noCard: ok with { kind: 'notApplicable' }. */
export function amountOfDraft(draft: MoneyDraft): { ok: true; amount: Amount } | { ok: false; error: MoneyParseError } {
  switch (draft.choice) {
    case 'unknown':
      return { ok: true, amount: { kind: 'unknown' } }
    case 'noCard':
      return { ok: true, amount: { kind: 'notApplicable' } }
    case 'typed': {
      const parsed = parseMoney(draft.text)
      return parsed.ok ? { ok: true, amount: parsed.amount } : { ok: false, error: parsed.error }
    }
    default:
      throw new Error('field-values: unrecognised money choice')
  }
}

/** known: text is formatAmount(amount), choice 'typed'. notEntered: text '', 'typed'.
 *  unknown: text '', 'unknown'. notApplicable: text '', 'noCard'. */
export function draftOfAmount(amount: Amount): MoneyDraft {
  switch (amount.kind) {
    case 'known':
      return { text: formatAmount(amount), choice: 'typed' }
    case 'notEntered':
      return { text: '', choice: 'typed' }
    case 'unknown':
      return { text: '', choice: 'unknown' }
    case 'notApplicable':
      return { text: '', choice: 'noCard' }
    default:
      throw new Error('field-values: unrecognised amount kind')
  }
}
