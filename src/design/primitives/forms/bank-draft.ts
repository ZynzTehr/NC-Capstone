// src/design/primitives/forms/bank-draft.ts
// Shared checking/savings bank account draft state, wording, and validation.
import type { BankFunds } from '../../../domain'
import { amountOfDraft, draftOfAmount, type MoneyDraft } from '../field-values'
import { amountError, amountOf, BLANK_MONEY, sameAmount, type FieldError } from './field-errors'

/** One bank account on the form. It exists when an amount is typed or I don't know is chosen. */
export type BankDraft = { amount: MoneyDraft; counted: boolean }
export type BankName = 'checking' | 'savings'
export const BANK_NAMES: readonly BankName[] = ['checking', 'savings']
export type BankDrafts = Record<BankName, BankDraft>

/** Both accounts blank and unticked, as a new draft starts. */
export function blankBank(): BankDrafts {
  return {
    checking: { amount: { ...BLANK_MONEY }, counted: false },
    savings: { amount: { ...BLANK_MONEY }, counted: false },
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

export function sameBank(stored: BankFunds | undefined, next: BankFunds | undefined): boolean {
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
