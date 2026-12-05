import { describe, expect, it } from 'vite-plus/test'
import { danaOriginal } from './fixtures'
import { forecast } from './forecast'
import { formatMoney } from './format-money'
import { debitHow } from './calendar-grid'
import { howLong } from './how-long'
import { describeHowLong } from './words'
import type {
  Amount,
  BankFunds,
  DatedCost,
  ForecastInput,
  ForecastResult,
  Missing,
  PermittedMethod,
  Projected,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const unknownAmount: Amount = { kind: 'unknown' }
const START = '2026-12-01'
const NO_CARD = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const

/** Cash $40, no card, a 14 day plan from Tue 2026-12-01, counted on Day 1. */
const base = (bank?: BankFunds, cash: Amount = known(4000), costs: DatedCost[] = []): ForecastInput => ({
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: START, cash, card: NO_CARD, ...(bank === undefined ? {} : { bank }) },
  costs,
  withdrawals: [],
  effectiveInstallments: [],
  confirmedTerms: [],
})
const food = (permitted: PermittedMethod, assigned: DatedCost['assigned']): DatedCost => ({
  id: 'c1',
  label: 'Food',
  amount: known(1000),
  schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
  permitted,
  assigned,
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
})
const acct = (cents: number, counted: boolean) => ({ amount: known(cents), counted })
const complete = (cents: number): Projected => ({ kind: 'complete', cents })
const partial = (cents: number, ...missing: Missing[]): Projected => ({ kind: 'partial', cents, missing })
const unavailable = (...missing: Missing[]): Projected => ({ kind: 'unavailable', missing })
const at = (r: ForecastResult, n: number) => {
  const found = r.days.find((d) => d.day === n)
  if (found === undefined) throw new Error(`no day ${n}`)
  return found
}
const firstCost = (input: ForecastInput): DatedCost => {
  const found = input.costs[0]
  if (found === undefined) throw new Error('no cost')
  return found
}
const labelOf = (id: string) => (id === 'c1' ? 'Food' : id)
const checkingMissing: Missing = { reason: 'bankAmountMissing', account: 'checking' }

describe('the bank pocket (ticket 46)', () => {
  it('KF1 counted checking is in the usable total, uncounted savings is in no figure, Food on cash only', () => {
    const r = forecast(
      base({ checking: acct(20000, true), savings: acct(50000, false) }, known(4000), [food('cash', 'cash')]),
    )
    expect(r.usableTotal).toEqual(complete(24000))
    expect(at(r, 1).cash).toEqual(complete(3000))
    expect(at(r, 4).cash).toEqual(complete(0))
    expect(at(r, 5).cash).toEqual(complete(-1000))
    expect(at(r, 14).cash).toEqual(complete(-10000))
    for (const d of r.days) expect(d.bank).toEqual(complete(20000))
    expect(at(r, 1).combined).toEqual(complete(23000))
    expect(at(r, 4).combined).toEqual(complete(20000))
    expect(at(r, 14).combined).toEqual(complete(10000))
    expect(r.endBalance).toEqual(complete(10000))
    expect(r.gapCents).toBe(0)
    expect(r.firstShortDay).toBeNull()
    expect(r.pocketShortfall).toEqual({ pocket: 'cash', day: 5, date: '2026-12-05', cents: -1000 })
    expect(JSON.stringify(r)).not.toContain('50000')
  })

  it('KF2 Food set to Bank only is paid from the bank pocket and never touches cash', () => {
    const r = forecast(
      base({ checking: acct(20000, true), savings: acct(50000, false) }, known(4000), [food('bank', 'bank')]),
    )
    for (const d of r.days) expect(d.cash).toEqual(complete(4000))
    expect(at(r, 1).bank).toEqual(complete(19000))
    expect(at(r, 14).bank).toEqual(complete(6000))
    expect(r.usableTotal).toEqual(complete(24000))
    expect(at(r, 1).combined).toEqual(complete(23000))
    expect(at(r, 14).combined).toEqual(complete(10000))
    expect(r.endBalance).toEqual(complete(10000))
    expect(r.pocketShortfall).toBeNull()
    expect(r.unresolved).toEqual([])
  })

  it('KF3 Food set to Bank only with no bank money counted stays unresolved and never reduces cash', () => {
    const r = forecast(
      base({ checking: acct(20000, false), savings: acct(50000, false) }, known(4000), [food('bank', 'bank')]),
    )
    expect(r.usableTotal).toEqual(complete(4000))
    for (const d of r.days) {
      expect('bank' in d).toBe(false)
      expect(d.cash).toEqual(complete(4000))
      expect(d.combined.kind).toBe('partial')
      if (d.combined.kind === 'partial')
        expect(d.combined.missing).toEqual([{ reason: 'methodUnresolved', costId: 'c1' }])
    }
    expect(at(r, 1).combined).toMatchObject({ cents: 3000 })
    expect(at(r, 5).combined).toMatchObject({ cents: -1000 })
    expect(at(r, 14).combined).toMatchObject({ cents: -10000 })
    expect(r.firstShortDay).toEqual({ day: 5, date: '2026-12-05', cents: -1000 })
    expect(r.gapCents).toBe(10000)
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'bankNotCounted' }])
    expect(formatMoney(at(r, 1).combined, labelOf).lines).toEqual(['payment method unresolved: Food'])
  })

  it('KF3 no account at all is the same as no counted account', () => {
    const r = forecast(base(undefined, known(4000), [food('bank', 'bank')]))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'bankNotCounted' }])
    for (const d of r.days) expect('bank' in d).toBe(false)
  })

  it('KF4 a counted account with I do not know leaves its money out and the total partial', () => {
    const r = forecast(
      base({ checking: { amount: unknownAmount, counted: true }, savings: acct(50000, true) }, known(4000), [
        food('cash', 'cash'),
      ]),
    )
    expect(r.usableTotal).toEqual(partial(54000, checkingMissing))
    expect(formatMoney(r.usableTotal, labelOf).lines).toEqual(['does not include: the checking amount'])
    expect(r.endBalance).toEqual(partial(40000, checkingMissing))
    for (const d of r.days) expect(d.bank).toEqual(partial(50000, checkingMissing))
  })

  it('KF5 the only counted account unknown leaves the bank pocket with no figure', () => {
    const r = forecast(base({ checking: { amount: unknownAmount, counted: true } }, known(4000)))
    expect(r.usableTotal).toEqual(partial(4000, checkingMissing))
    for (const d of r.days) expect(d.bank).toEqual(unavailable(checkingMissing))
  })

  it('KF6 unknown cash still makes the total unavailable, with the cash reason only', () => {
    const r = forecast(base({ checking: acct(20000, true) }, unknownAmount))
    expect(r.usableTotal).toEqual(unavailable({ reason: 'cashAmountMissing' }))
  })

  it('KF7 the bank pocket can be the first to run short', () => {
    const r = forecast(base({ checking: acct(2000, true) }, known(4000), [food('bank', 'bank')]))
    expect(at(r, 1).bank).toEqual(complete(1000))
    expect(at(r, 2).bank).toEqual(complete(0))
    expect(at(r, 3).bank).toEqual(complete(-1000))
    expect(r.pocketShortfall).toEqual({ pocket: 'bank', day: 3, date: '2026-12-03', cents: -1000 })
    expect(at(r, 1).combined).toEqual(complete(5000))
    expect(at(r, 6).combined).toEqual(complete(0))
    expect(at(r, 7).combined).toEqual(complete(-1000))
    expect(r.firstShortDay).toEqual({ day: 7, date: '2026-12-07', cents: -1000 })
    expect(r.endBalance).toEqual(complete(-8000))
    expect(r.gapCents).toBe(8000)
  })

  it('KF7 on a tie cash is named before card before bank', () => {
    const cost = (id: string, permitted: PermittedMethod, assigned: DatedCost['assigned']): DatedCost => ({
      ...food(permitted, assigned),
      id,
      amount: known(5000),
      schedule: { kind: 'once', on: { kind: 'known', date: START } },
    })
    const input: ForecastInput = {
      ...base({ checking: acct(1000, true) }, known(1000), [cost('c1', 'cash', 'cash'), cost('c2', 'bank', 'bank')]),
    }
    expect(forecast(input).pocketShortfall).toEqual({ pocket: 'cash', day: 1, date: START, cents: -4000 })
    const bankOnly = { ...input, costs: [cost('c2', 'bank', 'bank')] }
    expect(forecast(bankOnly).pocketShortfall).toEqual({ pocket: 'bank', day: 1, date: START, cents: -4000 })
  })

  it('KF8 the Dana fixture has no bank key on the input, a day or the result', () => {
    expect('bank' in danaOriginal.snapshot).toBe(false)
    const r = forecast(danaOriginal)
    for (const d of r.days) expect('bank' in d).toBe(false)
  })

  it('KF9 Cash or card is not paid from bank, and Needs a bank or another way stays unresolved', () => {
    const bank = { checking: acct(20000, true) }
    const either = forecast(base(bank, known(4000), [food('either', 'unassigned')]))
    expect(either.unresolved).toEqual([{ costId: 'c1', why: 'unassigned' }])
    for (const d of either.days) {
      expect(d.cash.kind).toBe('partial')
      expect(d.bank).toEqual(complete(20000))
    }
    expect(at(either, 14).cash).toMatchObject({ cents: 4000 })
    const other = forecast(base(bank, known(4000), [food('otherOrBank', 'unassigned')]))
    expect(other.unresolved).toEqual([{ costId: 'c1', why: 'needsBankOrOther' }])
    for (const d of other.days) {
      expect(d.bank).toEqual(complete(20000))
      expect(d.cash).toEqual(complete(4000))
    }
  })

  it('a Bank only cost whose bank pocket has no figure is taken from the combined figure only', () => {
    const r = forecast(
      base({ checking: { amount: unknownAmount, counted: true } }, known(4000), [food('bank', 'bank')]),
    )
    expect(r.unresolved).toEqual([])
    for (const d of r.days) expect(d.bank).toEqual(unavailable(checkingMissing))
    expect(at(r, 1).combined).toEqual(partial(3000, checkingMissing))
    expect(at(r, 14).combined).toEqual(partial(-10000, checkingMissing))
  })

  it('a counted account of zero dollars is a known zero', () => {
    const r = forecast(base({ savings: acct(0, true) }, known(4000)))
    expect(r.usableTotal).toEqual(complete(4000))
    expect(at(r, 1).bank).toEqual(complete(0))
  })

  it('KF10 the 180 day run names the bank pocket ahead of the combined figure', () => {
    const how = howLong(
      base({ checking: acct(20000, true), savings: acct(50000, false) }, known(4000), [food('bank', 'bank')]),
    )
    expect(how?.pocketFirst).toEqual({ pocket: 'bank', day: 21, date: '2026-12-21', projected: complete(-1000) })
    expect(how?.pocketAfterPlan).toEqual(how?.pocketFirst)
    expect(how?.outcome).toMatchObject({ kind: 'short', firstShort: { day: 25, date: '2026-12-25', cents: -1000 } })
  })
})

describe('the words of the bank pocket on a day panel and in how long it lasts', () => {
  it('KM3 a Bank only cost with no counted bank money reads as unresolved, and with one reads bank', () => {
    const none = base({ checking: acct(20000, false) }, known(4000), [food('bank', 'bank')])
    expect(debitHow(none, firstCost(none))).toEqual({
      how: 'set to bank, and no bank money is counted',
      link: false,
    })
    const some = base({ checking: acct(20000, true) }, known(4000), [food('bank', 'bank')])
    expect(debitHow(some, firstCost(some))).toEqual({ how: 'bank', link: false })
    const cash = base({ checking: acct(20000, true) }, known(4000), [food('cash', 'cash')])
    expect(debitHow(cash, firstCost(cash))).toEqual({ how: 'cash', link: false })
  })

  it('KF10 how long my money lasts names the bank pocket', () => {
    const input = base({ checking: acct(20000, true) }, known(4000), [food('bank', 'bank')])
    const text = describeHowLong(howLong(input), input.window, () => 'Food', 1)
    expect(text.pocketAfterPlan).toEqual({
      label: 'Bank runs short first after the plan',
      date: 'Mon Dec 21, 2026',
      money: { figure: '−$10 short', lines: [] },
    })
  })
})
