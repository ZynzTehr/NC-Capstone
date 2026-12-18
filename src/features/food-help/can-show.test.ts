// src/features/food-help/can-show.test.ts
// Rows C17 and C18 of ticket 07, and row MS1 of ticket 57 (statewide California Option A per ADR 0005).
import { describe, expect, test } from 'vite-plus/test'
import { emptySession } from '../../domain'
import { emptySubject, type Memory } from '../../app/memory'
import { foodCanShow } from './can-show'

const memoryFor = (place: string | null): Memory => ({
  subject: { ...emptySubject, place },
  session: emptySession,
})

describe('foodCanShow', () => {
  test('C17 a null place and an unknown place are false', () => {
    expect(foodCanShow(memoryFor(null))).toBe(false)
    expect(foodCanShow(memoryFor('nope'))).toBe(false)
  })
  test('C18 the places california and somewhere-else are true', () => {
    expect(foodCanShow(memoryFor('california'))).toBe(true)
    expect(foodCanShow(memoryFor('somewhere-else'))).toBe(true)
  })
  test('MS1 the empty subject holds credit: null and every key it holds', () => {
    expect(emptySubject).toEqual({
      place: null,
      costId: null,
      sheet: null,
      day: null,
      editCost: null,
      credit: null,
    })
  })
})
