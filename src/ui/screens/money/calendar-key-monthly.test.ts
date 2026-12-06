// The key of the calendar when a drawn day lists a monthly cost: the one-off entry reads "Cost due that day".
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { foodInput, rentInput, sessionOf } from '../../../packages/domain/monthly-test-support'
import { keyEntries } from './calendar-key'
import { calendarHasMonthly, moneyPicture } from './money-picture'

const calendarOf = (cost: ReturnType<typeof rentInput>) => moneyPicture(sessionOf(100000, [cost]))?.calendar ?? null
const words = (flags: Parameters<typeof keyEntries>[0]) => keyEntries(flags).map((entry) => entry.word)

const drawn = { short: true, firstShort: true, pay: false, oneOff: true, backOnTrack: false }

describe('the key of the calendar and a monthly cost', () => {
  test('with a monthly line the entry reads Cost due that day, and keeps its mark', () => {
    expect(words({ ...drawn, monthly: true })).toEqual(['Short', 'First short day', 'Cost due that day'])
    expect(keyEntries({ ...drawn, monthly: true }).at(-1)?.mark).toBe('oneOff')
    expect(findBannedPhrases('Cost due that day')).toEqual([])
  })

  test('with only one-off costs it reads One-off cost, as before', () => {
    expect(words({ ...drawn, monthly: false })).toEqual(['Short', 'First short day', 'One-off cost'])
    expect(words({ ...drawn, pay: true })).toEqual([
      'Short',
      'First short day',
      'Pay expected, not counted',
      'One-off cost',
    ])
  })

  test('a mark that is not drawn has no line, and a calendar with no mark has no key', () => {
    expect(words({ ...drawn, short: false, firstShort: false, oneOff: false })).toEqual([])
    expect(words({ ...drawn, oneOff: false })).toEqual(['Short', 'First short day'])
  })

  test('the picture says whether a drawn day lists a monthly cost', () => {
    expect(calendarHasMonthly(calendarOf(rentInput()))).toBe(true)
    expect(calendarHasMonthly(calendarOf(foodInput()))).toBe(false)
    expect(
      calendarHasMonthly(
        calendarOf(rentInput({ schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } } })),
      ),
    ).toBe(false)
    expect(calendarHasMonthly(null)).toBe(false)
  })
})
