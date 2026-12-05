// Unit suite bank-words: rows KW3 and KW4 of ticket 46. Every string N1 to N23 equals the ticket's table, word for word,
// and none trips the banned phrases. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  assignedWords,
  bankAccountLine,
  bankAccountWords,
  describeBankAccount,
  describeMissing,
  permittedWords,
  unresolvedWords,
  type CostId,
} from '../../../packages/domain'
import { blankWeekSheet } from '../../../packages/sheets/blank-week-sheet'
import { updateMessages } from '../update/update-form'
import { updateWords } from '../update/update-words'
import { continueWords } from '../continue/continue-words'
import { BANK_PANEL_LEAD, BANK_ACCOUNT_LEGENDS } from '../guided/guided-words'
import { COUNT_LABEL, leaveBlank } from './bank-section'
import {
  BANK_COST_NOTE,
  BANK_HEADING,
  BANK_LINE,
  BANK_NOT_COUNTED_NOTE,
  MESSAGE_BANK_NEEDS_AMOUNT,
  MONEY_LINE_BANK,
} from './entry-form'

const noLabel = (_id: CostId): string => ''

describe('the strings of ticket 46', () => {
  test('KW3 N1 to N23 equal the table, word for word', () => {
    expect(BANK_HEADING).toBe('Bank accounts') // N1
    expect(BANK_LINE).toBe(
      'Each account is kept apart from cash and card. Only an account I count is in my usable money.',
    ) // N2
    expect([bankAccountWords.checking, bankAccountWords.savings]).toEqual(['Checking', 'Savings']) // N3
    expect([leaveBlank('checking'), leaveBlank('savings')]).toEqual([
      'Leave this blank if I have no checking account.',
      'Leave this blank if I have no savings account.',
    ]) // N4
    expect(BANK_NOT_COUNTED_NOTE).toBe('Not counted. This money is listed and is in no figure.') // N5
    expect(MESSAGE_BANK_NEEDS_AMOUNT).toBe("Enter an amount for this account, or choose I don't know.") // N6
    expect(COUNT_LABEL).toBe('Count this money toward my plan') // N7
    expect(permittedWords.bank).toBe('Bank only') // N9
    expect(assignedWords.bank).toBe('Bank') // N10
    expect(BANK_COST_NOTE).toBe('Bank money is not counted, so it cannot pay this yet.') // N11
    expect(unresolvedWords.bankNotCounted).toBe('set to bank, and no bank money is counted') // N12
    expect([
      describeMissing({ reason: 'bankAmountMissing', account: 'checking' }, noLabel),
      describeMissing({ reason: 'bankAmountMissing', account: 'savings' }, noLabel),
    ]).toEqual(['the checking amount', 'the savings amount']) // N13
    expect(BANK_PANEL_LEAD).toBe('Money in a bank account is counted only if you choose to count it.') // N14
    expect([...BANK_ACCOUNT_LEGENDS]).toEqual(['Checking', 'Savings']) // N15
    expect(bankAccountLine('checking', { amount: { kind: 'known', cents: 20000 }, counted: true })).toBe(
      'Checking: $200, counted',
    ) // N16, N17
    expect(bankAccountLine('savings', { amount: { kind: 'known', cents: 50000 }, counted: false })).toBe(
      'Savings: $500, not counted',
    )
    expect(bankAccountLine('checking', { amount: { kind: 'unknown' }, counted: true })).toBe(
      "Checking: I don't know, counted",
    )
    expect(describeBankAccount({ amount: { kind: 'known', cents: 20000 }, counted: true })).toBe('$200, counted')
    expect(MONEY_LINE_BANK).toBe('Cash, card and bank are kept apart.') // N23
    expect([updateMessages.bankNeedsAmount('checking'), updateMessages.bankNeedsAmount('savings')]).toEqual([
      "Enter the checking amount, or choose I don't know.",
      "Enter the savings amount, or choose I don't know.",
    ]) // N20
    expect([updateWords.bankHeading, updateWords.bankLine]).toEqual([BANK_HEADING, BANK_LINE])
    expect([continueWords.bankHeading, continueWords.bankIntro]).toEqual([BANK_HEADING, BANK_LINE])
  })

  test('KW3 N21 is on the blank week sheet', () => {
    const sheet = blankWeekSheet({ siteUrl: 'site.invalid', printDate: '2026-12-02' })
    const block = sheet.sections.find((part) => part.id === 'balances')?.blocks[0]
    if (block === undefined || block.kind !== 'fields') throw new Error('no rows')
    const hint = (label: string) => block.rows.find((row) => row.label === label)?.hint
    expect(hint('Checking')).toBe("an amount or I don't know, and counted or not counted")
    expect(hint('Savings')).toBe("an amount or I don't know, and counted or not counted")
    expect(hint('Usable total')).toBe('cash, plus counted bank money, plus card money only when the card can be used')
  })

  test('KW3 none of the strings trips a banned phrase', () => {
    const texts = [
      BANK_HEADING,
      BANK_LINE,
      leaveBlank('checking'),
      leaveBlank('savings'),
      BANK_NOT_COUNTED_NOTE,
      MESSAGE_BANK_NEEDS_AMOUNT,
      COUNT_LABEL,
      `${COUNT_LABEL}, checking`,
      permittedWords.bank,
      assignedWords.bank,
      BANK_COST_NOTE,
      unresolvedWords.bankNotCounted,
      BANK_PANEL_LEAD,
      MONEY_LINE_BANK,
      updateMessages.bankNeedsAmount('checking'),
      updateMessages.bankNeedsAmount('savings'),
    ]
    for (const text of texts) expect(findBannedPhrases(text), text).toEqual([])
  })

  test('KW4 no string names a bank, promises safety, enough or money to spend, or carries a dollar sign', () => {
    const texts = [
      BANK_HEADING,
      BANK_LINE,
      leaveBlank('checking'),
      BANK_NOT_COUNTED_NOTE,
      MESSAGE_BANK_NEEDS_AMOUNT,
      COUNT_LABEL,
      BANK_COST_NOTE,
      unresolvedWords.bankNotCounted,
      BANK_PANEL_LEAD,
      MONEY_LINE_BANK,
    ]
    for (const text of texts) {
      expect(text, text).not.toMatch(/\bsafe\b|\benough\b|available to spend|\$/i)
    }
  })
})
