// src/packages/domain/card-fees.test.ts
// Proves Item 06 shared-fee invariants (SPEC.md & PLAN.md): single fee identity shared between Release Card lesson
// and Spending Plan, inaccessible-card guard, $0/unknown/reflected fees, recurring monthly fees, and pure practice separation.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  applyCardFee,
  danaExampleSession,
  emptySession,
  forecast,
  lenaExampleSession,
  listSessionCardFees,
  practiceAtmReceipt,
  toForecastInput,
  type Session,
} from './index'

function cardPlan(cardAccess: 'available' | 'unavailable' | 'unknown', cardCents = 5000): Session {
  return {
    ...emptySession,
    plan: { start: '2026-12-13', lengthDays: 10 },
    snapshot: {
      asOf: '2026-12-13',
      time: null,
      cash: { kind: 'known', cents: 1000 },
      card: { amount: { kind: 'known', cents: cardCents }, access: cardAccess },
    },
    income: {
      amount: { kind: 'known', cents: 10000 },
      expectedOn: { kind: 'known', date: '2026-12-16' },
      usableOn: { kind: 'known', date: '2026-12-16' },
      method: 'cash',
      confirmed: 'yes',
    },
  }
}

describe('practiceAtmReceipt (frame 05-fees)', () => {
  test('computes $50 - $20 cash - $2 issuer - $0/$3/$5 owner cleanly without touching any session', () => {
    expect(practiceAtmReceipt(0)).toMatchObject({ totalFeesCents: 200, remainingCardCents: 2800 })
    expect(practiceAtmReceipt(300)).toMatchObject({ totalFeesCents: 500, remainingCardCents: 2500 })
    expect(practiceAtmReceipt(500)).toMatchObject({ totalFeesCents: 700, remainingCardCents: 2300 })
  })
})

describe('applyCardFee single-source-of-truth rules', () => {
  test('$20 withdrawal with $3 + $2 ($5) fees moves $20 to cash, reduces card by $25, and reduces total by $5 once in both forecasts', () => {
    const start = cardPlan('available', 5000)
    const added = applyCardFee(start, {
      kind: 'withdrawal',
      label: 'ATM withdrawal',
      date: '2026-12-13',
      cashReceivedCents: 2000,
      fee: { kind: 'known', cents: 500 },
      reflected: false,
    })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.session.withdrawals).toHaveLength(1)

    const withoutPayInput = toForecastInput({ ...added.session, income: null })
    const withPayInput = toForecastInput(added.session)
    if (withoutPayInput === null || withPayInput === null) throw new Error('expected forecast input')
    const withoutPay = forecast(withoutPayInput)
    const withPay = forecast(withPayInput)

    // Day 1 (Dec 13): cash = $10 + $20 = $30, card = $50 - $25 = $25, combined = $55 (down $5 from $60)
    expect(withoutPay.days[0]?.cash).toEqual({ kind: 'complete', cents: 3000 })
    expect(withoutPay.days[0]?.card).toEqual({ kind: 'complete', cents: 2500 })
    expect(withoutPay.days[0]?.combined).toEqual({ kind: 'complete', cents: 5500 })
    expect(withPay.days[0]?.combined).toEqual({ kind: 'complete', cents: 5500 })
    // Dec 16 (day index 3): cash pay $100 lands once on top of $55 -> $155
    expect(withPay.days[3]?.combined).toEqual({ kind: 'complete', cents: 15500 })
  })

  test('editing the same withdrawal updates its single ID without duplicating entries', () => {
    const first = applyCardFee(cardPlan('available', 5000), {
      kind: 'withdrawal',
      label: 'ATM withdrawal',
      date: '2026-12-13',
      cashReceivedCents: 2000,
      fee: { kind: 'known', cents: 500 },
      reflected: false,
    })
    if (!first.ok) throw new Error('first failed')
    const existingId = first.session.withdrawals[0]?.id
    expect(existingId).toBeDefined()

    // Edit fee to $0 (fee avoidance) using the same id
    const edited = applyCardFee(first.session, {
      existingId,
      kind: 'withdrawal',
      label: 'ATM withdrawal',
      date: '2026-12-13',
      cashReceivedCents: 2000,
      fee: { kind: 'known', cents: 0 },
      reflected: false,
    })
    expect(edited.ok).toBe(true)
    if (!edited.ok) return
    expect(edited.session.withdrawals).toHaveLength(1)
    expect(edited.session.withdrawals[0]?.id).toBe(existingId)
    const input = toForecastInput({ ...edited.session, income: null })
    if (input === null) throw new Error('expected input')
    // $0 fee -> combined stays $60 ($30 cash + $30 card)
    expect(forecast(input).days[0]?.combined).toEqual({ kind: 'complete', cents: 6000 })
  })

  test('rejects withdrawals against an unavailable, unknown-access, or absent release card', () => {
    for (const access of ['unavailable', 'unknown'] as const) {
      const denied = applyCardFee(cardPlan(access, 5000), {
        kind: 'withdrawal',
        label: 'ATM withdrawal',
        date: '2026-12-13',
        cashReceivedCents: 2000,
        fee: { kind: 'known', cents: 200 },
      })
      expect(denied.ok).toBe(false)
    }
    const noCard = applyCardFee(emptySession, {
      kind: 'withdrawal',
      label: 'ATM withdrawal',
      date: '2026-12-13',
      cashReceivedCents: 2000,
      fee: { kind: 'known', cents: 200 },
    })
    expect(noCard.ok).toBe(false)
  })

  test('already-reflected withdrawal or posted service fee is never subtracted a second time', () => {
    const reflected = applyCardFee(cardPlan('available', 5000), {
      kind: 'withdrawal',
      label: 'ATM withdrawal',
      date: '2026-12-13',
      cashReceivedCents: 2000,
      fee: { kind: 'known', cents: 500 },
      reflected: true,
    })
    expect(reflected.ok).toBe(true)
    if (!reflected.ok) return
    const input = toForecastInput({ ...reflected.session, income: null })
    if (input === null) throw new Error('expected input')
    expect(forecast(input).days[0]?.combined).toEqual({ kind: 'complete', cents: 6000 })

    const postedFee = applyCardFee(cardPlan('available', 5000), {
      kind: 'onceFee',
      label: 'Declined transaction fee',
      date: '2026-12-13',
      fee: { kind: 'known', cents: 150 },
      reflected: true,
    })
    expect(postedFee.ok).toBe(true)
    if (!postedFee.ok) return
    const feeInput = toForecastInput({ ...postedFee.session, income: null })
    if (feeInput === null) throw new Error('expected input')
    expect(forecast(feeInput).days[0]?.combined).toEqual({ kind: 'complete', cents: 6000 })
  })

  test('unknown fee leaves forecast partial and recurring monthly fee updates both forecasts cleanly', () => {
    const unknownFee = applyCardFee(cardPlan('available', 5000), {
      kind: 'withdrawal',
      label: 'ATM withdrawal',
      date: '2026-12-13',
      cashReceivedCents: 2000,
      fee: { kind: 'unknown' },
      reflected: false,
    })
    expect(unknownFee.ok).toBe(true)
    if (!unknownFee.ok) return
    const unkInput = toForecastInput({ ...unknownFee.session, income: null })
    if (unkInput === null) throw new Error('expected input')
    expect(forecast(unkInput).days[0]?.card.kind).toBe('partial')

    const monthly = applyCardFee(cardPlan('available', 5000), {
      kind: 'monthlyFee',
      label: 'Release-card monthly fee',
      date: '2026-12-15',
      fee: { kind: 'known', cents: 595 },
      reflected: false,
    })
    expect(monthly.ok).toBe(true)
    if (!monthly.ok) return
    expect(listSessionCardFees(monthly.session)).toHaveLength(1)
    const mInput = toForecastInput({ ...monthly.session, income: null })
    if (mInput === null) throw new Error('expected input')
    // Dec 15 is day index 2 -> $60 - $5.95 = $54.05 (5405 cents)
    expect(forecast(mInput).days[2]?.combined).toEqual({ kind: 'complete', cents: 5405 })
  })

  test('listSessionCardFees surfaces existing withdrawals and card fees from Lena and Dana examples', () => {
    expect(listSessionCardFees(lenaExampleSession).some((entry) => entry.kind === 'withdrawal')).toBe(true)
    expect(listSessionCardFees(danaExampleSession).some((entry) => entry.kind === 'cost')).toBe(true)
    // Removing via standard domain command removes the same single record
    const removed = apply(lenaExampleSession, { type: 'removeWithdrawal', id: 'w1' })
    expect(removed.ok).toBe(true)
    if (removed.ok) expect(removed.session.withdrawals).toHaveLength(0)
  })
})
