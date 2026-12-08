// src/packages/content/records/credit-identity.ts
// Ticket 57. Every line is written by the site or read at the page of the record's links (the ticket's Strings table).
import type { CreditRouteRecord } from '../types.ts'

export const creditIdentityRecord: CreditRouteRecord = {
  kind: 'creditRoute',
  id: 'credit-identity',
  version: 1,
  owner: 'project owner',
  primarySource: 'ftc-report-identity-theft',
  links: [
    {
      id: 'ftc-report-identity-theft',
      label: 'Federal Trade Commission: Report identity theft',
      url: 'https://www.ftc.gov/news-events/topics/identity-theft/report-identity-theft',
    },
    {
      id: 'identitytheft-gov',
      label: 'IdentityTheft.gov',
      url: 'https://www.identitytheft.gov/',
    },
    {
      id: 'ftc-freezes-alerts',
      label: 'Federal Trade Commission: What to know about credit freezes and fraud alerts',
      url: 'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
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
  title: 'Someone used my name',
  doneWhat: 'looking into it, reporting it if you believe it, and freezing your credit',
  steps: [
    {
      kind: 'text',
      heading: 'Look at your reports first',
      lines: [
        'A line you do not know is not proof that someone used your name. Look at your reports, then note anything that looks like it was never yours.',
      ],
      list: [
        'An account you never opened.',
        'A name or address you have never used.',
        'A company that looked at your report when you applied for nothing.',
      ],
      sideways: [
        {
          label: 'I need my reports',
          route: 'credit-report',
          step: 1,
        },
      ],
    },
    {
      kind: 'text',
      heading: 'If you believe it, report it at IdentityTheft.gov',
      lines: [
        "The FTC says IdentityTheft.gov is the federal government's one-stop resource to help people report and recover from identity theft. It has step-by-step guidance, checklists and sample letters.",
        "You answer its questions there, on the FTC's site. This site never sees your answers.",
      ],
      box: {
        agency: 'Federal Trade Commission (FTC)',
        what: 'The federal site for reporting identity theft and recovering from it.',
        linkText: 'Go to IdentityTheft.gov',
        link: 'identitytheft-gov',
      },
    },
    {
      kind: 'text',
      heading: 'Think about a free credit freeze',
      lines: [
        'The CFPB says a credit freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift a freeze, and that you contact all three bureaus.',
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
      heading: 'Keep your own paper',
      lines: [
        'Write down what you did, the date and who you spoke to. A page like this helps if you talk to a bureau or a collector later.',
      ],
    },
  ],
  related: ['credit-report', 'credit-protect'],
}
