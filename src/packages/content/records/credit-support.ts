// src/packages/content/records/credit-support.ts
// Ticket 57. Every line is written by the site or read at the page of the record's links (the ticket's Strings table).
import type { CreditRouteRecord } from '../types.ts'
import { creditReadsConfirmed } from './credit-gate.ts'

export const creditSupportRecord: CreditRouteRecord = {
  kind: 'creditRoute',
  id: 'credit-support',
  version: 1,
  owner: 'project owner',
  primarySource: 'ca-child-support',
  links: [
    {
      id: 'ca-child-support',
      label: 'California child support services',
      url: 'https://childsupport.ca.gov',
    },
    {
      id: 'cfpb-credit-report',
      label: 'Consumer Financial Protection Bureau: What is a credit report?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-report-en-309/',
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
    state: 'California',
    county: null,
    facility: null,
    program: null,
    channels: [],
  },
  tier: 'maintainedGuide',
  withdrawn: !creditReadsConfirmed,
  title: 'Child support, California',
  tag: 'California',
  doneWhat: 'asking the agency about your case',
  steps: [
    {
      kind: 'text',
      heading: 'Start with the child support agency',
      lines: [
        'California child support services says local child support agencies help get and change support orders, and collect, send and track payments.',
        'Only the agency and your court order say what is due. This site cannot.',
      ],
      fold: {
        summary: 'Not in California?',
        text: 'This route covers California only. This site has no steps for other states.',
      },
      box: {
        agency: 'California child support services',
        what: "The state's child support site. It explains what local child support agencies do.",
        linkText: 'Go to childsupport.ca.gov',
        link: 'ca-child-support',
      },
    },
    {
      kind: 'text',
      heading: 'Ask four plain questions',
      lines: ['Ask the agency, and write down the answers with the date you asked.'],
      list: [
        'Is there an order for me, and is it still active?',
        'Has anything changed on my case while I was away, and what should I do next?',
        'What past-due amount, if any, do you have on record?',
        'My work or pay has changed. How do I ask for a change to the order?',
      ],
      box: {
        agency: 'California child support services',
        what: 'Says what local child support agencies can and cannot do.',
        linkText: 'Read what agencies can do',
        link: 'ca-child-support',
      },
    },
    {
      kind: 'text',
      heading: 'See if it shows on your credit report',
      lines: [
        'Look at your reports to see whether anything about child support is listed. It may be, or it may not. The CFPB says a government agency can report overdue child support, and it can appear with collection items.',
        'If a line looks wrong, ask the child support agency what it has on record. You can also ask the credit bureau to look at the line again.',
      ],
      box: {
        agency: 'Consumer Financial Protection Bureau (CFPB)',
        what: 'Explains what a credit report holds, including collection items.',
        linkText: 'Read what a credit report holds',
        link: 'cfpb-credit-report',
      },
      sideways: [
        {
          label: 'See how to get my reports',
          route: 'credit-report',
          step: 1,
        },
        {
          label: 'Ask a bureau to look again',
          route: 'credit-debt',
          step: 4,
        },
      ],
    },
  ],
  related: ['credit-report', 'credit-debt'],
}
