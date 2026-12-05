// Unit suite guided-slot: rows GL7 and GN6 of ticket 43, and row QS8 of ticket 44.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession } from '../../packages/domain'
import { holdsWork } from '../screens/clear/clear-work'
import { emptyAnswers, newBillAnswer } from '../screens/guided/guided-form'
import { createGuidedHolder, holdGuided } from './guided-slot'

describe('the guided holder', () => {
  test('GL7 read is null at first, write then read returns it, drop empties it, holds follows it', () => {
    const holder = createGuidedHolder()
    expect(holder.read()).toBeNull()
    expect(holder.holds()).toBe(false)
    const slot = { answers: emptyAnswers(), step: 4 }
    holder.write(slot)
    expect(holder.read()).toBe(slot)
    expect(holder.holds()).toBe(true)
    holder.drop()
    expect(holder.read()).toBeNull()
    expect(holder.holds()).toBe(false)
  })

  test('GN6 and QS8 answers and a step written to the holder are read back as they were, and dropWork empties it', () => {
    const holder = createGuidedHolder()
    const answers = {
      ...emptyAnswers(),
      cash: { text: '40', choice: 'typed' as const },
      bills: {
        ...emptyAnswers().bills,
        housing: { ...newBillAnswer('monthly'), amount: { text: '600', choice: 'typed' as const }, due: '2026-12-05' },
      },
      extraBills: [{ ...newBillAnswer('once'), name: 'Zq Locker', due: '2027-02-03' }],
    }
    holder.write({ answers, step: 4 })
    expect(holder.read()).toEqual({ answers, step: 4 })
    holder.drop()
    expect(holder.read()).toBeNull()
  })

  test('an interview with nothing answered is not held, so Clear does not offer to clear it', () => {
    const holder = createGuidedHolder()
    holdGuided(holder, { answers: emptyAnswers(), step: 3 })
    expect(holder.holds()).toBe(false)
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
    const answered = { ...emptyAnswers(), cash: { text: '40', choice: 'typed' as const } }
    holdGuided(holder, { answers: answered, step: 2 })
    expect(holder.read()).toEqual({ answers: answered, step: 2 })
    holdGuided(holder, { answers: emptyAnswers(), step: 2 })
    expect(holder.holds()).toBe(false)
    holdGuided(holder, { answers: { ...emptyAnswers(), unsure: true }, step: 2 })
    expect(holder.holds()).toBe(true)
  })

  test('answers held make the Clear screen offer to clear', () => {
    const holder = createGuidedHolder()
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
    holder.write({ answers: emptyAnswers(), step: 2 })
    expect(holdsWork(emptySession, null, holder.holds())).toBe(true)
    holder.drop()
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
  })
})
