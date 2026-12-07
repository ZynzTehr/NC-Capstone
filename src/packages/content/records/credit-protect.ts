// src/packages/content/records/credit-protect.ts
// Ticket 57. Every line is written by the site or read at the page of the record's links (the ticket's Strings table).
import type { CreditRouteRecord } from '../types.ts'

export const creditProtectRecord: CreditRouteRecord = {
  kind: 'creditRoute',
  id: 'credit-protect',
  version: 1,
  owner: 'project owner',
  primarySource: 'ftc-freezes-alerts',
  links: [
    {
      id: 'ftc-freezes-alerts',
      label: 'Federal Trade Commission: What to know about credit freezes and fraud alerts',
      url: 'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
    },
    {
      id: 'cfpb-free-reports',
      label: 'Consumer Financial Protection Bureau: How do I get a free copy of my credit reports?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-a-free-copy-of-my-credit-reports-en-5/',
    },
    {
      id: 'cfpb-key-terms',
      label: 'Consumer Financial Protection Bureau: Credit reports and scores: key terms',
      url: 'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/answers/key-terms/',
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
  withdrawn: false,
  title: 'Protect my name',
  doneWhat: 'watching your reports and, if you choose, freezing your credit',
  steps: [
    {
      kind: 'text',
      heading: 'Look at your reports now and then',
      lines: [
        'The CFPB says you can see a free report from each bureau once a week, online. A look every few months shows if anything new has appeared.',
      ],
      sideways: [
        {
          label: 'Show me how to get my reports',
          route: 'credit-report',
          step: 1,
        },
      ],
    },
    {
      kind: 'text',
      heading: 'Think about a free credit freeze',
      lines: [
        'The CFPB says a credit freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift.',
        'A fraud alert is different. The CFPB says it requires creditors who check your report to take steps to verify your identity. The FTC says an initial fraud alert lasts one year and can be renewed.',
      ],
      box: {
        agency: 'Federal Trade Commission (FTC)',
        what: 'Explains credit freezes and fraud alerts.',
        linkText: 'Read the FTC page',
        link: 'ftc-freezes-alerts',
      },
    },
    {
      kind: 'text',
      heading: 'Stay with the official routes',
      lines: [
        'The CFPB says your reports from the three bureaus are free. The FTC says there is no cost to place or lift a credit freeze.',
        "Each step in this section names the agency that runs it, and links to that agency's own site.",
      ],
    },
  ],
  related: ['credit-report', 'credit-identity'],
}
