// src/design/primitives/custom-select.test.ts
import { describe, expect, test } from 'vite-plus/test'
import { matchTypeahead } from './custom-select'
import {
  clampLocalDate,
  daysInMonth,
  formatFullDateLabel,
  formatReadableDate,
  shiftMonth,
  swipeMonthDirection,
  weekdayOf,
} from './custom-calendar-picker'

describe('custom select helpers', () => {
  const options = [
    { value: 'directDeposit', label: 'Direct deposit' },
    { value: 'cash', label: 'Cash' },
    { value: 'check', label: 'Paper check' },
    { value: 'payroll', label: 'Payroll card' },
    { value: 'unknown', label: 'I’m not sure yet' },
  ]

  test('typeahead matches case-insensitively and returns -1 when missing', () => {
    expect(matchTypeahead(options, 'pa')).toBe(2)
    expect(matchTypeahead(options, 'pay')).toBe(3)
    expect(matchTypeahead(options, 'c')).toBe(1)
    expect(matchTypeahead(options, 'z')).toBe(-1)
    expect(matchTypeahead(options, '   ')).toBe(-1)
  })
})

describe('custom calendar picker helpers', () => {
  test('formats local calendar dates and computes weekdays accurately', () => {
    expect(formatReadableDate('2026-12-18')).toBe('Dec 18, 2026')
    expect(formatFullDateLabel('2026-12-18')).toBe('Friday, December 18, 2026')
    expect(weekdayOf('2026-12-13')).toBe(0)
    expect(daysInMonth(2026, 2)).toBe(28)
    expect(daysInMonth(2028, 2)).toBe(29)
  })

  test('clamps dates and shifts months across year boundaries', () => {
    expect(clampLocalDate('2026-12-10', '2026-12-16', '2027-02-28')).toBe('2026-12-16')
    expect(clampLocalDate('2027-03-05', '2026-12-16', '2027-02-28')).toBe('2027-02-28')
    expect(shiftMonth('2026-12-31', 1, '2026-12-16', '2027-02-28')).toBe('2027-01-31')
    expect(shiftMonth('2027-01-31', 1, '2026-12-16', '2027-02-28')).toBe('2027-02-28')
  })

  test('swipe threshold requires >= 48px horizontal and > 1.5x vertical movement', () => {
    expect(swipeMonthDirection(-60, 10)).toBe(1)
    expect(swipeMonthDirection(60, -10)).toBe(-1)
    expect(swipeMonthDirection(-40, 0)).toBe(0)
    expect(swipeMonthDirection(-60, 50)).toBe(0)
  })
})
