// src/ui/landing/landing-acts.test.ts
// Unit suite landing-acts: rows LA1 to LA8 (ticket 59).
import { describe, expect, test } from 'vite-plus/test'
import { actAt, actProgress, windowFraction } from './landing-acts'

describe('progress and the window', () => {
  test('LA1 to LA4 progress is clamped to 0 and 1', () => {
    expect(actProgress(0, 6100, 1000)).toBe(0)
    expect(actProgress(2550, 6100, 1000)).toBe(0.5)
    expect(actProgress(9000, 6100, 1000)).toBe(1)
    expect(actProgress(-40, 6100, 1000)).toBe(0)
  })
  test('LA1b a track no taller than the viewport has no progress', () => {
    expect(actProgress(10, 1000, 1000)).toBe(0)
  })
  test('LA5 the act and the place inside it', () => {
    expect(actAt(0)).toEqual({ index: 0, local: 0 })
    expect(actAt(0.5)).toEqual({ index: 1, local: 0.5 })
    expect(actAt(1)).toEqual({ index: 2, local: 1 })
  })
  test('LA6 the window rests at 0.62 wide and 0.9 narrow until act 3 is 60 percent in', () => {
    for (const local of [0, 0.2, 0.4, 0.6]) {
      const p = (2 + local) / 3
      expect(windowFraction(p, false)).toBe(0.62)
      expect(windowFraction(p, true)).toBe(0.9)
    }
    expect(windowFraction(0, false)).toBe(0.62)
    expect(windowFraction(0.5, true)).toBe(0.9)
  })
  test('LA7 at the end the window is the whole width, exactly', () => {
    expect(windowFraction(1, false)).toBe(1)
    expect(windowFraction(1, true)).toBe(1)
  })
  test('LA8 the window never shrinks as progress grows', () => {
    for (const narrow of [false, true]) {
      let last = 0
      for (let step = 0; step <= 100; step += 1) {
        const value = windowFraction(step / 100, narrow)
        expect(value).toBeGreaterThanOrEqual(last)
        last = value
      }
    }
  })
})
