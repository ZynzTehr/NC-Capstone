// Rows IN1 to IN7 of ticket 54: Continue my work from paper with several expected incomes, each printed as its own line 8.
// Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  incomesOf,
  type IncomeExpectation,
  type ReturnError,
  type Session,
} from '../../../packages/domain'
import { checkLine, returnLines } from '../../../packages/sheets/index'
import { payField } from '../enter/entry-form'
import {
  continueErrors,
  mapReturnErrors,
  newActionBlock,
  newContinueDraft,
  newContinueIncome,
  rebuild,
  returnValuesOf,
  setContinuePlan,
  type ContinueDraft,
} from './continue-form'

const money = (text: string) => ({ text, choice: 'typed' as const })
const day = (n: number) => ({ kind: 'day' as const, date: `2026-12-${String(n).padStart(2, '0')}` })

const w2: IncomeExpectation = {
  amount: { kind: 'unknown' },
  expectedOn: { kind: 'known', date: '2026-12-15' },
  usableOn: { kind: 'unknown' },
  method: 'unknown',
  confirmed: 'no',
}
const iw2: IncomeExpectation = {
  amount: { kind: 'known', cents: 8000 },
  expectedOn: { kind: 'known', date: '2026-12-04' },
  usableOn: { kind: 'known', date: '2026-12-05' },
  method: 'payCard',
  confirmed: 'unknown',
  source: 'unemployment',
  repeats: 'weekly',
}
const ip4: IncomeExpectation = {
  amount: { kind: 'known', cents: 90000 },
  expectedOn: { kind: 'known', date: '2026-12-03' },
  usableOn: { kind: 'unknown' },
  method: 'directDeposit',
  confirmed: 'unknown',
  source: 'socialSecurity',
}

const base = (): ContinueDraft => ({
  ...newContinueDraft(),
  start: '2026-12-01',
  asOf: day(1),
  cash: money('150'),
  card: { text: '', choice: 'noCard' },
})
const dateOf = (value: IncomeExpectation['expectedOn']) =>
  value.kind === 'known' ? { kind: 'other' as const, date: value.date } : { kind: 'unknown' as const }
const item = (income: IncomeExpectation) => ({
  ...newContinueIncome(),
  source: income.source ?? 'job',
  repeats: income.repeats ?? 'once',
  expectedOn: dateOf(income.expectedOn),
  amount:
    income.amount.kind === 'known'
      ? money(String(income.amount.cents / 100))
      : { text: '', choice: 'unknown' as const },
  usableOn: dateOf(income.usableOn),
  method: income.method,
  confirmed: income.confirmed,
})
const withIncomes = (...incomes: IncomeExpectation[]): ContinueDraft => ({ ...base(), incomes: incomes.map(item) })
const rebuilt = (draft: ContinueDraft): Session => {
  const result = rebuild(draft)
  if (!result.ok) throw new Error('not rebuilt: ' + JSON.stringify(result.errors))
  if (!result.replay.result.ok) throw new Error('replay not ok')
  return result.replay.result.session
}
const line8 = (session: Session): string[] =>
  (returnLines(session) ?? []).filter((line) => line.number === '8').map((line) => line.value)

describe('the incomes of Continue my work', () => {
  test('a new income starts on Just once and Pay from a job, as the paper says when it prints neither', () => {
    expect(newContinueIncome()).toMatchObject({ source: 'job', repeats: 'once' })
  })

  test('IN1 one income typed as today has no kind key, no repeat key and no moreIncome', () => {
    const values = returnValuesOf(withIncomes(w2))
    expect(values.income).toEqual(w2)
    expect('source' in (values.income ?? {})).toBe(false)
    expect('repeats' in (values.income ?? {})).toBe(false)
    expect('moreIncome' in values).toBe(false)
  })

  test('IN2 two lines typed into two items rebuild both incomes in the order printed, and the same Check line', () => {
    const original = apply(danaExampleSession, { type: 'setIncomes', incomes: [w2, iw2] })
    if (!original.ok) throw new Error('rejected')
    const draft = withIncomes(w2, iw2)
    const values = returnValuesOf(draft)
    expect(values.income).toEqual(w2)
    expect(values.moreIncome).toEqual([iw2])
    const session = rebuilt(draft)
    expect(incomesOf(session)).toEqual([w2, iw2])
    expect(incomesOf(session)).toEqual(incomesOf(original.session))
    expect(line8(session)).toHaveLength(2)
    // The same facts with the domain storing the two incomes itself: the Check line is equal, and so are both line 8s. The
    // Check line holds no income (invariant 2), so it also proves the rebuild moved no figure; the line 8s prove the items.
    const reference = apply(rebuilt(withIncomes(w2)), { type: 'setIncomes', incomes: [w2, iw2] })
    if (!reference.ok) throw new Error('rejected')
    expect(checkLine(session)).toEqual(checkLine(reference.session))
    expect(checkLine(session)).not.toBeNull()
    expect(line8(session)).toEqual(line8(reference.session))
  })

  test('IN3 an item whose day is left on Choose a day is reported at its own place', () => {
    const draft = withIncomes(w2, iw2)
    const second = draft.incomes[1]
    if (second === undefined) throw new Error('no second income')
    const errors = continueErrors({
      ...draft,
      incomes: [draft.incomes[0]!, { ...second, expectedOn: { kind: 'none' } }],
    })
    expect(errors).toEqual([{ field: 'pay2:expectedOn', message: "Choose the day, or choose I don't know." }])
  })

  test('IN4 a refusal of line 8 at the second item is shown at the second income', () => {
    const draft = withIncomes(w2, iw2)
    const refusal: ReturnError = { line: 8, item: 1, rejection: { kind: 'amountInvalid', field: 'amount' } }
    expect(mapReturnErrors(draft, [refusal])).toEqual([
      { field: 'pay2:expectedOn', message: 'This could not be rebuilt. Check this part and try again.' },
    ])
    expect(mapReturnErrors(draft, [{ line: 8, rejection: refusal.rejection }])[0]?.field).toBe(
      payField(0, 'expectedOn'),
    )
  })

  test('IN5 with two incomes the action lines map to the action blocks, as with one', () => {
    const draft: ContinueDraft = { ...withIncomes(w2, iw2), actions: [newActionBlock('a1')] }
    const rejection: ReturnError = { line: 9, rejection: { kind: 'labelEmpty' } }
    expect(mapReturnErrors(draft, [rejection])).toEqual([
      { field: 'act:a1:subject', message: 'This could not be rebuilt. Check this part and try again.' },
    ])
  })

  test('IN7 Social Security typed rebuilds the sheet line with its kind; Pay from a job rebuilds one without', () => {
    const draft = withIncomes(ip4)
    const sheet = line8(rebuilt(draft))
    expect(sheet).toEqual([
      "Day: Day 3, Thu Dec 3; Amount: $900; Usable day: I don't know; Method: Direct deposit; Confirmed: I don't know; Kind: Social Security or disability",
    ])
    const asJob: ContinueDraft = { ...draft, incomes: [{ ...draft.incomes[0]!, source: 'job' }] }
    const session = rebuilt(asJob)
    expect(incomesOf(session)[0] && 'source' in incomesOf(session)[0]!).toBe(false)
    expect(line8(session)[0]).not.toContain('Kind:')
    expect(checkLine(session)).toBe(checkLine(rebuilt(draft)))
  })

  test('a plan moved so a typed day falls outside keeps no stale day on any income', () => {
    const draft = withIncomes(w2, iw2)
    const moved = setContinuePlan(
      { ...draft, incomes: draft.incomes.map((i) => ({ ...i, expectedOn: day(8) })) },
      '2026-12-10',
      14,
    )
    expect(moved.incomes.map((i) => i.expectedOn)).toEqual([{ kind: 'none' }, { kind: 'none' }])
  })
})
