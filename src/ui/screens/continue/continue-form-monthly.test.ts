// Rows MR1 to MR6 of ticket 45: Continue my work from paper, with a monthly line.
import { describe, expect, test } from 'vite-plus/test'
import {
  fromReturnValues,
  toReturnValues,
  type CostInput,
  type ReturnValues,
  type Session,
} from '../../../packages/domain'
import { countedOn, known, phoneInput, rentInput, run, sessionOf } from '../../../packages/domain/monthly-test-support'
import { newCostDraft, type CostDraft } from '../enter/entry-form'
import { continueWords } from './continue-words'
import { continueErrors, eligibleOwed, newContinueDraft, returnValuesOf, type ContinueDraft } from './continue-form'

const money = (text: string) => ({ text, choice: 'typed' as const })
const day = (date: string) => ({ kind: 'day' as const, date })

const rentRow = (over: Partial<CostDraft> = {}): CostDraft => ({
  ...newCostDraft('newc1'),
  label: 'Rent',
  amount: money('600'),
  when: 'monthly',
  due: '2026-12-01',
  permitted: 'cash',
  kind: 'otherBill',
  ...over,
})
const draftOf = (costs: CostDraft[], over: Partial<ContinueDraft> = {}): ContinueDraft => ({
  ...newContinueDraft(),
  start: '2026-12-01',
  asOf: day('2026-12-01'),
  cash: money('1000'),
  card: { text: '', choice: 'noCard' },
  costs,
  ...over,
})
const valuesOf = (session: Session): ReturnValues => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  return values
}
const rent = (over: Partial<CostInput> = {}) => rentInput(over)

const counted = (): Session => countedOn(sessionOf(100000, [rent()]), '2026-12-08', 40000)
const twoRows = (): CostDraft[] => [
  rentRow({
    when: 'once',
    on: { kind: 'day', date: '2026-12-01' },
    due: '',
  }),
  rentRow({ key: 'newc2', id: null, due: '2027-01-01' }),
]

const phone = (over: Partial<CostDraft>): CostDraft => ({
  ...newCostDraft('newc1'),
  label: 'Phone',
  amount: money('40'),
  permitted: 'cash',
  kind: 'everyday',
  ...over,
})

describe('Continue my work, a monthly line', () => {
  test('MR1 Every month from 2026-12-01 gives the values of MP1', () => {
    expect(returnValuesOf(draftOf([rentRow()]))).toEqual(valuesOf(sessionOf(100000, [rent()])))
  })

  test('MR2 a last due date gives the values of MP2', () => {
    const session = sessionOf(100000, [
      rent({ schedule: { kind: 'monthly', dayOfMonth: 1, first: '2026-12-01', last: '2027-03-01' } }),
    ])
    expect(returnValuesOf(draftOf([rentRow({ dueLast: '2027-03-01' })]))).toEqual(valuesOf(session))
  })

  test('MR3 First due date empty is an error at the row`s due field', () => {
    const errors = continueErrors(draftOf([rentRow({ due: '' })]))
    expect(errors).toContainEqual({ field: 'c:newc1:due', message: 'Choose the first due date.' })
  })

  test('a First due date before Day 1 is an error at the due field', () => {
    expect(continueErrors(draftOf([rentRow({ due: '2026-11-30' })]))).toContainEqual({
      field: 'c:newc1:due',
      message: 'This date is before Day 1. Choose Day 1 or later.',
    })
  })

  test('MR4 the one-day line and the monthly line of MP4 give the values of MP4, and they rebuild', () => {
    const draft = draftOf(twoRows(), { asOf: day('2026-12-08'), cash: money('400') })
    const values = returnValuesOf(draft)
    expect(values).toEqual(valuesOf(counted()))
    expect(fromReturnValues(values).ok).toBe(true)
  })

  test('MR4b the same rows with the still owed day of MP5 give the values of MP5', () => {
    const owed = run(counted(), {
      type: 'answerPast',
      costId: 'c1',
      date: '2026-12-01',
      answer: { kind: 'stillOwed', on: null },
    })
    const draft = draftOf(twoRows(), {
      asOf: day('2026-12-08'),
      cash: money('400'),
      stillOwed: [{ key: 's1', costKey: 'newc1', due: day('2026-12-01'), on: day('2026-12-08') }],
    })
    expect(returnValuesOf(draft)).toEqual(valuesOf(owed))
  })

  test('MR5 the clamped first due date and the day it names give the values of MP6', () => {
    const session = run(
      sessionOf(
        100000,
        [phoneInput({ amount: known(4000), schedule: { kind: 'monthly', dayOfMonth: 31, first: '2027-01-31' } })],
        { lengthDays: 21, start: '2027-01-25' },
      ),
      {
        type: 'replaceSnapshot',
        asOf: '2027-02-05',
        snapshot: {
          time: null,
          cash: known(100000),
          card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
        },
      },
      { type: 'markPaid', costId: 'c1', on: '2027-01-31' },
    )
    const draft = draftOf([phone({ when: 'monthly', due: '2027-02-28', dueDay: '31' })], {
      start: '2027-01-25',
      lengthDays: 21,
      asOf: day('2027-02-05'),
    })
    expect(returnValuesOf(draft)).toEqual(valuesOf(session))
    expect(returnValuesOf(draft).costs[0]?.schedule).toEqual({ kind: 'monthly', first: '2027-02-28', dayOfMonth: 31 })
    expect(fromReturnValues(returnValuesOf(draft)).ok).toBe(true)
  })

  test('MR6 only the one-day row can be still owed', () => {
    const draft = draftOf(twoRows(), { asOf: day('2026-12-08'), cash: money('400') })
    expect(eligibleOwed(draft)).toEqual([{ key: 'newc1', line: 9, label: 'Rent' }])
  })

  test('M15 the costs intro adds the sentence about a monthly cost', () => {
    expect(continueWords.costsIntro).toBe(
      'Add one cost for each line from line 9, in the order on my sheet. A daily cost starts on its first unpaid day. A monthly cost starts on its first unpaid due date.',
    )
  })
})
