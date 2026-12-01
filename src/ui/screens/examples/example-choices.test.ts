// Unit suite example-choices: rows X1 to X2. The figures typed on the examples screen match the fixture data.
import { describe, expect, test } from 'vite-plus/test'
import {
  type Amount,
  type ExampleId,
  type Session,
  danaExampleSession,
  daysBetween,
  reneeExampleSession,
} from '../../../packages/domain'
import { CHOICES } from './example-choices'

const dollars = (amount: Amount): string => {
  if (amount.kind !== 'known') throw new Error('fixture amount is not known')
  return `$${amount.cents / 100}`
}
const lineOf = (example: ExampleId): string => {
  const choice = CHOICES.find((c) => c.example === example)
  if (!choice) throw new Error('no choice')
  return choice.line
}
const minimumOf = (session: Session) => {
  const cost = session.costs.find((c) => c.kind === 'currentCardMinimum')
  if (!cost || cost.schedule.kind !== 'once' || cost.schedule.on.kind !== 'known') throw new Error('no minimum')
  return { amount: cost.amount, date: cost.schedule.on.date }
}

describe('examples screen figures', () => {
  test('X1 Dana cash and card match the fixture', () => {
    const { snapshot, plan } = danaExampleSession
    if (!snapshot || !plan) throw new Error('no snapshot')
    const line = lineOf('dana')
    expect(line).toContain(`${dollars(snapshot.cash)} cash`)
    expect(line).toContain(`${dollars(snapshot.card.amount)} on a release card`)
    expect(line).toContain(`last ${plan.lengthDays} days`)
  })

  test('X2 Renee cash, card minimum and its day match the fixture', () => {
    const { snapshot, plan } = reneeExampleSession
    if (!snapshot || !plan) throw new Error('no snapshot')
    const minimum = minimumOf(reneeExampleSession)
    const day = daysBetween(plan.start, minimum.date) + 1
    const line = lineOf('renee')
    expect(snapshot.card.amount.kind).toBe('notApplicable')
    expect(line).toContain(`${dollars(snapshot.cash)} cash and no card`)
    expect(line).toContain(`${dollars(minimum.amount)} credit card minimum on Day ${day}`)
    expect(line).toContain(`last ${plan.lengthDays} days`)
  })
})
