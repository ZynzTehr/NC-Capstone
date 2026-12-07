// src/ui/shell/landing-gate-state.ts
// The opening page is open until something ends it, and a closed one never reopens in the same load (ticket 59, decision 3).
export type GateState = 'open' | 'closed'
export type GateEvent = 'skip' | 'finish' | 'chunk-failed'

/** Every event ends an open page: the person skipped, the film finished, or the page's chunk did not load. */
const ENDS: readonly GateEvent[] = ['skip', 'finish', 'chunk-failed']

export function gateState(state: GateState, event: GateEvent): GateState {
  return state === 'open' && !ENDS.includes(event) ? 'open' : 'closed'
}
