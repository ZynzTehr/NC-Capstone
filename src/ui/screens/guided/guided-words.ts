// src/ui/screens/guided/guided-words.ts
// Every sentence the guided start adds, word for word, for the owner's read at Gate 3 (strings G1 to G41 of ticket 43 and
// Q1 to Q23 of ticket 44). The calendar's two (G40, G41) are `backOnTrackWords` in the domain, listed here so one table
// holds all of them. Fields, labels and options Enter already has are reused from Enter and not written again. No string
// names a fee, an amount, a brand or an office, none tells the person to hurry, and none says the money is safe.
import { backOnTrackWords } from '../../../packages/domain'

/** G1: the heading of the screen and its page title. */
export const SCREEN_HEADING = 'A few questions first'
/** G2: the progress line. */
export const progressWords = (step: number, count: number): string => `Step ${step} of ${count}`
/** Q1: the right side of the header. */
export const answeredWords = (count: number): string => `${count} answered`
/** G3 to G5: step 1. */
export const WELCOME_HEADING = 'Taking stock'
export const WELCOME_FIRST = 'Looking at your money plainly is a good place to begin.'
export const WELCOME_SECOND =
  'A few questions will start your money picture. Skip any of them. You can change every answer afterwards with Change my money and costs.'
/** G6 to G8 and Q2: the buttons. The arrows are text characters that a screen reader does not read. */
export const SKIP = 'Skip to entering my money'
export const NEXT = 'Next'
export const BACK = 'Back'
export const BACK_ARROW = '←'
export const NEXT_ARROW = '→'
/** Q3: the answered mark of an option. */
export const CHECK_MARK = '✓'
export const HAS_ANSWERS = 'has answers'
/** Q24: said inside an option whose field needs a change, with or without its panel open. */
export const NEEDS_CHANGE = 'Needs a change'
/** Q4: the remove button of an open panel. */
export const REMOVE = 'Remove'
export const removeWords = (option: string): string => `${REMOVE} ${option}`
/** G9, G10 and Q7: step 2. */
export const HAVE_HEADING = 'What I have'
export const CHOOSE_ALL = 'Choose everything that applies.'
export const HAVE_OPTIONS = { releaseCard: 'Release card', cash: 'Cash', bank: 'Bank account' } as const
export const BANK_TICK = 'I have a bank account'
/** Q22 and Q23: the plan line of step 2, one sentence to a line. They replace G13. */
export const PLAN_LEAD = 'Day 1 is today, the day you count this money.'
export const PLAN_HINT = 'You can change it afterwards with Change my money and costs.'
/** G14, G15: steps 3 and 4. */
export const EVERYDAY_HEADING = 'Everyday costs'
export const OWED_HEADING = 'Payments I owe'
/** G16 to G19 and Q21: the release card note, the first child of the Release card panel, and its button. */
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
/** Q5 and Q6: the options of steps 3 and 4. */
export const EVERYDAY_OPTIONS = { food: 'Food', transport: 'Bus or transport', extra: 'Add another cost' } as const
export const OWED_OPTIONS = {
  housing: 'Rent or housing',
  phone: 'Phone',
  childSupport: 'Child support',
  collection: 'Collection payment',
  creditCard: 'Credit card bill',
  extra: 'Add another bill',
} as const
/** G24: the note beside "Needs a bank or another way" while Bank account is ticked. */
export const BANK_WAY_NOTE = 'Choose this for a bill paid from my bank account.'
/** G25, G26 and Q8. */
export const REMOVE_FEE = 'Remove this fee'
export const CARD_BILL_AMOUNT = 'Minimum payment'
export const ADD_COST = 'Add one more cost'
export const REMOVE_COST = 'Remove this cost'
export const ADD_BILL = 'Add one more bill'
export const REMOVE_BILL = 'Remove this bill'
/** Q9 to Q14: how often, the dates, the hint and the repeat choices. */
export const HOW_OFTEN = 'How often'
export const HOW_OFTEN_OPTIONS = { daily: 'Every day', monthly: 'Every month', once: 'Once, on a date' } as const
export const DATE_LABELS = { daily: 'First day', monthly: 'First due date', once: 'Date', bill: 'Due date' } as const
export const DUE_HINT = 'Choose the next day it is due.'
export const DATE_UNKNOWN = "I don't know the date"
export const REPEAT_OPTIONS = { monthly: 'Repeats every month', once: 'Just once' } as const
/** Q15: the label of an amount, and Q19: the name field of an added cost or bill, which are Enter's own. */
export const AMOUNT_LABEL = 'Amount'
export const NAME_LABEL = 'What it is'
export const NAME_HINT = 'A word or two, such as Food or Bus. No names or account numbers.'
/** Q16 to Q18, and Enter's own two for a missing name and way of paying. */
export const ERROR_HOW_OFTEN = 'Choose how often.'
export const ERROR_DATE = 'Choose the date.'
export const ERROR_DUE = 'Choose the due date.'
export const ERROR_FIRST_DUE = 'Choose the first due date.'
export const ERROR_FIRST_DAY = 'Choose the first day.'
export const ERROR_NAME = 'Write what this cost is.'
export const ERROR_WAY = 'Choose how this can be paid.'
/** The names of one added cost or bill, and of a card fee, when there is more than one. */
export const COST_GROUP = 'Cost'
export const BILL_GROUP = 'Bill'
export const FEE_GROUP = 'Release card fee'
export const itemGroupName = (base: string, index: number, count: number): string =>
  count === 1 ? base : `${base}, ${index + 1} of ${count}`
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

/** Every string by its id in the Strings tables of tickets 43 and 44. A pattern is left out: G2, G36 and G39 are
 *  functions, and Q1, Q4 are shown by examples. G12 and G13 are retired, and Q22 and Q23 replace G13. */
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
  G11: Object.values(HAVE_OPTIONS),
  G14: EVERYDAY_HEADING,
  G15: OWED_HEADING,
  G16: CARD_NOTE[0],
  G17: CARD_NOTE[1],
  G18: CARD_NOTE[2],
  G19: ADD_CARD_FEE,
  G20: BANK_NOTE[0],
  G21: BANK_NOTE[1],
  G24: BANK_WAY_NOTE,
  G25: REMOVE_FEE,
  G26: CARD_BILL_AMOUNT,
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
  Q1: [answeredWords(0), answeredWords(1), answeredWords(3)],
  Q2: [`${BACK_ARROW} ${BACK}`, `${NEXT} ${NEXT_ARROW}`],
  Q3: [CHECK_MARK, HAS_ANSWERS],
  Q4: [REMOVE, removeWords('Release card')],
  Q5: Object.values(EVERYDAY_OPTIONS),
  Q6: Object.values(OWED_OPTIONS),
  Q7: BANK_TICK,
  Q8: [ADD_COST, REMOVE_COST, ADD_BILL, REMOVE_BILL],
  Q9: HOW_OFTEN,
  Q10: Object.values(HOW_OFTEN_OPTIONS),
  Q11: Object.values(DATE_LABELS),
  Q12: DUE_HINT,
  Q13: DATE_UNKNOWN,
  Q14: Object.values(REPEAT_OPTIONS),
  Q15: [AMOUNT_LABEL, CARD_BILL_AMOUNT],
  Q16: ERROR_HOW_OFTEN,
  Q17: ERROR_DATE,
  Q18: ERROR_DUE,
  Q19: [NAME_LABEL, NAME_HINT],
  Q20: [CHOOSE_ALL, INCOME_LEGEND],
  Q21: [...CARD_NOTE],
  Q22: PLAN_LEAD,
  Q23: PLAN_HINT,
  Q24: NEEDS_CHANGE,
  Q25: [COST_GROUP, BILL_GROUP, FEE_GROUP],
}
