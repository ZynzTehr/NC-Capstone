// src/features/wren/wren-guide-knowledge.test.ts
// Verifies unified Wren topic coverage, typo normalization, instant topic filter, live deterministic plan math
// (first shortfall, how long money lasts, upcoming bills, pay delay, usable total), and safety guard precedence.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, paydayExampleSession } from '../../domain'
import { entryById } from './knowledge'
import { answerFor, filterTopics, guardFor } from './match'
import { evaluatePayDelayForWren, matchLocalClarification } from './plan-queries'
import type { WrenScreen } from '../../design/primitives/targets'

describe('unified Wren knowledge, live math, and topic filter', () => {
  test('resolves practical topics across release card, fees, banking, plan, pay, privacy, hardship, food, credit, and human help', () => {
    const cases: readonly { q: string; expectText: string; screen?: WrenScreen }[] = [
      { q: 'What counts as cash?', expectText: 'bills and coins', screen: 'enter' },
      { q: 'How do I check my card balance?', expectText: 'back of your release card', screen: 'card-guide' },
      { q: 'Which kind of card do I have?', expectText: 'holds money given to you', screen: 'card-guide' },
      { q: 'Why are there two ATM fees?', expectText: 'card company and the ATM owner', screen: 'card-guide' },
      { q: 'What if I don’t know an ATM fee?', expectText: 'Leave an unknown fee blank', screen: 'card-guide' },
      { q: 'How could I pay less in fees?', expectText: 'for free', screen: 'card-guide' },
      { q: 'What is a maintenance fee?', expectText: 'keeping a card open', screen: 'card-guide' },
      { q: 'What if I forgot my PIN?', expectText: 'never type it', screen: 'card-guide' },
      { q: 'What if my card is missing?', expectText: 'block the card', screen: 'card-guide' },
      { q: 'Which bank balance do I use?', expectText: 'available balance', screen: 'bank' },
      { q: 'Do I need a bank account?', expectText: 'without a bank account', screen: 'bank' },
      { q: 'What if the bank turned me down?', expectText: 'checking account report', screen: 'bank' },
      {
        q: 'Can I open an account without a permanent address?',
        expectText: 'separate mailing address',
        screen: 'bank',
      },
      { q: 'What is take-home pay?', expectText: 'after taxes', screen: 'enter' },
      { q: 'Can I use a pending payment?', expectText: 'clears', screen: 'enter' },
      { q: 'What is a payment pause?', expectText: 'forbearance', screen: 'card-bill' },
      {
        q: 'Does this contact the company?',
        expectText: 'never calls, emails, or sends a message',
        screen: 'card-bill',
      },
      { q: 'Can I skip a payment while I wait?', expectText: 'original payment', screen: 'card-bill' },
      { q: 'What if I can’t call?', expectText: '211.org', screen: 'start' },
      {
        q: 'Can I apply for food benefits without a permanent address?',
        expectText: 'agency decides',
        screen: 'routes',
      },
      { q: 'Who counts in my household?', expectText: 'buy and prepare meals', screen: 'routes' },
      { q: 'What does before taxes mean?', expectText: 'gross income', screen: 'routes' },
      { q: 'What if I don’t have ID?', expectText: '211', screen: 'start' },
      { q: 'Can I talk to a person?', expectText: '211', screen: 'start' },
      { q: 'What does fiduciary mean?', expectText: 'put your interests first', screen: 'start' },
      { q: 'Where do I get a free credit report?', expectText: 'AnnualCreditReport.com', screen: 'credit' },
      { q: 'What does 30 mean on the report?', expectText: '30 days late', screen: 'credit' },
      { q: 'Is a report the same as a credit score?', expectText: 'calculated from information', screen: 'credit' },
      {
        q: 'What if child support built up while I was away?',
        expectText: 'cannot tell you what you owe',
        screen: 'credit',
      },
      { q: 'How do I leave a shared computer?', expectText: 'Clear entries', screen: 'clear' },
      { q: 'I forgot my passphrase', expectText: 'cannot recover', screen: 'continue' },
      { q: 'How do I use a handwritten plan?', expectText: 'only the bills still due', screen: 'continue' },
      { q: 'What’s in the QR code?', expectText: 'Scan a code', screen: 'continue' },
    ]
    for (const item of cases) {
      const scr = item.screen ?? 'picture'
      const hit = answerFor(item.q, scr)
      expect(hit.kind, item.q).toBe('entry')
      if (hit.kind === 'entry') {
        const entry = entryById(hit.id)
        expect(entry?.answer.join(' '), item.q).toContain(item.expectText)
      }
    }
  })

  test('normalizes contractions, spacing variants, and single-letter typos', () => {
    const cases: readonly { q: string; expectId: string; screen?: WrenScreen }[] = [
      { q: 'cannot call', expectId: 'G-NO-PHONE', screen: 'start' },
      { q: 'do not have id', expectId: 'G-NO-ID', screen: 'start' },
      { q: 'forebearance', expectId: 'H-PAUSE', screen: 'card-bill' },
      { q: 'forbarance', expectId: 'H-PAUSE', screen: 'card-bill' },
      { q: 'check my card balnce', expectId: 'C-BALANCE', screen: 'card-guide' },
      { q: 'fiduicary', expectId: 'G-ADVISOR', screen: 'start' },
    ]
    for (const item of cases) {
      const hit = answerFor(item.q, item.screen ?? 'picture')
      expect(hit.kind, item.q).toBe('entry')
      if (hit.kind === 'entry') expect(hit.id, item.q).toBe(item.expectId)
    }
  })

  test('never intercepts safety guard words (OO1-OO4), normalized guard typos, or gibberish', () => {
    expect(guardFor('do i owe this')).toBe('OO1')
    expect(guardFor('am i elgible for calfresh')).toBe('OO2')
    expect(guardFor('is this a scam')).toBe('OO3')
    expect(guardFor('need a lawyer')).toBe('OO4')
    expect(matchLocalClarification('do i owe this', paydayExampleSession, null)).toBeNull()
    expect(matchLocalClarification('am i elgible for calfresh', paydayExampleSession, null)).toBeNull()
    expect(answerFor('am i elgible for calfresh', 'food')).toEqual({ kind: 'refusal', id: 'OO2' })
    expect(answerFor('xyzzy qqq', 'start')).toEqual({ kind: 'none' })
  })

  test('computes deterministic live plan answers (first shortfall, how long, upcoming bills, pay delay, usable total) without mutating session', () => {
    const before = structuredClone(paydayExampleSession)

    const short = matchLocalClarification('When do I run short?', paydayExampleSession, null)
    expect(short?.kind).toBe('local')
    if (short?.kind === 'local') {
      expect(short.heading).toBe('Your first short day')
      expect(short.lines.join(' ')).toContain('short')
    }

    const long = matchLocalClarification('How long will my money last?', paydayExampleSession, null)
    expect(long?.kind).toBe('local')
    if (long?.kind === 'local') expect(long.heading).toBe('How long your money lasts')

    const bills = matchLocalClarification('What bill is due next?', paydayExampleSession, null)
    expect(bills?.kind).toBe('local')
    if (bills?.kind === 'local') expect(bills.heading).toBe('Upcoming bills in your plan')

    const delay = matchLocalClarification('What if my pay is 3 days late?', paydayExampleSession, null)
    expect(delay?.kind).toBe('local')
    if (delay?.kind === 'local') {
      expect(delay.heading).toBe('If pay is 3 days late')
      expect(delay.lines.join(' ')).toContain('Your plan hasn’t changed.')
    }

    const directDelay = evaluatePayDelayForWren(emptySession, 4)
    expect(directDelay.kind).toBe('local')
    if (directDelay.kind === 'local') expect(directDelay.heading).toBe('If expected pay is 4 days late')

    const usable = matchLocalClarification('What is my usable total?', paydayExampleSession, null)
    expect(usable?.kind).toBe('local')
    if (usable?.kind === 'local') expect(usable.lines.join(' ')).toContain('Known usable money today')

    // On an empty session, live plan queries fall back cleanly to null so guide entries answer.
    expect(matchLocalClarification('When do I run short?', emptySession, null)).toBeNull()
    expect(paydayExampleSession).toEqual(before)
  })

  test('instant topic filter ranks current screen topics and limits duplicates', () => {
    const hits = filterTopics('passphrase', 'continue', 4)
    expect(hits.some((entry) => entry.id === 'G-PASSPHRASE')).toBe(true)
    const chips = hits.map((entry) => entry.chip)
    expect(new Set(chips).size).toBe(chips.length)
  })
})
