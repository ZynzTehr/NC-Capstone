// src/ui/screens/money/spending-plan-model.test.ts
// Verifies the SPEC.md comparison case numbers ($75/$66/$11 short/$109 with pay/$77 short/$43 with pay,
// $10+$2=$12 purchase trial -> $54 today / $23 short Dec 18, and +3 day late pay) directly through src/packages/domain.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, gusExampleSession, paydayExampleSession, type Session } from './index'
import { balancePhrase, buildSpendingPlan, dayReceipt, tryPayDelay, tryPurchase } from './spending-plan'

describe('SPEC.md comparison case through src/packages/domain', () => {
  test('matches every Dec 13-24 balance without pay and with pay', () => {
    const plan = buildSpendingPlan(paydayExampleSession)
    expect(plan).not.toBeNull()
    if (plan === null) return

    expect(plan.usableTotal).toEqual({ kind: 'complete', cents: 7500 })
    expect(plan.todayAfter).toEqual({ kind: 'complete', cents: 6600 })
    expect(plan.hasCountedPay).toBe(true)

    // Dec 18 without pay: $18 start - $9 daily - $20 credit card = -$11 short; with pay: $109 left
    expect(plan.shortfall?.date).toBe('2026-12-18')
    expect(plan.shortfall?.startCents).toBe(1800)
    expect(plan.shortfall?.needCents).toBe(2900)
    expect(plan.shortfall?.gapCents).toBe(1100)
    expect(plan.shortfall?.withPayBalance).toEqual({ kind: 'complete', cents: 10900 })

    // Dec 24 end balances
    expect(plan.withoutPay.endBalance).toEqual({ kind: 'complete', cents: -7700 })
    expect(plan.withPay.endBalance).toEqual({ kind: 'complete', cents: 4300 })

    // Dec 16 expected pay is NOT counted yet in With pay (still $27)
    const dec16 = dayReceipt(plan, paydayExampleSession, '2026-12-16', true)
    expect(dec16?.payCountedCents).toBeNull()
    expect(dec16?.endBalance).toEqual({ kind: 'complete', cents: 2700 })
    expect(dec16?.payEvents[0]?.stage).toBe('Pay expected')

    // Dec 18 With pay counts $120 and exposes contextual pay & pocket rows
    const dec18 = dayReceipt(plan, paydayExampleSession, '2026-12-18', true)
    expect(dec18?.longHeading).toBe('Friday, Dec 18')
    expect(dec18?.dayNumber).toBe(6)
    expect(dec18?.payCountedCents).toBe(12000)
    expect(dec18?.endBalance).toEqual({ kind: 'complete', cents: 10900 })
    expect(dec18?.payEvents[0]).toMatchObject({
      sourceLabel: 'Job',
      stage: 'Pay available',
      methodLabel: 'Direct deposit',
      confirmedText: 'You marked this as confirmed',
    })
    expect(dec18?.pocketBalances.map((p) => p.label)).toEqual(['Cash', 'Bank'])

    // Plan totals and calendar tags
    expect(plan.totalCostsCents).toBe(15200)
    expect(plan.totalCountedPayCents).toBe(12000)
    expect(plan.costTagByDate.get('2026-12-14')).toBe('Bus pass')
    expect(plan.costTagByDate.get('2026-12-18')).toBe('Card bill')
    expect(plan.costTagByDate.get('2026-12-21')).toBe('Bus pass')
  })

  test('$12 extra purchase trial ($10 + $2 fee) yields $54 today and $23 short Dec 18 without mutating session', () => {
    const beforeCosts = paydayExampleSession.costs.length
    const trial = tryPurchase(paydayExampleSession, 1200)
    expect(trial.ok).toBe(true)
    if (!trial.ok) return

    expect(trial.beforeToday).toEqual({ kind: 'complete', cents: 6600 })
    expect(trial.afterToday).toEqual({ kind: 'complete', cents: 5400 })
    expect(trial.focusDate).toBe('2026-12-18')
    expect(trial.beforeFocus).toEqual({ kind: 'complete', cents: -1100 })
    expect(trial.afterFocus).toEqual({ kind: 'complete', cents: -2300 })
    expect(trial.withPayFocus).toEqual({ kind: 'complete', cents: 9700 })
    expect(balancePhrase(trial.afterToday, () => '')).toBe('$54 left')
    expect(balancePhrase(trial.afterFocus, () => '')).toBe('$23 short')
    expect(paydayExampleSession.costs).toHaveLength(beforeCosts)
  })

  test('3-day late pay trial shifts Dec 18 usable pay to Dec 21 and exposes the Dec 18 $11 shortfall', () => {
    const delay = tryPayDelay(paydayExampleSession, 3)
    expect(delay.ok).toBe(true)
    if (!delay.ok) return

    expect(delay.originalDate).toBe('2026-12-18')
    expect(delay.delayedDate).toBe('2026-12-21')
    expect(delay.focusDate).toBe('2026-12-18')
    expect(delay.onTimeBalance).toEqual({ kind: 'complete', cents: 10900 })
    expect(delay.lateBalance).toEqual({ kind: 'complete', cents: -1100 })
    expect(delay.delayedDateBalance).toEqual({ kind: 'complete', cents: 7000 })
    expect(delay.afterPlanEnd).toBe(false)
  })

  test('unknown starting money still populates todayCosts, upcomingBills, totalCostsCents, and dayReceipt costs', () => {
    const unknownCashSession: Session = {
      ...emptySession,
      plan: { start: '2026-12-13', lengthDays: 7 },
      snapshot: {
        asOf: '2026-12-13',
        time: null,
        cash: { kind: 'unknown' },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
      costs: [
        {
          id: 'c1',
          label: 'Food',
          amount: { kind: 'known', cents: 800 },
          schedule: { kind: 'daily', first: '2026-12-13', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
          paid: [],
        },
        {
          id: 'c2',
          label: 'Phone',
          amount: { kind: 'known', cents: 2500 },
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-15' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'otherBill',
          issuer: 'notApplicable',
          paid: [],
        },
      ],
    }
    const plan = buildSpendingPlan(unknownCashSession)
    expect(plan).not.toBeNull()
    if (plan === null) return
    expect(plan.usableTotal.kind).toBe('unavailable')
    expect(plan.todayCosts).toEqual([{ costId: 'c1', label: 'Food', cents: 800, kind: 'everyday' }])
    expect(plan.upcomingBills).toEqual([{ costId: 'c2', label: 'Phone', date: '2026-12-15', cents: 2500 }])
    expect(plan.totalCostsCents).toBe(800 * 7 + 2500)
    expect(plan.costTagByDate.get('2026-12-15')).toBe('Phone')
    const dec15 = dayReceipt(plan, unknownCashSession, '2026-12-15', false)
    expect(dec15?.costs.map((c) => c.label)).toEqual(['Food', 'Phone'])
  })

  test('planLengthUnsure after returning on a later day uses cal.at(-1).day instead of truncating to cal.length', () => {
    const returning: Session = {
      ...paydayExampleSession,
      plan: { start: '2026-12-01', lengthDays: 14 },
      planLengthUnsure: true,
      snapshot: {
        asOf: '2026-12-10',
        time: null,
        cash: { kind: 'known', cents: 15000 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
      costs: [
        {
          id: 'c1',
          label: 'Food',
          amount: { kind: 'known', cents: 1000 },
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
          paid: [
            '2026-12-01',
            '2026-12-02',
            '2026-12-03',
            '2026-12-04',
            '2026-12-05',
            '2026-12-06',
            '2026-12-07',
            '2026-12-08',
            '2026-12-09',
          ],
        },
      ],
      income: null,
    }
    const plan = buildSpendingPlan(returning)
    expect(plan).not.toBeNull()
    if (plan === null) return
    // $150 on Dec 10 covers Dec 10..24 (15 days), running short on Day 25 (Dec 25).
    expect(plan.input.window.lengthDays).toBe(25)
    expect(plan.planEndDate).toBe('2026-12-25')
    expect(plan.withoutPay.firstShortDay?.date).toBe('2026-12-25')
  })

  test('tryPayDelay shifts the earliest future in-plan pay occurrence when earlier repeating pay is on or before asOf', () => {
    const returningWithRepeat: Session = {
      ...paydayExampleSession,
      plan: { start: '2026-12-01', lengthDays: 24 },
      snapshot: {
        ...paydayExampleSession.snapshot!,
        asOf: '2026-12-13',
      },
      income: {
        amount: { kind: 'known', cents: 12000 },
        expectedOn: { kind: 'known', date: '2026-12-04' },
        usableOn: { kind: 'known', date: '2026-12-04' },
        method: 'directDeposit',
        confirmed: 'yes',
        source: 'job',
        repeats: 'everyTwoWeeks',
      },
    }
    // Pay occurrences are Dec 4 (before asOf!) and Dec 18 (inside plan, after asOf).
    const delay = tryPayDelay(returningWithRepeat, 3)
    expect(delay.ok).toBe(true)
    if (!delay.ok) return
    expect(delay.originalDate).toBe('2026-12-18')
    expect(delay.delayedDate).toBe('2026-12-21')
    expect(delay.onTimeBalance).not.toEqual(delay.lateBalance)
  })

  test('balancePhrase omits inverted Up to / At least prefixes when starting money is excluded, and keeps them for cost-only omissions', () => {
    expect(
      balancePhrase({ kind: 'partial', cents: 4000, missing: [{ reason: 'cardAccessUnconfirmed' }] }, () => ''),
    ).toBe('$40 left')
    expect(
      balancePhrase({ kind: 'partial', cents: -800, missing: [{ reason: 'cardAccessUnconfirmed' }] }, () => ''),
    ).toBe('$8 short')
    expect(
      balancePhrase(
        { kind: 'partial', cents: 6000, missing: [{ reason: 'costAmountMissing', costId: 'c1' }] },
        () => '',
      ),
    ).toBe('Up to $60 left')
    expect(
      balancePhrase(
        { kind: 'partial', cents: -1000, missing: [{ reason: 'costAmountMissing', costId: 'c1' }] },
        () => '',
      ),
    ).toBe('At least $10 short')
    const gus = buildSpendingPlan(gusExampleSession)
    expect(gus).not.toBeNull()
    if (gus !== null) {
      expect(balancePhrase(gus.usableTotal, gus.labelOf)).toBe('$60 left')
      expect(balancePhrase(gus.withoutPay.endBalance, gus.labelOf)).toBe('$10 short')
    }
  })
})
