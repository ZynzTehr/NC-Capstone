// src/ui/wren/wren-guide-knowledge.test.ts
// Verifies full prototype topic coverage in Wren without overriding safety refusals (OO1-OO4) or pinned ticket-58 Entries.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, paydayExampleSession } from '../../packages/domain'
import { answerFor, guardFor } from './match'
import { GUIDE_KNOWLEDGE_COUNT, matchGuideKnowledge, matchSpecificGuideTopic } from './wren-guide-knowledge'

describe('Wren guide knowledge coverage', () => {
  test('covers release card, ATM fees, bank accounts, hardship, food, credit reports, child support, and human help', () => {
    expect(GUIDE_KNOWLEDGE_COUNT).toBeGreaterThanOrEqual(30)
    const cases: readonly { q: string; expectText: string }[] = [
      { q: 'Why are there two ATM fees?', expectText: 'card company and the ATM owner' },
      { q: 'How could I pay less in fees?', expectText: 'for free' },
      { q: 'What is a maintenance fee?', expectText: 'keeping a card open' },
      { q: 'What if I forgot my PIN?', expectText: 'never type it' },
      { q: 'What if my card is missing?', expectText: 'block the card' },
      { q: 'What if the bank turned me down?', expectText: 'checking account report' },
      { q: 'Can I open an account without a permanent address?', expectText: 'separate mailing address' },
      { q: 'What is a payment pause?', expectText: 'forbearance' },
      { q: 'Can I skip a payment while I wait?', expectText: 'original payment' },
      { q: 'How can I find food without a phone?', expectText: '211' },
      { q: 'Can I apply for food benefits without a permanent address?', expectText: 'agency decides' },
      { q: 'What does before taxes mean?', expectText: 'gross income' },
      { q: 'Who counts in my household?', expectText: 'buy and prepare meals' },
      { q: 'What does fiduciary mean?', expectText: 'put your interests first' },
      { q: 'What does 30 mean on the report?', expectText: '30 days late' },
      { q: 'Where do I get a free credit report?', expectText: 'AnnualCreditReport.com' },
      { q: 'Is a report the same as a credit score?', expectText: 'calculated from information' },
      { q: 'What if child support built up while I was away?', expectText: 'cannot tell you what you owe' },
      { q: 'Why are there two pay dates?', expectText: 'Pay expected' },
      { q: 'Can I use a pending payment?', expectText: 'clears' },
      { q: 'I forgot my passphrase', expectText: 'cannot recover' },
      { q: 'How do I leave a shared computer?', expectText: 'Clear entries' },
      { q: 'Need shelter tonight', expectText: '211' },
    ]
    for (const item of cases) {
      const hit =
        matchSpecificGuideTopic(item.q, 'picture', paydayExampleSession) ??
        matchGuideKnowledge(item.q, 'picture', paydayExampleSession)
      expect(hit, item.q).not.toBeNull()
      if (hit?.kind === 'local') {
        expect(hit.lines.join(' '), item.q).toContain(item.expectText)
      }
    }
  })

  test('never intercepts safety guard words (OO1-OO4) or gibberish', () => {
    expect(guardFor('do i owe this')).toBe('OO1')
    expect(guardFor('am i eligible for food')).toBe('OO2')
    expect(guardFor('is this a scam')).toBe('OO3')
    expect(guardFor('should i sue')).toBe('OO4')
    expect(matchSpecificGuideTopic('xyzzy', 'enter', emptySession)).toBeNull()
    expect(matchGuideKnowledge('xyzzy', 'enter', emptySession)).toBeNull()
  })

  test('pinned ticket-58 prompts used by E2E suites still reach their exact Entries', () => {
    const pinned: readonly { q: string; screen: 'start' | 'enter' | 'picture' | 'about'; id: string }[] = [
      { q: 'what is day 1', screen: 'enter', id: 'W13' },
      { q: 'plan end', screen: 'enter', id: 'W18' },
      { q: 'red circle', screen: 'picture', id: 'W26' },
      { q: 'skip questions', screen: 'enter', id: 'W12' },
      { q: 'bank', screen: 'start', id: 'W17' },
      { q: 'clear my work', screen: 'picture', id: 'W52' },
      { q: 'who are you', screen: 'about', id: 'W01' },
      { q: 'is anything saved', screen: 'about', id: 'W02' },
    ]
    for (const item of pinned) {
      expect(matchSpecificGuideTopic(item.q, item.screen, emptySession), item.q).toBeNull()
      expect(answerFor(item.q, item.screen), item.q).toMatchObject({ kind: 'entry', id: item.id })
    }
  })
})
