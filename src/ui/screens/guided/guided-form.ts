// src/ui/screens/guided/guided-form.ts
// The answers of the guided start and the pure functions that turn them into an Enter draft. No React import.
// The guided start builds no commands of its own: `finishGuided` builds an Enter draft and runs `submitEntry` on it.
import {
  cardAccessWords,
  dayLabel,
  emptySession,
  formatAmount,
  isLocalDate,
  planLengthWords,
  type CardAccess,
  type Command,
  type CostKind,
  type LocalDate,
  type PayMethod,
  type PermittedMethod,
  type PlanWindow,
  type Session,
} from '../../../packages/domain'
import { amountOfDraft, type DayDraft, type MoneyDraft } from '../../parts/field-values'
import { todayLocal } from '../../shell/today'
import {
  chooseDraftLength,
  costSummary,
  newCostDraft,
  newIncomeDraft,
  nextCostKey,
  parseMessage,
  setCostPermitted,
  submitEntry,
  toEntryDraft,
  type CostDraft,
  type EntryDraft,
  type FieldError,
  type IncomeDraft,
  type LengthChoice,
} from '../enter/entry-form'
import {
  EVERYDAY_BOXES,
  EVERYDAY_HEADING,
  HAVE_HEADING,
  INCOME_BOXES,
  INCOME_HEADING,
  OWED_BOXES,
  OWED_HEADING,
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

// ----- the answers -----

export type CostAnswer = {
  amount: MoneyDraft // { text: '', choice: 'typed' } when untouched
  when: 'once' | 'daily' | 'noDate' | null // null means not answered
  on: DayDraft // read when `when` is 'once'. For a Credit card bill it is the due day, and 'unknown' means No date yet
  first: DayDraft // read when `when` is 'daily'
  permitted: PermittedMethod | null
}
export type IncomeAnswer = {
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
}
export type EverydayBox = keyof typeof EVERYDAY_BOXES
export type OwedBox = keyof typeof OWED_BOXES
export type IncomeBox = keyof typeof INCOME_BOXES
export type GuidedAnswers = {
  have: { releaseCard: boolean; cash: boolean; bank: boolean }
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  length: LengthChoice // starts '14', Enter's own default
  cardFee: CostAnswer | null // null: "Add a card fee" was not pressed
  everyday: Record<EverydayBox, CostAnswer | null>
  owed: Record<OwedBox, CostAnswer | null>
  income: Record<IncomeBox, IncomeAnswer | null>
}

const BLANK: MoneyDraft = { text: '', choice: 'typed' }
export const EVERYDAY_ORDER: EverydayBox[] = ['food', 'transport', 'phone', 'housing', 'otherBill']
export const OWED_ORDER: OwedBox[] = ['childSupport', 'collection', 'creditCard']
export const INCOME_ORDER: IncomeBox[] = ['job', 'socialSecurity', 'unemployment', 'other']
const EVERYDAY_KIND: Record<EverydayBox, CostKind> = {
  food: 'everyday',
  transport: 'everyday',
  phone: 'everyday',
  housing: 'otherBill',
  otherBill: 'otherBill',
}
const OWED_KIND: Record<OwedBox, CostKind> = {
  childSupport: 'courtOrdered',
  collection: 'collector',
  creditCard: 'currentCardMinimum',
}

export function newCostAnswer(): CostAnswer {
  return { amount: { ...BLANK }, when: null, on: { kind: 'none' }, first: { kind: 'none' }, permitted: null }
}
export function newIncomeAnswer(): IncomeAnswer {
  const fresh = newIncomeDraft()
  return { expectedOn: fresh.expectedOn, amount: fresh.amount, usableOn: fresh.usableOn, method: fresh.method }
}
export function emptyAnswers(): GuidedAnswers {
  return {
    have: { releaseCard: false, cash: false, bank: false },
    cash: { ...BLANK },
    card: { ...BLANK },
    cardAccess: null,
    length: '14',
    cardFee: null,
    everyday: { food: null, transport: null, phone: null, housing: null, otherBill: null },
    owed: { childSupport: null, collection: null, creditCard: null },
    income: { job: null, socialSecurity: null, unemployment: null, other: null },
  }
}

/** True when the person answered nothing. A plan length left at its default is not an answer. */
export function nothingAnswered(answers: GuidedAnswers): boolean {
  return (
    !answers.have.releaseCard &&
    !answers.have.cash &&
    !answers.have.bank &&
    answers.length === '14' &&
    rowsOf(answers).length === 0 &&
    INCOME_ORDER.every((box) => answers.income[box] === null)
  )
}

// ----- the rows of costs, in the fixed order -----

/** One cost the answers add. `id` is the start of the id of each of its controls on the screen. */
export type Row = {
  key: string
  step: 'have' | 'everyday' | 'owed'
  label: string
  kind: CostKind
  answer: CostAnswer
  id: string
  creditCard: boolean
  /** The way of paying that is fixed for the row, whatever was answered: a card fee comes off the card. */
  fixedPermitted?: PermittedMethod
}

/** The card fee, then the everyday boxes, then the boxes of what is owed, whatever order the person chose them in. */
export function rowsOf(answers: GuidedAnswers): Row[] {
  const rows: Omit<Row, 'key'>[] = []
  if (answers.have.releaseCard && answers.cardFee !== null) {
    rows.push({
      step: 'have',
      label: 'Release card fee',
      kind: 'otherBill',
      answer: answers.cardFee,
      id: 'g:cardFee',
      creditCard: false,
      fixedPermitted: 'card',
    })
  }
  for (const box of EVERYDAY_ORDER) {
    const answer = answers.everyday[box]
    if (answer !== null) {
      rows.push({
        step: 'everyday',
        label: EVERYDAY_BOXES[box],
        kind: EVERYDAY_KIND[box],
        answer,
        id: `g:everyday:${box}`,
        creditCard: false,
      })
    }
  }
  for (const box of OWED_ORDER) {
    const answer = answers.owed[box]
    if (answer !== null) {
      rows.push({
        step: 'owed',
        label: OWED_BOXES[box],
        kind: OWED_KIND[box],
        answer,
        id: `g:owed:${box}`,
        creditCard: box === 'creditCard',
      })
    }
  }
  return rows.map((row, index) => ({ ...row, key: `newc${index + 1}` }))
}

function knownDate(value: DayDraft): LocalDate | null {
  return (value.kind === 'day' || value.kind === 'other') && isLocalDate(value.date) ? value.date : null
}

/** The income kept when several boxes are chosen: the one expected first, and the first in box order among equals or
 *  when none has a known day. Boxes not kept are `others`, in box order. */
export function keptIncome(
  answers: GuidedAnswers,
): { box: IncomeBox; answer: IncomeAnswer; others: IncomeBox[] } | null {
  const chosen = INCOME_ORDER.flatMap((box) => {
    const answer = answers.income[box]
    return answer === null ? [] : [{ box, answer }]
  })
  const first = chosen[0]
  if (first === undefined) return null
  let kept = first
  let keptDate = knownDate(first.answer.expectedOn)
  for (const entry of chosen.slice(1)) {
    const date = knownDate(entry.answer.expectedOn)
    if (date !== null && (keptDate === null || date < keptDate)) {
      kept = entry
      keptDate = date
    }
  }
  return {
    box: kept.box,
    answer: kept.answer,
    others: chosen.filter((entry) => entry.box !== kept.box).map((entry) => entry.box),
  }
}

// ----- the mapping -----

function costDraftOf(key: string, row: Row): CostDraft {
  const { answer } = row
  let cost: CostDraft = { ...newCostDraft(key), label: row.label, kind: row.kind, amount: answer.amount }
  if (row.creditCard) {
    // Due day: a day gives One day, "I don't know" gives No date yet, and none given is Enter's own new-cost default.
    cost = answer.on.kind === 'unknown' ? { ...cost, when: 'noDate' } : { ...cost, when: 'once', on: answer.on }
  } else if (answer.when === 'once') cost = { ...cost, when: 'once', on: answer.on }
  else if (answer.when === 'daily') cost = { ...cost, when: 'daily', first: answer.first, last: { kind: 'planEnd' } }
  else if (answer.when === 'noDate') cost = { ...cost, when: 'noDate' }
  const permitted = row.fixedPermitted ?? answer.permitted
  return permitted === null ? cost : setCostPermitted(cost, permitted)
}

/** A new draft, from `base` (an Enter draft of an empty session) with only what the person answered. A typed amount is
 *  copied as text. Nothing the person did not answer is filled, and no amount is ever made zero. */
export function applyGuidedAnswers(base: EntryDraft, answers: GuidedAnswers): EntryDraft {
  let draft: EntryDraft = { ...base }
  if (answers.have.cash) draft = { ...draft, cash: answers.cash }
  if (answers.have.releaseCard) draft = { ...draft, card: answers.card, cardAccess: answers.cardAccess }
  const rows = rowsOf(answers)
  const costs: CostDraft[] = [...draft.costs]
  for (const row of rows) costs.push(costDraftOf(nextCostKey(costs), row))
  draft = { ...draft, costs }
  const kept = keptIncome(answers)
  if (kept !== null) {
    const income: IncomeDraft = { ...kept.answer, confirmed: 'unknown' }
    draft = { ...draft, income }
  }
  return answers.length === '14' ? draft : chooseDraftLength(draft, draft.start, answers.length)
}

// ----- errors -----

const planOf = (answers: GuidedAnswers, today: LocalDate): PlanWindow => ({
  start: today,
  lengthDays: answers.length === '21' ? 21 : 14,
})

function moneyError(field: string, draft: MoneyDraft, errors: FieldError[]): void {
  const parsed = amountOfDraft(draft)
  if (!parsed.ok) errors.push({ field, message: parseMessage(parsed.error) })
}

/** The checks Next makes on a step: an amount that does not read as money. Field keys are `g:<field>`. */
export function stepErrors(answers: GuidedAnswers, step: StepId): FieldError[] {
  const errors: FieldError[] = []
  if (step === 'have') {
    if (answers.have.cash) moneyError('g:cash', answers.cash, errors)
    if (answers.have.releaseCard) {
      moneyError('g:card', answers.card, errors)
      if (answers.cardFee !== null) moneyError('g:cardFee:amount', answers.cardFee.amount, errors)
    }
  } else if (step === 'everyday' || step === 'owed') {
    for (const row of rowsOf(answers)) if (row.step === step) moneyError(`${row.id}:amount`, row.answer.amount, errors)
  } else if (step === 'income') {
    for (const box of INCOME_ORDER) {
      const answer = answers.income[box]
      if (answer !== null) moneyError(`g:income:${box}:amount`, answer.amount, errors)
    }
  }
  return errors
}

/** The step an Enter field belongs to. */
export function errorStep(field: string, answers: GuidedAnswers): StepId {
  const row = /^c:newc(\d+):/.exec(field)
  if (row?.[1] !== undefined) return rowsOf(answers)[Number(row[1]) - 1]?.step ?? 'have'
  if (field.startsWith('pay:')) return 'income'
  return 'have'
}

/** The id of the control an Enter field is drawn as on the screen. */
function controlOf(field: string, answers: GuidedAnswers): string {
  const row = /^c:newc(\d+):(\w+)$/.exec(field)
  if (row?.[1] !== undefined && row[2] !== undefined) {
    const found = rowsOf(answers)[Number(row[1]) - 1]
    if (found === undefined) return 'g:cash'
    let name = row[2] === 'last' ? 'first' : row[2] === 'assigned' || row[2] === 'label' ? 'permitted' : row[2]
    // A day is asked for only after When is answered, so a day nobody asked for is shown on When itself.
    if ((name === 'on' || name === 'first') && found.answer.when === null && !found.creditCard) name = 'when'
    return `${found.id}:${name}`
  }
  const pay = /^pay:(\w+)$/.exec(field)
  if (pay?.[1] !== undefined) {
    const kept = keptIncome(answers)
    const name = pay[1] === 'confirmed' || pay[1] === 'method' ? 'method' : pay[1]
    return kept === null ? 'g:cash' : `g:income:${kept.box}:${name}`
  }
  switch (field) {
    case 'card':
      return 'g:card'
    case 'cardAccess':
      return 'g:cardAccess'
    case 'start':
    case 'lengthDays':
      return 'g:length'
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

/** The lines of step 6, one for each filled item and one for each income not kept. */
export function guidedSummary(answers: GuidedAnswers, today: LocalDate): GuidedSummary {
  if (nothingAnswered(answers)) return { empty: true, lines: [] }
  const plan = planOf(answers, today)
  const lines: string[] = []
  if (answers.have.cash) lines.push(`Cash: ${amountWords(answers.cash)}`)
  if (answers.have.releaseCard) {
    const access = answers.cardAccess === null ? '' : `, access ${cardAccessWords[answers.cardAccess]}`
    lines.push(`Release card: ${amountWords(answers.card)}${access}`)
  }
  if (answers.have.bank) lines.push(summaryWords.bank)
  lines.push(
    `Plan: ${answers.length === 'unsure' ? summaryWords.unsurePlan : planLengthWords[answers.length === '21' ? 21 : 14]}`,
  )
  const draft = applyGuidedAnswers(toEntryDraft(emptySession, today), answers)
  for (const cost of draft.costs) lines.push(`${cost.label}: ${costSummary(cost, plan)}`)
  const kept = keptIncome(answers)
  if (kept !== null) {
    const paid = kept.answer.amount
    const amount = paid.choice === 'typed' && paid.text.trim() === '' ? "I don't know" : amountWords(paid)
    lines.push(
      `Income: ${amount}, expected ${dayWords(plan, kept.answer.expectedOn)}, usable ${dayWords(plan, kept.answer.usableOn)}`,
    )
    for (const other of kept.others) lines.push(summaryWords.notCounted(INCOME_BOXES[other]))
  }
  return { empty: false, lines }
}
