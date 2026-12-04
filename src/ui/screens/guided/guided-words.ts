// src/ui/screens/guided/guided-words.ts
// Every sentence the guided start adds, word for word, for the owner's read at Gate 3 (strings G1 to G39 of ticket 43).
// The calendar's two (G40, G41) are `backOnTrackWords` in the domain, listed here so one table holds all of them. Fields,
// labels and options Enter already has are reused from Enter and not written again. No string names a fee, an amount,
// a brand or an office, none tells the person to hurry, and none says the money is safe.
import { backOnTrackWords } from '../../../packages/domain'

/** G1: the heading of the screen and its page title. */
export const SCREEN_HEADING = 'A few questions first'
/** G2: the progress line. */
export const progressWords = (step: number, count: number): string => `Step ${step} of ${count}`
/** G3 to G5: step 1. */
export const WELCOME_HEADING = 'Taking stock'
export const WELCOME_FIRST = 'Looking at your money plainly is a good place to begin.'
export const WELCOME_SECOND =
  'A few questions will start your money picture. Skip any of them. You can change every answer afterwards with Change my money and costs.'
/** G6 to G8: the buttons. */
export const SKIP = 'Skip to entering my money'
export const NEXT = 'Next'
export const BACK = 'Back'
/** G9 to G13: step 2. */
export const HAVE_HEADING = 'What I have'
export const CHOOSE_ALL = 'Choose everything that applies.'
export const HAVE_BOXES = { releaseCard: 'Release card', cash: 'Cash', bank: 'Bank account' } as const
export const SELECTED = 'Selected'
export const PLAN_LINE =
  'Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs.'
/** G14, G15: steps 3 and 4. */
export const EVERYDAY_HEADING = 'Everyday costs'
export const OWED_HEADING = 'Payments I owe'
/** G16 to G19: the release card note and its button. */
export const CARD_NOTE = [
  "A release card can charge fees. Which fees, and how much, depends on the card's own terms.",
  'Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.',
  'If you know of a fee, you can add it as a cost.',
] as const
export const ADD_CARD_FEE = 'Add a card fee'
/** G20, G21: the bank account lines. */
export const BANK_NOTE = [
  "Money in a bank account is not counted in this plan's cash or card.",
  "If you spend it with a bank debit card, you can enter that card's money on the card line.",
] as const
/** G22, G23: the boxes of steps 3 and 4. */
export const EVERYDAY_BOXES = {
  food: 'Food',
  transport: 'Bus or transport',
  phone: 'Phone',
  housing: 'Rent or housing',
  otherBill: 'Other bill',
} as const
export const OWED_BOXES = {
  childSupport: 'Child support',
  collection: 'Collection payment',
  creditCard: 'Credit card bill',
} as const
/** G24: the note beside "Needs a bank or another way" while Bank account is chosen. */
export const BANK_WAY_NOTE = 'Choose this for a bill paid from my bank account.'
/** G25, G26. */
export const REMOVE_FEE = 'Remove this fee'
export const CARD_BILL_AMOUNT = 'Minimum payment'
export const CARD_BILL_DAY = 'Due day'
/** G27, G28: the lines under Child support and Collection payment. */
export const CHILD_SUPPORT_LINE =
  'Child support is listed as a court-ordered payment. This site does not prepare a request to move it.'
export const COLLECTION_LINE = 'Listing a payment here does not say you owe it. It only counts it in your plan.'
/** G29 to G33: step 5. */
export const INCOME_HEADING = 'Income'
export const INCOME_LINE =
  'Expected income is not counted in any figure. If a day runs short, the calendar can mark the day your income would cover it.'
export const INCOME_BOXES = {
  job: 'Pay from a job',
  socialSecurity: 'Social Security or disability',
  unemployment: 'Unemployment',
  other: 'Other income',
} as const
export const INCOME_LEGEND = 'Money I expect to receive'
export const SEVERAL_INCOMES =
  'This site keeps one expected income, the one expected first. The others are not counted.'
/** G34 to G39: step 6. */
export const READY_HEADING = 'Ready to check'
export const READY_LINE =
  'This is what your money picture will start with. You can change all of it afterwards with Change my money and costs.'
export const NOTHING_ANSWERED = 'You have not answered anything. Nothing will be filled in.'
export const SEE_PICTURE = 'See my money picture'
export const needsChangeLine = (step: number): string =>
  `Step ${step} needs a change before your money picture can show.`
/** G36 pieces: the lines of the summary. */
export const summaryWords = {
  bank: 'Bank account: not counted in cash or card',
  notCounted: (box: string): string => `Not counted: ${box}`,
  unsurePlan: 'not sure, shows how long it lasts',
  notFinished: 'not finished',
} as const

/** Every string by its id in the Strings table of ticket 43. A pattern is left out: G2, G36 and G39 are functions. */
export const guidedStrings = {
  G1: SCREEN_HEADING,
  G3: WELCOME_HEADING,
  G4: WELCOME_FIRST,
  G5: WELCOME_SECOND,
  G6: SKIP,
  G7: NEXT,
  G8: BACK,
  G9: HAVE_HEADING,
  G10: CHOOSE_ALL,
  G11: Object.values(HAVE_BOXES),
  G12: SELECTED,
  G13: PLAN_LINE,
  G14: EVERYDAY_HEADING,
  G15: OWED_HEADING,
  G16: CARD_NOTE[0],
  G17: CARD_NOTE[1],
  G18: CARD_NOTE[2],
  G19: ADD_CARD_FEE,
  G20: BANK_NOTE[0],
  G21: BANK_NOTE[1],
  G22: Object.values(EVERYDAY_BOXES),
  G23: Object.values(OWED_BOXES),
  G24: BANK_WAY_NOTE,
  G25: REMOVE_FEE,
  G26: [CARD_BILL_AMOUNT, CARD_BILL_DAY],
  G27: CHILD_SUPPORT_LINE,
  G28: COLLECTION_LINE,
  G29: INCOME_HEADING,
  G30: INCOME_LINE,
  G31: Object.values(INCOME_BOXES),
  G32: INCOME_LEGEND,
  G33: SEVERAL_INCOMES,
  G34: READY_HEADING,
  G35: READY_LINE,
  G37: NOTHING_ANSWERED,
  G38: SEE_PICTURE,
  G40: backOnTrackWords.key,
  G41: [backOnTrackWords.nameSuffix, backOnTrackWords.panelLabel],
}
