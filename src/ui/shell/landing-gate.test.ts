// src/ui/shell/landing-gate.test.ts
// Unit suite landing-gate: rows LG1 to LG4 (ticket 59), the gate's pure state function. LG5 is the first-load row in
// scripts/export-checks.test.ts and the build's own check.
import { describe, expect, test } from 'vite-plus/test'
import { gateState, type GateEvent } from './landing-gate-state'

const EVENTS: GateEvent[] = ['skip', 'finish', 'chunk-failed']

describe('the gate', () => {
  test('LG1 skip closes it', () => {
    expect(gateState('open', 'skip')).toBe('closed')
  })
  test('LG2 finish closes it', () => {
    expect(gateState('open', 'finish')).toBe('closed')
  })
  test('LG3 a chunk that failed to load closes it', () => {
    expect(gateState('open', 'chunk-failed')).toBe('closed')
  })
  test('LG4 a closed one never reopens', () => {
    for (const event of EVENTS) expect(gateState('closed', event)).toBe('closed')
  })
})
