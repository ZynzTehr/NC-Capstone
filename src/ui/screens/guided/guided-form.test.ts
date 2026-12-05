// Unit suite guided-form: rows GM, GN, GV, GS, GF and GW of ticket 43. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../../app.config'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { apply, emptySession, type Command, type Session } from '../../../packages/domain'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { newIncomeDraft, submitEntry, toEntryDraft } from '../enter/entry-form'
import {
  applyGuidedAnswers,
  emptyAnswers,
  errorStep,
  finishGuided,
  guidedSummary,
  newCostAnswer,
  newIncomeAnswer,
  nextStep,
  nothingAnswered,
  previousStep,
  progressLine,
  STEPS,
  stepErrors,
  type CostAnswer,
  type GuidedAnswers,
  type IncomeAnswer,
} from './guided-form'
import { guidedStrings, needsChangeLine } from './guided-words'

const TODAY = '2026-12-01'
const base = toEntryDraft(emptySession, TODAY)
const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const unknown: MoneyDraft = { text: '', choice: 'unknown' }
const BLANK: MoneyDraft = { text: '', choice: 'typed' }
const day = (n: number): DayDraft => ({ kind: 'day', date: `2026-12-${String(n).padStart(2, '0')}` })

function answers(over: Partial<GuidedAnswers> = {}): GuidedAnswers {
  return { ...emptyAnswers(), ...over }
}
function cost(over: Partial<CostAnswer>): CostAnswer {
  return { ...newCostAnswer(), ...over }
}
function income(over: Partial<IncomeAnswer>): IncomeAnswer {
  return { ...newIncomeAnswer(), ...over }
}
const everyday = (over: Partial<GuidedAnswers['everyday']>): GuidedAnswers['everyday'] => ({
  ...emptyAnswers().everyday,
  ...over,
})
const owed = (over: Partial<GuidedAnswers['owed']>): GuidedAnswers['owed'] => ({ ...emptyAnswers().owed, ...over })
const incomes = (over: Partial<GuidedAnswers['income']>): GuidedAnswers['income'] => ({
  ...emptyAnswers().income,
  ...over,
})
const food6 = cost({ amount: typed('6'), when: 'daily', first: day(1), permitted: 'either' })
const bus4 = cost({ amount: typed('4'), when: 'daily', first: day(1), permitted: 'cash' })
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

describe('applyGuidedAnswers', () => {
  test('GM1 nothing chosen, plan 14: equal to the base draft', () => {
    expect(applied(answers())).toEqual(base)
  })

  test('GM2 cash chosen, 40', () => {
    const draft = applied(answers({ have: { releaseCard: false, cash: true, bank: false }, cash: typed('40') }))
    expect(draft.cash).toEqual({ text: '40', choice: 'typed' })
    expect(draft.card).toEqual(BLANK)
    expect(draft.cardAccess).toBeNull()
    expect(draft.costs).toEqual([])
  })

  test("GM3 cash chosen, I don't know", () => {
    expect(applied(answers({ have: { releaseCard: false, cash: true, bank: false }, cash: unknown })).cash).toEqual(
      unknown,
    )
  })

  test('GM4 cash chosen, nothing typed: not entered, never 0', () => {
    expect(applied(answers({ have: { releaseCard: false, cash: true, bank: false } })).cash).toEqual(BLANK)
  })

  test('GM5 release card 140, available', () => {
    const draft = applied(
      answers({ have: { releaseCard: true, cash: false, bank: false }, card: typed('140'), cardAccess: 'available' }),
    )
    expect(draft.card).toEqual({ text: '140', choice: 'typed' })
    expect(draft.cardAccess).toBe('available')
  })

  test('GM6 release card 140, access not answered', () => {
    const draft = applied(answers({ have: { releaseCard: true, cash: false, bank: false }, card: typed('140') }))
    expect(draft.card).toEqual({ text: '140', choice: 'typed' })
    expect(draft.cardAccess).toBeNull()
  })

  test('GM7 release card typed and then not chosen: nothing is mapped', () => {
    const draft = applied(answers({ card: typed('140'), cardAccess: 'available', cash: typed('40') }))
    expect(draft.card).toEqual(BLANK)
    expect(draft.cardAccess).toBeNull()
    expect(draft.cash).toEqual(BLANK)
  })

  test('GM8 bank account only: the draft is the base, and the summary has its line', () => {
    const a = answers({ have: { releaseCard: false, cash: false, bank: true } })
    expect(applied(a)).toEqual(base)
    expect(guidedSummary(a, TODAY).lines).toContain('Bank account: not counted in cash or card')
  })

  test('GM9 a card fee: unknown amount, One day, Day 2', () => {
    const a = answers({
      have: { releaseCard: true, cash: false, bank: false },
      cardFee: cost({ amount: unknown, when: 'once', on: day(2) }),
    })
    const [fee] = applied(a).costs
    expect(fee).toEqual({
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
    })
    const result = submitEntry(applied(a), emptySession)
    if (!result.ok) throw new Error('rejected')
    expect(result.session.costs[0]?.assigned).toBe('card')
  })

  test('GM10 a card fee with the release card not chosen is ignored', () => {
    const a = answers({ cardFee: cost({ amount: typed('2'), when: 'once', on: day(2) }) })
    expect(applied(a).costs).toEqual([])
  })

  test('GM11 plan 21', () => {
    const draft = applied(answers({ length: '21' }))
    expect(draft.lengthDays).toBe(21)
    expect(draft.unsure).toBe(false)
  })

  test('GM12 plan not sure', () => {
    const draft = applied(answers({ length: 'unsure' }))
    expect(draft.lengthDays).toBe(14)
    expect(draft.unsure).toBe(true)
  })

  test('GM13 Food, 6, every day from Day 1, cash or card', () => {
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

  test('GM14 Child support: a court-ordered payment that a request cannot take', () => {
    const a = answers({
      owed: owed({ childSupport: cost({ amount: typed('50'), when: 'once', on: day(5), permitted: 'cash' }) }),
    })
    const [row] = applied(a).costs
    expect(row?.label).toBe('Child support')
    expect(row?.when).toBe('once')
    expect(row?.on).toEqual({ kind: 'day', date: '2026-12-05' })
    expect(row?.permitted).toBe('cash')
    expect(row?.kind).toBe('courtOrdered')
    expect(row?.issuer).toBeNull()
    const result = submitEntry(applied(a), emptySession)
    if (!result.ok) throw new Error('rejected')
    expect(result.session.timingRequests).toEqual([])
    expect(result.session.costs[0]?.kind).toBe('courtOrdered')
  })

  test("GM15 Collection payment: I don't know, No date yet, unknown way", () => {
    const a = answers({ owed: owed({ collection: cost({ amount: unknown, when: 'noDate', permitted: 'unknown' }) }) })
    const [row] = applied(a).costs
    expect(row?.label).toBe('Collection payment')
    expect(row?.amount).toEqual({ text: '', choice: 'unknown' })
    expect(row?.when).toBe('noDate')
    expect(row?.permitted).toBe('unknown')
    expect(row?.kind).toBe('collector')
  })

  test('GM16 Credit card bill, 40 due Day 9, cash', () => {
    const a = answers({
      owed: owed({ creditCard: cost({ amount: typed('40'), when: 'once', on: day(9), permitted: 'cash' }) }),
    })
    const [row] = applied(a).costs
    expect(row?.label).toBe('Credit card bill')
    expect(row?.amount).toEqual({ text: '40', choice: 'typed' })
    expect(row?.when).toBe('once')
    expect(row?.on).toEqual({ kind: 'day', date: '2026-12-09' })
    expect(row?.kind).toBe('currentCardMinimum')
    expect(row?.issuer).toBeNull()
    const result = submitEntry(applied(a), emptySession)
    if (!result.ok) throw new Error('rejected')
    expect(result.session.costs[0]?.issuer).toBe('unknown')
  })

  test("GM17 Credit card bill, due day I don't know: No date yet", () => {
    const a = answers({
      owed: owed({ creditCard: cost({ amount: typed('40'), on: { kind: 'unknown' }, permitted: 'cash' }) }),
    })
    expect(applied(a).costs[0]?.when).toBe('noDate')
  })

  test('GM18 a box chosen and nothing answered: Enter refuses it with its own two messages', () => {
    const a = answers({ everyday: everyday({ food: cost({}) }) })
    const [row] = applied(a).costs
    expect(row).toMatchObject({
      label: 'Food',
      amount: BLANK,
      when: 'once',
      on: { kind: 'none' },
      permitted: null,
      kind: 'everyday',
    })
    const result = submitEntry(applied(a), emptySession)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((error) => error.message)).toEqual([
      'Choose the day, or choose No date yet.',
      'Choose how this can be paid.',
    ])
  })

  test('GM19 Rent or housing and Other bill: two Another bill costs, in that order', () => {
    const a = answers({ everyday: everyday({ housing: cost({}), otherBill: cost({}) }) })
    expect(applied(a).costs.map((row) => [row.label, row.kind])).toEqual([
      ['Rent or housing', 'otherBill'],
      ['Other bill', 'otherBill'],
    ])
  })

  test('GM20 the rows are in the fixed order, whatever order they were chosen in', () => {
    const a = answers({
      have: { releaseCard: true, cash: false, bank: false },
      cardFee: cost({}),
      owed: owed({ creditCard: cost({}) }),
      everyday: everyday({ phone: cost({}), food: cost({}) }),
    })
    expect(applied(a).costs.map((row) => [row.key, row.label])).toEqual([
      ['newc1', 'Release card fee'],
      ['newc2', 'Food'],
      ['newc3', 'Phone'],
      ['newc4', 'Credit card bill'],
    ])
  })

  test('GM21 the Dana-like answers: the same balances and the same costs as typed Dana', () => {
    const a = answers({
      have: { releaseCard: true, cash: true, bank: false },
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

  test('GM22 income: a job, Day 13, 70, usable Day 13, cash', () => {
    const draft = applied(answers({ income: incomes({ job: job70 }) }))
    expect(draft.income).toEqual({
      expectedOn: { kind: 'day', date: '2026-12-13' },
      amount: { text: '70', choice: 'typed' },
      usableOn: { kind: 'day', date: '2026-12-13' },
      method: 'cash',
      confirmed: 'unknown',
    })
  })

  test("GM23 income: unemployment, every answer I don't know", () => {
    const draft = applied(
      answers({
        income: incomes({
          unemployment: income({ expectedOn: { kind: 'unknown' }, amount: unknown, usableOn: { kind: 'unknown' } }),
        }),
      }),
    )
    expect(draft.income).toEqual({
      expectedOn: { kind: 'unknown' },
      amount: { text: '', choice: 'unknown' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'unknown',
    })
  })

  test('GM24 income: other income chosen and nothing answered', () => {
    const draft = applied(answers({ income: incomes({ other: income({}) }) }))
    expect(draft.income).toEqual(newIncomeDraft())
    const result = submitEntry(draft, emptySession)
    if (!result.ok) throw new Error('rejected')
    expect(result.session.income).toMatchObject({
      amount: { kind: 'notEntered' },
      expectedOn: { kind: 'unknown' },
      usableOn: { kind: 'unknown' },
    })
  })

  test('GM25 Social Security expected Day 8 and a job expected Day 13: the earlier is kept', () => {
    const a = answers({
      income: incomes({
        job: job70,
        socialSecurity: income({ expectedOn: day(8), amount: typed('120') }),
      }),
    })
    const draft = applied(a)
    expect(draft.income?.expectedOn).toEqual({ kind: 'day', date: '2026-12-08' })
    expect(draft.income?.amount).toEqual({ text: '120', choice: 'typed' })
    expect(guidedSummary(a, TODAY).lines).toContain('Not counted: Pay from a job')
  })

  test('GM26 a job and Social Security both expected Day 13: the job, by the order of the boxes', () => {
    const a = answers({
      income: incomes({
        job: job70,
        socialSecurity: income({ expectedOn: day(13), amount: typed('120') }),
      }),
    })
    expect(applied(a).income?.amount).toEqual({ text: '70', choice: 'typed' })
    expect(guidedSummary(a, TODAY).lines).toContain('Not counted: Social Security or disability')
  })

  test('GM27 unemployment with no day and other income with Day 9: other income', () => {
    const a = answers({
      income: incomes({
        unemployment: income({ amount: typed('90') }),
        other: income({ expectedOn: day(9), amount: typed('30') }),
      }),
    })
    expect(applied(a).income?.amount).toEqual({ text: '30', choice: 'typed' })
    expect(guidedSummary(a, TODAY).lines).toContain('Not counted: Unemployment')
  })

  test('GM28 no income box chosen: no income', () => {
    expect(applied(answers()).income).toBeNull()
  })

  test('GM29 the Renee-like answers', () => {
    const a = answers({
      have: { releaseCard: false, cash: true, bank: false },
      cash: typed('150'),
      everyday: everyday({ food: cost({ amount: typed('10'), when: 'daily', first: day(1), permitted: 'cash' }) }),
      owed: owed({ creditCard: cost({ amount: typed('40'), when: 'once', on: day(9), permitted: 'cash' }) }),
    })
    const draft = applied(a)
    expect(draft.cash.text).toBe('150')
    expect(draft.card).toEqual(BLANK)
    expect(draft.costs.map((row) => row.label)).toEqual(['Food', 'Credit card bill'])
  })

  test('the base draft is not changed', () => {
    const before = structuredClone(base)
    applied(answers({ have: { releaseCard: true, cash: true, bank: false }, cash: typed('40'), length: '21' }))
    expect(base).toEqual(before)
  })
})

describe('the steps', () => {
  test('GN1 six steps with their headings', () => {
    expect(STEPS.map((step) => step.id)).toEqual(['welcome', 'have', 'everyday', 'owed', 'income', 'ready'])
    expect(STEPS.map((step) => step.heading)).toEqual([
      'Taking stock',
      'What I have',
      'Everyday costs',
      'Payments I owe',
      'Income',
      'Ready to check',
    ])
    expect(STEPS.length).toBe(6)
  })
  test('GN2 nextStep', () => {
    expect([nextStep(1), nextStep(5), nextStep(6)]).toEqual([2, 6, 6])
  })
  test('GN3 previousStep', () => {
    expect([previousStep(1), previousStep(2), previousStep(6)]).toEqual([1, 1, 5])
  })
  test('GN4 the progress line', () => {
    expect(progressLine(3)).toBe('Step 3 of 6')
  })
})

describe('stepErrors', () => {
  const cashOn = { releaseCard: false, cash: true, bank: false }
  test('GV1 cash abc', () => {
    expect(stepErrors(answers({ have: cashOn, cash: typed('abc') }), 'have')).toEqual([
      { field: 'g:cash', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
  test('GV2 cash -5', () => {
    expect(stepErrors(answers({ have: cashOn, cash: typed('-5') }), 'have')).toEqual([
      { field: 'g:cash', message: 'Enter an amount of $0 or more.' },
    ])
  })
  test('GV3 cash 40 and a card of 1.234', () => {
    const a = answers({ have: { releaseCard: true, cash: true, bank: false }, cash: typed('40'), card: typed('1.234') })
    expect(stepErrors(a, 'have')).toEqual([
      { field: 'g:card', message: 'Use no more than two digits after the point.' },
    ])
  })
  test('GV4 two bad amounts, in the order of the boxes, and unknown or blank is never an error', () => {
    const a = answers({
      everyday: everyday({
        food: cost({ amount: typed('x') }),
        phone: cost({ amount: typed('x') }),
        transport: cost({ amount: unknown }),
        housing: cost({}),
      }),
    })
    expect(stepErrors(a, 'everyday').map((error) => error.field)).toEqual([
      'g:everyday:food:amount',
      'g:everyday:phone:amount',
    ])
  })
  test('GV5 an unchosen box is not read', () => {
    expect(stepErrors(answers({ cash: typed('abc') }), 'have')).toEqual([])
  })
  test('GV6 a job with the amount x', () => {
    expect(stepErrors(answers({ income: incomes({ job: income({ amount: typed('x') }) }) }), 'income')).toEqual([
      { field: 'g:income:job:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
})

describe('guidedSummary', () => {
  test('GS1 nothing answered', () => {
    expect(guidedSummary(answers(), TODAY)).toEqual({ empty: true, lines: [] })
    expect(nothingAnswered(answers())).toBe(true)
  })
  test('GS1b a plan length left at its default is not an answer, and a chosen one is', () => {
    expect(nothingAnswered(answers({ length: '14' }))).toBe(true)
    expect(nothingAnswered(answers({ length: '21' }))).toBe(false)
  })
  test('GS2 cash 40', () => {
    expect(
      guidedSummary(answers({ have: { releaseCard: false, cash: true, bank: false }, cash: typed('40') }), TODAY),
    ).toEqual({
      empty: false,
      lines: ['Cash: $40', 'Plan: 14 days'],
    })
  })
  test("GS3 cash I don't know and a release card of 140, available", () => {
    const a = answers({
      have: { releaseCard: true, cash: true, bank: false },
      cash: unknown,
      card: typed('140'),
      cardAccess: 'available',
    })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      "Cash: I don't know",
      'Release card: $140, access Available',
      'Plan: 14 days',
    ])
  })
  test('GS4 a release card with no access answered', () => {
    const a = answers({ have: { releaseCard: true, cash: false, bank: false }, card: typed('140') })
    expect(guidedSummary(a, TODAY).lines[0]).toBe('Release card: $140')
  })
  test('GS5 bank account only', () => {
    expect(guidedSummary(answers({ have: { releaseCard: false, cash: false, bank: true } }), TODAY).lines).toEqual([
      'Bank account: not counted in cash or card',
      'Plan: 14 days',
    ])
  })
  test('GS6 Food every day from Day 1, cash or card', () => {
    expect(guidedSummary(answers({ everyday: everyday({ food: food6 }) }), TODAY).lines).toContain(
      'Food: $6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)',
    )
  })
  test('GS7 Food chosen and nothing answered', () => {
    expect(guidedSummary(answers({ everyday: everyday({ food: cost({}) }) }), TODAY).lines).toContain(
      'Food: not finished',
    )
  })
  test('GS8 Child support, 50, Day 5, cash', () => {
    const a = answers({
      owed: owed({ childSupport: cost({ amount: typed('50'), when: 'once', on: day(5), permitted: 'cash' }) }),
    })
    expect(guidedSummary(a, TODAY).lines).toContain(
      'Child support: $50; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Court-ordered payment',
    )
  })
  test('GS9 not sure', () => {
    expect(guidedSummary(answers({ length: 'unsure' }), TODAY).lines).toEqual([
      'Plan: not sure, shows how long it lasts',
    ])
  })
  test('GS10 the income that is kept, and one that is not', () => {
    const a = answers({
      income: incomes({ job: job70, socialSecurity: income({ expectedOn: day(14), amount: typed('90') }) }),
    })
    expect(guidedSummary(a, TODAY).lines).toEqual([
      'Plan: 14 days',
      'Income: $70, expected Day 13, Sun Dec 13, usable Day 13, Sun Dec 13',
      'Not counted: Social Security or disability',
    ])
  })
  test('an income with an unknown amount and day', () => {
    expect(guidedSummary(answers({ income: incomes({ other: income({}) }) }), TODAY).lines).toContain(
      "Income: I don't know, expected I don't know, usable I don't know",
    )
  })
})

describe('finishGuided', () => {
  const have = { releaseCard: true, cash: true, bank: false }
  const dana = (): GuidedAnswers =>
    answers({
      have,
      cash: typed('40'),
      card: typed('140'),
      cardAccess: 'available',
      everyday: everyday({ food: food6, transport: bus4 }),
    })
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
  test('GF2 Food amount abc: one error on the everyday step, and the session is unchanged', () => {
    const result = finishGuided(answers({ everyday: everyday({ food: { ...food6, amount: typed('abc') } }) }), TODAY)
    expect(result.ok).toBe(false)
    if (result.ok) return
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
    const result = finishGuided(answers({ have: { ...have, releaseCard: false }, cash: typed('abc') }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toMatchObject([{ step: 'have', field: 'cash', id: 'g:cash' }])
  })
  test('GF4 a bad card and Phone chosen with nothing answered: errors in step order', () => {
    const result = finishGuided(answers({ have, card: typed('1.234'), everyday: everyday({ phone: cost({}) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => [error.step, error.field, error.message])).toEqual([
      ['have', 'card', 'Use no more than two digits after the point.'],
      ['everyday', 'c:newc1:on', 'Choose the day, or choose No date yet.'],
      ['everyday', 'c:newc1:permitted', 'Choose how this can be paid.'],
    ])
  })
  test('GF5 Child support chosen with nothing answered: the owed step', () => {
    const result = finishGuided(answers({ owed: owed({ childSupport: cost({}) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => [error.step, error.field])).toEqual([
      ['owed', 'c:newc1:on'],
      ['owed', 'c:newc1:permitted'],
    ])
  })
  test('a day that was never asked for is shown on the When question, the first control of the box', () => {
    const result = finishGuided(answers({ everyday: everyday({ food: cost({}) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => error.id)).toEqual(['g:everyday:food:when', 'g:everyday:food:permitted'])
    const dated = finishGuided(answers({ everyday: everyday({ food: cost({ when: 'once' }) }) }), TODAY)
    if (dated.ok) throw new Error('accepted')
    expect(dated.errors.map((error) => error.id)).toEqual(['g:everyday:food:on', 'g:everyday:food:permitted'])
    const bill = finishGuided(answers({ owed: owed({ creditCard: cost({}) }) }), TODAY)
    if (bill.ok) throw new Error('accepted')
    expect(bill.errors.map((error) => error.id)).toEqual(['g:owed:creditCard:on', 'g:owed:creditCard:permitted'])
  })
  test('GF6 a job with the amount x: the income step', () => {
    const result = finishGuided(answers({ income: incomes({ job: income({ amount: typed('x') }) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toMatchObject([{ step: 'income', field: 'pay:amount', id: 'g:income:job:amount' }])
  })
  test('GF7 the card fee and Food unanswered: each error is on the step of its own box', () => {
    const result = finishGuided(answers({ have, cardFee: cost({}), everyday: everyday({ food: cost({}) }) }), TODAY)
    if (result.ok) throw new Error('accepted')
    expect(result.errors.map((error) => [error.step, error.field])).toEqual([
      ['have', 'c:newc1:on'],
      ['everyday', 'c:newc2:on'],
      ['everyday', 'c:newc2:permitted'],
    ])
  })
  test('errorStep names the step of an Enter field', () => {
    const a = answers({
      have,
      cardFee: cost({}),
      everyday: everyday({ food: cost({}) }),
      owed: owed({ collection: cost({}) }),
    })
    expect([
      errorStep('cash', a),
      errorStep('card', a),
      errorStep('cardAccess', a),
      errorStep('lengthDays', a),
      errorStep('start', a),
      errorStep('c:newc1:amount', a),
      errorStep('c:newc2:on', a),
      errorStep('c:newc3:permitted', a),
      errorStep('pay:amount', a),
    ]).toEqual(['have', 'have', 'have', 'have', 'have', 'have', 'everyday', 'owed', 'income'])
  })
})

describe('the words', () => {
  const all = Object.values(guidedStrings).flat()
  test('GW1 no string trips a banned phrase', () => {
    expect(all.length).toBeGreaterThan(30)
    for (const text of all) expect(findBannedPhrases(text), text).toEqual([])
  })
  test('GW2 the note, the child support line and the collection line carry no number, fee type or hurry', () => {
    const lines = [guidedStrings.G16, guidedStrings.G17, guidedStrings.G18, guidedStrings.G27, guidedStrings.G28].flat()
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
  test('GW3 no string holds the working name of the product', () => {
    for (const text of all) expect(text.toLowerCase(), text).not.toContain(name.toLowerCase())
  })
  test('GW4 the sentences that could promise nothing are pinned word for word', () => {
    expect(guidedStrings.G4).toBe('Looking at your money plainly is a good place to begin.')
    expect(guidedStrings.G5).toBe(
      'A few questions will start your money picture. Skip any of them. You can change every answer afterwards with Change my money and costs.',
    )
    expect(guidedStrings.G30).toBe(
      'Expected income is not counted in any figure. If a day runs short, the calendar can mark the day your income would cover it.',
    )
    expect(guidedStrings.G35).toBe(
      'This is what your money picture will start with. You can change all of it afterwards with Change my money and costs.',
    )
  })
  test('GW5 the progress line of each step', () => {
    expect(STEPS.map((_, index) => progressLine(index + 1))).toEqual([
      'Step 1 of 6',
      'Step 2 of 6',
      'Step 3 of 6',
      'Step 4 of 6',
      'Step 5 of 6',
      'Step 6 of 6',
    ])
  })
  test('GW6 the income and the ring lines say nothing that means safe', () => {
    for (const text of [guidedStrings.G30, guidedStrings.G33, guidedStrings.G40, guidedStrings.G41].flat()) {
      for (const word of ['safe', 'covered', 'fine', 'all set', 'guaranteed', 'will be back', 'you are']) {
        expect(text.toLowerCase(), text).not.toContain(word)
      }
    }
  })
  test('GW7 every string equals the table of the ticket, word for word', () => {
    expect(guidedStrings).toEqual({
      G1: 'A few questions first',
      G3: 'Taking stock',
      G4: 'Looking at your money plainly is a good place to begin.',
      G5: 'A few questions will start your money picture. Skip any of them. You can change every answer afterwards with Change my money and costs.',
      G6: 'Skip to entering my money',
      G7: 'Next',
      G8: 'Back',
      G9: 'What I have',
      G10: 'Choose everything that applies.',
      G11: ['Release card', 'Cash', 'Bank account'],
      G12: 'Selected',
      G13: 'Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs.',
      G14: 'Everyday costs',
      G15: 'Payments I owe',
      G16: "A release card can charge fees. Which fees, and how much, depends on the card's own terms.",
      G17: 'Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.',
      G18: 'If you know of a fee, you can add it as a cost.',
      G19: 'Add a card fee',
      G20: "Money in a bank account is not counted in this plan's cash or card.",
      G21: "If you spend it with a bank debit card, you can enter that card's money on the card line.",
      G22: ['Food', 'Bus or transport', 'Phone', 'Rent or housing', 'Other bill'],
      G23: ['Child support', 'Collection payment', 'Credit card bill'],
      G24: 'Choose this for a bill paid from my bank account.',
      G25: 'Remove this fee',
      G26: ['Minimum payment', 'Due day'],
      G27: 'Child support is listed as a court-ordered payment. This site does not prepare a request to move it.',
      G28: 'Listing a payment here does not say you owe it. It only counts it in your plan.',
      G29: 'Income',
      G30: 'Expected income is not counted in any figure. If a day runs short, the calendar can mark the day your income would cover it.',
      G31: ['Pay from a job', 'Social Security or disability', 'Unemployment', 'Other income'],
      G32: 'Money I expect to receive',
      G33: 'This site keeps one expected income, the one expected first. The others are not counted.',
      G34: 'Ready to check',
      G35: 'This is what your money picture will start with. You can change all of it afterwards with Change my money and costs.',
      G37: 'You have not answered anything. Nothing will be filled in.',
      G38: 'See my money picture',
      G40: 'Back on track if my income arrives',
      G41: [', back on track if my income arrives', 'If my income arrives:'],
    })
  })
  test('G39 names the step that needs a change', () => {
    expect(needsChangeLine(3)).toBe('Step 3 needs a change before your money picture can show.')
    expect(findBannedPhrases(needsChangeLine(3))).toEqual([])
  })
})
