// Unit suite continue-slot: row H1 of ticket 27.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession } from '../../packages/domain'
import { newContinueDraft } from '../screens/continue/continue-form'
import { createContinueHolder } from './continue-slot'

describe('the continue holder', () => {
  test('H1 write, read, holds and drop', () => {
    const holder = createContinueHolder()
    expect(holder.read()).toBeNull()
    expect(holder.holds()).toBe(false)
    const slot = { draft: newContinueDraft(), stored: emptySession }
    holder.write(slot)
    expect(holder.read()).toBe(slot)
    expect(holder.holds()).toBe(true)
    holder.drop()
    expect(holder.read()).toBeNull()
    expect(holder.holds()).toBe(false)
  })
})
