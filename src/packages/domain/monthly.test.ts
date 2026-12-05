// Rows MD1 to MD11 of ticket 45. Each expected value is the literal the ticket gives.
import { describe, expect, it } from 'vite-plus/test'
import { daysBetween } from './dates'
import { monthlyClamped, monthlyDates, monthlyFirstFits, monthlyNext, monthlyOn, ordinal } from './monthly'
import type { Monthly } from './types'

const monthly = (dayOfMonth: number, first: string, last?: string): Monthly =>
  last === undefined ? { kind: 'monthly', dayOfMonth, first } : { kind: 'monthly', dayOfMonth, first, last }

describe('monthlyDates and monthlyNext', () => {
  it('MD1: the first of each month, with the day numbers of a plan from 2026-12-01', () => {
    const dates = monthlyDates(monthly(1, '2026-12-01'), '2027-05-29')
    expect(dates).toEqual(['2026-12-01', '2027-01-01', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-01'])
    expect(dates.map((d) => daysBetween('2026-12-01', d) + 1)).toEqual([1, 32, 63, 91, 122, 152])
  })

  it('MD2: a 31st falls on the last day of a shorter month and is the 31st again after it', () => {
    const schedule = monthly(31, '2026-12-31')
    expect(monthlyDates(schedule, '2027-05-29')).toEqual([
      '2026-12-31',
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ])
    expect(monthlyNext(schedule, '2027-04-30')).toBe('2027-05-31')
  })

  it('MD3: a 31st in a leap year falls on Feb 29', () => {
    expect(monthlyDates(monthly(31, '2028-01-31'), '2028-06-30')).toEqual([
      '2028-01-31',
      '2028-02-29',
      '2028-03-31',
      '2028-04-30',
      '2028-05-31',
      '2028-06-30',
    ])
  })

  it('MD4: a 30th', () => {
    expect(monthlyDates(monthly(30, '2027-01-30'), '2027-04-30')).toEqual([
      '2027-01-30',
      '2027-02-28',
      '2027-03-30',
      '2027-04-30',
    ])
  })

  it('MD5: a 29th in a common year and in a leap year', () => {
    expect(monthlyDates(monthly(29, '2027-01-29'), '2027-03-31')).toEqual(['2027-01-29', '2027-02-28', '2027-03-29'])
    expect(monthlyDates(monthly(29, '2028-01-29'), '2028-03-31')).toEqual(['2028-01-29', '2028-02-29', '2028-03-29'])
  })

  it('MD6: a last due date ends the list and monthlyNext is null after it', () => {
    const schedule = monthly(1, '2026-12-01', '2027-02-01')
    expect(monthlyDates(schedule, '2027-05-29')).toEqual(['2026-12-01', '2027-01-01', '2027-02-01'])
    expect(monthlyNext(schedule, '2027-02-01')).toBeNull()
  })

  it('MD7: through a day before the first due date is the empty list', () => {
    const schedule = monthly(1, '2027-01-01')
    expect(monthlyDates(schedule, '2026-12-31')).toEqual([])
    expect(monthlyNext(schedule, '2026-12-31')).toBe('2027-01-01')
  })

  it('MD8: a 15th', () => {
    expect(monthlyDates(monthly(15, '2026-12-15'), '2027-02-15')).toEqual(['2026-12-15', '2027-01-15', '2027-02-15'])
  })

  it('MD9: monthlyClamped is true only when the day is not the day of the month', () => {
    expect(monthlyClamped('2027-02-28', 31)).toBe(true)
    expect(monthlyClamped('2027-01-31', 31)).toBe(false)
    expect(monthlyClamped('2027-02-28', 28)).toBe(false)
  })

  it('MD10: ordinal', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 30, 31].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '30th',
      '31st',
    ])
  })

  it('MD11: a 31st through the 30th is the empty list and monthlyNext is the 31st', () => {
    const schedule = monthly(31, '2026-12-31')
    expect(monthlyDates(schedule, '2026-12-30')).toEqual([])
    expect(monthlyNext(schedule, '2026-12-30')).toBe('2026-12-31')
  })

  it('monthlyOn is true exactly on the dates monthlyDates lists', () => {
    const schedule = monthly(31, '2026-12-31', '2027-04-30')
    const listed = new Set(monthlyDates(schedule, '2027-06-30'))
    for (let day = 0; day < 220; day++) {
      const date = new Date(Date.UTC(2026, 11, 1 + day)).toISOString().slice(0, 10)
      expect(monthlyOn(schedule, date), date).toBe(listed.has(date))
    }
  })

  it('a clamped first due date lists itself, then the 31st again', () => {
    const schedule = monthly(31, '2027-02-28')
    expect(monthlyDates(schedule, '2027-05-29')).toEqual(['2027-02-28', '2027-03-31', '2027-04-30'])
    expect(monthlyNext(schedule, '2027-02-27')).toBe('2027-02-28')
    expect(monthlyNext(schedule, '2027-02-28')).toBe('2027-03-31')
    expect(monthlyOn(schedule, '2027-02-28')).toBe(true)
  })

  it('monthlyFirstFits: the day of the date, or a larger day that the shorter month clamps to', () => {
    expect(monthlyFirstFits(31, '2027-01-31')).toBe(true)
    expect(monthlyFirstFits(31, '2027-02-28')).toBe(true)
    expect(monthlyFirstFits(29, '2028-02-29')).toBe(true)
    expect(monthlyFirstFits(30, '2027-01-30')).toBe(true)
    expect(monthlyFirstFits(31, '2027-01-30')).toBe(false)
    expect(monthlyFirstFits(28, '2027-02-27')).toBe(false)
    expect(monthlyFirstFits(0, '2027-01-01')).toBe(false)
    expect(monthlyFirstFits(32, '2027-01-01')).toBe(false)
    expect(monthlyFirstFits(1.5, '2027-01-01')).toBe(false)
  })
})
