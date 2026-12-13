// src/ui/wren/wren-clarify.test.ts
// Verifies the SPEC.md & VERIFICATION.md Wren clarification dialogue on the payday comparison case:
// "Can I spend $10 today?" -> "What about the $2 fee?" -> "Is the $2 fee extra?" -> "Yes, add it to $10 · $12 total" -> $54 / $23 short.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, paydayExampleSession } from '../../packages/domain'
import { evaluatePurchaseForWren, matchLocalClarification } from './wren-clarify'

describe('Wren local spending clarification', () => {
  test('answers "Can I spend $10 today?" on payday comparison case without mutating session', () => {
    const before = paydayExampleSession.costs.length
    const first = matchLocalClarification('Can I spend $10 today?', paydayExampleSession, null)
    expect(first?.kind).toBe('local')
    if (first?.kind !== 'local') return
    expect(first.priceCents).toBe(1000)
    expect(first.lines.join(' ')).toContain('$56 left')
    expect(first.lines.join(' ')).toContain('$21 short on Dec 18')
    expect(paydayExampleSession.costs).toHaveLength(before)
  })

  test('follow-up "What about the $2 fee?" asks clarification and choosing $12 total computes $54 left and $23 short Dec 18', () => {
    const clarify = matchLocalClarification('What about the $2 fee?', paydayExampleSession, 1000)
    expect(clarify?.kind).toBe('clarify')
    if (clarify?.kind !== 'clarify') return
    expect(clarify.prompt).toBe('Is the $2 fee extra?')
    expect(clarify.choices.map((c) => c.label)).toEqual([
      'Yes, add it to $10 · $12 total',
      'No, it’s included in $10',
      'Just try $2 instead',
      'Something else',
    ])

    const addChoice = clarify.choices[0]
    expect(addChoice?.action).toEqual({ kind: 'tryPrice', cents: 1200 })
    if (addChoice?.action.kind !== 'tryPrice') return

    const answer = evaluatePurchaseForWren(paydayExampleSession, addChoice.action.cents)
    expect(answer.kind).toBe('local')
    if (answer.kind !== 'local') return
    const text = answer.lines.join(' ')
    expect(text).toContain('$54 left')
    expect(text).toContain('$23 short on Dec 18')
    expect(text).toContain('$97 left on Dec 18')
  })

  test('on an empty session, explains that balances and costs are needed first', () => {
    const reply = matchLocalClarification('Can I spend $10 today?', emptySession, null)
    expect(reply?.kind).toBe('local')
    if (reply?.kind !== 'local') return
    expect(reply.lines[0]).toContain('Start with what you have now')
  })
})
