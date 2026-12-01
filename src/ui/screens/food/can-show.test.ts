// src/ui/screens/food/can-show.test.ts
// Rows C17 and C18.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession } from '../../../packages/domain'
import { emptySubject, type Memory } from '../../shell/memory'
import { foodCanShow } from './can-show'

const memoryFor = (place: string | null): Memory => ({ subject: { ...emptySubject, place }, session: emptySession })

describe('foodCanShow', () => {
  test('C17 a null place and an unknown place are false', () => {
    expect(foodCanShow(memoryFor(null))).toBe(false)
    expect(foodCanShow(memoryFor('nope'))).toBe(false)
  })
  test('C18 the place somewhere-else is true', () => {
    expect(foodCanShow(memoryFor('somewhere-else'))).toBe(true)
  })
})
