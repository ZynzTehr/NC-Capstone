// src/ui/screens/update/update-words.ts
// Every fixed string of the Update from today screen. Strings and small functions only, so a test can read them all.
// No string carries a typed value. A string the Enter screen already owns is read from there.

import { BANK_HEADING, BANK_LINE } from '../enter/entry-form'

export const updateWords = {
  heading: 'Update from today',
  intro:
    "Type what I have now. Leave a box blank, or choose I don't know, when I am not sure. Nothing is saved on this computer.",
  replacesLine: 'This count replaces my last one. The plan end date stays the same unless I extend the plan below.',
  lastCount: (label: string): string => `My last count: ${label}.`,
  dayHeading: 'Day of this count',
  dayLabel: 'Day I counted this money',
  anotherDate: 'Another date',
  anotherDateField: 'Date I counted this money',
  timeLabel: 'Time I counted it (optional)',
  replaceLegend: 'Same day as my last count',
  replaceOption: (label: string): string => `Replace my count from ${label} with these numbers`,
  replaceHint: 'My earlier numbers are not kept.',
  canExtendNotice: (end: string, limit: string): string =>
    `This day is after my plan ends on ${end}. I can extend the plan below, up to ${limit}, or start a new plan.`,
  afterEndNotice: (end: string, limit: string): string =>
    `This day is after my plan ends on ${end}, and a plan can run only up to ${limit}. I can start a new plan.`,
  newPlan: 'Start a new plan',
  planHeading: 'Plan end',
  planLine: (start: string, end: string): string =>
    `Plan: ${start} to ${end}. The end date stays the same unless I extend the plan.`,
  planLineLongest: (start: string, end: string): string =>
    `Plan: ${start} to ${end}. This plan is already 180 days long, the longest a plan can be.`,
  addedLine: (days: string, first: string, last: string): string =>
    days === '1' ? `This adds 1 day, ${first}.` : `This adds ${days} days, ${first} to ${last}.`,
  extendEffect: (end: string): string =>
    `A cost listed through the plan end then runs through ${end}. A cost owed later on one of these days then counts on that day.`,
  extendLegend: 'Extend my plan?',
  extendNo: (end: string): string => `No, keep my plan ending ${end}`,
  extendYes: 'Yes, extend my plan',
  extendDateLabel: 'Extend my plan to',
  extendDateHint: (end: string, limit: string): string => `Choose a day after ${end}, up to ${limit}.`,
  moneyHeading: 'Money I have now',
  cashLegend: 'Cash',
  cardLegend: 'Money on my release card',
  accessLegend: 'Card access',
  accessHint: 'Can the card be used today? I answer this each time I count.',
  bankHeading: BANK_HEADING,
  bankLine: BANK_LINE,
  withdrawalsHeading: 'Cash I took out of the card',
  sameDayLegend: (amount: string, day: string): string =>
    `Do the balances above already include the withdrawal of ${amount} on ${day}?`,
  futureLegend: (amount: string, day: string): string => `What should I do with the withdrawal of ${amount} on ${day}?`,
  futureKeep: 'Keep it listed, not counted',
  futureRemove: 'Take it off my list',
  pastHeading: 'Costs due before this day',
  pastIntro:
    'These were due before this count and are not marked paid. Anything I am not sure about stays listed, and the figures say they leave it out.',
  pastLegend: (label: string, amount: string, day: string): string => `${label}, ${amount}, due ${day}`,
  pastPaid: 'Paid',
  pastStillOwed: 'Still owed',
  pastDrop: 'Take it off my list',
  pastNotSure: 'Not sure yet',
  pastLockedHint: 'This payment is part of a request, so it cannot be taken off my list.',
  whenLegend: (label: string): string => `When does ${label} count?`,
  whenCountDay: (day: string): string => `On the day of this count, ${day}`,
  whenOtherDay: 'On another day',
  onDayLabel: (label: string): string => `Day it counts for ${label}`,
  onDateLabel: (label: string): string => `Date it counts for ${label}`,
  onAfterEnd: 'A day after the plan ends',
  todayHeading: "Today's costs",
  paidLegend: "Which of today's costs are paid?",
  paidHint: (day: string): string =>
    `Costs due on ${day}. Tick each one I have already paid. A cost I leave unticked is still counted.`,
  payHeading: 'Before my pay arrives',
  payStep:
    'A next step: ask my employer how I will be paid and the first day I can use the money. A pay from before the day I count again is not added again. If a pay did not come, choose Change my costs, then under Pay I expect choose Remove expected pay or change its day.',
  payNone: 'No expected pay is recorded.',
  payRecorded: (words: string): string => `Expected pay: ${words}`,
  primary: 'Update my money picture',
  changeCosts: 'Change my costs',
  back: 'Back to my money picture',
  amountNotKnown: 'amount not known',
  saveFailed: 'This could not be saved. Check the form and try again.',
}
