// src/ui/screens/money/cell-height.test.ts
// Unit suite cell-height: decision 3 of ticket 63 (a day's money figure is always fully inside its box). The arithmetic that
// says how much taller than the base card a wide day is. The browser rows CD4 and EX4 measure the boxes themselves.
import { describe, expect, test } from 'vite-plus/test'
import { BASE_PX, MAX_STEPS, STEP_PX, growSteps, neededPx, type CellFields } from './cell-height'

const FIGURE = { figure: '$90', lines: [] }

const day = (over: Partial<CellFields> = {}): CellFields => ({
  kind: 'day',
  listedCount: 0,
  short: false,
  firstShort: false,
  payExpected: false,
  payCounted: false,
  includesPay: false,
  planEnd: false,
  figure: FIGURE,
  ...over,
})

describe('growSteps', () => {
  test('CH1 the days that have always fit the base card do not grow', () => {
    expect(growSteps(day())).toBe(0)
    expect(growSteps(day({ listedCount: 1 }))).toBe(0)
    expect(growSteps(day({ listedCount: 2 }))).toBe(0)
    expect(growSteps(day({ listedCount: 3 }))).toBe(0)
    expect(growSteps(day({ short: true }))).toBe(0)
    expect(growSteps(day({ short: true, firstShort: true }))).toBe(0)
  })

  test('CH2 a day outside the plan has no figure and does not grow', () => {
    expect(growSteps(day({ kind: 'before', figure: null }))).toBe(0)
    expect(growSteps(day({ kind: 'after', figure: null, payExpected: true }))).toBe(0)
  })

  test('CH3 a pay day that is not short grows, so that its chip stays inside the box', () => {
    expect(growSteps(day({ payExpected: true }))).toBe(2)
  })

  test('CH4 a short day with two lines of costs or a count line grows, and so does one with a single cost and a pay chip', () => {
    expect(growSteps(day({ listedCount: 2, short: true }))).toBeGreaterThan(0)
    expect(growSteps(day({ listedCount: 3, short: true }))).toBeGreaterThan(0)
    expect(growSteps(day({ listedCount: 1, short: true, payExpected: true }))).toBeGreaterThan(0)
  })

  test('CH5 each added part never makes a day shorter', () => {
    const base = day({ listedCount: 2 })
    for (const more of [{ short: true }, { payExpected: true }, { short: true, firstShort: true }]) {
      expect(neededPx({ ...base, ...more })).toBeGreaterThan(neededPx(base))
    }
    expect(neededPx(day({ short: true, firstShort: true, listedCount: 3 }))).toBeGreaterThan(
      neededPx(day({ short: true, listedCount: 3 })),
    )
    expect(neededPx(day({ listedCount: 3, short: true, payExpected: true }))).toBeGreaterThan(
      neededPx(day({ listedCount: 3, short: true })),
    )
  })

  test('CH6 the tallest day, the first short day with three costs and a pay chip, is within the steps the stylesheet has', () => {
    const tallest = day({ listedCount: 3, short: true, firstShort: true, payExpected: true })
    expect(growSteps(tallest)).toBeLessThanOrEqual(MAX_STEPS)
    expect(BASE_PX + growSteps(tallest) * STEP_PX).toBeGreaterThanOrEqual(neededPx(tallest))
  })

  test('CH7 a grown day holds what it was sized for', () => {
    for (const listedCount of [0, 1, 2, 3]) {
      for (const short of [false, true]) {
        for (const payExpected of [false, true]) {
          const cell = day({ listedCount, short, payExpected, firstShort: short })
          expect(BASE_PX + growSteps(cell) * STEP_PX, `${listedCount} ${short} ${payExpected}`).toBeGreaterThanOrEqual(
            neededPx(cell) - 0.5,
          )
        }
      }
    }
  })

  test('CH9 the last plan day keeps room for its Plan ends bar when it lists a cost, and is unchanged when it lists none', () => {
    expect(growSteps(day({ planEnd: true }))).toBe(growSteps(day()))
    expect(growSteps(day({ planEnd: true, short: true }))).toBe(growSteps(day({ short: true })))
    for (const listedCount of [1, 2, 3]) {
      for (const short of [false, true]) {
        const plain = day({ listedCount, short })
        const last = day({ listedCount, short, planEnd: true })
        // The bar is 26 pixels of padding over 5, so the contents of the last day end at least 20 pixels above the card's foot.
        expect(neededPx(last) - neededPx(plain), `${listedCount} ${short}`).toBeGreaterThanOrEqual(20)
        expect(growSteps(last), `${listedCount} ${short}`).toBeGreaterThan(growSteps(plain))
      }
    }
  })

  test('CH11 the last plan day with a Pay chip and no cost keeps room for its Plan ends bar', () => {
    for (const short of [false, true]) {
      const plain = day({ short, payExpected: true })
      const last = day({ short, payExpected: true, planEnd: true })
      expect(neededPx(last) - neededPx(plain), `${short}`).toBeGreaterThanOrEqual(20)
      expect(growSteps(last), `${short}`).toBeGreaterThan(growSteps(plain))
    }
  })

  test('CH14 the last plan day under counted pay with no cost keeps room for its Plan ends bar under With pay', () => {
    for (const short of [false, true]) {
      const plain = day({ short, includesPay: true })
      const last = day({ short, includesPay: true, planEnd: true })
      expect(neededPx(last) - neededPx(plain), `${short}`).toBeGreaterThanOrEqual(20)
      // A day that is not short still sums to under the base card; a short one (figure and word) needs the taller card.
      if (short) expect(growSteps(last)).toBeGreaterThan(growSteps(plain))
      expect(BASE_PX + growSteps(last) * STEP_PX, `${short}`).toBeGreaterThanOrEqual(neededPx(last) - 0.5)
    }
    // The pay day that counted shows no With pay, so a last day that is only that stays as it was.
    expect(neededPx(day({ payCounted: true, includesPay: true, planEnd: true }))).toBe(neededPx(day({ planEnd: true })))
  })

  test('CH10 the tallest last plan day is within the steps the stylesheet has', () => {
    const tallest = day({ listedCount: 3, short: true, firstShort: true, payExpected: true, planEnd: true })
    expect(growSteps(tallest)).toBeLessThanOrEqual(MAX_STEPS)
  })

  test('CH12 the words With pay under a later day count: a day after counted pay with two costs, or a short one, grows to hold them', () => {
    expect(growSteps(day({ listedCount: 2 }))).toBe(0)
    expect(growSteps(day({ listedCount: 2, includesPay: true }))).toBe(2)
    expect(growSteps(day({ short: true }))).toBe(0)
    expect(growSteps(day({ short: true, includesPay: true }))).toBe(1)
    for (const listedCount of [0, 1, 2, 3]) {
      for (const short of [false, true]) {
        const bare = day({ listedCount, short })
        const after = day({ listedCount, short, includesPay: true })
        expect(neededPx(after) - neededPx(bare), `${listedCount} ${short}`).toBeCloseTo(12.1, 5)
        expect(BASE_PX + growSteps(after) * STEP_PX, `${listedCount} ${short}`).toBeGreaterThanOrEqual(
          neededPx(after) - 0.5,
        )
      }
    }
  })

  test('CH13 the pay day that counted shows no With pay, so it needs no room for it', () => {
    expect(neededPx(day({ payExpected: true, payCounted: true, includesPay: true }))).toBe(
      neededPx(day({ payExpected: true })),
    )
  })
})
