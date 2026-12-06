// src/ui/screens/start/door-picture.test.ts
// Unit suite door-picture: rows DP1 to DP4. The picture on Start's money door is Dana's own calendar, read from the same
// forecast the money picture reads, so it cannot disagree with the example.
import { describe, expect, test } from 'vite-plus/test'
import { moneyDoorPicture, FOOD_DOOR_LINES } from './door-picture'

describe('the money door picture', () => {
  const picture = moneyDoorPicture()
  test('DP1 it is titled with the plan month and tagged with the example name', () => {
    expect(picture.title).toBe('December 2026')
    expect(picture.tag).toBe('FICTIONAL: DANA')
  })
  test("DP2 the fourteen plan days carry Dana's end-of-day figures, the last four of them short", () => {
    const plan = picture.cells.filter((cell) => cell.kind !== 'outside')
    expect(plan.map((cell) => cell.figure)).toEqual([
      '$153',
      '$143',
      '$133',
      '$123',
      '$53',
      '$43',
      '$33',
      '$23',
      '$13',
      '$3',
      '−$7',
      '−$17',
      '−$27',
      '−$37',
    ])
    expect(plan.map((cell) => cell.kind === 'short')).toEqual([...Array(10).fill(false), ...Array(4).fill(true)])
  })
  test('DP3 three weeks of seven cells: two days before the plan and five after it, with no figure', () => {
    expect(picture.cells).toHaveLength(21)
    expect(picture.cells.slice(0, 2).map((cell) => cell.kind)).toEqual(['outside', 'outside'])
    expect(picture.cells.slice(16).map((cell) => cell.kind)).toEqual(Array(5).fill('outside'))
    expect(picture.cells.filter((cell) => cell.kind === 'outside').every((cell) => cell.figure === '')).toBe(true)
  })
})

describe('the food door picture', () => {
  test('DP4 two numbered steps and a third set apart, then the sample tag', () => {
    expect(FOOD_DOOR_LINES).toEqual(['Enter your ZIP code', 'See the ways to apply', 'Food before benefits arrive'])
  })
})
