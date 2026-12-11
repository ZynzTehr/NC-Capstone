// src/packages/content/records/jpy8.ts
import type { CardExampleRecord } from '../types.ts'

export const jpy8Record: CardExampleRecord = {
  kind: 'cardExample',
  id: 'jpy8',
  version: 1,
  owner: 'project owner',
  primarySource: 'jpy8-agreement',
  links: [
    {
      id: 'jpy8-agreement',
      label: 'California-labeled card agreement, PDF',
      url: 'https://juicefin.com/wp-content/uploads/2025/12/JPY8-11122025-002.pdf',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: null,
    facility: null,
    program: 'JPY8',
    channels: ['phone', 'check', 'ach', 'teller'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  programName: 'JPY8',
  issuer: 'JPay',
  scope: 'A California-labeled card agreement.',
  agreementId: 'JPY8',
  agreementVersion: null,
  agreementDate: null,
  provisions: [
    {
      heading: 'Before first use: declining the agreement',
      lines: [
        'Section one offers a mailed check for declining the agreement.',
        'You ask by phone before any card use, and you need a valid residential address.',
      ],
    },
    {
      heading: 'After cancellation: the remaining balance',
      lines: [
        'Section twenty-five separately provides a check for the remaining balance after cancellation, and says ACH may be an alternative.',
        'It is a different provision from the one above.',
      ],
    },
    {
      heading: 'Teller withdrawals',
      lines: [
        'The issuer fee is zero dollars. Third-party charges, branch acceptance and limits still need checking.',
        'This site has not verified any named branch or any way to request by mail.',
      ],
    },
  ],
  questions: [
    'Is this the agreement that came with my card?',
    'Have I used the card yet? The first choice depends on it.',
    'Which check applies to me: declining the agreement, or after cancellation?',
    'Do I have a valid residential address to give?',
    'What does a teller withdrawal cost at the actual branch, and what are its limits?',
  ],
}
