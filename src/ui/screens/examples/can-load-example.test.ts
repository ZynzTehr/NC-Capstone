// Unit suite can-load-example: rows C1 to C3.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession } from '../../../packages/domain'
import { canLoadExample } from './can-load-example'

describe('canLoadExample', () => {
  test('C1 an empty session', () => {
    expect(canLoadExample(emptySession)).toBe(true)
  })
  test('C2 a session that holds a loaded example', () => {
    expect(canLoadExample(danaExampleSession)).toBe(true)
  })
  test('C3 a session that holds typed work', () => {
    const result = apply(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
    if (!result.ok) throw new Error('setPlan was rejected')
    expect(canLoadExample(result.session)).toBe(false)
  })
})
