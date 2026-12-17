// Unit suite can-continue: rows H4 to H6 of ticket 27.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type Session } from '../domain'
import { newContinueDraft } from '../features/resume/continue-form'
import { canContinue } from './can-continue'

const draft = newContinueDraft()
const worked = (): Session => {
  const result = apply(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
  if (!result.ok) throw new Error('rejected')
  return result.session
}

describe('canContinue', () => {
  test('H4 an empty session passes, a loaded example and a foreign session do not', () => {
    expect(canContinue(emptySession, null)).toBe(true)
    expect(canContinue(danaExampleSession, null)).toBe(false)
    expect(canContinue(worked(), { draft, stored: danaExampleSession })).toBe(false)
  })

  test('H5 the session this screen stored passes', () => {
    const stored = worked()
    expect(canContinue(stored, { draft, stored })).toBe(true)
  })

  test('H6 one more command makes it another object', () => {
    const stored = worked()
    const more = apply(stored, { type: 'lockDayOne' })
    if (!more.ok) throw new Error('rejected')
    expect(canContinue(more.session, { draft, stored })).toBe(false)
  })
})
