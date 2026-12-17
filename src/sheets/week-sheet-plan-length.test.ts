// Rows EP2 to EP5 and EM4 of ticket 47: the week sheet for a plan of any length.
import { describe, expect, test } from 'vite-plus/test'
import { apply, emptySession, type Command, type Session } from '../domain'
import { weekSheet, weekSheetFigures, type WeekSheetOptions } from './week-sheet'
import type { SheetModel } from './types'

const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const OPTIONS: WeekSheetOptions = { sections: ['balances', 'costs', 'firstGap', 'returnBlock'], applicationFacts: [] }

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
/** A plan of `lengthDays` from `start`, cash counted on Day 1, Food $10 every day through plan end. */
const planOf = (start: string, lengthDays: number, cashCents: number): Session =>
  run(
    emptySession,
    { type: 'setPlan', start, lengthDays },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: cashCents },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Food',
        amount: { kind: 'known', cents: 1000 },
        schedule: { kind: 'daily', first: start, last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
  )
const build = (session: Session): SheetModel => {
  const model = weekSheet(session, OPTIONS, FOOTER)
  if (model === null) throw new Error('no sheet')
  return model
}
const planLine = (model: SheetModel): string => {
  const block = model.sections.find((s) => s.id === 'plan')?.blocks[0]
  if (block === undefined || block.kind !== 'paragraph') throw new Error('no plan line')
  return block.text
}
const weeks = (model: SheetModel): number => {
  const block = model.sections.find((s) => s.id === 'costs')?.blocks.find((b) => b.kind === 'calendar')
  if (block === undefined || block.kind !== 'calendar') throw new Error('no calendar')
  return block.weeks.length
}
const line2 = (model: SheetModel): string => {
  const block = model.sections.find((s) => s.id === 'returnBlock')?.blocks.find((b) => b.kind === 'numbered')
  if (block === undefined || block.kind !== 'numbered') throw new Error('no return lines')
  const cell = block.lines.find((l) => l.number === 2)?.values[0]?.cell
  return cell?.kind === 'text' ? cell.text : ''
}

describe('the plan line and line 2 (rows EP2 to EP5)', () => {
  test('EP2 a 10 day plan', () => {
    const model = build(planOf('2026-12-01', 10, 10000))
    expect(planLine(model)).toBe('Plan: Day 1, Tue Dec 1, 2026 to Day 10, Thu Dec 10, 2026 (10 days)')
    expect(line2(model)).toBe('10 days')
  })
  test('EP3 a 30 day plan', () => {
    const model = build(planOf('2026-12-20', 30, 30000))
    expect(planLine(model)).toBe('Plan: Day 1, Sun Dec 20, 2026 to Day 30, Mon Jan 18, 2027 (30 days)')
    expect(line2(model)).toBe('30 days')
  })
  test('EP4 a 180 day plan', () => {
    const model = build(planOf('2026-12-01', 180, 180000))
    expect(planLine(model)).toBe('Plan: Day 1, Tue Dec 1, 2026 to Day 180, Sat May 29, 2027 (180 days)')
    expect(line2(model)).toBe('180 days')
  })
  test('EP5 a 1 day plan', () => {
    const model = build(planOf('2026-12-01', 1, 1000))
    expect(planLine(model)).toBe('Plan: Day 1, Tue Dec 1, 2026 to Day 1, Tue Dec 1, 2026 (1 day)')
    expect(line2(model)).toBe('1 day')
  })
})

describe('the calendar and the check line (row EM4)', () => {
  test('the week rows and the end of plan for 10, 30 and 180 days', () => {
    expect(weeks(build(planOf('2026-12-01', 10, 10000)))).toBe(2)
    expect(weeks(build(planOf('2026-12-20', 30, 30000)))).toBe(5)
    expect(weeks(build(planOf('2026-12-01', 180, 180000)))).toBe(26)
    expect(weekSheetFigures(planOf('2026-12-01', 10, 10000))?.endLabel).toBe('End of plan, Day 10, Thu Dec 10')
    expect(weekSheetFigures(planOf('2026-12-20', 30, 30000))?.endLabel).toBe('End of plan, Day 30, Mon Jan 18')
    expect(weekSheetFigures(planOf('2026-12-01', 180, 180000))?.endLabel).toBe('End of plan, Day 180, Sat May 29')
  })
})
