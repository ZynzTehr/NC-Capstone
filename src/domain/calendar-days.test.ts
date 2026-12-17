// Unit suite calendar-days: rows CD1 to CD6 of ticket 42. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaOriginal, danaReturnDay7End, reneeOriginal } from './fixtures'
import { calendarDays, monthTotals } from './calendar-days'
import { formatDebits, formatMoney } from './format-money'
import type { Amount, DatedCost, ForecastInput } from './types'

const cashOf = (cents: number): Amount => ({ kind: 'known', cents })
function plain(o: { cash: Amount; card?: ForecastInput['snapshot']['card']; costs?: DatedCost[] }): ForecastInput {
  return {
    window: { start: '2026-12-01', lengthDays: 14 },
    snapshot: {
      asOf: '2026-12-01',
      cash: o.cash,
      card: o.card ?? { amount: { kind: 'notApplicable' }, access: 'unknown' },
    },
    costs: o.costs ?? [],
    withdrawals: [],
    effectiveInstallments: [],
    confirmedTerms: [],
  }
}
const food = (cents: number): DatedCost => ({
  id: 'c1',
  label: 'Food',
  amount: cashOf(cents),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
})
const phone: DatedCost = {
  ...food(2000),
  id: 'c2',
  label: 'Phone',
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
}
const CARD_LINE = 'does not include: card money, access not confirmed'
const unknownCard = { amount: cashOf(20000), access: 'unknown' } as const
const labelOf = (input: ForecastInput) => (id: string) => input.costs.find((c) => c.id === id)?.label ?? id
const need = <T>(value: T | null): T => {
  if (value === null) throw new Error('calendarDays gave null')
  return value
}
const figures = (input: ForecastInput): string[] =>
  need(calendarDays(input)).map((d) => formatMoney(d.combined, labelOf(input)).figure)

const centsOf = (p: { kind: string; cents?: number }): number => {
  if (p.kind !== 'complete' || p.cents === undefined) throw new Error('not a complete figure')
  return p.cents
}

const sessionX = plain({ cash: cashOf(10000), card: unknownCard })
const sessionY = plain({ cash: cashOf(10000), card: unknownCard, costs: [food(600)] })

describe('calendarDays', () => {
  test('CD1 Dana: the PRD table, Day 1 to Day 14, with the one-off costs on Days 1 and 5', () => {
    const days = need(calendarDays(danaOriginal))
    expect(days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    expect(figures(danaOriginal)).toEqual([
      '$153',
      '$143',
      '$133',
      '$123',
      '$53',
      '$43',
      '$33',
      '$23',
      '$13',
      '$3',
      '−$7 short',
      '−$17 short',
      '−$27 short',
      '−$37 short',
    ])
    expect(days[0]?.date).toBe('2026-12-01')
    expect(days[0]?.oneOff).toEqual(['c3'])
    expect(days[4]?.oneOff).toEqual(['c4'])
    expect(days.filter((d) => d.oneOff.length > 0).map((d) => d.day)).toEqual([1, 5])
  })

  test('CD2 session Y, plan length chosen: the 14 plan days only, although the money runs short on Day 17', () => {
    const days = need(calendarDays(sessionY))
    expect(days).toHaveLength(14)
    expect(days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    const f = figures(sessionY)
    expect(f.slice(10)).toEqual(['$34', '$28', '$22', '$16'])
    expect(formatMoney(need(days[13] ?? null).combined, labelOf(sessionY)).lines).toEqual([CARD_LINE])
  })

  test('CD3 session N: the plan days only, although the 180-day count ran on', () => {
    const input = plain({ cash: cashOf(10000), costs: [phone] })
    const days = need(calendarDays(input))
    expect(days).toHaveLength(14)
    expect(days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    expect(figures(input)).toEqual(['$100', '$100', ...Array<string>(12).fill('$80')])
    expect(days[2]?.oneOff).toEqual(['c2'])
  })

  test('CD4 Renee: Day 11 is exactly $0 and not short', () => {
    const f = figures(reneeOriginal)
    expect(f.slice(8)).toEqual(['$20', '$10', '$0', '−$10 short', '−$20 short', '−$30 short'])
  })

  test('CD5 session X: no cost, 14 entries of $100 with the card line', () => {
    const days = need(calendarDays(sessionX))
    expect(days).toHaveLength(14)
    for (const d of days) {
      expect(formatMoney(d.combined, labelOf(sessionX))).toEqual({ figure: '$100', lines: [CARD_LINE] })
      expect(d.oneOff).toEqual([])
    }
  })

  test('CD6 a returned session: the first entry is the day counted', () => {
    const days = need(calendarDays(danaReturnDay7End))
    expect(days[0]?.day).toBe(7)
    const f = figures(danaReturnDay7End)
    expect(f.slice(0, 8)).toEqual(['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
    expect(days[7]?.day).toBe(14)
    // The agreed installment of $37 on Day 15 makes Day 15 the first short day after the plan. The plan's own days stop
    // on Day 14, so the list stops there; "How long it lasts" names Day 15.
    expect(f).toHaveLength(8)
    expect(f[7]).toBe('$0')
  })

  test('the entry carries the cash and card figures of the same step', () => {
    const days = need(calendarDays(danaOriginal))
    expect(formatMoney(need(days[13] ?? null).cash, labelOf(danaOriginal)).figure).toBe('$24')
    expect(formatMoney(need(days[0] ?? null).card, labelOf(danaOriginal)).figure).toBe('$38')
  })

  test('null when the combined starting figure is unavailable', () => {
    expect(calendarDays(plain({ cash: { kind: 'unknown' } }))).toBeNull()
  })

  test('the debits of a day are the costs that moved the combined figure that day', () => {
    // Dana: the figure falls by the listed costs and nothing else, so no balance is worked out a second way.
    const days = need(calendarDays(danaOriginal))
    const cents = (d: (typeof days)[number]) => {
      const p = d.combined
      if (p.kind === 'unavailable' || p.kind === 'none') throw new Error('no figure')
      return p.cents
    }
    for (let i = 1; i < days.length; i++) {
      const due = (days[i]?.debits ?? []).reduce((sum, d) => sum + (d.amount.kind === 'known' ? d.amount.cents : 0), 0)
      expect(cents(need(days[i - 1] ?? null)) - cents(need(days[i] ?? null))).toBe(due)
    }
    expect(days[4]?.debits.map((d) => d.costId)).toEqual(['c1', 'c2', 'c4'])
    expect(days[10]?.debits.map((d) => d.costId)).toEqual(['c1', 'c2'])
  })

  test('CD7 session Y, not sure: Day 1 to the first short day, Day 17, and no later day', () => {
    const days = need(calendarDays(sessionY, 'firstShort'))
    expect(days).toHaveLength(17)
    expect(days.map((d) => d.day).at(-1)).toBe(17)
    const f = need(calendarDays(sessionY, 'firstShort')).map((d) => formatMoney(d.combined, labelOf(sessionY)).figure)
    expect(f.slice(13)).toEqual(['$16', '$10', '$4', '−$2 short'])
    expect(formatMoney(need(days[16] ?? null).combined, labelOf(sessionY)).lines).toEqual([CARD_LINE])
  })

  test('CD8 Dana, not sure: the run stops on the first short day, Day 11, even inside the plan', () => {
    const days = need(calendarDays(danaOriginal, 'firstShort'))
    expect(days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(formatMoney(need(days[10] ?? null).combined, labelOf(danaOriginal)).figure).toBe('−$7 short')
  })

  test('CD9 session N, not sure, no short day in the 180: all 180 days, Day 1 to Day 180', () => {
    const input = plain({ cash: cashOf(10000), costs: [phone] })
    const days = need(calendarDays(input, 'firstShort'))
    expect(days).toHaveLength(180)
    expect(days.map((d) => d.day)).toEqual(Array.from({ length: 180 }, (_, i) => i + 1))
    expect(days[0]?.date).toBe('2026-12-01')
    expect(days[179]?.date).toBe('2027-05-29')
  })

  test('CD10 not sure, short late: $1,000 and Food $10 a day runs short on Day 101 and the run stops there', () => {
    const input = plain({ cash: cashOf(100000), costs: [food(1000)] })
    const days = need(calendarDays(input, 'firstShort'))
    expect(days).toHaveLength(101)
    expect(formatMoney(need(days[99] ?? null).combined, labelOf(input)).figure).toBe('$0')
    expect(formatMoney(need(days[100] ?? null).combined, labelOf(input)).figure).toBe('−$10 short')
    // Chosen as 14 days, the same session stops on Day 14.
    expect(need(calendarDays(input))).toHaveLength(14)
  })

  test('CD11 not sure, no short day within the 180 days: 180 days, and the chosen 14 stays 14', () => {
    const input = plain({ cash: cashOf(200000), costs: [food(1000)] })
    const days = need(calendarDays(input, 'firstShort'))
    expect(days).toHaveLength(180)
    expect(days.at(-1)?.day).toBe(180)
    expect(formatMoney(need(days[179] ?? null).combined, labelOf(input)).figure).toBe('$200')
    expect(need(calendarDays(input))).toHaveLength(14)
  })

  test('CD12 not sure, money runs short on Day 181: no short day in the 180 counted, so 180 days and none past it', () => {
    const input = plain({ cash: cashOf(180000), costs: [food(1000)] })
    const days = need(calendarDays(input, 'firstShort'))
    expect(days).toHaveLength(180)
    expect(formatMoney(need(days[179] ?? null).combined, labelOf(input)).figure).toBe('$0')
  })

  test('CD13 the months of 180 days: available minus debits is leftover, and each month starts where the last ended', () => {
    const input = plain({ cash: cashOf(180000), costs: [food(1000)] })
    const months = monthTotals(need(calendarDays(input, 'firstShort')), input)
    expect(months.map((m) => m.key)).toEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'])
    expect(months.map((m) => centsOf(m.available))).toEqual([180000, 149000, 118000, 90000, 59000, 29000])
    expect(months.map((m) => centsOf(m.debits))).toEqual([31000, 31000, 28000, 31000, 30000, 29000])
    expect(months.map((m) => centsOf(m.leftover))).toEqual([149000, 118000, 90000, 59000, 29000, 0])
    for (const m of months) expect(centsOf(m.available) - centsOf(m.debits), m.key).toBe(centsOf(m.leftover))
    months
      .slice(1)
      .forEach((m, i) => expect(centsOf(m.available)).toBe(centsOf(months[i]?.leftover ?? { kind: 'none' })))
    expect(months.map((m) => [m.firstDate, m.lastDate])).toEqual([
      ['2026-12-01', '2026-12-31'],
      ['2027-01-01', '2027-01-31'],
      ['2027-02-01', '2027-02-28'],
      ['2027-03-01', '2027-03-31'],
      ['2027-04-01', '2027-04-30'],
      ['2027-05-01', '2027-05-29'],
    ])
  })

  test('CD14 a month with an amount not known keeps the line, and a first month starts on the counted total', () => {
    const rent: DatedCost = {
      ...food(0),
      id: 'c3',
      label: 'Rent',
      amount: { kind: 'unknown' },
      schedule: { kind: 'once', on: { kind: 'known', date: '2027-01-10' } },
    }
    const input = plain({ cash: cashOf(10000), costs: [rent] })
    const months = monthTotals(need(calendarDays(input, 'firstShort')), input)
    expect(months[0]?.available).toEqual({ kind: 'complete', cents: 10000 })
    expect(months[1]?.debits).toEqual({
      kind: 'partial',
      cents: 0,
      missing: [{ reason: 'costAmountMissing', costId: 'c3' }],
    })
    expect(months[1]?.available).toEqual({ kind: 'complete', cents: 10000 })
    expect(months[2]?.debits).toEqual({ kind: 'complete', cents: 0 })
  })

  test('CD15 the lines of a month are in the order of the costs listed, not the order of the days they fall on', () => {
    const rent: DatedCost = {
      ...food(0),
      id: 'c3',
      label: 'Rent',
      amount: { kind: 'unknown' },
      schedule: { kind: 'once', on: { kind: 'known', date: '2027-01-20' } },
    }
    const bill: DatedCost = {
      ...rent,
      id: 'c4',
      label: 'Bill',
      schedule: { kind: 'once', on: { kind: 'known', date: '2027-01-05' } },
    }
    // Rent is listed first and falls later; Bill is listed second and falls first.
    const input = plain({ cash: cashOf(10000), costs: [rent, bill] })
    const january = monthTotals(need(calendarDays(input, 'firstShort')), input)[1]
    expect(january?.debits).toEqual({
      kind: 'partial',
      cents: 0,
      missing: [
        { reason: 'costAmountMissing', costId: 'c3' },
        { reason: 'costAmountMissing', costId: 'c4' },
      ],
    })
    expect(formatDebits(need(january?.debits ?? null), labelOf(input)).lines).toEqual([
      'missing: Rent, amount not known; Bill, amount not known',
    ])
  })
})
