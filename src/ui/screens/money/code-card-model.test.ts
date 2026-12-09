// Unit suite code-card-model: the rows of the money picture's card that need no browser (ticket 60, RS2, RS4, RS6 and RS7).
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  compactOf,
  danaExampleSession,
  emptySession,
  encodeResume,
  reneeExampleSession,
  toReturnValues,
  type Command,
  type Session,
} from '../../../packages/domain'
import { codeCard } from './code-card-model'

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

describe('the code card', () => {
  test("RS2: the card's words are the code of the return values, line for line", () => {
    const values = toReturnValues(danaExampleSession)
    if (values === null) throw new Error('no values')
    const code = encodeResume(values, 'dana')
    if (!code.ok) throw new Error('no code')
    const card = codeCard(danaExampleSession)
    expect(card).toEqual({
      kind: 'words',
      lines: code.lines,
      words: 18,
      square: compactOf(code.words),
      fictional: true,
    })
    // Stage D: the square holds the same code in its compact spelling, worked by hand from Dana's golden words.
    expect(card).toMatchObject({ square: '2F22JGG633E71PE64075267D2CJO2K6SH2SO' })
  })

  test('RS4: no plan, or a plan with no count, is no card', () => {
    expect(codeCard(emptySession)).toBeNull()
    expect(codeCard(run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }))).toBeNull()
  })

  test('RS6: numbers that cannot be coded are said so, and nothing is thrown', () => {
    const tooEarly = run(
      emptySession,
      { type: 'setPlan', start: '2025-12-31', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: { kind: 'known', cents: 100 },
          card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
        },
      },
    )
    expect(codeCard(tooEarly)).toEqual({ kind: 'cannot', fictional: false })
  })

  test("RS7: the example is marked Fictional; a person's own numbers are not", () => {
    expect(codeCard(danaExampleSession)).toMatchObject({ fictional: true })
    expect(codeCard(reneeExampleSession)).toMatchObject({ fictional: true })
    expect(codeCard({ ...danaExampleSession, fictional: null })).toMatchObject({ kind: 'words', fictional: false })
  })
})
