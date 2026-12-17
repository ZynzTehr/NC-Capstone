import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { addDays, isLocalDate } from './dates'
import {
  danaAgreed20,
  danaAgreed37,
  danaAgreed37Delay21,
  danaOriginal,
  danaPostWithdrawalReflected,
  danaPreWithdrawal,
  danaPreWithdrawalCardFood,
  danaReturnDay7End,
  danaReturnDay7EndPaidMarks,
  danaReturnDay7Mid,
  danaWithdrawalOnly,
  reneeConfirmed15,
  reneeConfirmedFromDay15,
  reneeOriginal,
  reneeReturnDay9End,
} from './fixtures'
import { forecast } from './forecast'
import { dateOf, dayLabel, dayOf, planWindow } from './plan-window'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type { Command, DatedCost, ForecastInput, ForecastResult, Missing, Session } from './types'

const day = (result: ForecastResult, n: number) => {
  const found = result.days.find((d) => d.day === n)
  if (!found) throw new Error(`no day ${n}`)
  return found
}
const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}

describe('Dana fixtures', () => {
  it('E1 original', () => {
    const r = forecast(danaOriginal)
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    for (const d of r.days.filter((x) => x.day < 11))
      expect(d.combined.kind === 'complete' && d.combined.cents >= 0).toBe(true)
    expect(r.gapCents).toBe(3700)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
    expect(r.owedLater).toEqual([])
  })

  it('E2 pockets', () => {
    const r = forecast(danaOriginal)
    const missing: Missing[] = [
      { reason: 'costUnassigned', costId: 'c1' },
      { reason: 'costUnassigned', costId: 'c3' },
    ]
    expect(r.days).toHaveLength(14)
    for (const d of r.days) {
      expect(d.cash.kind).toBe('partial')
      expect(d.card.kind).toBe('partial')
      expect(d.cash.kind === 'partial' && d.cash.missing).toEqual(missing)
      expect(d.card.kind === 'partial' && d.card.missing).toEqual(missing)
      expect(d.combined.kind).toBe('complete')
    }
    expect(r.pocketShortfall).toBeNull()
    expect(r.unresolved).toEqual([
      { costId: 'c1', why: 'unassigned' },
      { costId: 'c3', why: 'unassigned' },
    ])
  })

  it('E3 agreed 20', () => {
    const r = forecast(danaAgreed20)
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 5300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -1700 })
    expect(r.firstShortDay).toEqual({ day: 13, date: '2026-12-13', cents: -700 })
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: { kind: 'known', cents: 2000 } }])
  })

  it('E4 agreed 37', () => {
    const r = forecast(danaAgreed37)
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.firstShortDay).toBeNull()
    expect(r.gapCents).toBe(0)
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: { kind: 'known', cents: 3700 } }])
  })

  it('E5 agreed 37 with 21 days', () => {
    const r = forecast(danaAgreed37Delay21)
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.firstShortDay).toEqual({ day: 15, date: '2026-12-15', cents: -4700 })
    expect(day(r, 21).combined).toEqual({ kind: 'complete', cents: -10700 })
    expect(r.owedLater).toEqual([])
    expect(r.window.end).toBe('2026-12-21')
    expect(r.days).toHaveLength(21)
  })

  it('E6 withdrawal only', () => {
    const r = forecast(danaWithdrawalOnly)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 18000 })
    const d1 = day(r, 1)
    expect(d1.cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(d1.card).toEqual({ kind: 'complete', cents: 3800 })
    expect(d1.combined).toEqual({ kind: 'complete', cents: 17800 })
  })

  it('E7 reflected withdrawal', () => {
    const d1 = day(forecast(danaPostWithdrawalReflected), 1)
    expect(d1.cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(d1.card).toEqual({ kind: 'complete', cents: 3800 })
    expect(d1.combined).toEqual({ kind: 'complete', cents: 17800 })
  })

  it('E8 pre-withdrawal', () => {
    const r = forecast(danaPreWithdrawal)
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })

  it('E9 card food', () => {
    const r = forecast(danaPreWithdrawalCardFood)
    expect(day(r, 5).cash).toEqual({ kind: 'complete', cents: -4000 })
    expect(day(r, 5).card).toEqual({ kind: 'complete', cents: 9500 })
    expect(r.pocketShortfall).toEqual({ pocket: 'cash', day: 5, date: '2026-12-05', cents: -4000 })
    expect(r.unresolved).toEqual([])
  })

  it('E10 return day 7 end', () => {
    const r = forecast(danaReturnDay7End)
    expect(r.asOfDay).toBe(7)
    expect(r.days).toHaveLength(8)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.firstShortDay).toBeNull()
    expect(r.window.end).toBe('2026-12-14')
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: { kind: 'known', cents: 3700 } }])
  })

  it('E11 return with paid marks', () => {
    const r = forecast(danaReturnDay7EndPaidMarks)
    expect(r.asOfDay).toBe(7)
    expect(r.days).toHaveLength(8)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.firstShortDay).toBeNull()
    expect(r.window.end).toBe('2026-12-14')
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: { kind: 'known', cents: 3700 } }])
  })

  it('E12 return mid day 7', () => {
    const r = forecast(danaReturnDay7Mid)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 7400 })
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
  })
})

describe('Renee fixtures', () => {
  it('E13 original', () => {
    const r = forecast(reneeOriginal)
    const expected: [number, number][] = [
      [9, 2000],
      [11, 0],
      [12, -1000],
      [13, -2000],
      [14, -3000],
    ]
    for (const [n, cents] of expected) expect(day(r, n).combined).toEqual({ kind: 'complete', cents })
    expect(r.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
    for (const d of r.days) {
      expect(d.card).toEqual({ kind: 'none' })
      expect(d.cash).toEqual(d.combined)
      expect(d.cash.kind).toBe('complete')
    }
  })

  it('E14 confirmed 15 on Day 9', () => {
    const r = forecast(reneeConfirmed15)
    expect(day(r, 9).combined).toEqual({ kind: 'complete', cents: 4500 })
    expect(day(r, 13).combined).toEqual({ kind: 'complete', cents: 500 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -500 })
    expect(r.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
  })

  it('E15 confirmed from Day 15', () => {
    const r = forecast(reneeConfirmedFromDay15)
    expect(day(r, 9).combined).toEqual({ kind: 'complete', cents: 2000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3000 })
    expect(r.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
    expect(day(r, 11).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(day(r, 13).combined).toEqual({ kind: 'complete', cents: -2000 })
  })

  it('E16 return day 9 end', () => {
    const r = forecast(reneeReturnDay9End)
    expect(r.days).toHaveLength(6)
    expect(day(r, 9).combined).toEqual({ kind: 'complete', cents: 4500 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -500 })
  })
})

const assertClockChange = () => {
  const a = planWindow({ start: '2026-10-28', lengthDays: 14 })
  expect(a.days[4]).toEqual({ day: 5, date: '2026-11-01' })
  expect(a.days[13]).toEqual({ day: 14, date: '2026-11-10' })
  const b = planWindow({ start: '2026-03-01', lengthDays: 21 })
  expect(b.days[7]).toEqual({ day: 8, date: '2026-03-08' })
  expect(b.days[20]).toEqual({ day: 21, date: '2026-03-21' })
}

describe('plan window and dates', () => {
  it('E17 across a month end', () => {
    const w = planWindow({ start: '2026-11-24', lengthDays: 14 })
    expect(w.days[6]).toEqual({ day: 7, date: '2026-11-30' })
    expect(w.days[7]).toEqual({ day: 8, date: '2026-12-01' })
    expect(w.end).toBe('2026-12-07')
  })

  it('E18 across a year end', () => {
    const w = planWindow({ start: '2026-12-25', lengthDays: 14 })
    expect(w.days[7]).toEqual({ day: 8, date: '2027-01-01' })
    expect(w.end).toBe('2027-01-07')
  })

  it('E19 across clock changes', assertClockChange)

  describe('E19 in America/Los_Angeles', () => {
    let previous: string | undefined
    beforeAll(() => {
      previous = process.env.TZ
      process.env.TZ = 'America/Los_Angeles'
    })
    afterAll(() => {
      if (previous === undefined) delete process.env.TZ
      else process.env.TZ = previous
    })
    it('the zone took effect', () => {
      expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(480)
    })
    it('gives the same dates', assertClockChange)
  })

  it('E20 dayOf, dateOf and helpers', () => {
    const plan = { start: '2026-12-01', lengthDays: 14 } as const
    expect(dayOf(plan, '2026-12-14')).toBe(14)
    expect(dayOf(plan, '2026-12-15')).toBeNull()
    expect(dayOf(plan, '2026-11-30')).toBeNull()
    expect(dateOf(plan, 5)).toBe('2026-12-05')
    expect(isLocalDate('2026-02-30')).toBe(false)
    expect(addDays('2028-02-25', 4)).toBe('2028-02-29')
  })

  it('E21 dayLabel', () => {
    const plan = { start: '2026-12-01', lengthDays: 14 } as const
    expect(dayLabel(plan, '2026-12-05')).toBe('Day 5, Sat Dec 5')
    expect(dayLabel(plan, '2026-12-01')).toBe('Day 1, Tue Dec 1')
    expect(dayLabel(plan, '2026-12-15')).toBe('Tue Dec 15, 2026')
  })
})

describe('forecast purity', () => {
  it('E22 twice on a deep-frozen input', () => {
    const frozen = deepFreeze(structuredClone(danaOriginal))
    const first = forecast(frozen)
    const second = forecast(frozen)
    expect(second).toEqual(first)
  })
})

const dana = (reverse: boolean, incomeFirst: boolean): { session: Session; input: ForecastInput } => {
  const costs = [...danaOriginal.costs]
  if (reverse) costs.reverse()
  const commands: Command[] = []
  if (incomeFirst) {
    commands.push({
      type: 'setIncome',
      income: {
        amount: { kind: 'unknown' },
        expectedOn: { kind: 'known', date: '2026-12-15' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'no',
      },
    })
  }
  commands.push({ type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
  commands.push({
    type: 'setSnapshot',
    snapshot: {
      time: null,
      cash: { kind: 'known', cents: 14000 },
      card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
    },
  })
  for (const c of costs) {
    commands.push({
      type: 'addCost',
      cost: {
        label: c.label,
        amount: c.amount,
        schedule: c.schedule,
        permitted: c.permitted,
        assigned: c.assigned,
        kind: c.kind,
        issuer: c.issuer,
      },
    })
  }
  const session = run(emptySession, ...commands)
  const input = toForecastInput(session)
  if (!input) throw new Error('no input')
  return { session, input }
}
const labelsOf = (costs: DatedCost[]) => (id: string) => costs.find((c) => c.id === id)?.label ?? id
const byLabel = (list: Missing[], labelOf: (id: string) => string) =>
  [...list]
    .map((m) => ('costId' in m ? { ...m, costId: labelOf(m.costId) } : m))
    .toSorted((a, b) => ('costId' in a ? a.costId : '').localeCompare('costId' in b ? b.costId : ''))
const normalize = (r: ForecastResult, costs: DatedCost[]) => {
  const labelOf = labelsOf(costs)
  const ledger = (p: ForecastResult['usableTotal']) =>
    p.kind === 'partial' ? { ...p, missing: byLabel(p.missing, labelOf) } : p
  return r.days.map((d) => ({ ...d, cash: ledger(d.cash), card: ledger(d.card), combined: ledger(d.combined) }))
}

describe('order independence', () => {
  it('E64 same figures in any order', () => {
    const a = dana(false, false)
    const b = dana(true, true)
    const ra = forecast(a.input)
    const rb = forecast(b.input)
    expect(rb.usableTotal).toEqual(ra.usableTotal)
    expect(rb.endBalance).toEqual(ra.endBalance)
    expect(rb.gapCents).toEqual(ra.gapCents)
    expect(rb.firstShortDay).toEqual(ra.firstShortDay)
    expect(rb.pocketShortfall).toEqual(ra.pocketShortfall)
    expect(normalize(rb, b.input.costs)).toEqual(normalize(ra, a.input.costs))
    for (const r of [ra, rb]) {
      for (const d of r.days) expect(d.combined.kind).toBe('complete')
      expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
      expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
      expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
      expect(r.gapCents).toBe(3700)
      expect(r.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
    }
  })
})

const forecastByLabel = (session: Session): string => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no input')
  const labels = new Map(session.costs.map((c) => [c.id, c.label]))
  return JSON.stringify(forecast(input), (key, value) =>
    key === 'costId' && typeof value === 'string' ? (labels.get(value) ?? value) : value,
  )
}

describe('withdrawal order', () => {
  const costs: Command[] = [
    {
      type: 'addCost',
      cost: {
        label: 'Food',
        amount: { kind: 'known', cents: 600 },
        schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
        permitted: 'either',
        assigned: 'unassigned',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Bus',
        amount: { kind: 'known', cents: 400 },
        schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Contact',
        amount: { kind: 'known', cents: 1500 },
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-01' } },
        permitted: 'either',
        assigned: 'unassigned',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Family contribution',
        amount: { kind: 'known', cents: 6000 },
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'voluntaryHousehold',
        issuer: 'notApplicable',
      },
    },
  ]
  const withdrawal: Command = {
    type: 'addWithdrawal',
    withdrawal: { on: '2026-12-01', cashReceived: 10000, fee: { kind: 'known', cents: 200 }, reflected: false },
  }
  const start: Command[] = [
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 4000 },
        card: { amount: { kind: 'known', cents: 14000 }, access: 'available' },
      },
    },
  ]
  it('W18 the order of commands does not change the forecast', () => {
    const costsFirst = run(emptySession, ...start, ...costs, withdrawal)
    const withdrawalFirst = run(emptySession, ...start, withdrawal, ...costs)
    expect(forecastByLabel(costsFirst)).toBe(forecastByLabel(withdrawalFirst))
    const input = toForecastInput(costsFirst)
    if (input === null) throw new Error('no input')
    const r = forecast(input)
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })
})
