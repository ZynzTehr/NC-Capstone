// src/packages/content/records/credit-report.ts
// Ticket 57. Every line is written by the site or read at the page of the record's links (the ticket's Strings table).
import type { CreditRouteRecord } from '../types.ts'

export const creditReportRecord: CreditRouteRecord = {
  kind: 'creditRoute',
  id: 'credit-report',
  version: 1,
  owner: 'project owner',
  primarySource: 'cfpb-free-reports',
  links: [
    {
      id: 'cfpb-free-reports',
      label: 'Consumer Financial Protection Bureau: How do I get a free copy of my credit reports?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-a-free-copy-of-my-credit-reports-en-5/',
    },
    {
      id: 'annualcreditreport',
      label: 'AnnualCreditReport.com',
      url: 'https://www.annualcreditreport.com/',
    },
    {
      id: 'ftc-freezes-alerts',
      label: 'Federal Trade Commission: What to know about credit freezes and fraud alerts',
      url: 'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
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
  title: 'See my credit report',
  doneWhat: 'getting and reading your free reports',
  steps: [
    {
      kind: 'text',
      heading: 'Use the one official site',
      lines: [
        'Equifax, Experian and TransUnion are the three credit bureaus. The CFPB points to AnnualCreditReport.com as the place to ask for your free reports, and says it is authorized by law.',
        'The official site may ask for an account, contact details or identity questions. Those are its own rules. This section never asks for your name, account numbers or documents.',
      ],
      box: {
        agency: 'AnnualCreditReport.com',
        what: 'The official place for your free credit reports.',
        linkText: 'Go to AnnualCreditReport.com',
        link: 'annualcreditreport',
      },
    },
    {
      kind: 'text',
      heading: 'Ask for all three',
      lines: [
        'The CFPB says you can see a free report from each of the three bureaus once a week, online.',
        'Take all three, one at a time. Print or write down what you need from each one, and keep the copies somewhere private.',
      ],
      box: {
        agency: 'Consumer Financial Protection Bureau (CFPB)',
        what: 'Explains your free reports and how often you can get them.',
        linkText: 'Read the CFPB page',
        link: 'cfpb-free-reports',
      },
    },
    {
      kind: 'reader',
      heading: 'Read it part by part',
      lines: [
        "A report has parts, and these are the CFPB's. Go through each one slowly, with a pencil, on your own copy.",
      ],
    },
    {
      kind: 'words',
      heading: 'The words a report uses',
      lines: ['These are the words you will meet on a report and on the official pages.'],
      prompt: 'Found a line you do not know?',
      sideways: [
        {
          label: 'I see a debt I do not know',
          route: 'credit-debt',
          step: 1,
        },
        {
          label: 'I think someone used my name',
          route: 'credit-identity',
          step: 1,
        },
      ],
    },
  ],
  related: ['credit-debt', 'credit-identity'],
}
