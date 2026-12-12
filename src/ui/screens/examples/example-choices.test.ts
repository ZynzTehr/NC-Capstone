// Unit suite example-choices: rows X1 to X2 and X3 to X8 of ticket 63 (EX1). The figures typed on the examples screen match the
// fixture data, and the eight people are on offer in the owner's order with the ticket's words.
import { describe, expect, test } from 'vite-plus/test'
import {
  type Amount,
  type ExampleId,
  type Session,
  danaExampleSession,
  daysBetween,
  exampleSessions,
  formatAmount,
  johnExampleSession,
  reneeExampleSession,
} from '../../../packages/domain'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { CHOICES } from './example-choices'

const dollars = (amount: Amount): string => {
  if (amount.kind !== 'known') throw new Error('fixture amount is not known')
  return formatAmount(amount)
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
  test('X1 Dana and John cash and card match their fixtures', () => {
    for (const [id, session] of [
      ['dana', danaExampleSession],
      ['john', johnExampleSession],
    ] as const) {
      const { snapshot, plan } = session
      if (!snapshot || !plan) throw new Error('no snapshot')
      const line = lineOf(id)
      expect(line).toContain(`${dollars(snapshot.cash)} cash`)
      expect(line).toContain(`${dollars(snapshot.card.amount)} on a release card`)
      expect(line).toContain(`last ${plan.lengthDays} days`)
    }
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

const cashOf = (example: ExampleId): string => {
  const session = exampleSessions[example]
  if (!session.snapshot) throw new Error('no snapshot')
  return dollars(session.snapshot.cash)
}

describe('the nine people on the examples screen', () => {
  test('X3 the buttons are Dana, John, Renee, Alma, Tomas, Wendell, Noor, Lena and Gus, in that order', () => {
    expect(CHOICES.map((choice) => choice.example)).toEqual([
      'dana',
      'john',
      'renee',
      'alma',
      'tomas',
      'wendell',
      'noor',
      'lena',
      'gus',
    ])
    expect(CHOICES.map((choice) => choice.label)).toEqual([
      "Load Dana's example",
      "Load John's example",
      "Load Renee's example",
      "Load Alma's example",
      "Load Tomas's example",
      "Load Wendell's example",
      "Load Noor's example",
      "Load Lena's example",
      "Load Gus's example",
    ])
  })

  test("X4 the six new lines are ticket 63's strings X1 to X6, word for word", () => {
    expect(CHOICES.slice(3).map((choice) => choice.line)).toEqual([
      'Alma has $80 cash and no card. Food and a phone bill have to last 14 days, and a job pay is expected on Day 10.',
      'Tomas has $180 cash and no card. Food and five one-off costs, three of them on Day 5, have to last 14 days.',
      'Wendell has no cash, $200 in checking that he counts and $300 in savings that he does not. Food and a bus cost have to last 14 days, and his pay is expected every week by direct deposit.',
      'Noor has $650 cash and no card. Food, a monthly phone bill and monthly rent have to last 45 days.',
      'Lena has $30 cash and $140 on a release card. She takes $90 out on Day 2 for a $2 fee, and food and a phone bill have to last 14 days. Her cash runs short first.',
      'Gus has $60 cash and $40 on a release card he is not sure he can use. Food, a phone bill whose amount he does not know, a cost with no date and a rent due on Day 28 are on his list.',
    ])
    for (const choice of CHOICES)
      expect(findBannedPhrases(`${choice.label} ${choice.line}`), choice.example).toEqual([])
  })

  test('X5 the new lines agree with their fixtures: cash, plan length, and the day of the one-offs', () => {
    expect(lineOf('alma')).toContain(`${cashOf('alma')} cash and no card`)
    expect(lineOf('tomas')).toContain(`${cashOf('tomas')} cash and no card`)
    expect(lineOf('noor')).toContain(`${cashOf('noor')} cash and no card`)
    expect(lineOf('noor')).toContain(`last ${exampleSessions.noor.plan?.lengthDays} days`)
    expect(lineOf('lena')).toContain(`${cashOf('lena')} cash and $140 on a release card`)
    expect(lineOf('gus')).toContain(`${cashOf('gus')} cash and $40 on a release card`)
    const tomasDay5 = exampleSessions.tomas.costs.filter(
      (cost) =>
        cost.schedule.kind === 'once' && cost.schedule.on.kind === 'known' && cost.schedule.on.date === '2026-12-05',
    )
    expect(tomasDay5).toHaveLength(3)
    expect(exampleSessions.tomas.costs.filter((cost) => cost.schedule.kind === 'once')).toHaveLength(5)
  })
})
