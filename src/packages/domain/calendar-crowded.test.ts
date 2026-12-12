// Rows CD1 and CD2 of ticket 63, at the domain: what a calendar cell knows about its cost lines, so the screen can write one
// count line (`3 costs −$60`) in place of the names when they do not fit. An amount that is not known is never added as zero.
import { describe, expect, it } from 'vite-plus/test'
import { calendarGrid } from './calendar-grid'
import { johnExampleSession, tomasExampleSession } from './fixtures'
import { toForecastInput } from './to-forecast-input'
import type { Session } from './types'

function cellOn(session: Session, date: string) {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  const grid = calendarGrid(input, null, (id) => id, 'plan')
  const cell = grid?.weeks.flat().find((c) => c.date === date)
  if (cell === undefined) throw new Error(`no cell for ${date}`)
  return cell
}
const withUnknown = (session: Session, costId: string): Session => ({
  ...session,
  costs: session.costs.map((c) => (c.id === costId ? { ...c, amount: { kind: 'unknown' as const } } : c)),
})

describe('the cost lines of a calendar cell, counted', () => {
  it('CD1 Tomas Dec 5: three one-off costs, all known, are 3 costs and −$60', () => {
    const cell = cellOn(tomasExampleSession, '2026-12-05')
    expect(cell.oneOff).toHaveLength(3)
    expect(cell.listedCount).toBe(3)
    expect(cell.listedTotal).toBe('−$60')
  })

  it('CD3 Tomas Dec 9: two one-off costs are 2 costs and −$52', () => {
    const cell = cellOn(tomasExampleSession, '2026-12-09')
    expect(cell.listedCount).toBe(2)
    expect(cell.listedTotal).toBe('−$52')
  })

  it('CD2 one of the three amounts not known: the count stays and there is no total, never a total that adds it as zero', () => {
    const cell = cellOn(withUnknown(tomasExampleSession, 'c3'), '2026-12-05')
    expect(cell.listedCount).toBe(3)
    expect(cell.listedTotal).toBeNull()
  })

  it('a day with one cost line has a count of 1, and a day with none has 0 and no total', () => {
    expect(cellOn(johnExampleSession, '2026-12-05').listedCount).toBe(1)
    expect(cellOn(johnExampleSession, '2026-12-05').listedTotal).toBe('−$60')
    const quiet = cellOn(tomasExampleSession, '2026-12-02')
    expect(quiet.listedCount).toBe(0)
    expect(quiet.listedTotal).toBeNull()
  })
})
