// src/design/primitives/forms/record-words.ts
// Every fixed string of the Record what happened screen. Strings only, so a test can read them all. A string with {n}
// takes the number of a record. No string carries a typed value.
export const recordWords = {
  title: 'Record what happened',
  introWrite: 'Write down what happened with one outside action. Each fact is separate, so answer only what I know.',
  introLink: 'Opening a link on this site records nothing. Nothing here changes my money or is sent anywhere.',
  introPaper: 'Detailed proof and interview notes stay on the paper worksheet.',
  listHeading: 'Records I have written down',
  listEmpty: 'None yet.',
  recordLabel: 'Record {n}: {label}',
  changeButton: 'Change record {n}',
  removeButton: 'Remove record {n}',
  cardLine: 'A card record changes no balance. To count a card that works again, enter my balances again.',
  confirmCard: 'Confirm card access again',
  needMoney: 'To print a record on a week sheet, enter my money and costs first.',
  enterMoney: 'Enter my money and costs',
  chooseRecords: 'Choose records to print on My week sheet',
  addHeading: 'Add a record',
  changeHeading: 'Change record {n}',
  full: 'Six records are saved. Remove one to add another.',
  save: 'Write this record down',
  cancelChange: 'Cancel this change',
  removed: 'Record removed.',
  backToPicture: 'Back to my money picture',
  backToStart: 'Back to start',
  formError: 'This did not work. Check the form and try again.',

  subjectLegend: 'What is this about?',
  routeLegend: 'Which place?',
  channelLegend: 'How did I do it?',
  channelHint: 'Choose Not sure if I cannot say.',
  notSure: 'Not sure',
  closedToNewUse: '{place} (closed to new use)',

  yes: 'Yes',
  no: 'No',
  dateNotKnown: 'Date not known',
  outsidePlan: 'A date outside the plan',
  knowDate: 'I know the date',

  startedLegend: { assistance: 'Did I start it?', card: 'Did I start asking for my card balance?' },
  startedHint: {
    assistance: 'For example, I opened an online form and began it.',
    card: 'For example, I began a request, or asked for a check or a transfer.',
  },
  startedDay: 'Day I started',
  startedDate: 'Date I started',
  submittedLegend: { assistance: 'Did I submit it or hand it in?', card: 'Did I send the request?' },
  submittedHint: 'Say yes only if I did it myself. I do not need a receipt.',
  submittedDay: 'Day I submitted or handed it in',
  submittedDate: 'Date I submitted or handed it in',
  evidenceLegend: 'Do I hold something that shows it?',
  evidenceHint: 'A receipt, a confirmation page or a copy. Having none changes nothing else here.',
  verificationLegend: {
    assistance: 'Did the agency ask me for proof or more information?',
    card: 'Did the card company ask me for proof or more information?',
  },
  verificationHint: 'Being asked does not undo what I reported submitting.',
  verificationDay: 'Day they asked',
  verificationDate: 'Date they asked',
  responseLegend: 'Did I get an answer?',
  responseHint: {
    assistance: 'An answer is not the same as money received.',
    card: 'An answer is not the same as money I can use.',
  },
  responseDay: 'Day I got the answer',
  responseDate: 'Date I got the answer',
  responseKindLegend: 'What did the answer say?',
  notWrittenDown: 'Not written down',
  issuedLegend: { assistance: 'Has the benefit been issued?', card: 'Has a check or transfer been issued?' },
  issuedHint: 'Issued is not the same as usable.',
  usableLegend: { assistance: 'Can I use it now?', card: 'Can I use the money now?' },
  neverChangesMoney:
    'This record never changes my money. Money that becomes usable counts only after I enter my balances again.',
  accessLegend: 'Can the card be used today?',
  noteLabel: 'Note (optional)',
  noteHint: 'Prints only if I choose it on My week sheet. Do not write a name, a case number or a card number.',

  errSubject: 'Choose what this is about.',
  errRoute: 'Choose the place.',
  errChannel: 'Choose how, or choose Not sure.',
  errDayPlan: 'Choose the day, or choose Date not known.',
  errDayNoPlan: 'Choose I know the date, or Date not known.',
  errDateEmpty: 'Enter the date.',
  errDateReal: 'Enter a real date.',
  errNote: 'Keep the note to 200 characters or fewer.',

  saved: (n: number): string => `Record ${n} saved.`,
}

/** Fills `{n}`, `{label}` and `{place}` in a string above. */
export function fillWords(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), template)
}
