// Rows IE1 to IE13 of ticket 54: several expected incomes on Enter. The form draws the list; this suite holds the draft and
// the commands it builds. The words of the fields are pinned by income-words.test.ts. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  incomesOf,
  type Command,
  type IncomeExpectation,
  type Session,
} from '../../../packages/domain'
import type { MoneyDraft } from '../../parts/field-values'
import {
  errorsAfterPayRemoval,
  newIncomeDraft,
  payBase,
  payField,
  payFieldOf,
  setDraftPlan,
  submitEntry,
  toEntryDraft,
  type EntryDraft,
  type IncomeDraft,
} from './entry-form'

const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const day = (n: number) => ({ kind: 'day' as const, date: `2026-12-${String(n).padStart(2, '0')}` })
const NOW = '2026-12-01'

const job: IncomeExpectation = {
  amount: { kind: 'known', cents: 12000 },
  expectedOn: { kind: 'known', date: '2026-12-08' },
  usableOn: { kind: 'known', date: '2026-12-09' },
  method: 'cash',
  confirmed: 'yes',
}
const unemployment: IncomeExpectation = {
  amount: { kind: 'known', cents: 8000 },
  expectedOn: { kind: 'known', date: '2026-12-04' },
  usableOn: { kind: 'unknown' },
  method: 'payCard',
  confirmed: 'unknown',
  source: 'unemployment',
  repeats: 'weekly',
}
const benefit: IncomeExpectation = {
  amount: { kind: 'known', cents: 90000 },
  expectedOn: { kind: 'known', date: '2026-12-03' },
  usableOn: { kind: 'unknown' },
  method: 'directDeposit',
  confirmed: 'no',
  source: 'socialSecurity',
  repeats: 'monthly',
}

function stored(...incomes: IncomeExpectation[]): Session {
  const done = apply(danaExampleSession, { type: 'setIncomes', incomes })
  if (!done.ok) throw new Error('rejected: ' + JSON.stringify(done.rejection))
  return done.session
}
const fresh = (over: Partial<IncomeDraft> = {}): IncomeDraft => ({ ...newIncomeDraft(), ...over })
const filled = (over: Partial<IncomeDraft> = {}): IncomeDraft =>
  fresh({ source: 'job', repeats: 'once', expectedOn: day(8), amount: typed('120'), ...over })
function accepted(draft: EntryDraft, session: Session) {
  const result = submitEntry(draft, session)
  if (!result.ok) throw new Error('rejected: ' + JSON.stringify(result.errors))
  return result
}
function failed(draft: EntryDraft, session: Session) {
  const result = submitEntry(draft, session)
  if (result.ok) throw new Error('accepted')
  return result.errors
}
const types = (commands: Command[]): string[] => commands.map((c) => c.type)

describe('the draft of the incomes', () => {
  test('IE1 a stored one-time job income shows both choices chosen and sends nothing', () => {
    const session = stored(job)
    const draft = toEntryDraft(session, NOW)
    expect(draft.incomes).toHaveLength(1)
    expect(draft.incomes[0]).toMatchObject({ source: 'job', repeats: 'once' })
    expect(accepted(draft, session).commands).toEqual([])
    expect(payField(0, 'expectedOn')).toBe('pay:expectedOn')
    expect(payField(0, 'method')).toBe('pay:method')
    expect(payField(0, 'confirmed')).toBe('pay:confirmed')
    expect(payField(0, 'source')).toBe('pay:source')
    expect(payField(0, 'repeats')).toBe('pay:repeats')
  })

  test('IE2 the second income has ids that start pay2:', () => {
    expect(payBase(0)).toBe('pay')
    expect(payBase(1)).toBe('pay2')
    expect(payField(1, 'source')).toBe('pay2:source')
    expect(payFieldOf('pay2:amount')).toEqual({ index: 1, name: 'amount' })
    expect(payFieldOf('pay:amount')).toEqual({ index: 0, name: 'amount' })
    expect(payFieldOf('c:newc1:amount')).toBeNull()
    expect(payFieldOf('pay-add')).toBeNull()
  })

  test('IE3 a second income Unemployment, Every week, $80, Day 4 is one setIncomes', () => {
    const session = stored(job)
    const draft: EntryDraft = {
      ...toEntryDraft(session, NOW),
      incomes: [
        ...toEntryDraft(session, NOW).incomes,
        fresh({ source: 'unemployment', repeats: 'weekly', expectedOn: day(4), amount: typed('80') }),
      ],
    }
    const { commands, session: next } = accepted(draft, session)
    expect(types(commands)).toEqual(['setIncomes'])
    const command = commands[0]
    if (command?.type !== 'setIncomes') throw new Error('not setIncomes')
    expect(command.incomes[0]).toEqual(job)
    expect(command.incomes[1]).toEqual({
      amount: { kind: 'known', cents: 8000 },
      expectedOn: { kind: 'known', date: '2026-12-04' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'unknown',
      source: 'unemployment',
      repeats: 'weekly',
    })
    expect(incomesOf(next)).toHaveLength(2)
  })

  test('IE4 the confirmation is stored as chosen for any kind', () => {
    const session = stored(job)
    for (const confirmed of ['yes', 'no', 'unknown'] as const) {
      const base = toEntryDraft(session, NOW)
      const draft: EntryDraft = {
        ...base,
        incomes: [...base.incomes, filled({ source: 'unemployment', repeats: 'weekly', confirmed })],
      }
      expect(incomesOf(accepted(draft, session).session)[1]?.confirmed).toBe(confirmed)
    }
  })

  test('IE5 an amount of abc is reported at the second income only', () => {
    const base = toEntryDraft(stored(job), NOW)
    const draft: EntryDraft = { ...base, incomes: [...base.incomes, filled({ amount: typed('abc') })] }
    expect(failed(draft, stored(job))).toEqual([
      { field: 'pay2:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })

  test('IE6 an error moves down with its income when the first is removed', () => {
    const errors = new Map([
      ['pay2:amount', 'Enter an amount in dollars, such as 12 or 12.50.'],
      ['pay3:repeats', 'Choose how often.'],
      ['cash', 'x'],
    ])
    expect(errorsAfterPayRemoval(errors, 0)).toEqual(
      new Map([
        ['pay:amount', 'Enter an amount in dollars, such as 12 or 12.50.'],
        ['pay2:repeats', 'Choose how often.'],
        ['cash', 'x'],
      ]),
    )
    expect(errorsAfterPayRemoval(errors, 1)).toEqual(
      new Map([
        ['pay2:repeats', 'Choose how often.'],
        ['cash', 'x'],
      ]),
    )
    expect(errorsAfterPayRemoval(errors, 2)).toEqual(
      new Map([
        ['pay2:amount', 'Enter an amount in dollars, such as 12 or 12.50.'],
        ['cash', 'x'],
      ]),
    )
  })

  test('IE7 only How often changed on a stored income sends setIncome with repeats; only the kind likewise', () => {
    const session = stored(job)
    const base = toEntryDraft(session, NOW)
    const weekly = accepted({ ...base, incomes: [{ ...base.incomes[0]!, repeats: 'weekly' }] }, session)
    expect(types(weekly.commands)).toEqual(['setIncome'])
    expect(incomesOf(weekly.session)[0]).toEqual({ ...job, repeats: 'weekly' })
    const kind = accepted({ ...base, incomes: [{ ...base.incomes[0]!, source: 'other' }] }, session)
    expect(types(kind.commands)).toEqual(['setIncome'])
    expect(incomesOf(kind.session)[0]).toEqual({ ...job, source: 'other' })
  })

  test('IE8 the cap is six: the domain refuses a seventh and the form cannot build one past it', () => {
    const six = Array.from({ length: 6 }, () => job)
    const session = stored(...six)
    expect(incomesOf(session)).toHaveLength(6)
    expect(accepted(toEntryDraft(session, NOW), session).commands).toEqual([])
    const base = toEntryDraft(session, NOW)
    const seven: EntryDraft = { ...base, incomes: [...base.incomes, filled()] }
    expect(failed(seven, session)).toHaveLength(1)
  })

  test('IE9 Day 1 moved so a chosen pay day is outside the plan returns that item to Choose a day', () => {
    const base = toEntryDraft(stored(job, unemployment), NOW)
    const moved = setDraftPlan(base, '2026-12-10', 14)
    expect(moved.incomes[0]?.expectedOn).toEqual({ kind: 'none' })
    expect(moved.incomes[1]?.expectedOn).toEqual({ kind: 'none' })
    expect(moved.incomes[0]?.usableOn).toEqual({ kind: 'none' })
    expect(setDraftPlan(base, NOW, 14).incomes[1]?.expectedOn).toEqual(day(4))
  })

  test('IE10 three stored incomes with item 2 edited send one setIncomes of all three in order', () => {
    const session = stored(job, unemployment, benefit)
    const base = toEntryDraft(session, NOW)
    const draft: EntryDraft = {
      ...base,
      incomes: base.incomes.map((income, index) => (index === 1 ? { ...income, amount: typed('85') } : income)),
    }
    const { commands } = accepted(draft, session)
    expect(types(commands)).toEqual(['setIncomes'])
    const command = commands[0]
    if (command?.type !== 'setIncomes') throw new Error('not setIncomes')
    expect(command.incomes).toEqual([job, { ...unemployment, amount: { kind: 'known', cents: 8500 } }, benefit])
  })

  test('IE11 a list refused at the second income reports that income, and stores none of the list', () => {
    const session = stored(job, unemployment, benefit)
    const base = toEntryDraft(session, NOW)
    const draft: EntryDraft = {
      ...base,
      incomes: base.incomes.map((income, index) =>
        index === 1 ? { ...income, expectedOn: { kind: 'other' as const, date: '2026-02-30' } } : income,
      ),
    }
    expect(failed(draft, session)).toEqual([{ field: 'pay2:expectedOn', message: 'Enter a real date.' }])
    expect(incomesOf(session)).toEqual([job, unemployment, benefit])
  })

  test('IE12 a new income with How often and the kind not chosen reports both and sends no command', () => {
    const draft: EntryDraft = {
      ...toEntryDraft(danaExampleSession, NOW),
      incomes: [fresh({ expectedOn: day(8), amount: typed('120') })],
    }
    expect(failed(draft, danaExampleSession)).toEqual([
      { field: 'pay:source', message: 'Choose what kind of income.' },
      { field: 'pay:repeats', message: 'Choose how often.' },
    ])
  })

  test('IE12b an unchosen second income is reported at pay2', () => {
    const base = toEntryDraft(stored(job), NOW)
    const draft: EntryDraft = { ...base, incomes: [...base.incomes, fresh({ repeats: 'weekly' })] }
    expect(failed(draft, stored(job))).toEqual([{ field: 'pay2:source', message: 'Choose what kind of income.' }])
  })

  test('IE17 the errors follow page order: an income error comes before a withdrawal error below it', () => {
    const base = toEntryDraft(danaExampleSession, NOW)
    const draft: EntryDraft = {
      ...base,
      incomes: [fresh({ expectedOn: day(8), amount: typed('120') })],
      withdrawals: [
        {
          id: null,
          key: 'new1',
          on: { kind: 'none' },
          cashReceived: typed('100'),
          fee: typed('2'),
          reflected: false,
        },
      ],
    }
    expect(failed(draft, danaExampleSession).map((e) => e.field)).toEqual(['pay:source', 'pay:repeats', 'w:new1:on'])
  })

  test('IE14 three stored, items 2 and 3 removed, item 1 unchanged: one setIncome and no moreIncome', () => {
    const session = stored(job, unemployment, benefit)
    const base = toEntryDraft(session, NOW)
    const { commands, session: next } = accepted({ ...base, incomes: [base.incomes[0]!] }, session)
    expect(types(commands)).toEqual(['setIncome'])
    expect(incomesOf(next)).toEqual([job])
    expect('moreIncome' in next).toBe(false)
  })

  test('IE15 all incomes removed sends clearIncome; a kept list in a new order sends one command', () => {
    const session = stored(job, unemployment)
    const base = toEntryDraft(session, NOW)
    expect(types(accepted({ ...base, incomes: [] }, session).commands)).toEqual(['clearIncome'])
    const swapped = accepted({ ...base, incomes: [base.incomes[1]!, base.incomes[0]!] }, session)
    expect(types(swapped.commands)).toEqual(['setIncomes'])
    expect(incomesOf(swapped.session)).toEqual([unemployment, job])
  })

  test('IE16 an income the form builds never carries a key it does not need', () => {
    const base = toEntryDraft(danaExampleSession, NOW)
    const draft: EntryDraft = { ...base, incomes: [filled({ method: 'cash', confirmed: 'no' })] }
    const { commands } = accepted(draft, { ...danaExampleSession, income: null })
    const command = commands.find((entry) => entry.type === 'setIncome')
    if (command?.type !== 'setIncome') throw new Error('no setIncome')
    expect('source' in command.income).toBe(false)
    expect('repeats' in command.income).toBe(false)
  })
})
