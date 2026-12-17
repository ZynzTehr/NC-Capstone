// Unit suite small-calendar: rows E25 of ticket 56. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { newCostDraft, setDraftPlan, setDraftUnsure, toEntryDraft, type EntryDraft } from './entry-form'
import { SMALL_KEY, SMALL_KEY_UNSURE, smallCalendar } from './small-calendar'
import { danaExampleSession, emptySession } from './test-support'

const dana = toEntryDraft(danaExampleSession, '2026-12-01')

describe('smallCalendar', () => {
  test('SC1 Dana: December 2026, Sunday weeks from Nov 29 to Dec 19, Day 1 filled and the bar on Dec 14', () => {
    const picture = smallCalendar(dana)
    expect(picture?.caption).toBe('December 2026')
    expect(picture?.weeks.map((week) => week.map((cell) => cell.text).join(' '))).toEqual([
      '29 30 1 2 3 4 5',
      '6 7 8 9 10 11 12',
      '13 14 15 16 17 18 19',
    ])
    const cells = picture?.weeks.flat() ?? []
    expect(cells.filter((cell) => cell.day1).map((cell) => cell.date)).toEqual(['2026-12-01'])
    expect(cells.filter((cell) => cell.planEnd).map((cell) => cell.date)).toEqual(['2026-12-14'])
    expect(cells.filter((cell) => cell.inPlan)).toHaveLength(14)
    expect(picture?.key).toBe(SMALL_KEY)
    expect(SMALL_KEY).toBe('Filled: Day 1. Dot: a one-off cost. Bar: plan ends.')
  })

  test('SC2 a dot on each day that holds a one-off cost, and none for a daily cost', () => {
    const dots = (smallCalendar(dana)?.weeks.flat() ?? []).filter((cell) => cell.oneOff).map((cell) => cell.date)
    expect(dots).toEqual(['2026-12-01', '2026-12-05'])
  })

  test('SC3 a plan that runs into the next month names both months and draws the weeks between', () => {
    const long = setDraftPlan(dana, '2026-12-20', 14)
    const picture = smallCalendar(long)
    expect(picture?.caption).toBe('December 2026 to January 2027')
    expect(picture?.weeks).toHaveLength(2)
    expect(picture?.weeks.flat().find((cell) => cell.planEnd)?.date).toBe('2027-01-02')
  })

  test('SC4 under I am not sure there is no bar and the key leaves it out', () => {
    const unsure = setDraftUnsure(dana, true)
    const picture = smallCalendar(unsure)
    expect((picture?.weeks.flat() ?? []).some((cell) => cell.planEnd)).toBe(false)
    expect(picture?.key).toBe(SMALL_KEY_UNSURE)
    expect(SMALL_KEY_UNSURE).toBe('Filled: Day 1. Dot: a one-off cost.')
  })

  test('SC5 no calendar while Day 1 is not a date, and a typed one-off day that is not a date is no dot', () => {
    const blank = toEntryDraft(emptySession, '2026-12-01')
    expect(smallCalendar({ ...blank, start: '' })).toBeNull()
    const typed: EntryDraft = {
      ...blank,
      costs: [{ ...newCostDraft('new1'), on: { kind: 'other', date: '2026-02-31' } }],
    }
    expect((smallCalendar(typed)?.weeks.flat() ?? []).some((cell) => cell.oneOff)).toBe(false)
  })
})
