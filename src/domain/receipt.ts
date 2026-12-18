// src/domain/receipt.ts
// Pure domain reconciliation for recording received pay (partial, full, already-included vs add-to-pocket,
// remaining expected amount + optional usable date, repeating pay advancement).
// Exact undo restores the prior immutable Session snapshot.
import { addDays, isLocalDate } from './dates'
import { incomesOf } from './income'
import { MAX_CENTS, MAX_INCOMES } from './types'
import type {
  BankFunds,
  Cents,
  IncomeExpectation,
  LocalDate,
  MoneySnapshot,
  PayRepeat,
  Rejection,
  Session,
} from './types'

export type ReceiptPocket = 'cash' | 'checking' | 'savings'

export type PayReceiptInput = {
  /** Index inside incomesOf(session). */
  incomeIndex: number
  /** Received usable amount in whole cents (> 0). */
  receivedCents: Cents
  /** Where the usable money now sits. */
  pocket: ReceiptPocket
  /** True when the current pocket balance already includes this receipt (no balance increase). */
  alreadyIncluded: boolean
  /** When received < expected, true keeps the remaining amount as expected pay. */
  keepRemaining: boolean
  /** Optional replacement usable date for the remaining amount. */
  remainingUsableOn?: LocalDate | null
}

export type PayReceiptResult =
  | { ok: true; session: Session; remainingCents: Cents }
  | { ok: false; session: Session; rejection: Rejection }

function stepMonth(date: LocalDate): LocalDate {
  const year = Number(date.slice(0, 4))
  const month = Number(date.slice(5, 7))
  const day = Number(date.slice(8, 10))
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  const lastDay = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate()
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
}

function advanceDate(date: LocalDate, repeats: PayRepeat): LocalDate {
  if (repeats === 'weekly') return addDays(date, 7)
  if (repeats === 'everyTwoWeeks') return addDays(date, 14)
  if (repeats === 'monthly') return stepMonth(date)
  return date
}

function addMoneyToPocket(snapshot: MoneySnapshot, pocket: ReceiptPocket, cents: Cents): MoneySnapshot | null {
  if (pocket === 'cash') {
    if (snapshot.cash.kind !== 'known') return null
    const next = snapshot.cash.cents + cents
    if (next > MAX_CENTS) return null
    return { ...snapshot, cash: { kind: 'known', cents: next } }
  }
  const existingBank: BankFunds = snapshot.bank === undefined ? {} : { ...snapshot.bank }
  const account = existingBank[pocket]
  let current = 0
  if (account !== undefined) {
    if (account.amount.kind !== 'known') return null
    current = account.amount.cents
  }
  const next = current + cents
  if (next > MAX_CENTS) return null
  existingBank[pocket] = { amount: { kind: 'known', cents: next }, counted: account?.counted ?? true }
  return { ...snapshot, bank: existingBank }
}

function writeIncomes(session: Session, list: readonly IncomeExpectation[]): Session {
  const first = list[0] ?? null
  const rest = list.slice(1)
  const next: Session = { ...session, income: first }
  if (rest.length > 0) next.moreIncome = rest
  else delete next.moreIncome
  return next
}

/** Pure domain transition for receiving money from one expected income occurrence. */
export function applyPayReceipt(session: Session, input: PayReceiptInput): PayReceiptResult {
  if (session.snapshot === null) {
    return { ok: false, session, rejection: { kind: 'noSnapshot' } }
  }
  if (!Number.isInteger(input.receivedCents) || input.receivedCents < 1 || input.receivedCents > MAX_CENTS) {
    return { ok: false, session, rejection: { kind: 'amountInvalid', field: 'amount' } }
  }
  const list = incomesOf(session)
  const target = list[input.incomeIndex]
  if (target === undefined) {
    return { ok: false, session, rejection: { kind: 'amountInvalid', field: 'amount' } }
  }
  if (
    input.remainingUsableOn !== undefined &&
    input.remainingUsableOn !== null &&
    !isLocalDate(input.remainingUsableOn)
  ) {
    return { ok: false, session, rejection: { kind: 'dateInvalid', field: 'usableOn' } }
  }

  let nextSnapshot = session.snapshot
  if (!input.alreadyIncluded) {
    const bumped = addMoneyToPocket(session.snapshot, input.pocket, input.receivedCents)
    if (bumped === null) {
      return {
        ok: false,
        session,
        rejection: { kind: 'amountInvalid', field: input.pocket === 'cash' ? 'cash' : 'bank' },
      }
    }
    nextSnapshot = bumped
  }

  const expectedCents = target.amount.kind === 'known' ? target.amount.cents : null
  const remainingCents =
    expectedCents !== null && input.keepRemaining && input.receivedCents < expectedCents
      ? expectedCents - input.receivedCents
      : 0

  const nextIncomes = [...list]
  const repeats: PayRepeat = target.repeats ?? 'once'
  if (remainingCents > 0) {
    const nextUsable =
      input.remainingUsableOn !== undefined && input.remainingUsableOn !== null
        ? ({ kind: 'known', date: input.remainingUsableOn } as const)
        : target.usableOn
    if (repeats === 'once') {
      nextIncomes[input.incomeIndex] = {
        ...target,
        amount: { kind: 'known', cents: remainingCents },
        usableOn: nextUsable,
      }
    } else {
      if (nextIncomes.length >= MAX_INCOMES) {
        return { ok: false, session, rejection: { kind: 'tooManyIncomes' } }
      }
      // Advance the repeating series at its full original amount and track this occurrence's remainder as a one-time entry.
      nextIncomes[input.incomeIndex] = {
        ...target,
        expectedOn:
          target.expectedOn.kind === 'known'
            ? { kind: 'known', date: advanceDate(target.expectedOn.date, repeats) }
            : target.expectedOn,
        usableOn:
          target.usableOn.kind === 'known'
            ? { kind: 'known', date: advanceDate(target.usableOn.date, repeats) }
            : target.usableOn,
      }
      const { repeats: _seriesRepeat, ...oneTimeBase } = target
      nextIncomes.splice(input.incomeIndex, 0, {
        ...oneTimeBase,
        amount: { kind: 'known', cents: remainingCents },
        usableOn: nextUsable,
      })
    }
  } else if (repeats !== 'once') {
    // Advance repeating series by one period so later repeats are preserved rather than cancelled.
    nextIncomes[input.incomeIndex] = {
      ...target,
      expectedOn:
        target.expectedOn.kind === 'known'
          ? { kind: 'known', date: advanceDate(target.expectedOn.date, repeats) }
          : target.expectedOn,
      usableOn:
        target.usableOn.kind === 'known'
          ? { kind: 'known', date: advanceDate(target.usableOn.date, repeats) }
          : target.usableOn,
    }
  } else {
    nextIncomes.splice(input.incomeIndex, 1)
  }

  const nextSession = writeIncomes({ ...session, snapshot: nextSnapshot }, nextIncomes)
  return { ok: true, session: nextSession, remainingCents }
}
