// src/ui/screens/guided/guided-form.ts
// The answers of the guided start and the pure functions that turn them into an Enter draft. No React import.
// The guided start builds no commands of its own: `finishGuided` builds an Enter draft and runs `submitEntry` on it.
import {
  bankAccountWords,
  cardAccessWords,
  dayLabel,
  dayOf,
  emptySession,
  formatAmount,
  isLocalDate,
  planLengthText,
  addDays,
  daysBetween,
  MAX_INCOMES,
  MAX_PLAN_DAYS,
  type CardAccess,
  type Command,
  type CostKind,
  type IncomeSource,
  type LocalDate,
  type PayMethod,
  type PayRepeat,
  type PermittedMethod,
  type PlanWindow,
  type Session,
} from '../../../packages/domain'
import { distinctNames } from '../../parts/distinct-names'
import { amountOfDraft, type DayDraft, type MoneyDraft } from '../../parts/field-values'
import { todayLocal } from '../../shell/today'
import {
  BANK_NAMES,
  bankErrors,
  bankHolds,
  blankBank,
  costSummary,
  planEndError,
  setDraftEnd,
  setDraftUnsure,
  newCostDraft,
  newIncomeDraft,
  nextCostKey,
  parseMessage,
  payFieldOf,
  setCostPermitted,
  submitEntry,
  toEntryDraft,
  type BankDrafts,
  type CostDraft,
  type EntryDraft,
  type FieldError,
  type IncomeDraft,
} from '../enter/entry-form'
import { MESSAGE_CHOOSE_KIND } from '../enter/income-words'
import {
  BILL_GROUP,
  COST_GROUP,
  ERROR_DATE,
  ERROR_DUE,
  ERROR_FIRST_DAY,
  ERROR_FIRST_DUE,
  ERROR_HOW_OFTEN,
  ERROR_NAME,
  ERROR_WAY,
  EVERYDAY_HEADING,
  EVERYDAY_OPTIONS,
  FEE_GROUP,
  HAVE_HEADING,
  INCOME_BOXES,
  INCOME_GROUP,
  INCOME_HEADING,
  OWED_HEADING,
  OWED_OPTIONS,
  READY_HEADING,
  WELCOME_HEADING,
  progressWords,
  summaryWords,
} from './guided-words'

// ----- the steps -----

export type StepId = 'welcome' | 'have' | 'everyday' | 'owed' | 'income' | 'ready'
export const STEPS: readonly { id: StepId; heading: string }[] = [
  { id: 'welcome', heading: WELCOME_HEADING },
  { id: 'have', heading: HAVE_HEADING },
  { id: 'everyday', heading: EVERYDAY_HEADING },
  { id: 'owed', heading: OWED_HEADING },
  { id: 'income', heading: INCOME_HEADING },
  { id: 'ready', heading: READY_HEADING },
]

/** The step after `step`, counting from 1, and the last step again from the last. */
export function nextStep(step: number): number {
  return Math.min(step + 1, STEPS.length)
}
/** The step before `step`, and the first step again from the first. Step 1's Back is the screen's own: it opens Start. */
export function previousStep(step: number): number {
  return Math.max(step - 1, 1)
}
export function progressLine(step: number): string {
  return progressWords(step, STEPS.length)
}
export function stepIndex(id: StepId): number {
  return STEPS.findIndex((step) => step.id === id)
}
/** One segment for each step, filled for the current step and every step before it. */
export function progressSegments(step: number): boolean[] {
  return STEPS.map((_, index) => index < step)
}

// ----- the answers -----

/** Food, Bus or transport, an added cost or a card fee. */
export type CostAnswer = {
  name: string // '' except for an added cost
  amount: MoneyDraft // { text: '', choice: 'typed' } when untouched
  when: 'daily' | 'monthly' | 'once' | null // null means not answered
  first: DayDraft // read when `when` is 'daily': a day of the plan
  date: string // read when `when` is 'monthly' or 'once': 'YYYY-MM-DD', or '' while empty
  dateUnknown: boolean // "I don't know the date", read when `when` is 'monthly' or 'once'
  permitted: PermittedMethod | null
}
/** Rent or housing, Phone, Child support, Collection payment, Credit card bill or an added bill. */
export type BillAnswer = {
  name: string // '' except for an added bill
  amount: MoneyDraft
  due: string // 'YYYY-MM-DD', or '' while empty
  dueUnknown: boolean
  repeats: 'monthly' | 'once'
  permitted: PermittedMethod | null
}
/** One income box: its kind is the box. `repeats` is null until How often is chosen, and choosing it alone is not an answer. */
export type IncomeAnswer = {
  repeats: PayRepeat | null
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
}
/** One item of Add another income: an income box whose kind is not given by the box. `source` and `repeats` are null until
 *  chosen, and choosing either alone is not an answer. */
export type ExtraIncomeAnswer = IncomeAnswer & { source: IncomeSource | null }
export type EverydayBox = 'food' | 'transport'
export type BillBox = 'housing' | 'phone' | 'childSupport' | 'collection' | 'creditCard'
export type IncomeBox = keyof typeof INCOME_BOXES
/** The id of every option of steps 2 to 5. */
export type OptionId =
  | 'releaseCard'
  | 'cash'
  | 'bank'
  | EverydayBox
  | 'extraCost'
  | BillBox
  | 'extraBill'
  | IncomeBox
  | 'extraIncome'
export type GuidedAnswers = {
  bank: BankDrafts // the Bank account panel: checking and savings, each with an amount and the choice to count it
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  cardFees: CostAnswer[] // [] until "Add a card fee"
  day1: LocalDate // Day 1, the day the interview was started. The end date field starts 13 days after it
  end: string // the plan end date field's text. Starts on Day 14, Enter's own default
  unsure: boolean // "I'm not sure" is ticked: 14 days, and the picture shows how long the money lasts
  everyday: Record<EverydayBox, CostAnswer | null>
  extraCosts: CostAnswer[]
  bills: Record<BillBox, BillAnswer | null>
  extraBills: BillAnswer[]
  income: Record<IncomeBox, IncomeAnswer | null>
  extraIncomes: ExtraIncomeAnswer[] // [] until "Add another income" is opened and an item is added
}

const BLANK: MoneyDraft = { text: '', choice: 'typed' }
export const EVERYDAY_ORDER: EverydayBox[] = ['food', 'transport']
export const BILL_ORDER: BillBox[] = ['housing', 'phone', 'childSupport', 'collection', 'creditCard']
export const INCOME_ORDER: IncomeBox[] = ['job', 'socialSecurity', 'unemployment', 'other']
const EVERYDAY_KIND: Record<EverydayBox, CostKind> = { food: 'everyday', transport: 'everyday' }
const BILL_KIND: Record<BillBox, CostKind> = {
  housing: 'otherBill',
  phone: 'everyday',
  childSupport: 'courtOrdered',
  collection: 'collector',
  creditCard: 'currentCardMinimum',
}
/** What a bill's Repeats starts on: every month for Rent or housing and Phone, once for the rest. */
export const BILL_REPEATS: Record<BillBox | 'extraBill', BillAnswer['repeats']> = {
  housing: 'monthly',
  phone: 'monthly',
  childSupport: 'once',
  collection: 'once',
  creditCard: 'once',
  extraBill: 'once',
}

export function newCostAnswer(): CostAnswer {
  return {
    name: '',
    amount: { ...BLANK },
    when: null,
    first: { kind: 'none' },
    date: '',
    dateUnknown: false,
    permitted: null,
  }
}
export function newBillAnswer(repeats: BillAnswer['repeats']): BillAnswer {
  return { name: '', amount: { ...BLANK }, due: '', dueUnknown: false, repeats, permitted: null }
}
export function newIncomeAnswer(): IncomeAnswer {
  const fresh = newIncomeDraft()
  return {
    repeats: null,
    expectedOn: fresh.expectedOn,
    amount: fresh.amount,
    usableOn: fresh.usableOn,
    method: fresh.method,
  }
}
export function newExtraIncomeAnswer(): ExtraIncomeAnswer {
  return { ...newIncomeAnswer(), source: null }
}
/** The id of the plan end date field, and the key of its error. */
export const PLAN_END_ID = 'g:end'

export function emptyAnswers(today: LocalDate = todayLocal()): GuidedAnswers {
  return {
    bank: blankBank(),
    cash: { ...BLANK },
    card: { ...BLANK },
    cardAccess: null,
    cardFees: [],
    day1: today,
    end: addDays(today, 13),
    unsure: false,
    everyday: { food: null, transport: null },
    extraCosts: [],
    bills: { housing: null, phone: null, childSupport: null, collection: null, creditCard: null },
    extraBills: [],
    income: { job: null, socialSecurity: null, unemployment: null, other: null },
    extraIncomes: [],
  }
}

// ----- what counts as information -----

/** True when any field of the answer differs from a fresh one. A bill's Repeats alone does not count, because it starts
 *  on a default, and an income's How often alone does not count either. Opening a panel and typing nothing is not an answer. */
export function hasInfo(answer: MoneyDraft | CostAnswer | BillAnswer | IncomeAnswer | ExtraIncomeAnswer): boolean {
  if ('choice' in answer) return answer.choice !== 'typed' || answer.text.trim() !== ''
  if ('due' in answer) {
    return (
      answer.name.trim() !== '' ||
      hasInfo(answer.amount) ||
      answer.due !== '' ||
      answer.dueUnknown ||
      answer.permitted !== null
    )
  }
  if ('when' in answer) {
    return (
      answer.name.trim() !== '' ||
      hasInfo(answer.amount) ||
      answer.when !== null ||
      answer.first.kind !== 'none' ||
      answer.date !== '' ||
      answer.dateUnknown ||
      answer.permitted !== null
    )
  }
  return (
    answer.expectedOn.kind !== 'none' ||
    answer.usableOn.kind !== 'none' ||
    hasInfo(answer.amount) ||
    answer.method !== 'unknown'
  )
}

/** True when either account has an amount typed or I don't know chosen. A tick alone holds nothing. */
export function bankAnswered(bank: BankDrafts): boolean {
  return BANK_NAMES.some((name) => bankHolds(bank[name]))
}

/** True when "Bank only" is offered under "Can be paid by": an account has an answer. */
export function bankOffered(answers: GuidedAnswers): boolean {
  return bankAnswered(answers.bank)
}

const held = (answer: CostAnswer | BillAnswer | IncomeAnswer | null): boolean => answer !== null && hasInfo(answer)

/** True when the option holds information: it is green, and it counts. */
export function optionAnswered(answers: GuidedAnswers, id: OptionId): boolean {
  switch (id) {
    case 'releaseCard':
      return hasInfo(answers.card) || answers.cardAccess !== null || answers.cardFees.some(hasInfo)
    case 'cash':
      return hasInfo(answers.cash)
    case 'bank':
      return bankAnswered(answers.bank)
    case 'food':
    case 'transport':
      return held(answers.everyday[id])
    case 'extraCost':
      return answers.extraCosts.some(hasInfo)
    case 'extraBill':
      return answers.extraBills.some(hasInfo)
    case 'extraIncome':
      return answers.extraIncomes.some(hasInfo)
    case 'job':
    case 'socialSecurity':
    case 'unemployment':
    case 'other':
      return held(answers.income[id])
    default:
      return held(answers.bills[id])
  }
}

const STEP_OPTIONS: Partial<Record<StepId, OptionId[]>> = {
  have: ['releaseCard', 'cash', 'bank'],
  everyday: ['food', 'transport', 'extraCost'],
  owed: [...BILL_ORDER, 'extraBill'],
  income: [...INCOME_ORDER, 'extraIncome'],
}

/** The option a person lands on when a step opens by Next or Back: the first of steps 2 to 5. Steps 1 and 6 have none, and
 *  focus goes to their heading. `step` counts from 1. */
export function firstOption(step: number): OptionId | null {
  const id = STEPS[step - 1]?.id
  return id === undefined ? null : (STEP_OPTIONS[id]?.[0] ?? null)
}

/** The answers held from an earlier day, with Day 1 moved to `today`. An end date that was never answered follows it. */
export function rebaseAnswers(answers: GuidedAnswers, today: LocalDate): GuidedAnswers {
  if (answers.day1 === today) return answers
  const unanswered = !planAnswered(answers)
  return { ...answers, day1: today, end: unanswered ? addDays(today, 13) : answers.end }
}

/** True when the plan end date was changed from Day 14, or "I'm not sure" is ticked. */
export function planAnswered(answers: GuidedAnswers): boolean {
  return answers.unsure || answers.end !== addDays(answers.day1, 13)
}

/** The days of the plan the answers give: 14 for "I'm not sure" and for a date that is not a real date from Day 1
 *  through Day 180. Enter's own rule, which stepErrors and finishGuided report on. */
export function planLengthOf(answers: GuidedAnswers, start: string): number {
  if (answers.unsure || !isLocalDate(start) || !isLocalDate(answers.end)) return 14
  if (answers.end < start || answers.end > addDays(start, MAX_PLAN_DAYS - 1)) return 14
  return daysBetween(start, answers.end) + 1
}

/** True when a step from 1 to 5 holds information. A plan end date other than Day 14, or "I'm not sure", counts for step 1,
 *  where the plan question is asked. */
export function stepAnswered(answers: GuidedAnswers, step: StepId): boolean {
  if (step === 'welcome' && planAnswered(answers)) return true
  return (STEP_OPTIONS[step] ?? []).some((id) => optionAnswered(answers, id))
}

/** The number in `N answered`: the steps from 1 to 5 that hold information. Step 6 never counts. */
export function answeredCount(answers: GuidedAnswers): number {
  return STEPS.filter((step) => stepAnswered(answers, step.id)).length
}

/** True when the person answered nothing. A plan length left at its default is not an answer. */
export function nothingAnswered(answers: GuidedAnswers): boolean {
  return answeredCount(answers) === 0
}

/** The answers with everything one option holds cleared. An added cost or bill is left as one blank item. */
export function clearOption(answers: GuidedAnswers, id: OptionId): GuidedAnswers {
  switch (id) {
    case 'releaseCard':
      return { ...answers, card: { ...BLANK }, cardAccess: null, cardFees: [] }
    case 'cash':
      return { ...answers, cash: { ...BLANK } }
    case 'bank':
      return withoutBankWay({ ...answers, bank: blankBank() })
    case 'food':
    case 'transport':
      return { ...answers, everyday: { ...answers.everyday, [id]: null } }
    case 'extraCost':
      return { ...answers, extraCosts: [newCostAnswer()] }
    case 'extraBill':
      return { ...answers, extraBills: [newBillAnswer(BILL_REPEATS.extraBill)] }
    case 'extraIncome':
      return { ...answers, extraIncomes: [newExtraIncomeAnswer()] }
    case 'job':
    case 'socialSecurity':
    case 'unemployment':
    case 'other':
      return { ...answers, income: { ...answers.income, [id]: null } }
    default:
      return { ...answers, bills: { ...answers.bills, [id]: null } }
  }
}

function unbank<T extends { permitted: PermittedMethod | null }>(answer: T | null): T | null {
  return answer !== null && answer.permitted === 'bank' ? { ...answer, permitted: null } : answer
}

/** The answers with "Bank only" taken off every cost and bill that chose it, which a person who removes the Bank account
 *  panel can no longer choose. */
function withoutBankWay(answers: GuidedAnswers): GuidedAnswers {
  return {
    ...answers,
    cardFees: answers.cardFees.map((fee) => unbank(fee) ?? fee),
    everyday: { food: unbank(answers.everyday.food), transport: unbank(answers.everyday.transport) },
    extraCosts: answers.extraCosts.map((cost) => unbank(cost) ?? cost),
    bills: {
      housing: unbank(answers.bills.housing),
      phone: unbank(answers.bills.phone),
      childSupport: unbank(answers.bills.childSupport),
      collection: unbank(answers.bills.collection),
      creditCard: unbank(answers.bills.creditCard),
    },
    extraBills: answers.extraBills.map((bill) => unbank(bill) ?? bill),
  }
}

/** The errors left after an item of a list is removed, or blanked and kept. The item's own errors go. When it is removed,
 *  the errors of the items after it move down one place with their items, and the errors of every other control stay.
 *  `listPrefix` is the start of the ids of the list, such as `g:cardFees:`. */
export function errorsAfterRemoval(
  errors: ReadonlyMap<string, string>,
  listPrefix: string,
  index: number,
  removed = true,
): Map<string, string> {
  const rest = new Map<string, string>()
  for (const [field, message] of errors) {
    const item = field.startsWith(listPrefix) ? /^(\d+):/.exec(field.slice(listPrefix.length)) : null
    if (item?.[1] === undefined) {
      rest.set(field, message)
      continue
    }
    const at = Number(item[1])
    if (at === index) continue
    const moved = removed && at > index ? at - 1 : at
    rest.set(`${listPrefix}${moved}${field.slice(listPrefix.length + item[1].length)}`, message)
  }
  return rest
}

/** The option that holds the control with this id, so a refusal can open the panel the control is in. The plan length is
 *  not in an option. */
export function optionOfControl(id: string): OptionId | null {
  if (id === 'g:cash') return 'cash'
  if (id.startsWith('g:bank:')) return 'bank'
  if (id === 'g:card' || id === 'g:cardAccess' || id.startsWith('g:cardFees:')) return 'releaseCard'
  if (id.startsWith('g:extraCosts:')) return 'extraCost'
  if (id.startsWith('g:extraBills:')) return 'extraBill'
  if (id.startsWith('g:extraIncome:')) return 'extraIncome'
  const named = /^g:(everyday|bills|income):(\w+):/.exec(id)
  const box = named?.[2]
  if (box === undefined) return null
  if (named?.[1] === 'everyday') return box === 'food' || box === 'transport' ? box : null
  if (named?.[1] === 'income') return INCOME_ORDER.find((entry) => entry === box) ?? null
  return BILL_ORDER.find((entry) => entry === box) ?? null
}

// ----- the rows of costs, in the fixed order -----

type RowSource = { type: 'cost'; answer: CostAnswer } | { type: 'bill'; answer: BillAnswer }
/** One cost the answers add. `id` is the start of the id of each of its controls on the screen. */
export type Row = {
  key: string
  step: 'have' | 'everyday' | 'owed'
  label: string
  kind: CostKind
  source: RowSource
  id: string
  /** The group the row is drawn in, which names it in a summary when the person gave no name. */
  group: string
  /** The way of paying that is fixed for the row, whatever was answered: a card fee comes off the card. */
  fixedPermitted?: PermittedMethod
}

/** The card fees, Food, Bus or transport, the added costs, Rent or housing, Phone, Child support, Collection payment,
 *  Credit card bill and the added bills, whatever order the person filled them in. Only an answer that holds information
 *  makes a row. */
export function rowsOf(answers: GuidedAnswers): Row[] {
  const rows: Omit<Row, 'key'>[] = []
  answers.cardFees.forEach((answer, index) => {
    if (!hasInfo(answer)) return
    rows.push({
      step: 'have',
      label: FEE_GROUP,
      kind: 'otherBill',
      source: { type: 'cost', answer },
      id: `g:cardFees:${index}`,
      group: FEE_GROUP,
      fixedPermitted: 'card',
    })
  })
  for (const box of EVERYDAY_ORDER) {
    const answer = answers.everyday[box]
    if (answer !== null && hasInfo(answer)) {
      rows.push({
        step: 'everyday',
        label: EVERYDAY_OPTIONS[box],
        kind: EVERYDAY_KIND[box],
        source: { type: 'cost', answer },
        id: `g:everyday:${box}`,
        group: EVERYDAY_OPTIONS[box],
      })
    }
  }
  answers.extraCosts.forEach((answer, index) => {
    if (!hasInfo(answer)) return
    rows.push({
      step: 'everyday',
      label: answer.name.trim(),
      kind: 'everyday',
      source: { type: 'cost', answer },
      id: `g:extraCosts:${index}`,
      group: COST_GROUP,
    })
  })
  for (const box of BILL_ORDER) {
    const answer = answers.bills[box]
    if (answer !== null && hasInfo(answer)) {
      rows.push({
        step: 'owed',
        label: OWED_OPTIONS[box],
        kind: BILL_KIND[box],
        source: { type: 'bill', answer },
        id: `g:bills:${box}`,
        group: OWED_OPTIONS[box],
      })
    }
  }
  answers.extraBills.forEach((answer, index) => {
    if (!hasInfo(answer)) return
    rows.push({
      step: 'owed',
      label: answer.name.trim(),
      kind: 'otherBill',
      source: { type: 'bill', answer },
      id: `g:extraBills:${index}`,
      group: BILL_GROUP,
    })
  })
  return rows.map((row, index) => ({ ...row, key: `newc${index + 1}` }))
}

/** One income the answers hold, in the order Enter's draft takes them. `id` is the start of the id of each of its controls on
 *  the screen. `source` is the box, or the kind an added item chose, which is null until it is chosen. */
export type IncomeEntry = { id: string; source: IncomeSource | null; item: boolean; answer: IncomeAnswer }

/** The incomes that hold an answer: the boxes in the order of the boxes, then the added items in the order of the list
 *  (ticket 54, decision 12). This is the list Enter's draft takes. */
export function answeredIncomes(answers: GuidedAnswers): IncomeEntry[] {
  const boxes = INCOME_ORDER.flatMap((box): IncomeEntry[] => {
    const answer = answers.income[box]
    return answer !== null && hasInfo(answer) ? [{ id: `g:income:${box}`, source: box, item: false, answer }] : []
  })
  const items = answers.extraIncomes.flatMap((answer, index): IncomeEntry[] =>
    hasInfo(answer) ? [{ id: `g:extraIncome:${index}`, source: answer.source, item: true, answer }] : [],
  )
  return [...boxes, ...items]
}

/** The cap of six counts the answered boxes plus the added items (ticket 54, decision 3). An added item counts as soon as it
 *  is on the page, answered or not, so the list can never hold more than six answers. */
export function incomesCounted(answers: GuidedAnswers): number {
  return INCOME_ORDER.filter((box) => held(answers.income[box])).length + answers.extraIncomes.length
}
/** True when no income can be added: an unanswered box shows the cap line in place of its fields. */
export function incomeCapReached(answers: GuidedAnswers): boolean {
  return incomesCounted(answers) >= MAX_INCOMES
}

// ----- the mapping -----

const planFor = (start: string, answers: GuidedAnswers): PlanWindow | null =>
  isLocalDate(start) ? { start, lengthDays: planLengthOf(answers, start) } : null

/** A date from a date field as Enter's day draft: a day of the plan, any other date, or none while empty. This is Enter's
 *  own rule, which Enter does not export. */
function dayDraftOfDate(plan: PlanWindow | null, date: string): DayDraft {
  if (date === '') return { kind: 'none' }
  return plan !== null && isLocalDate(date) && dayOf(plan, date) !== null
    ? { kind: 'day', date }
    : { kind: 'other', date }
}

function scheduleOf(cost: CostDraft, plan: PlanWindow | null, source: RowSource): CostDraft {
  if (source.type === 'bill') {
    const { answer } = source
    if (answer.dueUnknown) return { ...cost, when: 'noDate' }
    return answer.repeats === 'monthly'
      ? { ...cost, when: 'monthly', due: answer.due }
      : { ...cost, when: 'once', on: dayDraftOfDate(plan, answer.due) }
  }
  const { answer } = source
  if (answer.when === 'daily') return { ...cost, when: 'daily', first: answer.first, last: { kind: 'planEnd' } }
  if (answer.when === null) return cost
  if (answer.dateUnknown) return { ...cost, when: 'noDate' }
  return answer.when === 'monthly'
    ? { ...cost, when: 'monthly', due: answer.date }
    : { ...cost, when: 'once', on: dayDraftOfDate(plan, answer.date) }
}

function costDraftOf(key: string, row: Row, plan: PlanWindow | null): CostDraft {
  const { answer } = row.source
  const cost = scheduleOf(
    { ...newCostDraft(key), label: row.label, kind: row.kind, amount: answer.amount },
    plan,
    row.source,
  )
  const permitted = row.fixedPermitted ?? answer.permitted
  return permitted === null ? cost : setCostPermitted(cost, permitted)
}

/** A new draft, from `base` (an Enter draft of an empty session) with only what the person answered. A typed amount is
 *  copied as text. Nothing the person did not answer is filled, and no amount is ever made zero. */
export function applyGuidedAnswers(base: EntryDraft, answers: GuidedAnswers): EntryDraft {
  let draft: EntryDraft = { ...base }
  if (hasInfo(answers.cash)) draft = { ...draft, cash: answers.cash }
  if (hasInfo(answers.card) || answers.cardAccess !== null) {
    draft = { ...draft, card: answers.card, cardAccess: answers.cardAccess }
  }
  if (bankAnswered(answers.bank) || BANK_NAMES.some((name) => answers.bank[name].counted)) {
    draft = { ...draft, bank: answers.bank }
  }
  const plan = planFor(draft.start, answers)
  const costs: CostDraft[] = [...draft.costs]
  for (const row of rowsOf(answers)) costs.push(costDraftOf(nextCostKey(costs), row, plan))
  draft = { ...draft, costs }
  const incomes = answeredIncomes(answers).map(({ source, answer }): IncomeDraft => ({
    source,
    repeats: answer.repeats,
    expectedOn: answer.expectedOn,
    amount: answer.amount,
    usableOn: answer.usableOn,
    method: answer.method,
    confirmed: 'unknown',
  }))
  if (incomes.length > 0) draft = { ...draft, incomes }
  if (answers.unsure) return setDraftUnsure(draft, true)
  return answers.end === draft.end ? draft : setDraftEnd(draft, answers.end)
}

// ----- errors -----

const planOf = (answers: GuidedAnswers, today: LocalDate): PlanWindow => ({
  start: today,
  lengthDays: planLengthOf(answers, today),
})

function moneyError(field: string, draft: MoneyDraft, errors: FieldError[]): void {
  const parsed = amountOfDraft(draft)
  if (!parsed.ok) errors.push({ field, message: parseMessage(parsed.error) })
}

/** The checks Next makes on one cost or fee that holds information, in the order of its fields. */
function costErrors(id: string, answer: CostAnswer, named: boolean, noWay: boolean, errors: FieldError[]): void {
  if (named && answer.name.trim() === '') errors.push({ field: `${id}:name`, message: ERROR_NAME })
  moneyError(`${id}:amount`, answer.amount, errors)
  if (answer.when === null) errors.push({ field: `${id}:when`, message: ERROR_HOW_OFTEN })
  else if (answer.when === 'daily') {
    if (answer.first.kind === 'none') errors.push({ field: `${id}:first`, message: ERROR_FIRST_DAY })
  } else if (!answer.dateUnknown && answer.date === '') {
    errors.push({ field: `${id}:date`, message: answer.when === 'monthly' ? ERROR_FIRST_DUE : ERROR_DATE })
  }
  if (!noWay && answer.permitted === null) errors.push({ field: `${id}:permitted`, message: ERROR_WAY })
}

function billErrors(id: string, answer: BillAnswer, named: boolean, errors: FieldError[]): void {
  if (named && answer.name.trim() === '') errors.push({ field: `${id}:name`, message: ERROR_NAME })
  moneyError(`${id}:amount`, answer.amount, errors)
  if (!answer.dueUnknown && answer.due === '') errors.push({ field: `${id}:due`, message: ERROR_DUE })
  if (answer.permitted === null) errors.push({ field: `${id}:permitted`, message: ERROR_WAY })
}

/** The checks Next makes on a step: an amount that does not read as money, and a fee, cost or bill that holds
 *  information but lacks its How often, its date, its name or its way of paying. Field keys are the ids of the controls. */
export function stepErrors(answers: GuidedAnswers, step: StepId): FieldError[] {
  const errors: FieldError[] = []
  if (step === 'welcome') {
    const end = answers.unsure ? null : planEndError(answers.day1, answers.end)
    if (end !== null) errors.push({ field: PLAN_END_ID, message: end })
  }
  if (step === 'have') {
    moneyError('g:cash', answers.cash, errors)
    moneyError('g:card', answers.card, errors)
    const bankProblems: FieldError[] = []
    bankErrors(answers.bank, bankProblems)
    errors.push(...bankProblems.map((problem) => ({ field: `g:${problem.field}`, message: problem.message })))
  }
  if (step === 'have' || step === 'everyday' || step === 'owed') {
    for (const row of rowsOf(answers)) {
      if (row.step !== step) continue
      const named = row.id.startsWith('g:extraCosts:') || row.id.startsWith('g:extraBills:')
      if (row.source.type === 'bill') billErrors(row.id, row.source.answer, named, errors)
      else costErrors(row.id, row.source.answer, named, row.fixedPermitted !== undefined, errors)
    }
  } else if (step === 'income') {
    for (const { id, source, item, answer } of answeredIncomes(answers)) {
      if (item && source === null) errors.push({ field: `${id}:source`, message: MESSAGE_CHOOSE_KIND })
      if (answer.repeats === null) errors.push({ field: `${id}:repeats`, message: ERROR_HOW_OFTEN })
      moneyError(`${id}:amount`, answer.amount, errors)
    }
  }
  return errors
}

/** The step an Enter field belongs to. */
export function errorStep(field: string, answers: GuidedAnswers): StepId {
  const row = /^c:newc(\d+):/.exec(field)
  if (row?.[1] !== undefined) return rowsOf(answers)[Number(row[1]) - 1]?.step ?? 'have'
  if (payFieldOf(field) !== null) return 'income'
  if (field === 'start' || field === 'end' || field === 'end-unsure') return 'welcome'
  return 'have'
}

/** The name of the control of a bill or cost that an Enter field is drawn as. */
function rowControl(row: Row, name: string): string {
  const { source } = row
  if (name === 'label') return 'name'
  if (name === 'amount') return 'amount'
  if (name === 'permitted' || name === 'assigned') return 'permitted'
  if (source.type === 'bill') return 'due'
  // A day is asked for only after How often is answered, so a day nobody asked for is shown on How often itself.
  if (source.answer.when === null) return 'when'
  if (name === 'when') return 'when'
  return name === 'first' || name === 'last' ? 'first' : 'date'
}

/** The id of the control an Enter field is drawn as on the screen. */
function controlOf(field: string, answers: GuidedAnswers): string {
  const row = /^c:newc(\d+):(\w+)$/.exec(field)
  if (row?.[1] !== undefined && row[2] !== undefined) {
    const found = rowsOf(answers)[Number(row[1]) - 1]
    return found === undefined ? 'g:cash' : `${found.id}:${rowControl(found, row[2])}`
  }
  const pay = payFieldOf(field)
  if (pay !== null) {
    // The income at this place in Enter's list is the answered box or added item at the same place.
    const found = answeredIncomes(answers)[pay.index]
    // A box is its own kind and an item asks it, and the guided start does not ask the confirmation, so a confirmation is
    // shown on the nearest control and a kind that a box cannot show on How often.
    const name =
      pay.name === 'confirmed' ? 'method' : pay.name === 'source' && found?.item !== true ? 'repeats' : pay.name
    return found === undefined ? 'g:cash' : `${found.id}:${name}`
  }
  switch (field) {
    case 'card':
      return 'g:card'
    case 'bank:checking':
    case 'bank:savings':
      return `g:${field}`
    case 'cardAccess':
      return 'g:cardAccess'
    case 'start':
    case 'end':
      return PLAN_END_ID
    case 'end-unsure':
      return `${PLAN_END_ID}-unsure`
    default:
      return 'g:cash'
  }
}

export type GuidedError = { step: StepId; field: string; id: string; message: string }
export type FinishResult = { ok: true; commands: Command[]; session: Session } | { ok: false; errors: GuidedError[] }

/** Builds an Enter draft from the answers and runs Enter's own `submitEntry` on it. It dispatches nothing. Its commands
 *  are the commands of Enter's Review button, and a rejected answer comes back with the step it belongs to. */
export function finishGuided(answers: GuidedAnswers, today: LocalDate = todayLocal()): FinishResult {
  const draft = applyGuidedAnswers(toEntryDraft(emptySession, today), answers)
  const result = submitEntry(draft, emptySession)
  if (result.ok) return { ok: true, commands: result.commands, session: result.session }
  const errors = result.errors
    .map((error) => ({
      step: errorStep(error.field, answers),
      field: error.field,
      id: controlOf(error.field, answers),
      message: error.message,
    }))
    .toSorted((a, b) => stepIndex(a.step) - stepIndex(b.step))
  return { ok: false, errors }
}

// ----- the summary -----

export type GuidedSummary = { empty: boolean; lines: string[] }

function amountWords(draft: MoneyDraft): string {
  const parsed = amountOfDraft(draft)
  return parsed.ok ? formatAmount(parsed.amount) : summaryWords.notFinished
}

function dayWords(plan: PlanWindow, value: DayDraft): string {
  if ((value.kind === 'day' || value.kind === 'other') && isLocalDate(value.date)) return dayLabel(plan, value.date)
  if (value.kind === 'other') return value.date
  return "I don't know"
}

function knownDayWords(plan: PlanWindow, value: DayDraft): string | null {
  return (value.kind === 'day' || value.kind === 'other') && isLocalDate(value.date) ? dayLabel(plan, value.date) : null
}

/** J14 of ticket 54: one income of the summary, `{kind}: {schedule}, {amount}`, then `, usable {day}` when that day is known. A
 *  schedule is `expected {day}` for Just once and `every week from {day}` and so on for one that repeats; a first day that is not
 *  known reads `expected day not known` or `every week, first day not known`. A repeating income's amount is the amount of each
 *  payment, and an amount not known reads `amount not known`. */
function incomeLine(plan: PlanWindow, kind: string, answer: IncomeAnswer): string {
  const repeats = answer.repeats ?? 'once'
  const first = knownDayWords(plan, answer.expectedOn)
  const every = { weekly: 'every week', everyTwoWeeks: 'every 2 weeks', monthly: 'every month', once: '' }[repeats]
  const schedule =
    repeats === 'once'
      ? first === null
        ? 'expected day not known'
        : `expected ${first}`
      : first === null
        ? `${every}, first day not known`
        : `${every} from ${first}`
  const paid = answer.amount
  const unknownAmount = paid.choice === 'unknown' || (paid.choice === 'typed' && paid.text.trim() === '')
  const money = unknownAmount ? null : amountWords(paid)
  const amount = money === null ? 'amount not known' : repeats === 'once' ? money : `amount each payment ${money}`
  const usable = knownDayWords(plan, answer.usableOn)
  return `${kind}: ${schedule}, ${amount}${usable === null ? '' : `, usable ${usable}`}`
}

/** The lines of step 6, one for each filled item and each income. */
export function guidedSummary(answers: GuidedAnswers, today: LocalDate): GuidedSummary {
  if (nothingAnswered(answers)) return { empty: true, lines: [] }
  const plan = planOf(answers, today)
  const lines: string[] = []
  if (hasInfo(answers.cash)) lines.push(`Cash: ${amountWords(answers.cash)}`)
  if (hasInfo(answers.card) || answers.cardAccess !== null) {
    const access = answers.cardAccess === null ? '' : `, access ${cardAccessWords[answers.cardAccess]}`
    lines.push(`Release card: ${amountWords(answers.card)}${access}`)
  }
  for (const name of BANK_NAMES) {
    const account = answers.bank[name]
    if (bankHolds(account))
      lines.push(
        `${bankAccountWords[name]}: ${amountWords(account.amount)}, ${account.counted ? 'counted' : 'not counted'}`,
      )
  }
  lines.push(`Plan: ${answers.unsure ? summaryWords.unsurePlan : planLengthText(plan.lengthDays)}`)
  const draft = applyGuidedAnswers(toEntryDraft(emptySession, today), answers)
  const rows = rowsOf(answers)
  for (const [index, cost] of draft.costs.entries()) {
    const label = cost.label === '' ? (rows[index]?.group ?? COST_GROUP) : cost.label
    lines.push(`${label}: ${costSummary(cost, plan)}`)
  }
  const listed = answeredIncomes(answers)
  const [only] = listed
  if (listed.length === 1 && only !== undefined && only.source === 'job' && only.answer.repeats === 'once') {
    // A lone Pay from a job income paid once reads as it always has.
    const paid = only.answer.amount
    const amount = paid.choice === 'typed' && paid.text.trim() === '' ? "I don't know" : amountWords(paid)
    lines.push(
      `Income: ${amount}, expected ${dayWords(plan, only.answer.expectedOn)}, usable ${dayWords(plan, only.answer.usableOn)}`,
    )
  } else {
    // Two incomes of one kind read "Pay from a job, 1 of 2" (decision 17); an item whose kind is not chosen reads "Income".
    const kinds = distinctNames(listed.map(({ source }) => (source === null ? INCOME_GROUP : INCOME_BOXES[source])))
    for (const [index, { answer }] of listed.entries())
      lines.push(incomeLine(plan, kinds[index] ?? INCOME_GROUP, answer))
  }
  return { empty: false, lines }
}
