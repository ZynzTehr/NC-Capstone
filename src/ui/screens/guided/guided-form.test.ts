// Unit suite guided-form: rows QM, QS, QF, QE and QW of ticket 44, and the rows of ticket 43 that it keeps (GF, GN).
// Expected values are literals. The Dana and Renee oracle rows are QM23 and QM24.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../../app.config'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  apply,
  emptySession,
  forecast,
  incomesOf,
  toForecastInput,
  type Command,
  type Session,
} from '../../../packages/domain'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { blankBank, newIncomeDraft, submitEntry, toEntryDraft } from '../enter/entry-form'
import {
  answeredCount,
  applyGuidedAnswers,
  bankOffered,
  clearOption,
  emptyAnswers,
  errorsAfterRemoval,
  errorStep,
  finishGuided,
  firstOption,
  guidedSummary,
  hasInfo,
  incomesCounted,
  newBillAnswer,
  newCostAnswer,
  newExtraIncomeAnswer,
  newIncomeAnswer,
  nextStep,
  nothingAnswered,
  planAnswered,
  rebaseAnswers,
  optionAnswered,
  optionOfControl,
  previousStep,
  progressLine,
  progressSegments,
  STEPS,
  stepAnswered,
  stepErrors,
  type BillAnswer,
  type CostAnswer,
  type ExtraIncomeAnswer,
  type GuidedAnswers,
  type IncomeAnswer,
} from './guided-form'
import * as words from './guided-words'
import { guidedStrings, needsChangeLine } from './guided-words'

const TODAY = '2026-12-01'
const base = toEntryDraft(emptySession, TODAY)
const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const unknown: MoneyDraft = { text: '', choice: 'unknown' }
const BLANK: MoneyDraft = { text: '', choice: 'typed' }
const day = (n: number): DayDraft => ({ kind: 'day', date: `2026-12-${String(n).padStart(2, '0')}` })

function answers(over: Partial<GuidedAnswers> = {}): GuidedAnswers {
  return { ...emptyAnswers(TODAY), ...over }
}
function cost(over: Partial<CostAnswer>): CostAnswer {
  return { ...newCostAnswer(), ...over }
}
function bill(over: Partial<BillAnswer>, repeats: BillAnswer['repeats'] = 'once'): BillAnswer {
  return { ...newBillAnswer(repeats), ...over }
}
/** An income box answer. How often starts chosen as Just once here, so a row that builds an income runs as it did; a fresh
 *  `newIncomeAnswer()` has none chosen. */
function income(over: Partial<IncomeAnswer>): IncomeAnswer {
  return { ...newIncomeAnswer(), repeats: 'once', ...over }
}
/** An added income item, with a kind and Just once chosen, so a row that builds an income runs as it would for a box. */
function extra(over: Partial<ExtraIncomeAnswer>): ExtraIncomeAnswer {
  return { ...newExtraIncomeAnswer(), source: 'job', repeats: 'once', ...over }
}
const everyday = (over: Partial<GuidedAnswers['everyday']>): GuidedAnswers['everyday'] => ({
  ...emptyAnswers().everyday,
  ...over,
})
const bills = (over: Partial<GuidedAnswers['bills']>): GuidedAnswers['bills'] => ({ ...emptyAnswers().bills, ...over })
const incomes = (over: Partial<GuidedAnswers['income']>): GuidedAnswers['income'] => ({
  ...emptyAnswers().income,
  ...over,
})
const food6 = cost({ amount: typed('6'), when: 'daily', first: day(1), permitted: 'either' })
const bus4 = cost({ amount: typed('4'), when: 'daily', first: day(1), permitted: 'cash' })
const rent600 = bill({ amount: typed('600'), due: '2026-12-05', permitted: 'cash' }, 'monthly')
const phone40 = bill({ amount: typed('40'), due: '2026-12-12', permitted: 'cash' }, 'monthly')
const job70 = income({ expectedOn: day(13), amount: typed('70'), usableOn: day(13), method: 'cash' })

function applied(a: GuidedAnswers) {
  return applyGuidedAnswers(base, a)
}
function run(session: Session, commands: Command[]): Session {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${command.type}`)
    current = result.session
  }
  return current
}

describe('applyGuidedAnswers: money and the plan', () => {
  test('QM1 nothing answered: equal to the base draft, field by field', () => {
    expect(applied(answers())).toEqual(base)
  })
  test('QM2 cash 40', () => {
    const draft = applied(answers({ cash: typed('40') }))
    expect(draft.cash).toEqual({ text: '40', choice: 'typed' })
    expect(draft.card).toEqual(BLANK)
    expect(draft.cardAccess).toBeNull()
    expect(draft.costs).toEqual([])
    expect({ ...draft, cash: base.cash }).toEqual(base)
  })
  test("QM3 cash I don't know", () => {
    expect(applied(answers({ cash: unknown })).cash).toEqual({ text: '', choice: 'unknown' })
  })
  test('QM4 the Cash panel opened and nothing typed is not an answer', () => {
    expect(applied(answers({ cash: typed('  ') }))).toEqual(base)
  })
  test('QM5 release card 140, available', () => {
    const draft = applied(answers({ card: typed('140'), cardAccess: 'available' }))
    expect(draft.card).toEqual({ text: '140', choice: 'typed' })
    expect(draft.cardAccess).toBe('available')
  })
  test('QM6 access unavailable, amount blank: access is an answer', () => {
    const draft = applied(answers({ cardAccess: 'unavailable' }))
    expect(draft.card).toEqual(BLANK)
    expect(draft.cardAccess).toBe('unavailable')
  })
  test('QM7 release card 140, available, a fee, then Remove: the draft equals the base', () => {
    const a = answers({
      card: typed('140'),
      cardAccess: 'available',
      cardFees: [cost({ amount: typed('2'), when: 'once', date: '2026-12-02' })],
    })
    expect(applied(a)).not.toEqual(base)
    const cleared = clearOption(a, 'releaseCard')
    expect(cleared.card).toEqual(BLANK)
    expect(cleared.cardAccess).toBeNull()
    expect(cleared.cardFees).toEqual([])
    expect(applied(cleared)).toEqual(base)
  })
  test('KG1 the Bank account panel opened and nothing typed: the base draft, not answered', () => {
    const a = answers()
    expect(a.bank).toEqual(blankBank())
    expect(applied(a)).toEqual(base)
    expect(optionAnswered(a, 'bank')).toBe(false)
    expect(answeredCount(a)).toBe(0)
  })
  test('KG1 the tick alone is not an answer, and Next says so when it is on with no amount', () => {
    const a = answers({ bank: { ...blankBank(), checking: { amount: BLANK, counted: true } } })
    expect(optionAnswered(a, 'bank')).toBe(false)
    expect(stepErrors(a, 'have')).toEqual([
      { field: 'g:bank:checking', message: "Enter an amount for this account, or choose I don't know." },
    ])
  })
  test('KG2 checking 200 ticked: answered, and the draft holds the account', () => {
    const a = answers({ bank: { ...blankBank(), checking: { amount: typed('200'), counted: true } } })
    expect(optionAnswered(a, 'bank')).toBe(true)
    expect(stepAnswered(a, 'have')).toBe(true)
    expect(applied(a).bank.checking).toEqual({ amount: { text: '200', choice: 'typed' }, counted: true })
    expect(applied(a).bank.savings).toEqual({ amount: BLANK, counted: false })
    expect({ ...applied(a), bank: base.bank }).toEqual(base)
  })
  test('KG3 savings I do not know, not ticked: answered, and the summary line', () => {
    const a = answers({ bank: { ...blankBank(), savings: { amount: unknown, counted: false } } })
    expect(optionAnswered(a, 'bank')).toBe(true)
    expect(applied(a).bank.savings).toEqual({ amount: { text: '', choice: 'unknown' }, counted: false })
    expect(guidedSummary(a, TODAY).lines).toContain("Savings: I don't know, not counted")
  })
  test('KG4 Remove Bank account clears both accounts, and the draft equals the base', () => {
    const a = answers({
      bank: { checking: { amount: typed('200'), counted: true }, savings: { amount: typed('500'), counted: false } },
    })
    expect(applied(a)).not.toEqual(base)
    const cleared = clearOption(a, 'bank')
    expect(cleared.bank).toEqual(blankBank())
    expect(optionAnswered(cleared, 'bank')).toBe(false)
    expect(applied(cleared)).toEqual(base)
  })
  test('KG4 Remove Bank account also takes Bank only off a cost that chose it', () => {
    const a = answers({
      bank: { ...blankBank(), checking: { amount: typed('200'), counted: true } },
      everyday: everyday({ food: cost({ amount: typed('10'), when: 'daily', first: day(1), permitted: 'bank' }) }),
    })
    expect(clearOption(a, 'bank').everyday.food?.permitted).toBeNull()
  })
  test('KG5 checking 200 ticked, savings 500 unticked, cash 40, Food 10 every day by cash: Enter accepts, $240', () => {
    const a = answers({
      cash: typed('40'),
      card: { text: '', choice: 'noCard' },
      bank: { checking: { amount: typed('200'), counted: true }, savings: { amount: typed('500'), counted: false } },
      everyday: everyday({ food: cost({ amount: typed('10'), when: 'daily', first: day(1), permitted: 'cash' }) }),
    })
    const done = finishGuided(a, TODAY)
    if (!done.ok) throw new Error('rejected: ' + JSON.stringify(done.errors))
    const input = toForecastInput(done.session)
    if (input === null) throw new Error('no input')
    expect(forecast(input).usableTotal).toEqual({ kind: 'complete', cents: 24000 })
    expect(done.session.snapshot?.bank).toEqual({
      checking: { amount: { kind: 'known', cents: 20000 }, counted: true },
      savings: { amount: { kind: 'known', cents: 50000 }, counted: false },
    })
  })
  test('KG6 Bank only is offered under Can be paid by once an account has an answer, and not before', () => {
    expect(bankOffered(answers())).toBe(false)
    expect(bankOffered(answers({ bank: { ...blankBank(), savings: { amount: unknown, counted: false } } }))).toBe(true)
    expect(bankOffered(answers({ bank: { ...blankBank(), checking: { amount: BLANK, counted: true } } }))).toBe(false)
  })
  test('KG5 a Bank only cost with counted checking is paid from the bank pocket', () => {
    const a = answers({
      cash: typed('40'),
      card: { text: '', choice: 'noCard' },
      bank: { ...blankBank(), checking: { amount: typed('200'), counted: true } },
      everyday: everyday({ food: cost({ amount: typed('10'), when: 'daily', first: day(1), permitted: 'bank' }) }),
    })
    const done = finishGuided(a, TODAY)
    if (!done.ok) throw new Error('rejected: ' + JSON.stringify(done.errors))
    expect(done.session.costs[0]).toMatchObject({ permitted: 'bank', assigned: 'bank' })
  })
  test('KG7 the summary lines follow the account line, and the retired line is not produced', () => {
    const a = answers({
      cash: typed('40'),
      bank: { checking: { amount: typed('200'), counted: true }, savings: { amount: typed('500'), counted: false } },
    })
    const lines = guidedSummary(a, TODAY).lines
    expect(lines.slice(0, 3)).toEqual(['Cash: $40', 'Checking: $200, counted', 'Savings: $500, not counted'])
    expect(lines.join('\n')).not.toContain('not counted in cash or card')
  })
  test('EG1 nothing answered: the end is Day 14 and the draft is the base draft', () => {
    expect(answers().end).toBe('2026-12-14')
    expect(applied(answers())).toEqual(base)
    expect(answeredCount(answers())).toBe(0)
  })
  test('F6 answers held from another day take today as Day 1, and re-base an end that was never answered', () => {
    const held = answers({ cash: typed('40') })
    const rebased = rebaseAnswers(held, '2026-12-03')
    expect(rebased.day1).toBe('2026-12-03')
    expect(rebased.end).toBe('2026-12-16')
    expect(planAnswered(rebased)).toBe(false)
    const chosen = rebaseAnswers(answers({ end: '2026-12-21' }), '2026-12-03')
    expect(chosen.day1).toBe('2026-12-03')
    expect(chosen.end).toBe('2026-12-21')
    expect(rebaseAnswers(held, TODAY)).toBe(held)
  })
  test('EG2 an end date and the tick', () => {
    const long = applied(answers({ end: '2026-12-21' }))
    expect([long.lengthDays, long.unsure]).toEqual([21, false])
    const ten = applied(answers({ end: '2026-12-10' }))
    expect([ten.lengthDays, ten.unsure]).toEqual([10, false])
    const unsure = applied(answers({ unsure: true }))
    expect([unsure.lengthDays, unsure.unsure]).toEqual([14, true])
    for (const a of [answers({ end: '2026-12-21' }), answers({ end: '2026-12-10' }), answers({ unsure: true })])
      expect(answeredCount(a)).toBe(1)
  })
  test('EG3 the summary names the length', () => {
    expect(guidedSummary(answers({ end: '2026-12-21' }), TODAY).lines).toEqual(['Plan: 21 days'])
    expect(guidedSummary(answers({ end: '2026-12-10' }), TODAY).lines).toEqual(['Plan: 10 days'])
    expect(guidedSummary(answers({ unsure: true }), TODAY).lines).toEqual(['Plan: not sure, shows how long it lasts'])
  })
  test('EG4 an end after Day 180, a cleared end and an end before Day 1 stop Next on step 1', () => {
    expect(stepErrors(answers({ end: '2027-05-30' }), 'welcome')).toEqual([
      { field: 'g:end', message: 'A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier.' },
    ])
    expect(stepErrors(answers({ end: '' }), 'welcome')).toEqual([
      { field: 'g:end', message: "Choose the plan end date, or choose I'm not sure." },
    ])
    expect(stepErrors(answers({ end: '2026-11-30' }), 'welcome')).toEqual([
      { field: 'g:end', message: 'This date is before Day 1. Choose Day 1 or later.' },
    ])
    expect(stepErrors(answers({ end: '', unsure: true }), 'welcome')).toEqual([])
    expect(stepErrors(answers({ end: '2027-05-29' }), 'welcome')).toEqual([])
  })
  test('EG4a the plan question is checked on step 1 and no other step', () => {
    const bad = answers({ end: '2027-05-30' })
    for (const step of ['have', 'everyday', 'owed', 'income', 'ready'] as const)
      expect(stepErrors(bad, step)).toEqual([])
    expect(stepErrors(bad, 'welcome').map((error) => error.field)).toEqual(['g:end'])
  })
  test('EG4b a bad end that reaches the finish is refused beside the field, on step 1', () => {
    const result = finishGuided(answers({ cash: typed('40'), end: '2027-05-30' }), TODAY)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.map((e) => [e.step, e.id])).toEqual([['welcome', 'g:end']])
  })
  test('EG4c a plan error comes before an error of a later step at the finish', () => {
    const result = finishGuided(answers({ card: typed('abc'), end: '2027-05-30' }), TODAY)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]?.step).toBe('welcome')
  })
  test('FO1 Next and Back land on the first option of steps 2 to 5, and on the heading of steps 1 and 6', () => {
    expect([1, 2, 3, 4, 5, 6].map(firstOption)).toEqual([null, 'releaseCard', 'food', 'housing', 'job', null])
    expect(firstOption(0)).toBeNull()
    expect(firstOption(7)).toBeNull()
  })
  test('EG5 the plan question answers step 1 and the count follows it, never step 2', () => {
    for (const a of [answers({ end: '2026-12-21' }), answers({ unsure: true })]) {
      expect(stepAnswered(a, 'welcome')).toBe(true)
      expect(stepAnswered(a, 'have')).toBe(false)
      expect(answeredCount(a)).toBe(1)
    }
    expect(stepAnswered(answers(), 'welcome')).toBe(false)
    const both = answers({ end: '2026-12-21', cash: typed('40') })
    expect([stepAnswered(both, 'welcome'), stepAnswered(both, 'have'), answeredCount(both)]).toEqual([true, true, 2])
    expect(nothingAnswered(answers({ unsure: true }))).toBe(false)
  })
  test('the base draft is not changed', () => {
    const before = structuredClone(base)
    applied(answers({ cash: typed('40'), end: '2026-12-21', cardFees: [food6] }))
    expect(base).toEqual(before)
  })
})

describe('applyGuidedAnswers: card fees', () => {
  test('QM9 two fees: card-only costs of kind Another bill, assigned to the card by Enter', () => {
    const a = answers({
      cardFees: [
        cost({ amount: unknown, when: 'once', date: '2026-12-02' }),
        cost({ amount: typed('3'), when: 'monthly', date: '2026-12-20' }),
      ],
    })
    const draft = applied(a)
    expect(draft.costs).toEqual([
      {
        id: null,
        key: 'newc1',
        label: 'Release card fee',
        amount: { text: '', choice: 'unknown' },
        when: 'once',
        on: { kind: 'day', date: '2026-12-02' },
        first: { kind: 'none' },
        last: { kind: 'planEnd' },
        due: '',
        dueLast: '',
        permitted: 'card',
        assigned: 'unassigned',
        kind: 'otherBill',
        issuer: null,
      },
      {
        id: null,
        key: 'newc2',
        label: 'Release card fee',
        amount: { text: '3', choice: 'typed' },
        when: 'monthly',
        on: { kind: 'none' },
        first: { kind: 'none' },
        last: { kind: 'planEnd' },
        due: '2026-12-20',
        dueLast: '',
        permitted: 'card',
        assigned: 'unassigned',
        kind: 'otherBill',
        issuer: null,
      },
    ])
    const result = submitEntry(draft, emptySession)
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    expect(result.session.costs.map((row) => row.assigned)).toEqual(['card', 'card'])
  })
  test('QM10 a fee with nothing in it makes no cost, and keys follow the fees that count', () => {
    expect(applied(answers({ cardFees: [cost({})] })).costs).toEqual([])
    const draft = applied(answers({ cardFees: [cost({}), cost({ amount: typed('3'), when: 'daily', first: day(3) })] }))
    expect(draft.costs).toHaveLength(1)
    expect(draft.costs[0]).toMatchObject({
      key: 'newc1',
      when: 'daily',
      first: { kind: 'day', date: '2026-12-03' },
      last: { kind: 'planEnd' },
      amount: { text: '3', choice: 'typed' },
    })
  })
  test('QF8 a fee on a release card that holds no other answer: the option is answered, and card and access stay blank', () => {
    const a = answers({ cardFees: [cost({ amount: typed('2') })] })
    expect(optionAnswered(a, 'releaseCard')).toBe(true)
    const draft = applied(a)
    expect(draft.card).toEqual(BLANK)
    expect(draft.cardAccess).toBeNull()
  })
  test('QF7 Remove on the release card empties the fees', () => {
    expect(clearOption(answers({ cardFees: [cost({ amount: typed('2') })] }), 'releaseCard').cardFees).toEqual([])
  })
})

describe('applyGuidedAnswers: costs and bills', () => {
  test('QM12 Food 6, every day from Day 1, cash or card', () => {
    const [food] = applied(answers({ everyday: everyday({ food: food6 }) })).costs
    expect(food).toEqual({
      id: null,
      key: 'newc1',
      label: 'Food',
      amount: { text: '6', choice: 'typed' },
      when: 'daily',
      on: { kind: 'none' },
      first: { kind: 'day', date: '2026-12-01' },
      last: { kind: 'planEnd' },
      due: '',
      dueLast: '',
      permitted: 'either',
      assigned: 'unassigned',
      kind: 'everyday',
      issuer: null,
    })
  })
  test('QM13 Bus or transport 4, every day from Day 1, cash only', () => {
    const [bus] = applied(answers({ everyday: everyday({ transport: bus4 }) })).costs
    expect(bus).toMatchObject({
      label: 'Bus or transport',
      amount: { text: '4', choice: 'typed' },
      when: 'daily',
      first: { kind: 'day', date: '2026-12-01' },
      permitted: 'cash',
      kind: 'everyday',
    })
  })
  test('QM14 three added costs: every day, every month and once', () => {
    const a = answers({
      extraCosts: [
        cost({ name: 'Laundry', amount: typed('5'), when: 'daily', first: day(1), permitted: 'cash' }),
        cost({ name: 'Transit pass', amount: typed('20'), when: 'monthly', date: '2026-12-15', permitted: 'cash' }),
        cost({ name: 'Haircut', amount: typed('15'), when: 'once', date: '2026-12-09', permitted: 'cash' }),
      ],
    })
    const costs = applied(a).costs
    expect(costs.map((row) => [row.label, row.kind, row.when])).toEqual([
      ['Laundry', 'everyday', 'daily'],
      ['Transit pass', 'everyday', 'monthly'],
      ['Haircut', 'everyday', 'once'],
    ])
    expect(costs[1]?.due).toBe('2026-12-15')
    expect(costs[2]?.on).toEqual({ kind: 'day', date: '2026-12-09' })
  })
  test('QM15 a date after the plan is an other date', () => {
    const a = answers({ extraCosts: [cost({ name: 'Fine', when: 'once', date: '2027-01-09' })] })
    expect(applied(a).costs[0]?.on).toEqual({ kind: 'other', date: '2027-01-09' })
  })
  test('QM16 Rent or housing 600, due 2026-12-05, left on every month, cash', () => {
    const [rent] = applied(answers({ bills: bills({ housing: rent600 }) })).costs
    expect(rent).toMatchObject({
      label: 'Rent or housing',
      amount: { text: '600', choice: 'typed' },
      when: 'monthly',
      due: '2026-12-05',
      permitted: 'cash',
      kind: 'otherBill',
    })
  })
  test('QM17 Phone 40, due 2026-12-12, left on every month, cash', () => {
    const [phone] = applied(answers({ bills: bills({ phone: phone40 }) })).costs
    expect(phone).toMatchObject({ label: 'Phone', when: 'monthly', due: '2026-12-12', kind: 'everyday' })
  })
  test('QM18 Child support 50, due 2026-12-05, left on just once; and with every month chosen', () => {
    const support = bill({ amount: typed('50'), due: '2026-12-05', permitted: 'cash' })
    const a = answers({ bills: bills({ childSupport: support }) })
    const [row] = applied(a).costs
    expect(row).toMatchObject({
      label: 'Child support',
      amount: { text: '50', choice: 'typed' },
      when: 'once',
      on: { kind: 'day', date: '2026-12-05' },
      permitted: 'cash',
      kind: 'courtOrdered',
      issuer: null,
    })
    const result = submitEntry(applied(a), emptySession)
    if (!result.ok) throw new Error('rejected')
    expect(result.session.timingRequests).toEqual([])
    expect(result.session.costs[0]?.kind).toBe('courtOrdered')
    const monthly = applied(answers({ bills: bills({ childSupport: { ...support, repeats: 'monthly' } }) })).costs[0]
    expect([monthly?.when, monthly?.due]).toEqual(['monthly', '2026-12-05'])
  })
  test("QM19 Collection payment: I don't know the amount, I don't know the date, unknown way", () => {
    const a = answers({
      bills: bills({ collection: bill({ amount: unknown, dueUnknown: true, permitted: 'unknown' }) }),
    })
    expect(applied(a).costs[0]).toMatchObject({
      label: 'Collection payment',
      amount: { text: '', choice: 'unknown' },
      when: 'noDate',
      permitted: 'unknown',
      kind: 'collector',
    })
  })
  test('QM20 Credit card bill, minimum 40, due 2026-12-09, just once, cash; and every month', () => {
    const card = bill({ amount: typed('40'), due: '2026-12-09', permitted: 'cash' })
    const a = answers({ bills: bills({ creditCard: card }) })
    expect(applied(a).costs[0]).toMatchObject({
      label: 'Credit card bill',
      when: 'once',
      on: { kind: 'day', date: '2026-12-09' },
      permitted: 'cash',
      kind: 'currentCardMinimum',
      issuer: null,
    })
    const result = submitEntry(applied(a), emptySession)
    if (!result.ok) throw new Error('rejected')
    expect(result.session.costs[0]?.issuer).toBe('unknown')
    const monthly = applied(answers({ bills: bills({ creditCard: { ...card, repeats: 'monthly' } }) })).costs[0]
    expect([monthly?.when, monthly?.due]).toEqual(['monthly', '2026-12-09'])
  })
  test('QM21 a bill with only a way of paying makes a cost and one error; a bill with only Repeats changed makes none', () => {
    const a = answers({ bills: bills({ housing: bill({ permitted: 'cash' }, 'monthly') }) })
    expect(applied(a).costs).toHaveLength(1)
    expect(stepErrors(a, 'owed')).toEqual([{ field: 'g:bills:housing:due', message: 'Choose the due date.' }])
    const only = answers({ bills: bills({ collection: bill({ repeats: 'monthly' }) }) })
    expect(applied(only).costs).toEqual([])
    expect(stepErrors(only, 'owed')).toEqual([])
  })
  test('QM22 costs are appended in the fixed order, whatever order they were filled in', () => {
    const a = answers({
      extraBills: [
        bill({ name: 'Storage unit', amount: typed('35'), due: '2026-12-20', permitted: 'cash' }, 'monthly'),
      ],
      bills: bills({ phone: phone40, housing: rent600 }),
      everyday: everyday({ food: food6 }),
      cardFees: [cost({ amount: typed('3'), when: 'daily', first: day(3) })],
      extraCosts: [cost({ name: 'Laundry', amount: typed('5'), when: 'daily', first: day(1), permitted: 'cash' })],
    })
    const costs = applied(a).costs
    expect(costs.map((row) => [row.key, row.label])).toEqual([
      ['newc1', 'Release card fee'],
      ['newc2', 'Food'],
      ['newc3', 'Laundry'],
      ['newc4', 'Rent or housing'],
      ['newc5', 'Phone'],
      ['newc6', 'Storage unit'],
    ])
    expect(costs[5]).toMatchObject({ kind: 'otherBill', when: 'monthly', due: '2026-12-20' })
  })
  test('a named cost with nothing else is refused by Enter with its own two messages at the finish', () => {
    const a = answers({ everyday: everyday({ food: cost({ amount: typed('6') }) }) })
    const result = submitEntry(applied(a), emptySession)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((error) => error.message)).toEqual([
      'Choose the day, or choose No date yet.',
      'Choose how this can be paid.',
    ])
  })
  test('QM23 the Dana-like answers: the same balances and the same costs as typed Dana', () => {
    const a = answers({
      cash: typed('40'),
      card: typed('140'),
      cardAccess: 'available',
      everyday: everyday({ food: food6, transport: bus4 }),
    })
    const draft = applied(a)
    expect(draft.cash.text).toBe('40')
    expect(draft.card.text).toBe('140')
    expect(draft.cardAccess).toBe('available')
    expect(draft.costs).toHaveLength(2)
    const result = submitEntry(draft, emptySession)
    if (!result.ok) throw new Error('rejected')
    const schedule = { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } }
    const [food, bus] = result.session.costs
    expect(food).toMatchObject({
      label: 'Food',
      amount: { kind: 'known', cents: 600 },
      schedule,
      permitted: 'either',
      kind: 'everyday',
    })
    expect(bus).toMatchObject({
      label: 'Bus or transport',
      amount: { kind: 'known', cents: 400 },
      schedule,
      permitted: 'cash',
      kind: 'everyday',
    })
  })
  test('QM24 the Renee-like answers', () => {
    const a = answers({
      cash: typed('150'),
      everyday: everyday({ food: cost({ amount: typed('10'), when: 'daily', first: day(1), permitted: 'cash' }) }),
      bills: bills({
        creditCard: bill({ amount: typed('40'), due: '2026-12-09', permitted: 'cash' }),
      }),
    })
    const draft = applied(a)
    expect(draft.cash.text).toBe('150')
    expect(draft.card).toEqual(BLANK)
    expect(draft.costs.map((row) => row.label)).toEqual(['Food', 'Credit card bill'])
    expect(draft.costs[1]).toMatchObject({ when: 'once', on: { kind: 'day', date: '2026-12-09' } })
    const result = submitEntry(draft, emptySession)
    expect(result.ok).toBe(true)
  })
})

describe('applyGuidedAnswers: income (QM25, rows IG1 to IG2, IG9)', () => {
  test('IG1 a job, Day 13, 70, usable Day 13, cash, Just once: one income with no kind and no repeat to send', () => {
    expect(applied(answers({ income: incomes({ job: job70 }) })).incomes).toEqual([
      {
        source: 'job',
        repeats: 'once',
        expectedOn: { kind: 'day', date: '2026-12-13' },
        amount: { text: '70', choice: 'typed' },
        usableOn: { kind: 'day', date: '2026-12-13' },
        method: 'cash',
        confirmed: 'unknown',
      },
    ])
    const sent = finishGuided(answers({ income: incomes({ job: job70 }) }), TODAY)
    if (!sent.ok) throw new Error(JSON.stringify(sent.errors))
    const command = sent.commands.find((entry) => entry.type === 'setIncome')
    if (command?.type !== 'setIncome') throw new Error('no setIncome')
    expect('source' in command.income).toBe(false)
    expect('repeats' in command.income).toBe(false)
  })
  test("unemployment, every answer I don't know, Every week", () => {
    const draft = applied(
      answers({
        income: incomes({
          unemployment: income({
            repeats: 'weekly',
            expectedOn: { kind: 'unknown' },
            amount: unknown,
            usableOn: { kind: 'unknown' },
          }),
        }),
      }),
    )
    expect(draft.incomes).toEqual([
      {
        source: 'unemployment',
        repeats: 'weekly',
        expectedOn: { kind: 'unknown' },
        amount: { text: '', choice: 'unknown' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'unknown',
      },
    ])
  })
  test('other income opened and nothing answered makes no income', () => {
    expect(applied(answers({ income: incomes({ other: income({}) }) })).incomes).toEqual([])
  })
  test('How often chosen alone is not an answer', () => {
    const a = answers({ income: incomes({ job: income({ repeats: 'weekly' }) }) })
    expect(optionAnswered(a, 'job')).toBe(false)
    expect(applied(a).incomes).toEqual([])
    expect(stepErrors(a, 'income')).toEqual([])
  })
  test('other income with only an amount: the rest stays not entered, and How often is asked', () => {
    const a = answers({ income: incomes({ other: income({ amount: typed('30'), repeats: null }) }) })
    expect(applied(a).incomes).toEqual([{ ...newIncomeDraft(), source: 'other', amount: typed('30') }])
  })
  test('IG2 every answered box is kept, in the order of the boxes', () => {
    const a = answers({
      income: incomes({
        unemployment: income({ repeats: 'weekly', expectedOn: day(7), amount: unknown }),
        job: income({ repeats: 'everyTwoWeeks', expectedOn: day(4), amount: typed('300'), usableOn: day(5) }),
      }),
    })
    const draft = applied(a)
    expect(draft.incomes.map((entry) => [entry.source, entry.repeats])).toEqual([
      ['job', 'everyTwoWeeks'],
      ['unemployment', 'weekly'],
    ])
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      'Pay from a job: every 2 weeks from Day 4, Fri Dec 4, amount each payment $300, usable Day 5, Sat Dec 5',
      'Unemployment: every week from Day 7, Mon Dec 7, amount not known',
    ])
    expect(guidedSummary(a, TODAY).lines.some((line) => line.startsWith('Not counted'))).toBe(false)
    const sent = finishGuided(a, TODAY)
    if (!sent.ok) throw new Error(JSON.stringify(sent.errors))
    expect(sent.commands.filter((entry) => entry.type === 'setIncomes')).toHaveLength(1)
    expect(incomesOf(sent.session)).toHaveLength(2)
  })
  test('IG1 the summary of a lone job paid once is the line it always was', () => {
    const a = answers({ income: incomes({ job: income({ expectedOn: day(8), amount: typed('120') }) }) })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      "Income: $120, expected Day 8, Tue Dec 8, usable I don't know",
    ])
  })
  test('a lone income of another kind paid once names its kind, and one whose first day is not known says so', () => {
    const a = answers({ income: incomes({ socialSecurity: income({ amount: typed('900') }) }) })
    expect(guidedSummary(a, TODAY).lines).toContain('Social Security or disability: expected day not known, $900')
    const b = answers({
      income: incomes({ other: income({ repeats: 'monthly', amount: typed('50'), usableOn: day(9) }) }),
    })
    expect(guidedSummary(b, TODAY).lines).toContain(
      'Other income: every month, first day not known, amount each payment $50, usable Day 9, Wed Dec 9',
    )
  })
  test('IG9 the Dana-like answers give the same input apart from the payment an income answered Just once adds', () => {
    const withIncome = { ...answers({ ...dana() }), income: incomes({ job: job70 }) }
    const a = finishGuided(dana(), TODAY)
    const b = finishGuided(withIncome, TODAY)
    if (!a.ok || !b.ok) throw new Error('rejected')
    // Ticket 64: the income reaches the input as the payment it counts (a $70 cash pay, Dec 13 in the answers), and nothing else.
    const { pay, ...rest } = toForecastInput(b.session) ?? {}
    expect(pay?.map((entry) => entry.cents)).toEqual([7000])
    expect(rest).toEqual(toForecastInput(a.session))
  })
  test('no income answered: no income', () => {
    expect(applied(answers()).incomes).toEqual([])
  })
})

const twoBoxes = (): GuidedAnswers =>
  answers({
    income: incomes({
      job: income({ repeats: 'everyTwoWeeks', expectedOn: day(4), amount: typed('300'), usableOn: day(5) }),
      unemployment: income({ repeats: 'weekly', expectedOn: day(7), amount: unknown }),
    }),
  })

describe('Add another income (ticket 54 stage 3, rows IG3 to IG7, IG10 and IG11)', () => {
  test('a fresh item has neither a kind nor How often, and the list starts empty', () => {
    expect(newExtraIncomeAnswer()).toEqual({ ...newIncomeAnswer(), source: null })
    expect(newExtraIncomeAnswer().repeats).toBeNull()
    expect(emptyAnswers(TODAY).extraIncomes).toEqual([])
  })
  test('IG3 the added item follows the answered boxes, in the order of the list', () => {
    const a = {
      ...twoBoxes(),
      extraIncomes: [extra({ source: 'job', repeats: 'once', amount: typed('150'), expectedOn: day(9) })],
    }
    const draft = applied(a)
    expect(draft.incomes.map((entry) => [entry.source, entry.repeats, entry.amount.text])).toEqual([
      ['job', 'everyTwoWeeks', '300'],
      ['unemployment', 'weekly', ''],
      ['job', 'once', '150'],
    ])
    expect(draft.incomes.every((entry) => entry.confirmed === 'unknown')).toBe(true)
    const sent = finishGuided(a, TODAY)
    if (!sent.ok) throw new Error(JSON.stringify(sent.errors))
    expect(sent.commands.filter((entry) => entry.type === 'setIncomes')).toHaveLength(1)
    const stored = incomesOf(sent.session)
    expect(stored).toHaveLength(3)
    expect(stored[2]).toEqual({
      amount: { kind: 'known', cents: 15000 },
      expectedOn: { kind: 'known', date: '2026-12-09' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'unknown',
    })
  })
  test('IG3 the summary names the two incomes of one kind "1 of 2" and "2 of 2", and the other by its kind', () => {
    const a = {
      ...twoBoxes(),
      extraIncomes: [extra({ source: 'job', amount: typed('150'), expectedOn: day(9) })],
    }
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      'Pay from a job, 1 of 2: every 2 weeks from Day 4, Fri Dec 4, amount each payment $300, usable Day 5, Sat Dec 5',
      'Unemployment: every week from Day 7, Mon Dec 7, amount not known',
      'Pay from a job, 2 of 2: expected Day 9, Wed Dec 9, $150',
    ])
  })
  test('IG3 an added item alone, of a kind that is not a box answered, reads as a box would', () => {
    const a = answers({
      extraIncomes: [extra({ source: 'socialSecurity', repeats: 'monthly', amount: typed('900'), expectedOn: day(3) })],
    })
    expect(guidedSummary(a, TODAY).lines).toContain(
      'Social Security or disability: every month from Day 3, Thu Dec 3, amount each payment $900',
    )
  })
  test('IG3 a lone added item that is Pay from a job paid once reads as a lone job box does', () => {
    const a = answers({ extraIncomes: [extra({ amount: typed('120'), expectedOn: day(8) })] })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      "Income: $120, expected Day 8, Tue Dec 8, usable I don't know",
    ])
  })
  test('IG4 an item opened and left blank is not an income, and the option is not answered', () => {
    const a = answers({ extraIncomes: [newExtraIncomeAnswer()] })
    expect(optionAnswered(a, 'extraIncome')).toBe(false)
    expect(applied(a)).toEqual(applied(answers()))
    expect(nothingAnswered(a)).toBe(true)
    expect(stepErrors(a, 'income')).toEqual([])
  })
  test('IG4 a kind or How often chosen alone is not an answer', () => {
    const a = answers({ extraIncomes: [extra({ source: 'unemployment', repeats: 'weekly' })] })
    expect(optionAnswered(a, 'extraIncome')).toBe(false)
    expect(applied(a)).toEqual(applied(answers()))
    expect(stepErrors(a, 'income')).toEqual([])
  })
  test('IG4 a day, an amount or a way of paying makes the option answered, and it counts as an answered step', () => {
    for (const over of [
      { amount: typed('5') },
      { expectedOn: day(3) },
      { method: 'cash' as const },
      { amount: unknown },
    ]) {
      const a = answers({ extraIncomes: [extra(over)] })
      expect(optionAnswered(a, 'extraIncome')).toBe(true)
      expect(answeredCount(a)).toBe(1)
    }
  })
  test('IG5 Remove on the option clears the items and leaves one blank item', () => {
    const a = answers({ extraIncomes: [extra({ amount: typed('5') }), extra({ amount: typed('6') })] })
    const cleared = clearOption(a, 'extraIncome')
    expect(cleared.extraIncomes).toEqual([newExtraIncomeAnswer()])
    expect(nothingAnswered(cleared)).toBe(true)
  })
  test('IG6 an added item with the amount abc: the message at its own amount, and Next stays on the step', () => {
    const a = answers({ extraIncomes: [extra({ amount: typed('abc') })] })
    expect(stepErrors(a, 'income')).toEqual([
      { field: 'g:extraIncome:0:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
    const done = finishGuided(a, TODAY)
    if (done.ok) throw new Error('accepted')
    expect(done.errors).toMatchObject([{ step: 'income', field: 'pay:amount', id: 'g:extraIncome:0:amount' }])
  })
  test('IG6 an error of the second income of the list is shown on an added item when it is the second', () => {
    const a = {
      ...answers({ income: incomes({ job: income({ amount: typed('50'), expectedOn: day(4) }) }) }),
      extraIncomes: [extra({ source: 'other', amount: typed('x') })],
    }
    const done = finishGuided(a, TODAY)
    if (done.ok) throw new Error('accepted')
    expect(done.errors).toMatchObject([{ step: 'income', field: 'pay2:amount', id: 'g:extraIncome:0:amount' }])
  })
  test('IG7 four boxes answered and two added items: six are counted, so no add button is offered', () => {
    const boxes = incomes({
      job: income({ amount: typed('1') }),
      socialSecurity: income({ amount: typed('2') }),
      unemployment: income({ amount: typed('3') }),
      other: income({ amount: typed('4') }),
    })
    const five = answers({ income: boxes, extraIncomes: [extra({ amount: typed('5') })] })
    const six = answers({ income: boxes, extraIncomes: [extra({ amount: typed('5') }), extra({ amount: typed('6') })] })
    expect(incomesCounted(five)).toBe(5)
    expect(incomesCounted(six)).toBe(6)
    const sent = finishGuided(six, TODAY)
    if (!sent.ok) throw new Error(JSON.stringify(sent.errors))
    expect(incomesOf(sent.session)).toHaveLength(6)
  })
  test('IG10 one box and five items count six; removing one item counts five again', () => {
    const items = [1, 2, 3, 4, 5].map((n) => extra({ amount: typed(String(n)) }))
    const a = answers({ income: incomes({ job: income({ amount: typed('9') }) }), extraIncomes: items })
    expect(incomesCounted(a)).toBe(6)
    expect(incomesCounted({ ...a, extraIncomes: items.slice(1) })).toBe(5)
    // An unanswered box adds nothing to the count, and a box that is answered adds one.
    expect(incomesCounted({ ...a, income: incomes({}) })).toBe(5)
  })
  test('IG10 a blank item still counts, so the add button is not offered over it', () => {
    expect(incomesCounted(answers({ extraIncomes: [newExtraIncomeAnswer(), newExtraIncomeAnswer()] }))).toBe(2)
    expect(incomesCounted(answers())).toBe(0)
  })
  test('IG11 an item with an amount and no kind: Choose what kind of income, at its kind, before How often', () => {
    const a = answers({ extraIncomes: [extra({ source: null, repeats: null, amount: typed('50') })] })
    expect(stepErrors(a, 'income')).toEqual([
      { field: 'g:extraIncome:0:source', message: 'Choose what kind of income.' },
      { field: 'g:extraIncome:0:repeats', message: 'Choose how often.' },
    ])
    const only = answers({ extraIncomes: [extra({ source: null, repeats: 'weekly', amount: typed('50') })] })
    expect(stepErrors(only, 'income')).toEqual([
      { field: 'g:extraIncome:0:source', message: 'Choose what kind of income.' },
    ])
    const done = finishGuided(only, TODAY)
    if (done.ok) throw new Error('accepted')
    expect(done.errors).toMatchObject([{ step: 'income', field: 'pay:source', id: 'g:extraIncome:0:source' }])
  })
  test('IG11 an item with a kind and an amount but How often not chosen: Choose how often, at its own How often', () => {
    const a = answers({ extraIncomes: [extra({ repeats: null, amount: typed('50') })] })
    expect(stepErrors(a, 'income')).toEqual([{ field: 'g:extraIncome:0:repeats', message: 'Choose how often.' }])
    const done = finishGuided(a, TODAY)
    if (done.ok) throw new Error('accepted')
    expect(done.errors).toMatchObject([{ step: 'income', field: 'pay:repeats', id: 'g:extraIncome:0:repeats' }])
  })
  test('IG11 the errors of an item after a box are in the order of the page: the box, then the item', () => {
    const a = answers({
      income: incomes({ job: income({ amount: typed('x') }) }),
      extraIncomes: [extra({ source: null, repeats: null, amount: typed('50') })],
    })
    expect(stepErrors(a, 'income').map((error) => error.field)).toEqual([
      'g:income:job:amount',
      'g:extraIncome:0:source',
      'g:extraIncome:0:repeats',
    ])
  })
  test('a control of an added item belongs to the option Add another income', () => {
    expect(['g:extraIncome:0:amount', 'g:extraIncome:3:source', 'g:extraIncome:add'].map(optionOfControl)).toEqual([
      'extraIncome',
      'extraIncome',
      'extraIncome',
    ])
  })
  test('the errors of the items after a removed item move down one place', () => {
    const errors = new Map([
      ['g:income:job:amount', 'box'],
      ['g:extraIncome:0:source', 'first'],
      ['g:extraIncome:1:amount', 'second'],
      ['g:extraIncome:2:repeats', 'third'],
    ])
    expect([...errorsAfterRemoval(errors, 'g:extraIncome:', 1)]).toEqual([
      ['g:income:job:amount', 'box'],
      ['g:extraIncome:0:source', 'first'],
      ['g:extraIncome:1:repeats', 'third'],
    ])
  })
  test('the answers of the added items move with the step: step 5 is answered by an item alone', () => {
    const a = answers({ extraIncomes: [extra({ amount: typed('5') })] })
    expect(stepAnswered(a, 'income')).toBe(true)
    expect(firstOption(5)).toBe('job')
  })
})

describe('the steps, counts and Remove', () => {
  test('QS1 answeredCount: nothing; cash; and food; and a bill with its due date; and an income', () => {
    const none = answers()
    const one = answers({ cash: typed('40') })
    const two = { ...one, everyday: everyday({ food: food6 }) }
    const three = { ...two, bills: bills({ housing: bill({ due: '2026-12-05' }, 'monthly') }) }
    const four = { ...three, income: incomes({ job: job70 }) }
    expect([none, one, two, three, four].map(answeredCount)).toEqual([0, 1, 2, 3, 4])
  })
  test('QS2 hasInfo', () => {
    expect(hasInfo(BLANK)).toBe(false)
    expect(hasInfo(typed('  '))).toBe(false)
    expect(hasInfo(unknown)).toBe(true)
    expect(hasInfo(cost({ name: 'Laundry' }))).toBe(true)
    expect(hasInfo(bill({ repeats: 'monthly' }))).toBe(false)
    expect(hasInfo(bill({ due: '2026-12-05' }))).toBe(true)
  })
  test('QS3 a plan end other than Day 14 counts for step 2', () => {
    expect(answeredCount(answers({ end: '2026-12-21' }))).toBe(1)
    expect(answeredCount(answers({ unsure: true }))).toBe(1)
    expect(nothingAnswered(answers({ end: '2026-12-14' }))).toBe(true)
  })
  test('QS4 progressSegments', () => {
    expect(progressSegments(1)).toEqual([true, false, false, false, false, false])
    expect(progressSegments(2)).toEqual([true, true, false, false, false, false])
    expect(progressSegments(6)).toEqual([true, true, true, true, true, true])
  })
  test('QS5 the six steps with their headings, nextStep, previousStep and the progress line', () => {
    expect(STEPS.map((step) => step.id)).toEqual(['welcome', 'have', 'everyday', 'owed', 'income', 'ready'])
    expect(STEPS.map((step) => step.heading)).toEqual([
      'Taking stock',
      'What I have',
      'Everyday costs',
      'Payments I owe',
      'Income',
      'Ready to check',
    ])
    expect([nextStep(1), nextStep(5), nextStep(6)]).toEqual([2, 6, 6])
    expect([previousStep(1), previousStep(2), previousStep(6)]).toEqual([1, 1, 5])
    expect(progressLine(3)).toBe('Step 3 of 6')
    expect(STEPS.map((_, index) => progressLine(index + 1))).toEqual([
      'Step 1 of 6',
      'Step 2 of 6',
      'Step 3 of 6',
      'Step 4 of 6',
      'Step 5 of 6',
      'Step 6 of 6',
    ])
  })
  test('an option that holds only a name, a date or a choice is answered, and Remove clears it', () => {
    const a = answers({
      extraCosts: [cost({ name: 'Laundry' })],
      bills: bills({ housing: bill({ due: '2026-12-05' }, 'monthly') }),
      income: incomes({ job: job70 }),
    })
    expect(optionAnswered(a, 'extraCost')).toBe(true)
    expect(optionAnswered(a, 'housing')).toBe(true)
    expect(optionAnswered(a, 'job')).toBe(true)
    expect(optionAnswered(a, 'phone')).toBe(false)
    const cleared = clearOption(clearOption(clearOption(a, 'extraCost'), 'housing'), 'job')
    expect(nothingAnswered(cleared)).toBe(true)
    expect(cleared.extraCosts).toHaveLength(1)
    expect(hasInfo(cleared.extraCosts[0] ?? cost({ name: 'x' }))).toBe(false)
  })
})

describe('stepErrors and the errors of the finish', () => {
  test('GV1 cash abc, cash -5, and a card of 1.234', () => {
    expect(stepErrors(answers({ cash: typed('abc') }), 'have')).toEqual([
      { field: 'g:cash', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
    expect(stepErrors(answers({ cash: typed('-5') }), 'have')).toEqual([
      { field: 'g:cash', message: 'Enter an amount of $0 or more.' },
    ])
    expect(stepErrors(answers({ cash: typed('40'), card: typed('1.234') }), 'have')).toEqual([
      { field: 'g:card', message: 'Use no more than two digits after the point.' },
    ])
  })
  test('a job with the amount x is refused on the income step', () => {
    expect(stepErrors(answers({ income: incomes({ job: income({ amount: typed('x') }) }) }), 'income')).toEqual([
      { field: 'g:income:job:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
  test('IG11 a box with an amount and a day but How often not chosen: Choose how often, and Next stays', () => {
    const a = answers({ income: incomes({ job: income({ amount: typed('50'), expectedOn: day(4), repeats: null }) }) })
    expect(stepErrors(a, 'income')).toEqual([{ field: 'g:income:job:repeats', message: 'Choose how often.' }])
    const done = finishGuided(a, TODAY)
    if (done.ok) throw new Error('accepted')
    expect(done.errors).toMatchObject([{ step: 'income', field: 'pay:repeats', id: 'g:income:job:repeats' }])
  })
  test('IG8 an Enter error at the second income is drawn on the second income of the list', () => {
    const a = answers({
      income: incomes({
        job: income({ amount: typed('50'), expectedOn: day(4) }),
        unemployment: income({ amount: typed('x'), repeats: 'weekly' }),
      }),
    })
    expect(stepErrors(a, 'income')).toEqual([
      { field: 'g:income:unemployment:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
    const done = finishGuided(a, TODAY)
    if (done.ok) throw new Error('accepted')
    expect(done.errors).toMatchObject([{ step: 'income', field: 'pay2:amount', id: 'g:income:unemployment:amount' }])
  })
  test('QF4 a fee with an amount only: Choose how often, on the fee', () => {
    const a = answers({ cardFees: [cost({ amount: typed('2') })] })
    expect(stepErrors(a, 'have')).toEqual([{ field: 'g:cardFees:0:when', message: 'Choose how often.' }])
    expect(stepErrors(a, 'everyday')).toEqual([])
  })
  test('QF5 a fee that is once and has no date', () => {
    const a = answers({ cardFees: [cost({ amount: typed('2'), when: 'once' })] })
    expect(stepErrors(a, 'have')).toEqual([{ field: 'g:cardFees:0:date', message: 'Choose the date.' }])
  })
  test('QF6 a fee with the amount abc', () => {
    const a = answers({ cardFees: [cost({ amount: typed('abc'), when: 'once', date: '2026-12-02' })] })
    expect(stepErrors(a, 'have')).toEqual([
      { field: 'g:cardFees:0:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
  test('QE1 a fee left unfinished is refused at Next on step 2, not at the finish', () => {
    const a = answers({ cardFees: [cost({ amount: typed('2') })] })
    expect(stepErrors(a, 'have')).toHaveLength(1)
  })
  test('QE2 an added cost with an amount and no name: the name comes first, on step 3', () => {
    const a = answers({ extraCosts: [cost({ amount: typed('5') })] })
    const errors = stepErrors(a, 'everyday')
    expect(errors[0]).toEqual({ field: 'g:extraCosts:0:name', message: 'Write what this cost is.' })
  })
  test('QE3 an added cost with a name only', () => {
    const a = answers({ extraCosts: [cost({ name: 'Laundry' })] })
    expect(stepErrors(a, 'everyday')).toEqual([
      { field: 'g:extraCosts:0:when', message: 'Choose how often.' },
      { field: 'g:extraCosts:0:permitted', message: 'Choose how this can be paid.' },
    ])
  })
  test('QE4 Rent with an amount only', () => {
    const a = answers({ bills: bills({ housing: bill({ amount: typed('600') }, 'monthly') }) })
    expect(stepErrors(a, 'owed')).toEqual([
      { field: 'g:bills:housing:due', message: 'Choose the due date.' },
      { field: 'g:bills:housing:permitted', message: 'Choose how this can be paid.' },
    ])
  })
  test('a monthly cost with no first due date says so with Enter’s own words', () => {
    const a = answers({ extraCosts: [cost({ name: 'Pass', when: 'monthly', permitted: 'cash' })] })
    expect(stepErrors(a, 'everyday')).toEqual([{ field: 'g:extraCosts:0:date', message: 'Choose the first due date.' }])
  })
  test('QE5 Rent due before Day 1 is refused at the finish, on step 4, beside Due date', () => {
    const a = answers({
      bills: bills({ housing: bill({ amount: typed('600'), due: '2026-11-30', permitted: 'cash' }, 'monthly') }),
    })
    expect(stepErrors(a, 'owed')).toEqual([])
    const result = finishGuided(a, TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toEqual([
      {
        step: 'owed',
        field: 'c:newc1:due',
        id: 'g:bills:housing:due',
        message: 'This date is before Day 1. Choose Day 1 or later.',
      },
    ])
  })
  test('QE6 a first due date that is not a real date is refused by Enter at its date', () => {
    const a = answers({
      bills: bills({ housing: bill({ amount: typed('600'), due: '2026-02-30', permitted: 'cash' }, 'monthly') }),
    })
    const result = finishGuided(a, TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toMatchObject([{ step: 'owed', id: 'g:bills:housing:due', message: 'Enter a real date.' }])
  })
  test('QE7 two errors on different steps: in step order, whatever order Enter lists them', () => {
    const a = answers({
      cash: typed('abc'),
      everyday: everyday({ food: { ...food6, amount: typed('x') } }),
      bills: bills({ housing: { ...rent600, amount: typed('y') } }),
    })
    const result = finishGuided(a, TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => error.step)).toEqual(['have', 'everyday', 'owed'])
  })
  test("QE8 a bill that holds I don't know the date and a way of paying: no date error", () => {
    const a = answers({ bills: bills({ collection: bill({ dueUnknown: true, permitted: 'unknown' }) }) })
    expect(stepErrors(a, 'owed')).toEqual([])
    expect(applied(a).costs[0]?.when).toBe('noDate')
  })
  test('errorStep names the step of an Enter field, a fee is on step 2 and the plan end is on step 1', () => {
    const a = answers({
      cardFees: [cost({ amount: typed('2') })],
      everyday: everyday({ food: cost({ amount: typed('6') }) }),
      bills: bills({ collection: bill({ amount: typed('5') }) }),
    })
    expect([
      errorStep('cash', a),
      errorStep('card', a),
      errorStep('cardAccess', a),
      errorStep('end', a),
      errorStep('start', a),
      errorStep('c:newc1:amount', a),
      errorStep('c:newc2:on', a),
      errorStep('c:newc3:permitted', a),
      errorStep('pay:amount', a),
      errorStep('end-unsure', a),
    ]).toEqual(['have', 'have', 'have', 'welcome', 'welcome', 'have', 'everyday', 'owed', 'income', 'welcome'])
  })
  test('a day that was never asked for is shown on How often, the first control of the box', () => {
    const result = finishGuided(answers({ everyday: everyday({ food: cost({ amount: typed('6') }) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => error.id)).toEqual(['g:everyday:food:when', 'g:everyday:food:permitted'])
  })
})

describe('errors after an item is removed', () => {
  const errors = new Map([
    ['g:cash', 'cash message'],
    ['g:cardFees:0:when', 'first fee'],
    ['g:cardFees:1:when', 'second fee'],
    ['g:cardFees:1:date', 'second fee date'],
    ['g:cardFees:2:when', 'third fee'],
  ])
  test('removing the first of three drops its errors and moves the later ones down; others stay', () => {
    expect([...errorsAfterRemoval(errors, 'g:cardFees:', 0)]).toEqual([
      ['g:cash', 'cash message'],
      ['g:cardFees:0:when', 'second fee'],
      ['g:cardFees:0:date', 'second fee date'],
      ['g:cardFees:1:when', 'third fee'],
    ])
  })
  test('removing the last item drops only its errors', () => {
    expect([...errorsAfterRemoval(errors, 'g:cardFees:', 2).keys()]).toEqual([
      'g:cash',
      'g:cardFees:0:when',
      'g:cardFees:1:when',
      'g:cardFees:1:date',
    ])
  })
  test('an item that is blanked and kept loses its errors and moves nothing', () => {
    expect([...errorsAfterRemoval(errors, 'g:cardFees:', 1, false).keys()]).toEqual([
      'g:cash',
      'g:cardFees:0:when',
      'g:cardFees:2:when',
    ])
  })
})

describe('the option that holds a control', () => {
  test('a refusal opens the panel its control is in', () => {
    expect(
      [
        'g:cash',
        'g:card',
        'g:cardAccess',
        'g:cardFees:1:when',
        'g:everyday:food:amount',
        'g:extraCosts:0:name',
        'g:bills:housing:due',
        'g:extraBills:2:permitted',
        'g:income:job:amount',
        'g:end',
      ].map(optionOfControl),
    ).toEqual([
      'cash',
      'releaseCard',
      'releaseCard',
      'releaseCard',
      'food',
      'extraCost',
      'housing',
      'extraBill',
      'job',
      null,
    ])
  })
})

describe('guidedSummary', () => {
  test('GS1 nothing answered', () => {
    expect(guidedSummary(answers(), TODAY)).toEqual({ empty: true, lines: [] })
    expect(nothingAnswered(answers())).toBe(true)
  })
  test('cash 40', () => {
    expect(guidedSummary(answers({ cash: typed('40') }), TODAY)).toEqual({
      empty: false,
      lines: ['Cash: $40', 'Plan: 14 days'],
    })
  })
  test("cash I don't know and a release card of 140, available", () => {
    const a = answers({ cash: unknown, card: typed('140'), cardAccess: 'available' })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      "Cash: I don't know",
      'Release card: $140, access Available',
      'Plan: 14 days',
    ])
  })
  test('a release card with no access answered, and with only a fee', () => {
    expect(guidedSummary(answers({ card: typed('140') }), TODAY).lines[0]).toBe('Release card: $140')
    expect(guidedSummary(answers({ cardFees: [cost({ amount: typed('2') })] }), TODAY).lines[0]).toBe('Plan: 14 days')
  })
  test('QS6 the summary of two card fees', () => {
    const a = answers({
      cardFees: [
        cost({ amount: unknown, when: 'once', date: '2026-12-02' }),
        cost({ amount: typed('3'), when: 'monthly', date: '2026-12-20' }),
      ],
    })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      "Release card fee: I don't know; One day: Day 2, Wed Dec 2; Can be paid by: Card only; Paid from: Card; Kind: Another bill",
      'Release card fee: $3; Every month on the 20th, from Sun Dec 20, 2026; Can be paid by: Card only; Paid from: Card; Kind: Another bill',
    ])
  })
  test('QS7 the summary of Rent and Child support', () => {
    const a = answers({
      bills: bills({
        housing: rent600,
        childSupport: bill({ amount: typed('50'), due: '2026-12-05', permitted: 'cash' }),
      }),
    })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      'Rent or housing: $600; Every month on the 5th, from Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill',
      'Child support: $50; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Court-ordered payment',
    ])
  })
  test('Food every day from Day 1; and an unfinished one', () => {
    expect(guidedSummary(answers({ everyday: everyday({ food: food6 }) }), TODAY).lines).toContain(
      'Food: $6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)',
    )
    expect(
      guidedSummary(answers({ everyday: everyday({ food: cost({ amount: typed('6') }) }) }), TODAY).lines,
    ).toContain('Food: not finished')
  })
  test('not sure', () => {
    expect(guidedSummary(answers({ unsure: true }), TODAY).lines).toEqual(['Plan: not sure, shows how long it lasts'])
  })
})

const dana = (): GuidedAnswers =>
  answers({
    cash: typed('40'),
    card: typed('140'),
    cardAccess: 'available',
    everyday: everyday({ food: food6, transport: bus4 }),
  })

describe('finishGuided', () => {
  test('GF1 the Dana-like answers give the commands of Enter and the session of Dana', () => {
    const result = finishGuided(dana(), TODAY)
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    const entry = submitEntry(applyGuidedAnswers(base, dana()), emptySession)
    if (!entry.ok) throw new Error('rejected')
    expect(result.commands).toEqual(entry.commands)
    const session = run(emptySession, result.commands)
    expect(session.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(session.snapshot).toMatchObject({
      cash: { kind: 'known', cents: 4000 },
      card: { amount: { kind: 'known', cents: 14000 }, access: 'available' },
    })
    expect(session.costs.map((row) => [row.id, row.label])).toEqual([
      ['c1', 'Food'],
      ['c2', 'Bus or transport'],
    ])
    expect(result.session).toEqual(session)
  })
  test('GF2 Food amount abc: one error on the everyday step', () => {
    const result = finishGuided(answers({ everyday: everyday({ food: { ...food6, amount: typed('abc') } }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toEqual([
      {
        step: 'everyday',
        field: 'c:newc1:amount',
        id: 'g:everyday:food:amount',
        message: 'Enter an amount in dollars, such as 12 or 12.50.',
      },
    ])
  })
  test('GF3 cash abc: the have step', () => {
    const result = finishGuided(answers({ cash: typed('abc') }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toMatchObject([{ step: 'have', field: 'cash', id: 'g:cash' }])
  })
  test('GF6 a job with the amount x: the income step', () => {
    const result = finishGuided(answers({ income: incomes({ job: income({ amount: typed('x') }) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toMatchObject([{ step: 'income', field: 'pay:amount', id: 'g:income:job:amount' }])
  })
  test('GF7 an unfinished card fee and an unfinished Food: each error is on the step of its own option', () => {
    const result = finishGuided(
      answers({ cardFees: [cost({ amount: typed('2') })], everyday: everyday({ food: cost({ amount: typed('6') }) }) }),
      TODAY,
    )
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => [error.step, error.field, error.id])).toEqual([
      ['have', 'c:newc1:on', 'g:cardFees:0:when'],
      ['everyday', 'c:newc2:on', 'g:everyday:food:when'],
      ['everyday', 'c:newc2:permitted', 'g:everyday:food:permitted'],
    ])
  })
})

describe('the words', () => {
  const all = Object.values(guidedStrings).flat()
  test('QW2 no string trips a banned phrase', () => {
    expect(all.length).toBeGreaterThan(60)
    for (const text of all) expect(findBannedPhrases(text), text).toEqual([])
    expect(findBannedPhrases(needsChangeLine(3))).toEqual([])
  })
  test('QW3 the advisory is three paragraphs that read as the owner quoted them', () => {
    expect(words.CARD_NOTE.join(' ')).toBe(
      "A release card can charge fees. Which fees, and how much, depends on the card's own terms. Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide. If you know of a fee, you can add it as a cost.",
    )
    expect(words.CARD_NOTE).toHaveLength(3)
  })
  test('QW4 the note, the child support line and the collection line carry no number, fee type or hurry', () => {
    const lines = [guidedStrings.G16, guidedStrings.G17, guidedStrings.G18, guidedStrings.G27, guidedStrings.G28]
    expect(lines).toHaveLength(5)
    for (const text of lines) {
      expect(text, text).not.toMatch(/[0-9$]/)
      expect(text, text).not.toMatch(/JPay|Release Pay/i)
      for (const word of ['waive', 'free', 'avoid', 'hurry', 'ASAP', 'must', 'should']) {
        expect(text.toLowerCase(), text).not.toContain(word.toLowerCase())
      }
      for (const fee of ['monthly', 'inactivity', 'maintenance', 'ATM']) {
        expect(text.toLowerCase(), text).not.toContain(fee.toLowerCase())
      }
    }
  })
  test('QW5 no string holds the working name of the product', () => {
    for (const text of all) expect(text.toLowerCase(), text).not.toContain(name.toLowerCase())
  })
  test('QW6a the plan line is two strings, and the old one-paragraph string is gone', () => {
    expect(guidedStrings.Q22).toBe('Day 1 is today, the day you count this money.')
    expect(guidedStrings.Q23).toBe('You can change it afterwards with Change my money and costs.')
    expect(`${words.PLAN_LEAD} ${words.PLAN_HINT}`).toBe(
      'Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs.',
    )
    for (const text of [words.PLAN_LEAD, words.PLAN_HINT]) {
      // The ticket says no digit, and Q22 itself is "Day 1 is today", so the one digit allowed is the 1 of "Day 1".
      expect(text.replace('Day 1', '')).not.toMatch(/[0-9$]/)
      for (const fee of ['monthly', 'inactivity', 'maintenance', 'ATM']) expect(text).not.toContain(fee)
      expect(findBannedPhrases(text)).toEqual([])
    }
    expect(words).not.toHaveProperty('PLAN_LINE')
    expect(guidedStrings).not.toHaveProperty('G13')
    expect(guidedStrings).not.toHaveProperty('G33')
    expect(words).not.toHaveProperty('SEVERAL_INCOMES')
    expect(guidedStrings).not.toHaveProperty('G12')
  })
  test('QW6b the answered mark, the counter and Remove say nothing that means safe', () => {
    for (const text of [...guidedStrings.Q1, ...guidedStrings.Q3, ...guidedStrings.Q4, ...guidedStrings.G30]) {
      for (const word of ['safe', 'covered', 'fine', 'all set', 'guaranteed', 'you are']) {
        expect(text.toLowerCase(), text).not.toContain(word)
      }
    }
  })
  test('QW1 every string equals the tables of the tickets, word for word', () => {
    expect(guidedStrings).toEqual({
      G1: 'A few questions first',
      G3: 'Taking stock',
      G4: 'Looking at your money plainly is a good place to begin.',
      G5: 'A few questions will start your money picture. Skip any of them. You can change every answer afterwards with Change my money and costs.',
      G6: 'Skip the questions and enter my money',
      G7: 'Next',
      G8: 'Back',
      G9: 'What I have',
      G10: 'Pick each one that applies, then fill it in.',
      G11: ['Release card', 'Cash', 'Bank account'],
      G14: 'Everyday costs',
      G15: 'Payments I owe',
      G16: "A release card can charge fees. Which fees, and how much, depends on the card's own terms.",
      G17: 'Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.',
      G18: 'If you know of a fee, you can add it as a cost.',
      G19: 'Add a card fee',
      N14: 'Money in a bank account is counted only if you choose to count it.',
      N15: ['Checking', 'Savings'],
      G25: 'Remove this fee',
      G26: 'Minimum payment',
      G27: 'Child support is listed as a court-ordered payment. This site does not prepare a request to move it.',
      G28: 'Listing a payment here does not say you owe it. It only counts it in your plan.',
      G29: 'Income',
      // Ticket 61, stage 3b (U4 B): the lead line, the two items that must both be true, and the calendar sentence apart.
      G30: [
        'Expected income counts in the figures from the day I can use it, when both are true:',
        'its amount and day are known',
        'it is cash, or a direct deposit into a bank account I count',
        'If a day runs short, the calendar can mark the day it brings the money back to $0 or above.',
      ],
      G31: ['Pay from a job', 'Social Security or disability', 'Unemployment', 'Other income'],
      G32: 'Money I expect to receive',
      G34: 'Ready to check',
      G35: 'This is what your money picture will start with. You can change all of it afterwards with Change my money and costs.',
      G37: 'You have not answered anything. Nothing will be filled in.',
      G38: 'See my money picture',
      G40: 'Back at $0 or above if the pay I expect comes',
      G41: [
        ', back at $0 or above if the pay I expect comes',
        'Back at $0 or above on this day if the pay I expect comes.',
      ],
      Q1: ['0 answered', '1 answered', '3 answered'],
      Q2: ['← Back', 'Next →'],
      Q3: ['✓', 'has answers'],
      Q4: ['Remove', 'Remove Release card'],
      Q5: ['Food', 'Bus or transport', 'Add another cost'],
      Q6: ['Rent or housing', 'Phone', 'Child support', 'Collection payment', 'Credit card bill', 'Add another bill'],
      Q8: ['Add one more cost', 'Remove this cost', 'Add one more bill', 'Remove this bill'],
      Q9: 'How often',
      Q10: ['Every day', 'Every month', 'Once, on a date'],
      Q11: ['First day', 'First due date', 'Date', 'Due date'],
      Q12: 'Choose the next day it is due.',
      Q13: "I don't know the date",
      Q14: ['Repeats every month', 'Just once'],
      Q15: ['Amount', 'Minimum payment'],
      Q16: 'Choose how often.',
      Q17: 'Choose the date.',
      Q18: 'Choose the due date.',
      Q19: ['What it is', 'A word or two, such as Food or Bus. No names or account numbers.'],
      Q20: ['Pick each one that applies, then fill it in.', 'Money I expect to receive'],
      Q21: [
        "A release card can charge fees. Which fees, and how much, depends on the card's own terms.",
        'Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.',
        'If you know of a fee, you can add it as a cost.',
      ],
      Q22: 'Day 1 is today, the day you count this money.',
      Q23: 'You can change it afterwards with Change my money and costs.',
      Q24: 'Needs a change',
      Q25: ['Cost', 'Bill', 'Release card fee'],
      J9: 'Add another income',
      J10: ['Income', 'Income, 1 of 2'],
      J11: 'Add one more income',
      J12: ['Remove this income', 'Remove this income, 1 of 2'],
    })
  })
  test('G39 names the step that needs a change', () => {
    expect(needsChangeLine(3)).toBe('Step 3 needs a change before your money picture can show.')
  })
})
