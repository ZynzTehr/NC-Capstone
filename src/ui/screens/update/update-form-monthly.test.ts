// Rows MU4 and MU6 of ticket 45: Update from today with a monthly cost.
import { describe, expect, test } from 'vite-plus/test'
import { forecast, toForecastInput, type Session } from '../../../packages/domain'
import { countedOn, rentInput, sessionOf } from '../../../packages/domain/monthly-test-support'
import { newUpdateDraft, setPastChoice, submitUpdate, updateRows, type UpdateDraft } from './update-form'

const money = (text: string) => ({ text, choice: 'typed' as const })
const R = sessionOf(100000, [rentInput()])
const R8 = countedOn(R, '2026-12-08', 40000)

function good(draft: UpdateDraft, session: Session) {
  const result = submitUpdate(draft, session)
  if (!result.ok) throw new Error(`rejected: ${JSON.stringify(result.errors)}`)
  return result
}

describe('the update screen and a monthly cost', () => {
  test('MU4 the row of the past occurrence offers no drop', () => {
    const draft = newUpdateDraft(R8, '2026-12-08')
    const { past } = updateRows(draft, R8)
    expect(past).toHaveLength(1)
    expect(past[0]).toMatchObject({ costId: 'c1', date: '2026-12-01', dropAllowed: false })
    expect(past[0]?.legend).toContain('Rent')
    expect(past[0]?.legend).toContain('$600')
  })

  test('MU4 Paid answers it, and the figure is complete again on Days 8 to 14', () => {
    const base = newUpdateDraft(R8, '2026-12-08')
    const key = updateRows(base, R8).past[0]?.key
    if (key === undefined) throw new Error('no row')
    const draft = {
      ...setPastChoice(base, key, 'paid'),
      cash: money('400'),
      card: { text: '', choice: 'noCard' as const },
      replace: true,
    }
    const { session } = good(draft, R8)
    expect(session.costs[0]?.paid).toEqual(['2026-12-01'])
    const input = toForecastInput(session)
    if (input === null) throw new Error('no input')
    for (const day of forecast(input).days) expect(day.combined).toEqual({ kind: 'complete', cents: 40000 })
  })

  test('MU6 on the day Rent is due, ticking it marks it paid and the day debit goes', () => {
    const base = newUpdateDraft(R, '2026-12-01')
    const rows = updateRows(base, R)
    expect(rows.today.map((row) => [row.costId, row.date, row.paid])).toEqual([['c1', '2026-12-01', false]])
    const draft = {
      ...base,
      cash: money('1000'),
      card: { text: '', choice: 'noCard' as const },
      replace: true,
      paid: rows.today.map((row) => row.key),
    }
    const { session, commands } = good(draft, R)
    expect(commands.map((c) => c.type)).toContain('markPaid')
    expect(session.costs[0]?.paid).toEqual(['2026-12-01'])
  })
})
