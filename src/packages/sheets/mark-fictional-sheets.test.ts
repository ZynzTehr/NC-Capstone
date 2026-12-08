// src/packages/sheets/mark-fictional-sheets.test.ts
// Unit suite mark-fictional-sheets: row BD1-D1e of ticket 61, stage 3a. The paper of a person rebuilt from an example's code carries
// the example's mark once the session does.
import { describe, expect, it } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import { timingTemplate, type ReadyTimingTemplate } from '../content/index'
import {
  apply,
  danaAsked37Session,
  danaExampleSession,
  replayReturnValues,
  toReturnValues,
  type Command,
  type Session,
} from '../domain'
import { timingRequestSheet } from './timing-request-sheet'
import { weekSheet } from './week-sheet'

const run = (session: Session, command: Command): Session => {
  const result = apply(session, command)
  if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
  return result.session
}
const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const ready = (): ReadyTimingTemplate => {
  const view = timingTemplate('2026-12-02')
  if (view === null || !('roles' in view)) throw new Error('not ready')
  return view
}

describe('BD1-D1e the paper of a person rebuilt from an example code', () => {
  const values = toReturnValues(danaExampleSession)
  if (values === null) throw new Error('the Dana example has no return values')
  const replay = replayReturnValues(values)
  if (!replay.result.ok) throw new Error('the Dana values were refused')
  const rebuilt = replay.result.session
  const sections = ['balances', 'costs', 'firstGap', 'returnBlock', 'resumeCode', 'handwriting'] as const

  it('is unmarked before the mark is carried, and marked after, with the code card keeping the mark', () => {
    expect(rebuilt.fictional).toBeNull()
    const marked = run(rebuilt, { type: 'markFictional', example: 'dana' })
    const before = weekSheet(rebuilt, { sections: [...sections], applicationFacts: [] }, FOOTER)
    const after = weekSheet(marked, { sections: [...sections], applicationFacts: [] }, FOOTER)
    expect(before?.fictional).toBe(false)
    expect(after?.fictional).toBe(true)
    // The reprinted code carries the mark in its words, so it differs from the code of a person's own figures.
    expect(JSON.stringify(after?.sections)).not.toBe(JSON.stringify(before?.sections))
  })

  it('marks the request sheet of a rebuilt person too', () => {
    const unmarked: Session = { ...danaAsked37Session, fictional: null }
    const marked = run(unmarked, { type: 'markFictional', example: 'dana' })
    const inputs = { role: null, wording: null }
    expect(timingRequestSheet(unmarked, 'c4', inputs, ready(), FOOTER)?.fictional).toBe(false)
    expect(timingRequestSheet(marked, 'c4', inputs, ready(), FOOTER)?.fictional).toBe(true)
  })

  it('adds no sentence: the mark is the example id the code already holds', () => {
    expect(findBannedPhrases('FICTIONAL: DANA')).toEqual([])
  })
})
