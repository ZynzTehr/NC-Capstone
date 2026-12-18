// src/domain/weekly-and-receipt.test.ts
// TDD suite for third-build Step 5: native weekly expense schedule, pay receipt reconciliation,
// exact undo, return/resume-code round-trip, and every SPEC.md comparison numeric case.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  applyPayReceipt,
  decodeResume,
  encodeResume,
  forecast,
  fromReturnValues,
  incomesOf,
  paydayExampleSession,
  toForecastInput,
  toReturnValues,
  weeklyDates,
  weeklyNext,
  weeklyOn,
} from './index'

describe('weekly expense schedule', () => {
  test('expands exact weekly dates, stops at optional last, and computes next owed later', () => {
    expect(weeklyDates({ kind: 'weekly', first: '2026-12-14' }, '2026-12-24')).toEqual(['2026-12-14', '2026-12-21'])
    expect(weeklyDates({ kind: 'weekly', first: '2026-12-14', last: '2026-12-20' }, '2026-12-31')).toEqual([
      '2026-12-14',
    ])
    expect(weeklyOn({ kind: 'weekly', first: '2026-12-14' }, '2026-12-21')).toBe(true)
    expect(weeklyOn({ kind: 'weekly', first: '2026-12-14' }, '2026-12-22')).toBe(false)
    expect(weeklyNext({ kind: 'weekly', first: '2026-12-14' }, '2026-12-24')).toBe('2026-12-28')
    expect(weeklyNext({ kind: 'weekly', first: '2026-12-14', last: '2026-12-21' }, '2026-12-24')).toBeNull()
  })

  test('paydayExampleSession uses native weekly Bus pass and hits every SPEC.md comparison figure', () => {
    const bus = paydayExampleSession.costs.find((c) => c.label === 'Bus pass')
    expect(bus?.schedule).toEqual({ kind: 'weekly', first: '2026-12-14' })

    const input = toForecastInput(paydayExampleSession)
    if (input === null) throw new Error('expected forecast input')
    const withoutPay = forecast({ ...input, pay: undefined })
    const withPay = forecast(input)

    // Start: $75 usable, $66 after Dec 13 $9 daily
    expect(withoutPay.usableTotal).toEqual({ kind: 'complete', cents: 7500 })
    expect(withoutPay.days[0]?.combined).toEqual({ kind: 'complete', cents: 6600 })
    // Dec 16: pay expected, NOT yet usable ($120 not counted)
    expect(withPay.days.find((d) => d.date === '2026-12-16')?.combined).toEqual({ kind: 'complete', cents: 2700 })
    // Dec 18: -$11 without pay, +$109 with pay
    expect(withoutPay.days.find((d) => d.date === '2026-12-18')?.combined).toEqual({ kind: 'complete', cents: -1100 })
    expect(withPay.days.find((d) => d.date === '2026-12-18')?.combined).toEqual({ kind: 'complete', cents: 10900 })
    // Dec 24: -$77 without pay, +$43 with pay (includes Dec 14 and Dec 21 weekly bus passes)
    expect(withoutPay.days.find((d) => d.date === '2026-12-24')?.combined).toEqual({ kind: 'complete', cents: -7700 })
    expect(withPay.days.find((d) => d.date === '2026-12-24')?.combined).toEqual({ kind: 'complete', cents: 4300 })
    // Owed later includes Dec 28 weekly Bus pass
    expect(withoutPay.owedLater.some((o) => o.on === '2026-12-28')).toBe(true)
  })

  test('weekly cost round-trips cleanly through return values and resume code without replaying paid dates', () => {
    const marked = apply(paydayExampleSession, { type: 'markPaid', costId: 'c2', on: '2026-12-14' })
    expect(marked.ok).toBe(true)
    if (!marked.ok) return
    const values = toReturnValues(marked.session)
    if (values === null) throw new Error('expected return values')
    const encoded = encodeResume(values, 'payday')
    expect(encoded.ok).toBe(true)
    if (!encoded.ok) return
    const decoded = decodeResume(encoded.words)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.fictional).toBe('payday')
    const rebuilt = fromReturnValues(decoded.values)
    expect(rebuilt.ok).toBe(true)
    if (!rebuilt.ok) return
    // Dec 14 bus pass was paid, so only Dec 21 bus pass remains in rebuilt forecast (+$12 better than -$77 = -$65)
    const input = toForecastInput(rebuilt.session)
    if (input === null) throw new Error('expected input')
    const after = forecast({ ...input, pay: undefined })
    expect(after.days.find((d) => d.date === '2026-12-24')?.combined).toEqual({ kind: 'complete', cents: -6500 })
  })
})

describe('pay receipt reconciliation and exact undo', () => {
  test('SPEC.md: receive $40 not yet in checking -> $115 on hand, $80 remaining expected pay', () => {
    const done = apply(paydayExampleSession, {
      type: 'recordPayReceipt',
      incomeIndex: 0,
      receivedCents: 4000,
      pocket: 'checking',
      alreadyIncluded: false,
      keepRemaining: true,
      remainingUsableOn: '2026-12-18',
    })
    expect(done.ok).toBe(true)
    if (!done.ok) return
    const input = toForecastInput(done.session)
    if (input === null) throw new Error('expected input')
    const withoutPay = forecast({ ...input, pay: undefined })
    const withPay = forecast(input)
    // $40 cash + ($35 + $40) checking = $115 usable on hand
    expect(withoutPay.usableTotal).toEqual({ kind: 'complete', cents: 11500 })
    // Remaining expected pay is $80 usable Dec 18
    expect(incomesOf(done.session)[0]?.amount).toEqual({ kind: 'known', cents: 8000 })
    // With pay total at Dec 24 stays $43 ($40 now + $80 later = same $120 total!)
    expect(withPay.days.find((d) => d.date === '2026-12-24')?.combined).toEqual({ kind: 'complete', cents: 4300 })
  })

  test('SPEC.md: receive $40 already included in checking -> $75 unchanged, $80 remaining', () => {
    const done = applyPayReceipt(paydayExampleSession, {
      incomeIndex: 0,
      receivedCents: 4000,
      pocket: 'checking',
      alreadyIncluded: true,
      keepRemaining: true,
      remainingUsableOn: '2026-12-18',
    })
    expect(done.ok).toBe(true)
    if (!done.ok) return
    const input = toForecastInput(done.session)
    if (input === null) throw new Error('expected input')
    expect(forecast({ ...input, pay: undefined }).usableTotal).toEqual({ kind: 'complete', cents: 7500 })
    expect(done.remainingCents).toBe(8000)
    expect(incomesOf(done.session)[0]?.amount).toEqual({ kind: 'known', cents: 8000 })
  })

  test('full receipt removes one-time income, while repeating income advances one period without losing future pay', () => {
    const onceFull = applyPayReceipt(paydayExampleSession, {
      incomeIndex: 0,
      receivedCents: 12000,
      pocket: 'checking',
      alreadyIncluded: false,
      keepRemaining: true,
    })
    expect(onceFull.ok).toBe(true)
    if (onceFull.ok) expect(incomesOf(onceFull.session)).toEqual([])

    const repeatingSession = {
      ...paydayExampleSession,
      income: { ...paydayExampleSession.income!, repeats: 'weekly' as const },
    }
    const repeatFull = applyPayReceipt(repeatingSession, {
      incomeIndex: 0,
      receivedCents: 12000,
      pocket: 'checking',
      alreadyIncluded: false,
      keepRemaining: false,
    })
    expect(repeatFull.ok).toBe(true)
    if (!repeatFull.ok) return
    expect(incomesOf(repeatFull.session)[0]?.expectedOn).toEqual({ kind: 'known', date: '2026-12-23' })
    expect(incomesOf(repeatFull.session)[0]?.usableOn).toEqual({ kind: 'known', date: '2026-12-25' })
  })

  test('rejects adding received money into a pocket with an unknown or notEntered balance (Invariant #1)', () => {
    const unknownCash = {
      ...paydayExampleSession,
      snapshot: { ...paydayExampleSession.snapshot!, cash: { kind: 'unknown' as const } },
    }
    const cashFail = applyPayReceipt(unknownCash, {
      incomeIndex: 0,
      receivedCents: 4000,
      pocket: 'cash',
      alreadyIncluded: false,
      keepRemaining: true,
    })
    expect(cashFail.ok).toBe(false)
    if (!cashFail.ok) expect(cashFail.rejection).toEqual({ kind: 'amountInvalid', field: 'cash' })

    const unknownChecking = {
      ...paydayExampleSession,
      snapshot: {
        ...paydayExampleSession.snapshot!,
        bank: { checking: { amount: { kind: 'unknown' as const }, counted: true } },
      },
    }
    const bankFail = applyPayReceipt(unknownChecking, {
      incomeIndex: 0,
      receivedCents: 4000,
      pocket: 'checking',
      alreadyIncluded: false,
      keepRemaining: true,
    })
    expect(bankFail.ok).toBe(false)
    if (!bankFail.ok) expect(bankFail.rejection).toEqual({ kind: 'amountInvalid', field: 'bank' })

    // Already included leaves unknown balances untouched and still succeeds.
    const includedOk = applyPayReceipt(unknownCash, {
      incomeIndex: 0,
      receivedCents: 4000,
      pocket: 'cash',
      alreadyIncluded: true,
      keepRemaining: true,
    })
    expect(includedOk.ok).toBe(true)
    if (includedOk.ok) expect(includedOk.session.snapshot?.cash).toEqual({ kind: 'unknown' })
  })

  test('partial receipt on repeating income keeps future occurrences at full original amount and tracks remainder once', () => {
    const repeatingSession = {
      ...paydayExampleSession,
      income: { ...paydayExampleSession.income!, repeats: 'weekly' as const },
    }
    const partial = applyPayReceipt(repeatingSession, {
      incomeIndex: 0,
      receivedCents: 4000,
      pocket: 'checking',
      alreadyIncluded: false,
      keepRemaining: true,
      remainingUsableOn: '2026-12-19',
    })
    expect(partial.ok).toBe(true)
    if (!partial.ok) return
    const nextIncomes = incomesOf(partial.session)
    expect(nextIncomes).toHaveLength(2)
    // One-time remainder for this occurrence: $80 usable Dec 19, no repeats.
    expect(nextIncomes[0]?.amount).toEqual({ kind: 'known', cents: 8000 })
    expect(nextIncomes[0]?.usableOn).toEqual({ kind: 'known', date: '2026-12-19' })
    expect(nextIncomes[0]?.repeats).toBeUndefined()
    // Advanced repeating series keeps its original $120 amount on Dec 23 / Dec 25.
    expect(nextIncomes[1]?.amount).toEqual({ kind: 'known', cents: 12000 })
    expect(nextIncomes[1]?.repeats).toBe('weekly')
    expect(nextIncomes[1]?.expectedOn).toEqual({ kind: 'known', date: '2026-12-23' })
    expect(nextIncomes[1]?.usableOn).toEqual({ kind: 'known', date: '2026-12-25' })
  })
})
