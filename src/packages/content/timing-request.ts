// src/packages/content/timing-request.ts
// The fixed sentences of the timing request. {name} is replaced where the words are used.
// No function in this file builds a sentence. The roles and the suggested wording are the record `timing-request`.
export const timingRequestWords = {
  intro:
    'Ask to pay one household payment on a different day, or in two parts. Nothing changes until someone agrees. Money moved to a later day is still owed.',
  paymentHeading: 'The payment',
  originalLine: 'Original: {amount} due {day}. This is a household payment I choose to make.',
  askingHeading: 'What I am asking for',
  roleLegend: 'Who I am asking',
  roleHint: 'Choose a role. No name or contact detail is needed.',
  shapeLegend: 'How I would pay',
  shapeSplit: 'Pay part now and the rest on a later day',
  shapeMove: 'Pay all of it on a later day',
  firstLabel: 'Part I can pay on the original day',
  firstHint: 'The rest is paid on the later day.',
  laterSplitLabel: 'Day I can pay the rest',
  laterMoveLabel: 'Day I can pay all of it',
  otherOption: 'A date after the plan ends',
  otherField: 'Date I can pay',
  askingLine: 'I am asking to pay: {parts}.',
  changesHeading: 'What this would change',
  ifNothing: 'If nothing changes',
  ifAgreed: 'If this is agreed in full',
  zeroIfAgreed:
    'If this is agreed, the plan ends with $0 left. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.',
  zeroInEffect:
    'The agreed terms leave $0 at the end of the plan. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.',
  wordingHeading: 'The words I will use',
  wordingLabel: 'My request, in my own words',
  wordingHint: 'Edit this in your own words. Do not add names or contact details. Up to 600 characters and 12 lines.',
  wordingReset: 'Use the suggested wording again',
  wordingEdited: 'This is my own wording. If I change the amounts or days above, I read it again.',
  print: 'Print my request',
  save: 'Save without printing',
  remove: 'Remove this request',
  removeLine: 'Removing the request puts the original terms back and clears the paid marks for this payment.',
  back: 'Back to my money picture',
  changeMoney: 'Change my money and costs',
  answerHeading: 'The answer',
  statusLine: 'Status: {tag}',
  answerLegend: 'What answer did I receive?',
  answerHint: 'Until they answer, your plan keeps the original terms. An agreed change still leaves the money owed.',
  agreedLegend: 'What they agreed to',
  agreedSplit: 'They agreed to part now and the rest on a later day',
  agreedMove: 'They agreed to all of it on a later day',
  agreedFirstLabel: 'Part they agreed to on the original day',
  agreedLaterSplitLabel: 'Day they agreed to for the rest',
  agreedLaterMoveLabel: 'Day they agreed to for all of it',
  agreedOtherField: 'Date they agreed to',
  agreedTerms: 'These terms were agreed. Choose another answer to change them.',
  refusedHeading: 'A refusal keeps my work',
  noAnswerHeading: 'No answer keeps my work',
  keptLine: 'The original terms stay in place and my work is kept. Help is not guaranteed.',
  food: 'Open food help',
  saved: 'Saved.',
  removed: 'The request was removed. The original terms are in place.',
  notSaved: 'This could not be saved. Check the form and try again.',
  pictureHeading: 'Ask to move or split a payment',
  pictureIntro: 'A request changes nothing until someone agrees. Money moved to a later day is still owed.',
  prepare: 'Prepare a request for {label}',
  open: 'Open my request for {label}',
  openShort: 'Open my request',
  backToRequest: 'Back to my request',
  courtNote:
    'A court-ordered payment, or one I am not sure about, keeps its date and amount. A request here does not change it.',
  lockedCost:
    'This cost has a request, so its amount, day and kind stay as they are. To change them, remove the request first.',
  weekOption: 'Requests and their terms',
  weekHeading: 'Requests',
  weekProposed: 'Proposed',
  weekAgreed: 'Agreed',
  weekInEffect: 'In effect',
  weekKept: 'The original terms stay in effect.',
  weekClosing: 'A request changes nothing until someone agrees. Money moved to a later day is still owed.',
  sheetTitle: 'My request',
  sheetWho: 'Who I am asking',
  sheetOriginal: 'Original',
  sheetAsking: 'What I am asking for',
  sheetStatus: 'Status',
  sheetInEffect: 'In effect now',
  sheetTotal: 'The total stays the same. Money moved to a later day is still owed.',
  sheetWordingHeading: 'What I am asking',
  sheetWordsWriteIn: 'My words',
  sheetAnswerHeading: 'The answer I received',
  sheetAnswers: ['They agreed to what I asked', 'They agreed to something different', 'They said no', 'No answer yet'],
  sheetWriteIn: 'What was agreed, in my words',
  sheetClosing:
    'Nothing changes until someone agrees. When they answer, open this request on the website and choose their answer.',
}

/** One line for each rejection a timing request can meet. `timingAmountZero` is the line for `amountInvalid` on `amount`. */
export const timingRejectionWords = {
  timingKindNotAllowed: 'This payment cannot be moved or split here. Its date and amount stay as they are.',
  timingCostDaily:
    'This cost repeats every day, so it cannot be moved or split here. Its dates and amount stay as they are.',
  timingCostMonthly:
    'This cost repeats every month, so it cannot be moved or split here. Its dates and amount stay as they are.',
  timingAmountUnknown: 'The amount of this payment is not known yet. Enter the amount first, then come back to ask.',
  timingAmountZero: 'The amount of this payment is $0, so there is nothing to move or split.',
  timingDateUnknown: 'This payment has no date yet. Choose its day first, then come back to ask.',
  timingRequestExists: 'This payment already has a request. Open it to change it.',
  unknownTimingRequest: 'There is no request for this payment.',
  timingInstallmentShape: 'Ask to pay all of it on one later day, or part now and the rest on one later day.',
  timingLaterNotAfter: 'Choose a day after the original day.',
  timingTotalMismatch: 'The parts must add up to the original amount.',
  timingAgreedMissing: 'Say what they agreed to first.',
  timingRequestAgreed: 'These terms were agreed. Choose another answer first, then change them.',
  costHasRequest: 'This cost has a request. Remove the request first to change its amount, day or kind.',
  unknownCost: 'This payment is no longer in my list.',
  saveFailed: 'This could not be saved. Check the form and try again.',
}

/** {date} is replaced with longDate(checked). */
export const staleTimingWarning =
  'The suggested words on this page were last checked on {date}. That is more than 30 days ago. Read them again before you use them.'
export const withdrawnTimingNotice = 'This request wording is closed to new use on this site.'
export const authoredCheckedLine = 'Suggested words written by the site owner. Last checked {date}.'
