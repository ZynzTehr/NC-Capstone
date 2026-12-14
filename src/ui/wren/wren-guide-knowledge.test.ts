// src/ui/wren/wren-guide-knowledge.test.ts
// Verifies 100% prototype topic coverage in Wren without overriding safety refusals (OO1-OO4)
// or pinned ticket-58 Entries, and checks wording invariants (banned phrases, no working name, no schemes).
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config'
import { findBannedPhrases } from '../../packages/content/banned-phrases'
import { emptySession, paydayExampleSession } from '../../packages/domain'
import { answerFor, guardFor } from './match'
import type { WrenScreen } from './targets'
import {
  GUIDE_KNOWLEDGE_COUNT,
  GUIDE_KNOWLEDGE_ROWS,
  matchGuideKnowledge,
  matchSpecificGuideTopic,
} from './wren-guide-knowledge'

describe('Wren guide knowledge coverage', () => {
  test('covers every prototype topic across release card, fees, banking, plan, pay, privacy, hardship, food, credit, child support, and 211', () => {
    expect(GUIDE_KNOWLEDGE_COUNT).toBeGreaterThanOrEqual(65)
    const cases: readonly { q: string; expectText: string; screen?: WrenScreen }[] = [
      // Start, budget, practice, trials
      { q: 'Where do I begin?', expectText: 'Food today', screen: 'start' },
      { q: 'How long will my money last?', expectText: 'Money by day' },
      { q: 'Can I try it first?', expectText: 'made-up numbers', screen: 'start' },
      { q: 'try a price', expectText: 'leaves your plan unchanged' },
      { q: 'What counts as cash?', expectText: 'bills and coins' },
      // Release card, ATM fees, cash out, PIN, lost/blocked card
      { q: 'What balance do I enter?', expectText: 'spend on the card now' },
      { q: 'How do I check my card balance?', expectText: 'back of your release card' },
      { q: 'Which kind of card do I have?', expectText: 'holds money given to you' },
      { q: 'Why are there two ATM fees?', expectText: 'card company and the ATM owner' },
      { q: 'What if I don’t know an ATM fee?', expectText: 'Leave an unknown fee blank' },
      { q: 'Where do I add my card fees?', expectText: 'choose Fees' },
      { q: 'How could I pay less in fees?', expectText: 'for free' },
      { q: 'Can I decide how much cash to take later?', expectText: 'leave the cash amount blank' },
      { q: 'Do I include what I bought?', expectText: 'just the card fee' },
      { q: 'What is a maintenance fee?', expectText: 'keeping a card open' },
      { q: 'What if the fee already came out?', expectText: 'already reflects a fee' },
      { q: 'When can I count a check as cash?', expectText: 'once you have cashed it' },
      { q: 'What if I forgot my PIN?', expectText: 'never type it' },
      { q: 'How do I get help with my PIN without a phone?', expectText: 'library or community worker' },
      { q: 'What if my card is missing?', expectText: 'block the card' },
      { q: 'locked card', expectText: 'leaves the card out' },
      // Bank accounts
      { q: 'Can I move the money to my bank?', expectText: 'transfer your balance' },
      { q: 'Which bank balance do I use?', expectText: 'available balance' },
      { q: 'Do I need a bank account?', expectText: 'without a bank account' },
      { q: 'What if the bank turned me down?', expectText: 'checking account report' },
      { q: 'Can I open an account without a permanent address?', expectText: 'separate mailing address' },
      // Spending plan, calendar, bills, paydays
      { q: 'I’ve already spent some today.', expectText: 'still left to pay today' },
      { q: 'Why keep cash and cards separate?', expectText: 'short on cash' },
      { q: 'How is my total added up?', expectText: 'usable total' },
      { q: 'What’s left out of my total?', expectText: 'stays out of your totals' },
      { q: 'Why did my plan end date change?', expectText: '180 days' },
      { q: 'Why are there two pay dates?', expectText: 'Pay expected' },
      { q: 'What does “With pay” include?', expectText: 'Without pay' },
      { q: 'What is take-home pay?', expectText: 'after taxes' },
      { q: 'Can I leave the pay amount blank?', expectText: 'stays out of your totals' },
      { q: 'What if payday is late?', expectText: 'preview a delay' },
      { q: 'Can I use a pending payment?', expectText: 'clears' },
      { q: 'When does a paper check count?', expectText: 'paper checks' },
      { q: 'What if I never get paid?', expectText: 'Without pay' },
      { q: 'Why are there two amounts?', expectText: 'never today’s usable total' },
      { q: 'two balances', expectText: 'Today starts with usable money' },
      { q: 'Is this money already in my balance?', expectText: 'No, add it' },
      { q: 'Did my pay come in?', expectText: 'cannot see your bank account' },
      { q: 'How do I change my plan?', expectText: 'Update my plan' },
      { q: 'How do I add a bill that repeats?', expectText: 'Add a repeating cost' },
      { q: 'Where do one-time costs go?', expectText: 'Bills & other expenses' },
      { q: 'What is the minimum payment?', expectText: 'least your credit card company asks' },
      { q: 'What if I paid a bill already?', expectText: 'Review bills' },
      { q: 'What are daily costs?', expectText: 'typical day' },
      { q: 'What do the calendar numbers mean?', expectText: 'Money by day' },
      { q: 'What bill is due next?', expectText: 'Money by day' },
      { q: 'What’s left after all my bills?', expectText: 'Money by day' },
      { q: 'What about tomorrow?', expectText: 'Without pay' },
      { q: 'What does the shortage mean?', expectText: 'cover the costs listed' },
      { q: 'What should I check?', expectText: 'Check only the lines that fit you' },
      // Hardship & credit card calls
      { q: 'What is a payment pause?', expectText: 'forbearance' },
      { q: 'Does this contact the company?', expectText: 'never calls, emails, or sends a message' },
      { q: 'Can I skip a payment while I wait?', expectText: 'original payment' },
      { q: 'Will the company agree?', expectText: 'cannot predict' },
      // Food, benefits, bills, proof, household, gross
      { q: 'How can I find food without a phone?', expectText: '211' },
      { q: 'What if I can’t call?', expectText: '211.org' },
      { q: 'How do I apply for food benefits?', expectText: 'Food benefits' },
      { q: 'Can I apply for food benefits without a permanent address?', expectText: 'agency decides' },
      { q: 'Where can I get help with bills?', expectText: 'Bill help' },
      { q: 'What documents might I need?', expectText: 'Keep your interview' },
      { q: 'Who counts in my household?', expectText: 'buy and prepare meals' },
      { q: 'What does before taxes mean?', expectText: 'gross income' },
      // Human help, ID, advisors
      { q: 'What if I don’t have ID?', expectText: '211' },
      { q: 'Can I talk to a person?', expectText: '211' },
      { q: 'Need shelter tonight', expectText: '211' },
      { q: 'What does fiduciary mean?', expectText: 'put your interests first' },
      { q: 'Can I get free help planning my money?', expectText: 'nonprofit credit counseling' },
      // Credit reports, child support, unfamiliar accounts, identity, freezes, legal limits
      { q: 'How do I read a credit report?', expectText: 'names and addresses' },
      { q: 'What does 30 mean on the report?', expectText: '30 days late' },
      { q: 'Why is the balance different?', expectText: 'date next to the reported balance' },
      { q: 'What if my address is wrong?', expectText: 'Never type your real address' },
      { q: 'Where do I get a free credit report?', expectText: 'AnnualCreditReport.com' },
      { q: 'Is a report the same as a credit score?', expectText: 'calculated from information' },
      { q: 'mistake on my report', expectText: 'correct an error' },
      { q: 'What if I don’t recognize an account?', expectText: 'cannot tell whether an account' },
      { q: 'What if someone used my name?', expectText: 'IdentityTheft.gov' },
      { q: 'my credit is frozen', expectText: 'still use the money in your bank account' },
      { q: 'What if child support built up while I was away?', expectText: 'cannot tell you what you owe' },
      { q: 'Can Wren answer a legal question?', expectText: 'cannot give legal advice' },
      // Saving, privacy, shared device, passphrase, QR, handwritten, worksheet, notes, example, Wren
      { q: 'Will my work still be here?', expectText: 'encrypted personal-device saving' },
      { q: 'Who can see my entries?', expectText: 'Anyone with this tab open' },
      { q: 'How do I leave a shared computer?', expectText: 'Clear entries' },
      { q: 'I forgot my passphrase', expectText: 'cannot recover' },
      { q: 'How do I open a saved plan?', expectText: 'Continue my work' },
      { q: 'How do I use a handwritten plan?', expectText: 'only the bills still due' },
      { q: 'How do I use this sheet?', expectText: 'carry what is left' },
      { q: 'What’s in the QR code?', expectText: 'Scan a code' },
      { q: 'are you a chatbot', expectText: 'not AI' },
      { q: 'How do I leave the example?', expectText: 'Start my own plan' },
      { q: 'What can I put in my notes?', expectText: 'Record what happened' },
    ]
    for (const item of cases) {
      const scr = item.screen ?? 'picture'
      const hit =
        matchSpecificGuideTopic(item.q, scr, paydayExampleSession) ??
        matchGuideKnowledge(item.q, scr, paydayExampleSession)
      expect(hit, item.q).not.toBeNull()
      if (hit?.kind === 'local') {
        expect(hit.lines.join(' '), item.q).toContain(item.expectText)
      }
    }
  })

  test('handles contractions, spacing variants, and single-letter typos', () => {
    const cases: readonly { q: string; expectText: string }[] = [
      { q: 'cannot call', expectText: '211.org' },
      { q: 'do not have id', expectText: '211' },
      { q: 'pay day is late', expectText: 'preview a delay' },
      { q: 'forebearance', expectText: 'forbearance' },
      { q: 'forbarance', expectText: 'forbearance' },
      { q: 'check my card balnce', expectText: 'back of your release card' },
      { q: 'fiduicary', expectText: 'put your interests first' },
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

  test('never intercepts safety guard words (OO1-OO4), normalized guard typos, or gibberish', () => {
    expect(guardFor('do i owe this')).toBe('OO1')
    expect(guardFor('am i eligible for food')).toBe('OO2')
    expect(guardFor('is this a scam')).toBe('OO3')
    expect(guardFor('should i sue')).toBe('OO4')
    expect(matchSpecificGuideTopic('am i elgible for food benefits', 'routes', emptySession)).toBeNull()
    expect(matchGuideKnowledge('am i elgible for food benefits', 'routes', emptySession)).toBeNull()
    expect(matchSpecificGuideTopic('xyzzy', 'enter', emptySession)).toBeNull()
    expect(matchGuideKnowledge('xyzzy', 'enter', emptySession)).toBeNull()
  })

  test('obeys authored-content banned-phrase guard, Product Invariant #8 (no working name), and no URI schemes', () => {
    const schemeRe = new RegExp(['https?', 'tel', 'mailto', 'sms'].map((scheme) => `${scheme}:`).join('|'), 'i')
    for (const row of GUIDE_KNOWLEDGE_ROWS) {
      const combined = `${row.heading}. ${row.body}`
      expect(findBannedPhrases(combined), row.heading).toEqual([])
      expect(combined.toLowerCase(), row.heading).not.toContain(name.toLowerCase())
      expect(combined, row.heading).not.toMatch(schemeRe)
    }
  })

  test('pinned ticket-58 prompts used by E2E suites still reach their exact Entries', () => {
    const pinned: readonly { q: string; screen: WrenScreen; id: string }[] = [
      { q: 'what is day 1', screen: 'enter', id: 'W13' },
      { q: 'what does day 1 mean', screen: 'enter', id: 'W13' },
      { q: 'plan end', screen: 'enter', id: 'W18' },
      { q: 'red circle', screen: 'picture', id: 'W26' },
      { q: 'skip questions', screen: 'enter', id: 'W12' },
      { q: 'what is on my week sheet', screen: 'week-sheet', id: 'W45' },
      { q: 'bank', screen: 'start', id: 'W17' },
      { q: 'clear my work', screen: 'picture', id: 'W52' },
      { q: 'zip code', screen: 'food', id: 'W55' },
      { q: 'what should i not type', screen: 'about', id: 'W58' },
      { q: 'who are you', screen: 'about', id: 'W01' },
      { q: 'is anything saved', screen: 'about', id: 'W02' },
      { q: 'print', screen: 'picture', id: 'W34' },
      { q: 'print a sheet', screen: 'picture', id: 'W34' },
      { q: 'cash from the card', screen: 'enter', id: 'W24' },
      { q: 'add a cost', screen: 'enter', id: 'W23' },
      { q: 'What does Pay expected mean?', screen: 'picture', id: 'W32' },
      { q: 'how do i get this on my phone', screen: 'continue', id: 'W70' },
      { q: 'how do i move my work to my phone', screen: 'picture', id: 'W70' },
      { q: 'can i save a pdf', screen: 'week-sheet', id: 'W71' },
      { q: 'i have no printer', screen: 'week-sheet', id: 'W72' },
      { q: 'where can i print', screen: 'sheet', id: 'W72' },
      { q: 'how do i use my code', screen: 'continue', id: 'W73' },
      { q: 'my code is not working', screen: 'continue', id: 'W74' },
      { q: 'numbered values', screen: 'continue', id: 'W50' },
    ]
    for (const item of pinned) {
      expect(matchSpecificGuideTopic(item.q, item.screen, emptySession), item.q).toBeNull()
      expect(answerFor(item.q, item.screen), item.q).toMatchObject({ kind: 'entry', id: item.id })
    }
  })
})
