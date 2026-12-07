// src/packages/content/records/credit-reader.ts
// Ticket 57. The reader: the parts of a credit report on a fictional sample, and six words. Every line is written by the site
// or read at the page of the record's links (the ticket's Strings table). The second sentence of the collections part and its
// note on time limits are held until the owner's source reads confirm them (see credit-gate.ts).
import type { CreditReaderRecord } from '../types.ts'
import { creditReadsConfirmed } from './credit-gate.ts'

/** The first sentence of the collections part, which the CFPB's page states for itself. */
const FIRST_COLLECTIONS = 'The CFPB says missed payments and debts sent to collections are listed here.'
/** Held until the owner's reads confirm the CFPB's line on child support (F2) and on time limits (F4). */
const HELD_COLLECTIONS = `${FIRST_COLLECTIONS} It also says a government agency can report overdue child support, and it can show up here.`
const HELD_TIME_LIMIT =
  'The CFPB says many states have a time limit for legal action on an old debt, most of them three to six years. It differs by state. This site works out no dates.'

export const creditReaderRecord: CreditReaderRecord = {
  kind: 'creditReader',
  id: 'credit-reader',
  version: 1,
  owner: 'project owner',
  primarySource: 'cfpb-credit-report',
  links: [
    {
      id: 'cfpb-credit-report',
      label: 'Consumer Financial Protection Bureau: What is a credit report?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-report-en-309/',
    },
    {
      id: 'cfpb-key-terms',
      label: 'Consumer Financial Protection Bureau: Credit reports and scores: key terms',
      url: 'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/answers/key-terms/',
    },
    {
      id: 'cfpb-dispute',
      label: 'Consumer Financial Protection Bureau: How do I dispute an error on my credit report?',
      url: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/',
    },
    {
      id: 'ftc-freezes-alerts',
      label: 'Federal Trade Commission: What to know about credit freezes and fraud alerts',
      url: 'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
    },
    // F4 holds the line on time limits, which is drawn only once the owner's reads confirm it, so it is listed only then.
    ...(creditReadsConfirmed
      ? [
          {
            id: 'cfpb-time-limit',
            label: 'Consumer Financial Protection Bureau: What is a statute of limitations on a debt?',
            url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-statute-of-limitations-on-a-debt-en-1389/',
          },
        ]
      : []),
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
  sample: {
    tag: 'FICTIONAL: DANA',
    heading: 'Sample report',
    note: 'Made-up names and amounts. Yours will look different.',
    parts: [
      {
        id: 'details',
        name: 'Your details',
        whatItIs: 'Names, addresses and phone numbers that were reported to the bureau, including past ones.',
        lines: [
          'Name: Dana Sample',
          'Past name: D. Sample',
          'Address: 100 Example Road, Sampleton',
          'Past address: 7 Placeholder Lane, Sampleton',
        ],
        lookFor: [
          'A name you have never used.',
          'An address where you never lived.',
          'An old or wrong address can be plain out-of-date information. It is a question, not a finding.',
        ],
      },
      {
        id: 'accounts',
        name: 'Accounts',
        whatItIs:
          'Each line is an account a lender reported: who it is with, what kind it is, when it opened and closed, the balance and where it stands.',
        lines: [
          'Example Bank card, opened 2014, closed, balance $0',
          'Sample Auto Loan, opened 2016, paid, balance $0',
          'Placeholder Phone Co., opened 2018, open, balance $212',
        ],
        lookFor: [
          'A lender you do not know.',
          'A date that does not fit what you remember.',
          'A status that looks wrong.',
        ],
        mark: {
          line: 2,
          mark: '?',
          note: 'Dana does not know the last line, so she marks it with a ? in pencil. That makes it a question to look into, not an answer.',
        },
      },
      {
        id: 'collections',
        name: 'Collections',
        whatItIs: creditReadsConfirmed ? HELD_COLLECTIONS : FIRST_COLLECTIONS,
        lines: ['Example Recovery Co., first reported March 2019, amount listed $480, with a collector'],
        lookFor: [
          'Who the collector says the debt is for.',
          'The date it was first reported.',
          'The amount listed. Copy it as written.',
        ],
        ...(creditReadsConfirmed ? { note: HELD_TIME_LIMIT } : {}),
      },
      {
        id: 'public-records',
        name: 'Public records',
        whatItIs: 'Bankruptcies are listed here.',
        lines: ['None listed in this sample.'],
        lookFor: ['Anything you do not know about.'],
      },
      {
        id: 'who-looked',
        name: 'Who looked',
        whatItIs: 'Companies appear here when they asked to look at your report. The CFPB calls each one an inquiry.',
        lines: ['Sample Landlord Co., March 2026', 'Example Wireless, July 2025'],
        lookFor: [
          'A company you do not remember dealing with.',
          'A date from a time you were not applying for anything.',
        ],
        note: 'A line you do not remember is worth a question. It is not a conclusion.',
      },
    ],
    close:
      'Next to each line, mark one of three: I know it, not sure, I do not know it. An unfamiliar line is a reason to look closer. It is not proof of anything.',
    caution: 'Do not copy account numbers onto this site. This section has no box for them.',
    fictionalLine: 'This report is fictional. Nothing on it is yours.',
  },
  words: [
    {
      word: 'Credit bureau',
      meaning:
        'A company that keeps credit reports. Equifax, Experian and TransUnion are the three. The CFPB also calls them credit reporting companies.',
    },
    {
      word: 'Collection',
      meaning: 'A debt that was sent to a collector. It can be listed on your report.',
    },
    {
      word: 'Inquiry',
      meaning: 'A request to look at your credit file. Each company that asks to look is listed on your report.',
    },
    {
      word: 'Dispute',
      meaning:
        'Telling a credit bureau that a line on your report looks wrong. The CFPB says the bureau must investigate your dispute.',
    },
    {
      word: 'Freeze',
      meaning:
        'A security freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift.',
    },
    {
      word: 'Fraud alert',
      meaning:
        'A note on your file that makes creditors take steps to verify who you are. The FTC says an initial fraud alert lasts one year and can be renewed.',
    },
  ],
  wordsNote: 'The CFPB and the FTC explain these words. This list does not say what any line on your report is.',
}
