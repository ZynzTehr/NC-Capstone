// Unit suite transfer: rows T1 to T3. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, emptySession } from '../../../packages/domain'
import type { MoneyDraft } from '../../parts/field-values'
import { newCostDraft, toEntryDraft, type CostDraft, type EntryDraft, type WithdrawalDraft } from './entry-form'
import { transferOf } from './transfer'

const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const f1 = toEntryDraft(emptySession, '2026-12-01')
const withdrawal: WithdrawalDraft = {
  id: null,
  key: 'new1',
  on: { kind: 'day', date: '2026-12-01' },
  cashReceived: typed('100'),
  fee: typed('2'),
  reflected: false,
}
const f5: EntryDraft = {
  ...f1,
  cash: typed('40'),
  card: typed('140'),
  cardAccess: 'available',
  withdrawals: [withdrawal],
}
const cost = (over: Partial<CostDraft>): CostDraft => ({
  ...newCostDraft('newc1'),
  label: 'Food',
  amount: typed('10'),
  on: { kind: 'day', date: '2026-12-01' },
  permitted: 'cash',
  ...over,
})
const moved = {
  kind: 'moved',
  cash: { figure: '$140', lines: [] },
  card: { figure: '$38', lines: [] },
  fee: '$2',
}

describe('transferOf', () => {
  test('T1 a Day 1 cash cost and a card cost do not change the line', () => {
    const costs = [cost({}), cost({ key: 'newc2', permitted: 'card' }), cost({ key: 'newc3', permitted: 'either' })]
    expect(transferOf({ ...f5, costs }, 'new1')).toEqual(moved)
  })
  test('T2 a draft built from a saved example still gets a line for a new withdrawal', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const added = { ...draft, withdrawals: [...draft.withdrawals, { ...withdrawal, key: 'new9' }] }
    expect(transferOf(added, 'new9')?.kind).toBe('moved')
  })
  test('T3 a blank new cost row does not hide the line', () => {
    expect(transferOf({ ...f5, costs: [newCostDraft('newc1')] }, 'new1')).toEqual(moved)
  })
})
