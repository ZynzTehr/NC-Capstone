// Unit suite today: the device's local date, never the UTC date.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vite-plus/test'
import { todayLocal } from './today'

describe('todayLocal in America/Los_Angeles', () => {
  let previous: string | undefined
  beforeAll(() => {
    previous = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 25, 23, 30))
  })
  afterAll(() => {
    vi.useRealTimers()
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  })
  test('the zone took effect', () => {
    expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(480)
  })
  test('23:30 local on 2026-12-25 is 2026-12-25, though it is already the 26th in UTC', () => {
    expect(new Date().toISOString().startsWith('2026-12-26')).toBe(true)
    expect(todayLocal()).toBe('2026-12-25')
  })
})
