// Unit suite mark-fictional: row BD1-D1a of ticket 61, stage 3a. A person rebuilt from an example's code carries the example's
// mark in the session, so the screen and the paper both say the figures are made up.
import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { emptySession } from './session'
import type { Command, Session } from './types'

const run = (session: Session, command: Command): Session => {
  const result = apply(session, command)
  if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
  return result.session
}

describe('BD1-D1a markFictional', () => {
  it('sets the example and changes nothing else', () => {
    const marked = run(emptySession, { type: 'markFictional', example: 'dana' })
    expect(marked).toEqual({ ...emptySession, fictional: 'dana' })
    const held = run(emptySession, { type: 'loadExample', example: 'renee' })
    const again = run(held, { type: 'markFictional', example: 'dana' })
    expect({ ...again, fictional: held.fictional }).toEqual(held)
    expect(again.fictional).toBe('dana')
  })

  it('is ended by clear, as the mark of a loaded example is', () => {
    const marked = run(emptySession, { type: 'markFictional', example: 'dana' })
    expect(run(marked, { type: 'clear' }).fictional).toBeNull()
  })
})
