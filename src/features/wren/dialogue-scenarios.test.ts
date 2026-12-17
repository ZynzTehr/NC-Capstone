// src/features/wren/dialogue-scenarios.test.ts
// Exercises all 9 Wren dialogue rows from docs/third-build/VERIFICATION.md Section 3
// from both emptySession and populated (paydayExampleSession / custom) sessions, plus zero-mutation,
// 120-char bound, 12-turn cap, and zero retired family-split routes.
import { describe, expect, test } from 'vite-plus/test'
import { apply, emptySession, incomesOf, paydayExampleSession, type Session } from '../../domain'
import { ENTRIES } from './knowledge'
import { MAX_QUESTION } from './match'
import { buildUncertainClarification, evaluatePurchaseForWren, matchLocalClarification } from './plan-queries'
import { createWrenHolder, LOG_LIMIT } from '../../app/wren-holder'

function sessionWithTwoChecks(): Session {
  const added = apply(paydayExampleSession, {
    type: 'setIncomes',
    incomes: [
      ...incomesOf(paydayExampleSession),
      {
        source: 'other',
        amount: { kind: 'known', cents: 8500 },
        expectedOn: { kind: 'known', date: '2026-12-20' },
        usableOn: { kind: 'known', date: '2026-12-20' },
        method: 'cash',
        confirmed: 'yes',
      },
    ],
  })
  if (!added.ok) throw new Error('could not add second income')
  return added.session
}

function sessionWithUnknownCardAccess(): Session {
  const snap = apply(paydayExampleSession, {
    type: 'setSnapshot',
    snapshot: {
      time: null,
      cash: { kind: 'known', cents: 4000 },
      card: { amount: { kind: 'known', cents: 15000 }, access: 'unknown' },
      bank: paydayExampleSession.snapshot?.bank,
    },
  })
  if (!snap.ok) throw new Error('could not update snapshot')
  return snap.session
}

describe('VERIFICATION.md Section 3 — all 9 Wren dialogue scenarios', () => {
  test('1. "Can I spend $10 today?" -> "What about the $2 fee?" -> Yes ($54, $23 short) / Included ($56), zero mutation', () => {
    const before = structuredClone(paydayExampleSession)
    const first = matchLocalClarification('Can I spend $10 today?', paydayExampleSession, null)
    expect(first?.kind).toBe('local')
    if (first?.kind !== 'local') return
    expect(first.priceCents).toBe(1000)

    const clarify = matchLocalClarification('What about the $2 fee?', paydayExampleSession, first.priceCents ?? null)
    expect(clarify?.kind).toBe('clarify')
    if (clarify?.kind !== 'clarify') return
    expect(clarify.prompt).toBe('Is the $2 fee extra?')

    const yes = evaluatePurchaseForWren(paydayExampleSession, 1200)
    expect(yes.kind).toBe('local')
    if (yes.kind === 'local') {
      expect(yes.lines.join(' ')).toContain('$54 left')
      expect(yes.lines.join(' ')).toContain('$23 short on Dec 18')
    }

    const included = evaluatePurchaseForWren(paydayExampleSession, 1000)
    expect(included.kind).toBe('local')
    if (included.kind === 'local') expect(included.lines.join(' ')).toContain('$56 left')

    expect(paydayExampleSession).toEqual(before)
  })

  test('2. Missing amount, bare "12" with no active price context, and two amounts never guess or reuse stale figures', () => {
    const missing = matchLocalClarification('Can I buy it?', paydayExampleSession, null)
    expect(missing?.kind).toBe('local')
    if (missing?.kind === 'local') expect(missing.heading).toContain('How much')

    const stale = matchLocalClarification('12', paydayExampleSession, null)
    expect(stale?.kind).toBe('clarify')
    if (stale?.kind === 'clarify') {
      expect(stale.prompt).toContain('$12')
      expect(stale.note).toContain('not guess or reuse')
    }

    const two = matchLocalClarification('Can I spend $10 or $15?', paydayExampleSession, null)
    expect(two?.kind).toBe('clarify')
    if (two?.kind === 'clarify') {
      expect(two.prompt).toContain('Which amount')
      expect(two.choices.some((c) => c.action.kind === 'tryPrice' && c.action.cents === 1000)).toBe(true)
      expect(two.choices.some((c) => c.action.kind === 'tryPrice' && c.action.cents === 1500)).toBe(true)
    }

    const blankMissing = matchLocalClarification('Can I buy it?', emptySession, null)
    expect(blankMissing?.kind).toBe('local')
  })

  test('3. "I got paid" with two checks due asks which payment and points to the real receipt editor', () => {
    const twoChecks = sessionWithTwoChecks()
    const reply = matchLocalClarification('I got paid', twoChecks, null)
    expect(reply?.kind).toBe('clarify')
    if (reply?.kind === 'clarify') {
      expect(reply.prompt).toBe('Which payment came in?')
      expect(reply.note).toContain('usable amount')
      expect(reply.note).toContain('already includes it')
      expect(reply.choices.some((c) => c.label.includes('$85'))).toBe(true)
      expect(
        reply.choices.some(
          (c) => c.action.kind === 'navigate' && c.action.to === 'picture' && c.action.subject?.editCost === 'receipt',
        ),
      ).toBe(true)
    }

    const blank = matchLocalClarification('I got paid', emptySession, null)
    expect(blank?.kind).toBe('local')
    if (blank?.kind === 'local') expect(blank.lines.join(' ')).toContain('will not add money')
  })

  test('4. "My check isn’t here" vs "I can’t use my card" vs ambiguous access', () => {
    const late = matchLocalClarification("My check isn't here", paydayExampleSession, null)
    expect(late?.kind).toBe('local')
    if (late?.kind === 'local') {
      expect(late.heading).toContain('late')
      expect(late.lines.join(' ')).toContain('will not add money')
    }

    const card = matchLocalClarification("I can't use my card", paydayExampleSession, null)
    expect(card?.kind).toBe('local')
    if (card?.kind === 'local') {
      expect(card.heading).toContain('release card')
      expect(card.lines.join(' ')).toContain('will not suggest a withdrawal')
    }

    const ambig = matchLocalClarification("I can't get my money", emptySession, null)
    expect(ambig?.kind).toBe('clarify')
    if (ambig?.kind === 'clarify') {
      expect(ambig.choices.some((c) => c.label.includes('late'))).toBe(true)
      expect(ambig.choices.some((c) => c.label.includes('release card'))).toBe(true)
    }
  })

  test('5. "What can I use today?" with unknown card access states known and excluded without inventing funds', () => {
    const unknownCard = sessionWithUnknownCardAccess()
    const reply = matchLocalClarification('What can I use today?', unknownCard, null)
    expect(reply?.kind).toBe('local')
    if (reply?.kind === 'local') {
      const joined = reply.lines.join(' ')
      expect(joined).toContain('$40 in cash')
      expect(joined).toContain('$35 in checking')
      expect(joined).toContain('$150')
      expect(joined).toContain('excluded')
      expect(reply.choices?.some((c) => c.action.kind === 'navigate' && c.action.to === 'card-guide')).toBe(true)
    }

    const blank = matchLocalClarification('What can I use today?', emptySession, null)
    expect(blank?.kind).toBe('local')
    if (blank?.kind === 'local') expect(blank.lines.join(' ')).toContain('never guess or invent')
  })

  test('6. "I’m hungry" opens food today immediately; "Can I get help?" clarifies need without mutating plan', () => {
    const hungry = matchLocalClarification("I'm hungry", paydayExampleSession, null)
    expect(hungry?.kind).toBe('local')
    if (hungry?.kind === 'local') {
      expect(hungry.lines.join(' ')).toContain('211')
      expect(hungry.choices?.some((c) => c.action.kind === 'navigate' && c.action.to === 'routes')).toBe(true)
    }

    const help = matchLocalClarification('Can I get help?', paydayExampleSession, null)
    expect(help?.kind).toBe('clarify')
    if (help?.kind === 'clarify') {
      expect(help.choices.map((c) => c.label)).toContain('Food today')
      expect(help.choices.map((c) => c.label)).toContain('A credit card bill')
      expect(help.choices.some((c) => c.action.kind === 'openHumanHelp')).toBe(true)
    }

    const blankHelp = matchLocalClarification('Can I get help?', emptySession, null)
    expect(blankHelp?.kind).toBe('clarify')
  })

  test('7. "Something on my report isn’t mine" points to sample report, mistake path, and identity theft help', () => {
    for (const session of [emptySession, paydayExampleSession]) {
      const reply = matchLocalClarification("Something on my report isn't mine", session, null)
      expect(reply?.kind).toBe('local')
      if (reply?.kind === 'local') {
        expect(reply.lines.join(' ')).toContain('Do not type your real report')
        expect(reply.choices?.some((c) => c.action.kind === 'navigate' && c.action.to === 'credit')).toBe(true)
        expect(
          reply.choices?.some(
            (c) =>
              c.action.kind === 'navigate' &&
              c.action.to === 'credit-route' &&
              c.action.subject?.credit?.route === 'credit-debt',
          ),
        ).toBe(true)
        expect(
          reply.choices?.some(
            (c) =>
              c.action.kind === 'navigate' &&
              c.action.to === 'credit-route' &&
              c.action.subject?.credit?.route === 'credit-identity',
          ),
        ).toBe(true)
      }
    }
  })

  test('8. "Can I call about my credit card?" vs "Can you call for me?" explains limits and offers script', () => {
    const forMe = matchLocalClarification('Can you call for me?', paydayExampleSession, null)
    expect(forMe?.kind).toBe('local')
    if (forMe?.kind === 'local') {
      expect(forMe.lines.join(' ')).toContain('cannot place a call')
      expect(forMe.choices?.some((c) => c.action.kind === 'navigate' && c.action.to === 'card-bill')).toBe(true)
    }

    const canICall = matchLocalClarification('Can I call about my credit card?', emptySession, null)
    expect(canICall?.kind).toBe('local')
    if (canICall?.kind === 'local') {
      expect(canICall.lines.join(' ')).toContain('no call or request is made')
      expect(canICall.choices?.some((c) => c.action.kind === 'navigate' && c.action.to === 'card-bill')).toBe(true)
    }
  })

  test('9. Uncertain/unrelated/unsupported-language inputs clarify with choices + exit and add human help after repeated uncertainty', () => {
    const first = buildUncertainClarification(0, true)
    expect(first.kind).toBe('clarify')
    if (first.kind === 'clarify') {
      expect(first.choices.some((c) => c.action.kind === 'askAgain')).toBe(true)
      expect(first.choices.some((c) => c.action.kind === 'openHumanHelp')).toBe(false)
    }

    const second = buildUncertainClarification(1, false)
    expect(second.kind).toBe('clarify')
    if (second.kind === 'clarify') {
      expect(second.choices.some((c) => c.action.kind === 'openHumanHelp')).toBe(true)
      expect(second.choices.some((c) => c.action.kind === 'askAgain')).toBe(true)
    }
  })

  test('enforces 120-character cap, 12-turn in-memory limit, and zero retired family-split Wren routes', () => {
    expect(MAX_QUESTION).toBe(120)
    expect(LOG_LIMIT).toBe(12)
    const holder = createWrenHolder()
    for (let i = 0; i < 16; i += 1) {
      holder.add({ ask: `Question ${i}`, word: false, reply: { kind: 'none' } })
    }
    expect(holder.read().log).toHaveLength(12)

    const allEntryText = ENTRIES.map((e) => `${e.chip} ${e.answer.join(' ')} ${e.keywords.join(' ')}`).join(' ')
    expect(allEntryText.toLowerCase()).not.toContain('split a payment with family')
    expect(allEntryText.toLowerCase()).not.toContain('voluntary household')
  })
})
