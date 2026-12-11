// src/packages/content/records/hardship-template.ts
import type { HardshipRecord } from '../types.ts'

export const hardshipTemplateRecord: HardshipRecord = {
  kind: 'hardshipTemplate',
  id: 'hardship-request',
  version: 1,
  owner: 'project owner',
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'directoryEntry',
  applicability: {
    state: null,
    county: null,
    facility: null,
    program: 'credit card hardship request',
    channels: [],
  },
  tier: 'entryOnly',
  withdrawn: false,
  primarySource: 'cfpb-payment-difficulty',
  links: [
    {
      id: 'cfpb-payment-difficulty',
      label: 'CFPB payment difficulty guidance',
      url: 'https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/',
    },
    {
      id: 'cfpb-debt-collection',
      label: 'CFPB debt collection help',
      url: 'https://www.consumerfinance.gov/consumer-tools/debt-collection/',
    },
  ],
  cardLink: 'cfpb-payment-difficulty',
  helpLinks: ['cfpb-payment-difficulty', 'cfpb-debt-collection'],
  title: 'Ask about my card bill',
  intro: [
    "Ask my card's issuer for a temporary lower minimum payment on a current card bill.",
    'I contact the issuer myself, through its official channels. This site does not send, negotiate or file anything.',
    'The issuer decides. A lower minimum is not guaranteed.',
  ],
  defaultWording: [
    'I am contacting you about my credit card account. I am having trouble paying the full minimum right now.',
    'I would like to ask for a temporary lower minimum payment. The amount I can pay is on my sheet.',
    'Please tell me the dates it would apply, any fees or interest, and how the account would be reported. Please confirm the terms.',
  ].join('\n'),
  reasons: [
    { id: 'incomeLower', text: 'My income is lower than it was.' },
    { id: 'incomeNotStarted', text: 'My income has not started yet.' },
    { id: 'unexpectedCost', text: 'I have an unexpected cost.' },
  ],
  questions: [
    { id: 'dates', text: 'On what dates does the lower payment start and end?' },
    { id: 'requiredPayments', text: 'What payment is required on each due date while the lower payment applies?' },
    { id: 'interest', text: 'Does interest still build up while the lower payment applies?' },
    {
      id: 'fees',
      text: 'Will any fee be added during or after the lower payment? Ask for each amount and its date.',
    },
    { id: 'restrictions', text: 'Are there limits on using the card while the lower payment applies?' },
    {
      id: 'creditReporting',
      text: 'How will the account be reported to the credit bureaus while the lower payment applies?',
    },
    { id: 'catchUp', text: 'When the lower payment ends, what is owed then, and by what date?' },
    {
      id: 'confirmation',
      text: 'Will the issuer confirm these terms in writing or in my online account, and on what date?',
    },
  ],
  otherBill: {
    heading: 'Questions to ask about this bill',
    intro: 'This site has no steps or official links for other kinds of bills. These questions work for most bills.',
    questions: [
      'Who is this bill from, and how do I reach them using the contact details on the bill?',
      'What is the total due, and by what date?',
      'Can a smaller or later payment be arranged, and what would it cost?',
      'What happens if a payment is late?',
      'Can the terms be sent to me in writing?',
    ],
  },
  help: {
    notOriginalLine:
      "The request wording on this page is for my card's original issuer. This bill is from someone else, or I do not know who it is from, so the wording is not offered.",
    notCurrentLine:
      'The request wording on this page is for a current card bill. It is not offered for this kind of bill.',
    heading: 'Official help with this bill',
    lines: [
      'The Consumer Financial Protection Bureau publishes official guidance on credit card bills that are hard to pay and on debt collection. These are official starting points.',
      'This site does not tell me whether to pay, answer or respond to a bill. The bill is kept as I entered it and still counts in my money picture.',
    ],
  },
}
