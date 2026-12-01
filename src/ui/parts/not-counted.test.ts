// Unit suite not-counted: rows N1 to N2.
import { describe, expect, test } from 'vite-plus/test'
import { danaPreWithdrawalSession } from '../../packages/domain'
import { toEntryDraft } from '../screens/enter/entry-form'
import { stillSaved } from './not-counted'

const saved = toEntryDraft(danaPreWithdrawalSession, '2026-12-01')
const key = saved.withdrawals[0]?.key ?? ''

describe('stillSaved', () => {
  test('N1 an untouched draft still matches the saved withdrawal', () => {
    expect(stillSaved(toEntryDraft(danaPreWithdrawalSession, '2026-12-01'), saved, key)).toBe(true)
  })
  test('N2 a changed card access, card amount or withdrawal no longer matches', () => {
    expect(stillSaved({ ...saved, cardAccess: 'unavailable' }, saved, key)).toBe(false)
    expect(stillSaved({ ...saved, card: { text: '1', choice: 'typed' } }, saved, key)).toBe(false)
    const w = saved.withdrawals.map((x) => ({ ...x, fee: { text: '9', choice: 'typed' } }))
    expect(stillSaved({ ...saved, withdrawals: w }, saved, key)).toBe(false)
    expect(stillSaved({ ...saved, withdrawals: [] }, saved, key)).toBe(false)
  })
})
