// src/packages/content/credit-strings.ts
// The chrome strings of the credit section (ticket 57: K, S, T, C and E of the Strings table). The words of the routes, the reader
// and the six words are in the records. {n}, {total}, {heading}, {what} and {date} are filled by the code that shows them; no
// other function builds a sentence.
import { creditReadsConfirmed } from './records/credit-gate.ts'

/** The question screen (K1 to K22). The choices are in the order of the question. */
export const creditQuestionWords = {
  heading: 'Credit and identity',
  label: 'Free official routes',
  lead: 'Pick the one closest to now. You will see only the steps for it. You can come back for the others.',
  question: 'What brings you here?',
  choices: [
    {
      id: 'credit-report',
      label: 'I want to see my credit report',
      line: 'Get your three free reports and learn to read them.',
    },
    { id: 'credit-debt', label: 'I see a debt I do not know', line: 'Find out what it is first.' },
    {
      id: 'credit-support',
      label: 'I have a question about child support',
      line: 'California. Ask the agency what it has on record.',
    },
    { id: 'credit-identity', label: 'I think someone used my name', line: 'Look first. Then use the official site.' },
    {
      id: 'credit-protect',
      label: 'I want to protect my name',
      line: 'A free freeze, and a look at your reports now and then.',
    },
  ],
  tagCalifornia: 'California',
  sideHeading: 'How this works',
  sideLines: [
    'One question, then a short route. Steps that do not fit you stay out of sight.',
    'Each step names the agency that runs it and links to its own site. This section asks for nothing: no names, numbers or documents.',
    'Nothing is saved. Reloading clears it.',
  ],
  notSureHeading: 'Not sure where to start?',
  notSureLine: 'Start with your credit report. It shows what is there, and the other routes make more sense after.',
  notSureButton: 'Start with my report',
}

/** The credit door on Start and the tab (S1 to S5, T1 to T3). */
export const creditStartWords = {
  doorLabel: 'Check my credit and identity',
  // S2 names the debt route only while that route is live (the owner's gate, CG1); S2b is the same line without it.
  doorNote: creditReadsConfirmed
    ? 'Get my free reports, look into a debt, and protect my name.'
    : 'Get my free reports and protect my name.',
  doorFoot: 'Answer one question',
  doorTag: 'SAMPLE',
  andMore: 'and more',
  tab: 'Credit and ID',
  titleQuestion: 'Credit and identity',
  titleRoute: 'Credit and identity route',
}

/** The route screen, shared by all five routes (C1 to C13, C15, C16). {n}, {total}, {heading} and {what} are filled by the code. */
export const creditRouteWords = {
  stepOf: 'Step {n} of {total}',
  listHeading: 'Your route',
  listNote: 'Only the steps for your answer are shown. Nothing here is saved.',
  pickDifferent: 'Pick a different question',
  changeAnswer: 'Change my answer',
  back: 'Back',
  next: 'Next: {heading}',
  finish: 'Finish this route',
  officialLabel: 'Official route',
  openNote: 'Opening a link does not file or change anything.',
  doneHeading: 'That is the route.',
  doneLine:
    'Those are the steps for {what}. Nothing you did here was saved or sent. Come back when you have an answer.',
  keepHeading: 'Want to keep the steps on paper?',
  printButton: 'Print this route with a blank log',
  relatedHeading: 'Something else on your mind?',
  stepsAgainHeading: 'The steps again',
}

/** The printed route (P1 to P13, stage 4). The sheet holds the route's own words and none of the person's. */
export const creditPrintWords = {
  title: 'My credit and identity route',
  stepsHeading: 'My steps',
  placesHeading: 'Official places',
  logHeading: 'Who I contacted',
  logColumns: ['Date', 'Who I spoke to', 'What they said', 'Date on their notice'],
  logNote: 'Write dates exactly as they appear on a letter. This sheet works out nothing.',
  noAccountNumbers: 'Do not write account numbers or your Social Security number on this sheet.',
  footLine:
    'Self-prepared. Nothing is saved. A line you do not know is a question, not a finding. This sheet decides nothing about what is yours.',
  partsHeading: 'The parts of a report',
  unsureHeading: 'Lines I am unsure of',
  unsureColumns: ['Which report', 'The line, in my words', 'Mine, not sure or ask', 'Date I looked'],
  notesLabel: 'Notes by hand',
}

/** The label over a part's "look for" lines (D7). */
export const creditReaderWords = { lookFor: 'Look for' }

/** E1 and E2: the warnings of a route and of the reader that are more than 30 days past their checked date. {date} is longDate(checked). */
export const creditStaleWarnings = {
  route:
    'The steps for this route were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
  reader:
    'The sample report and the words were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
}
