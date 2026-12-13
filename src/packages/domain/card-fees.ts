// src/packages/domain/card-fees.ts
// Single-source-of-truth helpers connecting Release Card lessons and the Spending Plan to Session withdrawals and card costs.
// No second ledger: every real card fee or withdrawal reads from and commits to session.withdrawals or session.costs.
import { apply } from './apply'
import type { Amount, Cents, Command, DatedCost, LocalDate, Session, Withdrawal } from './types'

export type CardFeeKind = 'withdrawal' | 'onceFee' | 'monthlyFee'

export type CardFeeInput = {
  /** Existing WithdrawalId or CostId when editing an already-recorded card fee or withdrawal. */
  existingId?: string | null
  kind: CardFeeKind
  label: string
  date: LocalDate
  /** Cash taken out (cents > 0) when kind === 'withdrawal'. Ignored for service/monthly fees. */
  cashReceivedCents?: Cents
  /** Combined fee amount (issuer + ATM owner for withdrawals, or fee amount for service/monthly charges). */
  fee: Amount
  /** True when balances entered above already reflect this withdrawal/fee so forecast must not subtract it again. */
  reflected?: boolean
}

export type CardFeeEntry =
  | { kind: 'withdrawal'; id: string; withdrawal: Withdrawal }
  | { kind: 'cost'; id: string; cost: DatedCost }

export type CardFeeResult =
  | { ok: true; session: Session; command: Command; summary: string }
  | { ok: false; reason: string }

/** Practice-only ATM fee calculation (frame 05-fees). Pure arithmetic, never touches Session. */
export function practiceAtmReceipt(ownerFeeCents: 0 | 300 | 500): {
  startCents: Cents
  cashCents: Cents
  issuerFeeCents: Cents
  ownerFeeCents: Cents
  totalFeesCents: Cents
  remainingCardCents: Cents
} {
  const startCents = 5000
  const cashCents = 2000
  const issuerFeeCents = 200
  const totalFeesCents = issuerFeeCents + ownerFeeCents
  return {
    startCents,
    cashCents,
    issuerFeeCents,
    ownerFeeCents,
    totalFeesCents,
    remainingCardCents: startCents - cashCents - totalFeesCents,
  }
}

/** Lists every card withdrawal and card-only fee currently in the Session so lesson and plan edit the same record. */
export function listSessionCardFees(session: Session): CardFeeEntry[] {
  const out: CardFeeEntry[] = []
  for (const withdrawal of session.withdrawals) {
    out.push({ kind: 'withdrawal', id: withdrawal.id, withdrawal })
  }
  for (const cost of session.costs) {
    if (cost.permitted === 'card' || (cost.assigned === 'card' && /fee|card/i.test(cost.label))) {
      out.push({ kind: 'cost', id: cost.id, cost })
    }
  }
  return out
}

/** True only when the Session has an available release card with funds that can be withdrawn against. */
export function canWithdrawFromCard(session: Session): { ok: true } | { ok: false; reason: string } {
  const snap = session.snapshot
  if (snap === null) {
    return {
      ok: false,
      reason: 'Enter your release card balance and confirm card access in your plan before recording a withdrawal.',
    }
  }
  if (snap.card.amount.kind === 'notApplicable') {
    return { ok: false, reason: 'Your plan is set to no release card. Add your card balance first.' }
  }
  if (snap.card.access === 'unavailable') {
    return {
      ok: false,
      reason: 'Your release card is marked unavailable. A withdrawal cannot be taken from funds you cannot use yet.',
    }
  }
  if (snap.card.access === 'unknown') {
    return {
      ok: false,
      reason: 'Card access is not confirmed yet. Confirm that the card works before recording a withdrawal.',
    }
  }
  return { ok: true }
}

/** Applies a real card withdrawal or card fee directly to Session through existing domain commands (one identity per event). */
export function applyCardFee(session: Session, input: CardFeeInput): CardFeeResult {
  if (input.fee.kind === 'known' && input.fee.cents < 0) {
    return { ok: false, reason: 'A fee cannot be below $0.' }
  }

  if (input.kind === 'withdrawal') {
    const access = canWithdrawFromCard(session)
    if (!access.ok) return access
    const cashReceived = input.cashReceivedCents ?? 0
    if (!Number.isInteger(cashReceived) || cashReceived <= 0) {
      return { ok: false, reason: 'Enter the cash amount taken out (more than $0).' }
    }
    const reflected = input.reflected ?? false
    const existing =
      input.existingId !== undefined && input.existingId !== null
        ? session.withdrawals.find((w) => w.id === input.existingId)
        : undefined
    const command: Command =
      existing !== undefined
        ? {
            type: 'editWithdrawal',
            id: existing.id,
            withdrawal: { on: input.date, cashReceived, fee: input.fee, reflected },
          }
        : {
            type: 'addWithdrawal',
            withdrawal: { on: input.date, cashReceived, fee: input.fee, reflected },
          }
    const res = apply(session, command)
    if (!res.ok) return { ok: false, reason: 'Could not update this withdrawal in your plan.' }
    return {
      ok: true,
      session: res.session,
      command,
      summary: existing !== undefined ? 'Updated card withdrawal in your plan.' : 'Added card withdrawal to your plan.',
    }
  }

  // One-time service/declined fee or recurring monthly maintenance fee (stored once in session.costs).
  if (session.snapshot === null) {
    return { ok: false, reason: 'Enter your balances first so this fee has a plan to attach to.' }
  }
  const trimmedLabel = input.label.trim() === '' ? 'Release-card fee' : input.label.trim()
  const dayOfMonth = Number(input.date.slice(8, 10))
  const schedule: DatedCost['schedule'] =
    input.kind === 'monthlyFee'
      ? { kind: 'monthly', dayOfMonth, first: input.date }
      : { kind: 'once', on: { kind: 'known', date: input.date } }

  const existingCost =
    input.existingId !== undefined && input.existingId !== null
      ? session.costs.find((c) => c.id === input.existingId)
      : undefined
  const costData: Omit<DatedCost, 'id' | 'paid'> = {
    label: trimmedLabel,
    amount: input.fee,
    schedule,
    permitted: 'card',
    assigned: 'card',
    kind: 'otherBill',
    issuer: 'notApplicable',
  }

  // A posted fee already reflected in the entered balance is marked paid on its date so forecast never subtracts it twice.
  if (existingCost !== undefined) {
    const command: Command = { type: 'editCost', id: existingCost.id, cost: costData }
    const res = apply(session, command)
    if (!res.ok) return { ok: false, reason: 'Could not update this card fee.' }
    let nextSession = res.session
    if (input.reflected === true && !existingCost.paid.includes(input.date)) {
      const marked = apply(nextSession, { type: 'markPaid', costId: existingCost.id, on: input.date })
      if (marked.ok) nextSession = marked.session
    } else if (input.reflected === false && existingCost.paid.includes(input.date)) {
      const unmarked = apply(nextSession, { type: 'unmarkPaid', costId: existingCost.id, on: input.date })
      if (unmarked.ok) nextSession = unmarked.session
    }
    return { ok: true, session: nextSession, command, summary: `Updated ${trimmedLabel} in your plan.` }
  }

  const command: Command = { type: 'addCost', cost: costData }
  const res = apply(session, command)
  if (!res.ok) return { ok: false, reason: 'Could not add this card fee to your plan.' }
  let nextSession = res.session
  const addedCost = nextSession.costs.at(-1)
  if (input.reflected === true && addedCost !== undefined) {
    const marked = apply(nextSession, { type: 'markPaid', costId: addedCost.id, on: input.date })
    if (marked.ok) nextSession = marked.session
  }
  return { ok: true, session: nextSession, command, summary: `Added ${trimmedLabel} to your plan.` }
}
