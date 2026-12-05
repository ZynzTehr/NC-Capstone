// src/ui/screens/enter/transfer.ts
// What one withdrawal does to cash and card, read from a copy of the form that holds only the plan, the money
// and that withdrawal. It imports the domain and the form only and changes no session.
import {
  emptySession,
  forecast,
  formatAmount,
  formatMoney,
  toForecastInput,
  type MoneyText,
} from '../../../packages/domain'
import { blankBank, submitEntry, type EntryDraft } from './entry-form'

export type Transfer = { kind: 'moved'; cash: MoneyText; card: MoneyText; fee: string | null } | { kind: 'included' }

const noLabel = (): string => ''

/** Null when no line is shown for this withdrawal. */
export function transferOf(draft: EntryDraft, key: string): Transfer | null {
  const w = draft.withdrawals.find((entry) => entry.key === key)
  if (w === undefined) return null
  const alone: EntryDraft = {
    ...draft,
    planLocked: false,
    asOf: null,
    bank: blankBank(),
    income: null,
    withdrawals: [{ ...w, id: null }],
    costs: [],
  }
  const result = submitEntry(alone, emptySession)
  if (!result.ok) return null
  const stored = result.session.withdrawals[0]
  if (stored === undefined) return null
  if (stored.reflected) return { kind: 'included' }
  const input = toForecastInput(result.session)
  if (input === null) return null
  const day = forecast(input).days.find((entry) => entry.date === stored.on)
  if (day === undefined) return null
  return {
    kind: 'moved',
    cash: formatMoney(day.cash, noLabel),
    card: formatMoney(day.card, noLabel),
    fee: stored.fee.kind === 'known' ? formatAmount(stored.fee) : null,
  }
}
