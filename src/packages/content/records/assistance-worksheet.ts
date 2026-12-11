// src/packages/content/records/assistance-worksheet.ts
import type { WorksheetRecord } from '../types.ts'

/** `count` rows of `cells` empty boxes. */
const boxes = (cells: number, count: number): null[][] =>
  Array.from({ length: count }, () => Array.from({ length: cells }, () => null))

export const assistanceWorksheetRecord: WorksheetRecord = {
  kind: 'worksheet',
  id: 'assistance-worksheet',
  version: 1,
  owner: 'project owner',
  primarySource: 'state-directory',
  links: [
    {
      id: 'state-directory',
      label: 'USAGov: state social services agencies',
      url: 'https://www.usa.gov/state-social-services',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'directoryEntry',
  applicability: { state: null, county: null, facility: null, program: null, channels: [] },
  tier: 'entryOnly',
  withdrawn: false,
  title: 'Blank assistance worksheet',
  sections: [
    {
      id: 'about',
      heading: 'About this worksheet',
      parts: [
        {
          kind: 'paragraph',
          text: 'Use this sheet to keep track of a food assistance application by hand. It is optional. It is not an official form, substitute proof, an eligibility decision or a confirmed appointment.',
        },
        {
          kind: 'paragraph',
          text: 'Submitted does not mean accepted. The agency decides eligibility and timing. This sheet asks for no name, case number or other identifying details. Add one by hand only if the agency needs it.',
        },
      ],
    },
    {
      id: 'dates',
      heading: 'Dates from my notice',
      parts: [
        { kind: 'paragraph', text: 'Copy these from the notice. Write not known for a date you do not have.' },
        {
          kind: 'rows',
          rows: [
            { label: 'Date I report that I filed', hint: 'As I report it' },
            { label: 'Date on the notice', hint: null },
            { label: 'Proof due date on the notice', hint: "Copied from the notice. This is the agency's date" },
          ],
        },
      ],
    },
    {
      id: 'items',
      heading: 'Items my notice asks for',
      parts: [
        {
          kind: 'paragraph',
          text: 'In each box write yes, no or not known. Each column is its own fact. Handed in is not accepted, and a request for help is not proof.',
        },
        {
          kind: 'table',
          caption: 'Requested items',
          columns: ['Item', 'Have it', 'Handed in', 'Need help', 'Receipt held', 'Agency accepted'],
          rows: boxes(6, 6),
        },
      ],
    },
    {
      id: 'unknowns',
      heading: 'Dates and receipts I do not have',
      parts: [
        {
          kind: 'paragraph',
          text: 'An unknown date, a missing receipt or no paystub does not stop you from writing down what you did. With no job or no wages, no paystub exists. Ask which evidence applies.',
        },
        { kind: 'writeIn', label: 'Dates I do not know, and receipts or items I do not have', lines: 3 },
      ],
    },
    {
      id: 'help',
      heading: 'Asking for help',
      parts: [
        { kind: 'paragraph', text: 'A request for help getting proof is a request. It is not proof.' },
        { kind: 'writeIn', label: 'What I asked for help with, who I asked, and when', lines: 3 },
        { kind: 'writeIn', label: 'The answer I received, and its date', lines: 3 },
      ],
    },
    {
      id: 'interview',
      heading: 'Interview',
      parts: [
        { kind: 'paragraph', text: 'Tick what you have been told. It is not a confirmed appointment.' },
        { kind: 'checklist', items: ['Interview not arranged', 'Interview requested', 'Interview scheduled'] },
        { kind: 'writeIn', label: 'What I was told about the interview, and who told me', lines: 1 },
      ],
    },
    {
      id: 'questions',
      heading: 'Questions to ask the agency',
      parts: [
        { kind: 'paragraph', text: 'Tick each question when you have asked it. Write the answer below.' },
        {
          kind: 'checklist',
          items: [
            'What other proof do you accept if I cannot get an item on my notice?',
            'How can I get help getting that proof?',
            'If I have no job or no wages, so there is no paystub, which evidence applies to me?',
            'Was my application screened for expedited handling? What was decided?',
            'How can I arrange an interview if I do not have a phone of my own?',
            'How can I receive notices if I do not have a phone of my own?',
          ],
        },
        { kind: 'writeIn', label: 'What I was told', lines: 3 },
      ],
    },
    {
      id: 'trip',
      heading: 'Before a trip',
      parts: [
        {
          kind: 'checklist',
          items: [
            'The exact service I need',
            'The opening hours',
            'Any holiday closures',
            'Copies to bring. I keep my originals',
            'How to follow up without a phone or another trip',
          ],
        },
        { kind: 'writeIn', label: 'What I found', lines: 1 },
      ],
    },
    {
      id: 'ways',
      heading: 'Ways to send proof or follow up',
      parts: [
        {
          kind: 'paragraph',
          text: 'This sheet does not say which of these your agency takes. Ask the agency. Write yes, no or not known in each box.',
        },
        {
          kind: 'table',
          caption: 'What each way needs',
          columns: ['Way', 'What it needs', 'I can use it'],
          rows: [
            ['Upload', 'A usable document file, and any portal access the agency requires', null],
            ['Fax', 'A fax machine I can reach, and a check of what it costs', null],
            ['Mail', 'The return envelope the agency supplied, or a confirmed verification address, and postage', null],
            ['Another visit', 'A way to travel, and an open service', null],
          ],
        },
      ],
    },
    {
      id: 'unresolved',
      heading: 'If I cannot use any of these',
      parts: [
        { kind: 'checklist', items: ['Access unresolved: I cannot use any of these ways yet'] },
        { kind: 'writeIn', label: 'What stands in the way', lines: 1 },
        {
          kind: 'paragraph',
          text: 'No answer is not a denial, a new application, a deadline extension or money received. Marking access unresolved does not promise a response or change your application or your money.',
        },
      ],
    },
    {
      id: 'check',
      heading: 'My next check',
      parts: [
        {
          kind: 'paragraph',
          text: 'The date below is a date I choose to look again. It is not an agency deadline and it is not the proof due date on the notice.',
        },
        { kind: 'rows', rows: [{ label: 'Date I chose to check again', hint: 'My own date' }] },
      ],
    },
  ],
}
