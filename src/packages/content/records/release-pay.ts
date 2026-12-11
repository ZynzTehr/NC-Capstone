// src/packages/content/records/release-pay.ts
import type { CardExampleRecord } from '../types.ts'

export const releasePayRecord: CardExampleRecord = {
  kind: 'cardExample',
  id: 'release-pay',
  version: 1,
  owner: 'project owner',
  primarySource: 'release-pay-site',
  links: [{ id: 'release-pay-site', label: 'Release Pay: official site', url: 'https://releasepay.com/' }],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: null,
    county: null,
    facility: null,
    program: 'Release Pay',
    channels: ['online', 'phone', 'check', 'ach'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  programName: 'Release Pay',
  issuer: 'Release Pay',
  scope: 'The Release Pay public website. This site has not matched it to any facility or state.',
  agreementId: null,
  agreementVersion: null,
  agreementDate: null,
  provisions: [
    {
      heading: 'How to ask for the balance',
      lines: [
        'The public site offers a check or an ACH transfer at no cost, online or by phone.',
        'A mailed check does not show that a request can be made by mail.',
      ],
    },
  ],
  questions: [
    'How would the money be delivered to me, by check or by ACH, and where would it go?',
    'Which bank would an ACH transfer need, and what bank details would I give?',
    'What will they ask me to confirm about who I am before they act on my request?',
    'How long is it from my request until the money is usable?',
  ],
}
