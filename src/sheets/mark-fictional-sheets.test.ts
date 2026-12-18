// src/sheets/mark-fictional-sheets.test.ts
// Unit suite mark-fictional-sheets: row BD1-D1e of ticket 61, stage 3a. The paper of a person rebuilt from an example's code carries
// the example's mark once the session does.
import { describe, expect, it } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import { apply, danaExampleSession, replayReturnValues, toReturnValues, type Command, type Session } from '../domain'
import { reneeConfirmedSession } from '../domain/fixtures'
import { hardshipRequestSheet } from './hardship-request'
import { weekSheet } from './week-sheet'

const run = (session: Session, command: Command): Session => {
  const result = apply(session, command)
  if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
  return result.session
}
const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }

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

  it('marks the hardship request sheet of a rebuilt person too', () => {
    const unmarked: Session = { ...reneeConfirmedSession, fictional: null }
    const marked = run(unmarked, { type: 'markFictional', example: 'renee' })
    expect(hardshipRequestSheet(unmarked, null, FOOTER)?.fictional).toBe(false)
    expect(hardshipRequestSheet(marked, null, FOOTER)?.fictional).toBe(true)
  })

  it('adds no sentence: the mark is the example id the code already holds', () => {
    expect(findBannedPhrases('FICTIONAL: DANA')).toEqual([])
  })
})
