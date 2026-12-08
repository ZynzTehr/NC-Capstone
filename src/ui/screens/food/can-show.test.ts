// src/ui/screens/food/can-show.test.ts
// Rows C17 and C18 of ticket 07, rows U1 and U2 of ticket 40, and row MS1 of ticket 57 (U2 also pins the subject's new key).
import { describe, expect, test } from 'vite-plus/test'
import { emptySession } from '../../../packages/domain'
import { emptySubject, type Memory } from '../../shell/memory'
import { foodCanShow } from './can-show'

const memoryFor = (place: string | null, county: string | null = null): Memory => ({
  subject: { ...emptySubject, place, county },
  session: emptySession,
})

describe('foodCanShow', () => {
  test('C17 a null place and an unknown place are false', () => {
    expect(foodCanShow(memoryFor(null))).toBe(false)
    expect(foodCanShow(memoryFor('nope'))).toBe(false)
  })
  test('C18 the place somewhere-else is true', () => {
    expect(foodCanShow(memoryFor('somewhere-else'))).toBe(true)
  })
  test('U1 california, with and without a county; an unknown county; a county as the place; no place', () => {
    expect(foodCanShow(memoryFor('california'))).toBe(true)
    expect(foodCanShow(memoryFor('california', 'ca-alameda'))).toBe(true)
    expect(foodCanShow(memoryFor('california', 'nope'))).toBe(false)
    expect(foodCanShow(memoryFor('ca-alameda'))).toBe(false)
    expect(foodCanShow(memoryFor(null))).toBe(false)
  })
  test('MS1 and U2 the empty subject holds credit: null and every key it held, and a county id that is the id of a route record is not a county', () => {
    expect(emptySubject).toEqual({
      place: null,
      county: null,
      costId: null,
      sheet: null,
      day: null,
      editCost: null,
      credit: null,
    })
    expect(foodCanShow(memoryFor('california', 'california'))).toBe(false)
  })
})
