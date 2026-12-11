// src/packages/content/records/card-guide.ts
import type { CardGuideRecord } from '../types.ts'

export const cardGuideRecord: CardGuideRecord = {
  kind: 'cardGuide',
  id: 'card-guide',
  version: 1,
  owner: 'project owner',
  primarySource: 'agreements',
  links: [
    { id: 'agreements', label: 'Release-card agreement directory', url: 'https://juicefin.com/agreements/' },
    {
      id: 'cfpb-checklist',
      label: 'CFPB printable account checklist',
      url: 'https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_open-checking-savings_tool_2018-11.pdf',
    },
    { id: 'bank-on', label: 'Bank On directory of accounts', url: 'https://joinbankon.org/accounts/' },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: { state: null, county: null, facility: null, program: null, channels: [] },
  tier: 'maintainedGuide',
  withdrawn: false,
  defaultQuestion: 'How can I get my entire remaining balance without issuer fees?',
  intro: [
    'Use this page to ask your card company how to get the money left on a release card.',
    'It opens no account, closes no card and starts no transfer.',
    'Your own agreement decides what applies. A state or brand name does not.',
  ],
  asks: [
    'Which online, phone, mail, check, transfer or cash options apply to my card?',
    'What conditions apply before I use the card?',
    'What ID or address do they need from me?',
    'When does the money become usable?',
    'What third-party, travel or check-cashing costs could I face?',
  ],
  askNotes: [
    'Before you travel for a teller withdrawal, confirm that the branch accepts it, what it charges and what limits it sets.',
    'The name of the bank that issued a card does not show that you can walk in and get cash.',
  ],
  pending: [
    'A pending request, a transfer on its way or a check you cannot use yet adds no cash to what you can use today.',
    'A balance return is not income. Count the money only after it has really arrived and you have entered your balances again.',
    'After a card is frozen or closed, or after you ask for the balance back, check that the old card still works before you rely on it.',
    'This page does not recommend one order for taking money out. It does not promise a fee waiver.',
  ],
  bankIntro: [
    'A bank account is optional. It is separate from this site, and you do not need one for the basic help here.',
    'Compare three paths: keep an account you have, open one, or use a nonbank route you have checked.',
  ],
  bankTopics: [
    'What is the monthly fee, and what would waive it?',
    'Is there an opening deposit or a minimum balance?',
    'What are the ATM charges?',
    'What are the overdraft and not-enough-funds (NSF) fees?',
    'How can I get cash and checks, and are there holds on deposits?',
    'Which ID and proof of address do they accept?',
    'Is it open to me at a branch, online or without a phone?',
    'Does federal deposit insurance apply to the account?',
  ],
  bankNotes: [
    "A certified low-cost account may still charge for some uses. Approval is the institution's decision, and this page does not promise it.",
    'Show ID and address papers only to the institution. This site never asks for them.',
    'This page opens no account, closes no card and starts no transfer.',
  ],
  exampleIds: ['jpy8', 'release-pay'],
  bankLinks: ['cfpb-checklist', 'bank-on'],
}
