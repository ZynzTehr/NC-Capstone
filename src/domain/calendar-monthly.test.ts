// Rows MC1 to MC3 of ticket 45: a monthly occurrence in the day and in the cell of the calendar.
import { describe, expect, it } from 'vite-plus/test'
import { calendarDays } from './calendar-days'
import { calendarGrid } from './calendar-grid'
import { known, monthly, rentInput, sessionOf } from './monthly-test-support'
import { toForecastInput } from './to-forecast-input'
import type { ForecastInput, Session } from './types'

const inputOf = (session: Session): ForecastInput => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return input
}
const R = sessionOf(100000, [rentInput()], { unsure: true })
const cellOf = (input: ForecastInput, date: string) => {
  const grid = calendarGrid(input, null, () => 'Rent', 'firstShort')
  const cell = grid?.weeks.flat().find((c) => c.date === date)
  if (cell === undefined) throw new Error(`no cell for ${date}`)
  return cell
}

describe('calendarDays with a monthly cost', () => {
  it('MC1 R: 32 entries, rent on Day 1 and Day 32 and not between', () => {
    const days = calendarDays(inputOf(R), 'firstShort')
    expect(days).toHaveLength(32)
    const day1 = days?.[0]
    expect(day1?.monthly).toEqual(['c1'])
    expect(day1?.debits).toEqual([{ costId: 'c1', amount: known(60000) }])
    expect(day1?.combined).toEqual({ kind: 'complete', cents: 40000 })
    expect(days?.[1]?.monthly).toEqual([])
    const day32 = days?.[31]
    expect(day32?.date).toBe('2027-01-01')
    expect(day32?.monthly).toEqual(['c1'])
    expect(day32?.combined).toEqual({ kind: 'complete', cents: -20000 })
    for (const day of days ?? []) expect(day.oneOff).toEqual([])
  })

  it('a paid occurrence and an occurrence before the count day are not listed', () => {
    const paid = sessionOf(100000, [rentInput()])
    const marked = {
      ...paid,
      costs: paid.costs.map((c) => ({ ...c, paid: ['2026-12-01'] })),
    }
    const days = calendarDays(inputOf(marked), 'plan')
    expect(days?.[0]?.monthly).toEqual([])
    expect(days?.[0]?.debits).toEqual([])
  })
})

describe('calendarGrid with a monthly cost', () => {
  it('MC2 the cells of 2026-12-01 and 2027-01-01 list the rent under monthly', () => {
    const input = inputOf(R)
    const first = cellOf(input, '2026-12-01')
    expect(first.monthly).toEqual(['Rent −$600'])
    expect(first.oneOff).toEqual([])
    expect(first.name.endsWith(', money left $400, monthly cost: Rent −$600')).toBe(true)
    const jan = cellOf(input, '2027-01-01')
    expect(jan.monthly).toEqual(['Rent −$600'])
    expect(jan.name).toContain('first short day')
    expect(jan.name.endsWith(', monthly cost: Rent −$600')).toBe(true)
  })

  it('MC3 a one-time cost of the same label is listed as before', () => {
    const once = sessionOf(
      100000,
      [rentInput({ schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-01' } } })],
      { unsure: true },
    )
    const cell = cellOf(inputOf(once), '2026-12-01')
    expect(cell.oneOff).toEqual(['Rent −$600'])
    expect(cell.monthly).toEqual([])
    expect(cell.name.endsWith(', one-off cost: Rent −$600')).toBe(true)
  })

  it('a monthly cost with a last due date is listed on its last due date and not after it', () => {
    const input = inputOf(
      sessionOf(100000, [rentInput({ schedule: monthly(1, '2026-12-01', '2027-01-01') })], { unsure: true }),
    )
    expect(cellOf(input, '2027-01-01').monthly).toEqual(['Rent −$600'])
  })
})
