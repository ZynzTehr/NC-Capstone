// src/packages/content/records/credit-debt.ts
// Ticket 57. Every line is written by the site or read at the page of the record's links (the ticket's Strings table).
import type { CreditRouteRecord } from '../types.ts'
import { creditReadsConfirmed } from './credit-gate.ts'

export const creditDebtRecord: CreditRouteRecord = {
  kind: 'creditRoute',
  id: 'credit-debt',
  version: 1,
  owner: 'project owner',
  primarySource: 'cfpb-time-limit',
  links: [
    {
      id: 'cfpb-time-limit',
      label: 'Consumer Financial Protection Bureau: What is a statute of limitations on a debt?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-statute-of-limitations-on-a-debt-en-1389/',
    },
    {
      id: 'cfpb-collector-notice',
      label:
        "Consumer Financial Protection Bureau: What information does a debt collector have to give me about a debt I'm being asked to pay?",
      url: 'https://www.consumerfinance.gov/ask-cfpb/what-information-does-a-debt-collector-have-to-give-me-about-a-debt-im-being-asked-to-pay-en-331/',
    },
    {
      id: 'cfpb-dispute',
      label: 'Consumer Financial Protection Bureau: How do I dispute an error on my credit report?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/',
    },
  ],
  checked: '2026-12-06',
  status: 'currentGuidance',
  applicability: {
    state: null,
    county: null,
    facility: null,
    program: null,
    channels: [],
  },
  tier: 'maintainedGuide',
  withdrawn: !creditReadsConfirmed,
  title: 'A debt I do not know',
  doneWhat: 'finding out what a debt is before you answer it',
  steps: [
    {
      kind: 'text',
      heading: 'Find out first',
      lines: [
        'A line you do not know is not always a mistake, and not always someone else using your name. It can be an old debt, a debt passed to a new collector, or a mix-up.',
        'The CFPB says most states have a time limit of between three and six years, and some are longer.',
      ],
      caution:
        'Before you pay or reply: the CFPB says that making a partial payment on an old debt, or acknowledging that you owe it, may restart the time period for legal action. Find out what the debt is first.',
      box: {
        agency: 'Consumer Financial Protection Bureau (CFPB)',
        what: 'Explains time limits on old debts. They differ by state.',
        linkText: 'Read the CFPB page on time limits',
        link: 'cfpb-time-limit',
      },
    },
    {
      kind: 'text',
      heading: 'Write down what it says',
      lines: [
        'Copy four things from your own report onto paper.',
        'Do not copy account numbers onto this site. This section has no box for them.',
      ],
      list: [
        'Who says it is due, and who is collecting it now.',
        'When it began.',
        'The amount listed.',
        'Where it stands today.',
      ],
      prompt: 'Want to see where these sit on a report?',
      sideways: [
        {
          label: 'Show me a sample report',
          route: 'credit-report',
          step: 3,
        },
      ],
    },
    {
      kind: 'text',
      heading: 'Ask the collector for proof',
      lines: [
        'The CFPB says a debt collector must send you a notice about the debt with its first contact or within five days of it, with an end date for a 30 day window to dispute the debt in writing.',
        'The CFPB says that if you ask in writing within that window, the collector must pause collecting the amount you are disputing until it has responded.',
        'This site does not write the request for you. The CFPB page says what you can ask for.',
      ],
      box: {
        agency: 'Consumer Financial Protection Bureau (CFPB)',
        what: 'Explains what a collector has to tell you about a debt.',
        linkText: 'Read about asking for proof',
        link: 'cfpb-collector-notice',
      },
    },
    {
      kind: 'text',
      heading: 'Ask the credit bureau to look again',
      lines: [
        'If a line looks wrong, the CFPB says to start by telling the credit bureau that shows it, and that the bureau must investigate your dispute. It also says the company that supplied the information generally must investigate and respond within 30 days.',
        'A dispute asks for a check. It does not promise the line will come off.',
      ],
      box: {
        agency: 'Consumer Financial Protection Bureau (CFPB)',
        what: 'Explains how to dispute an error with a credit bureau, with online, mail and phone options for each one.',
        linkText: 'Read how to dispute a line',
        link: 'cfpb-dispute',
      },
      prompt: 'Looks like it was never yours?',
      sideways: [
        {
          label: 'I think someone used my name',
          route: 'credit-identity',
          step: 1,
        },
      ],
    },
  ],
  related: ['credit-report', 'credit-identity'],
}
