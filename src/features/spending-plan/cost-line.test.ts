// Unit suite cost-line: rows E19 of ticket 56, the short line and the badge of a closed cost row. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { prdDanaSession as danaExampleSession } from '../../domain/fixtures'
import {
  costNeedsPocket,
  costOneLine,
  costSummary,
  newCostDraft,
  newCostOnDay,
  NO_POCKET_BADGE,
  toEntryDraft,
} from './entry-form'

const plan = { start: '2026-12-01', lengthDays: 14 }
const [food, bus, contact, family] = toEntryDraft(danaExampleSession, '2026-12-01').costs

describe('costOneLine', () => {
  test('CL1 Dana: amount, how often and what can pay it, with one day named and the pocket where chosen', () => {
    expect(food && costOneLine(food, plan)).toBe('$6 every day · Cash or card')
    expect(bus && costOneLine(bus, plan)).toBe('$4 every day · Cash only')
    expect(contact && costOneLine(contact, plan)).toBe('$15 on Day 1, Tue Dec 1 · Cash or card')
    expect(family && costOneLine(family, plan)).toBe('$60 on Day 5, Sat Dec 5 · Cash only')
  })

  test('CL2 a pocket that is chosen takes the place of what can pay it', () => {
    expect(food && costOneLine({ ...food, assigned: 'card' }, plan)).toBe('$6 every day · Card')
    expect(food && costOneLine({ ...food, assigned: 'cash' }, plan)).toBe('$6 every day · Cash')
  })

  test('CL3 a monthly cost names its day of the month, and a cost with no date says so', () => {
    const rent = {
      ...newCostDraft('new1'),
      label: 'Rent',
      amount: { text: '600', choice: 'typed' as const },
      when: 'monthly' as const,
      due: '2026-12-01',
      permitted: 'cash' as const,
    }
    expect(costOneLine(rent, plan)).toBe('$600 every month on the 1st · Cash only')
    const open = { ...rent, when: 'noDate' as const }
    expect(costOneLine(open, plan)).toBe('$600 with no date · Cash only')
  })

  test('CL4 a cost that is not finished reads not finished, like its long line', () => {
    const empty = newCostDraft('new1')
    expect(costOneLine(empty, plan)).toBe('not finished')
    expect(costSummary(empty, plan)).toBe('not finished')
    expect(food && costOneLine(food, null)).toBe('not finished')
  })

  test('CL5 the badge is for a built cost with no pocket chosen, and reads Paid from: not decided', () => {
    expect(NO_POCKET_BADGE).toBe('Paid from: not decided')
    expect(food && costNeedsPocket(food, plan)).toBe(true)
    expect(contact && costNeedsPocket(contact, plan)).toBe(true)
    expect(bus && costNeedsPocket(bus, plan)).toBe(false)
    expect(food && costNeedsPocket({ ...food, assigned: 'cash' }, plan)).toBe(false)
    expect(costNeedsPocket(newCostDraft('new1'), plan)).toBe(false)
  })

  test('CL5b a cost that cannot be paid by cash or card has no Paid from choice, so it has no badge', () => {
    expect(food && costNeedsPocket({ ...food, permitted: 'otherOrBank' }, plan)).toBe(false)
    expect(food && costNeedsPocket({ ...food, permitted: 'unknown' }, plan)).toBe(false)
  })

  test('CL8 an amount that is not known is set apart by the dot, and is never read as nothing', () => {
    const unknown = { text: '', choice: 'unknown' as const }
    expect(food && costOneLine({ ...food, amount: unknown }, plan)).toBe("I don't know · every day · Cash or card")
    expect(contact && costOneLine({ ...contact, amount: unknown }, plan)).toBe(
      "I don't know · on Day 1, Tue Dec 1 · Cash or card",
    )
  })
})

describe('newCostOnDay', () => {
  const draft = toEntryDraft(danaExampleSession, '2026-12-01')
  test('CL6 a day of the plan is picked, One day is chosen and nothing else is', () => {
    expect(newCostOnDay(draft, 'newc5', '2026-12-11')).toEqual({
      ...newCostDraft('newc5'),
      when: 'once',
      on: { kind: 'day', date: '2026-12-11' },
    })
  })
  test('CL7 a day after the plan is typed as a date, and no day or a bad date leaves the day empty', () => {
    expect(newCostOnDay(draft, 'newc5', '2026-12-20').on).toEqual({ kind: 'other', date: '2026-12-20' })
    expect(newCostOnDay(draft, 'newc5', null)).toEqual(newCostDraft('newc5'))
    expect(newCostOnDay(draft, 'newc5', '2026-02-31')).toEqual(newCostDraft('newc5'))
  })
})
