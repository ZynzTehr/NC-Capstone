// Unit suite pay-day-picture: rows PD9 and PD10 of ticket 53 on the model of the money picture. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { apply, emptySession, type Command, type CostInput, type Session } from '../../../packages/domain'
import { moneyPicture, type MoneyPicture } from './money-picture'

function run(...commands: Command[]): Session {
  let current = emptySession
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${command.type}: ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const known = (cents: number) => ({ kind: 'known', cents }) as const
const on = (date: string) => ({ kind: 'known', date }) as const
const daily = (label: string, cents: number): Command => ({
  type: 'addCost',
  cost: {
    label,
    amount: known(cents),
    schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'everyday',
    issuer: 'notApplicable',
  } satisfies CostInput,
})
const monthlyBill = (label: string, cents: number): Command => ({
  type: 'addCost',
  cost: {
    label,
    amount: known(cents),
    schedule: { kind: 'monthly', dayOfMonth: 2, first: '2027-01-02' },
    permitted: 'otherOrBank',
    assigned: 'unassigned',
    kind: 'otherBill',
    issuer: 'notApplicable',
  } satisfies CostInput,
})
const income = (method: 'cash' | 'directDeposit'): Command => ({
  type: 'setIncome',
  income: {
    amount: known(60000),
    expectedOn: on('2027-01-26'),
    usableOn: on('2027-01-27'),
    method,
    confirmed: 'unknown',
  },
})
const need = (session: Session): MoneyPicture => {
  const picture = moneyPicture(session)
  if (picture === null) throw new Error('no picture')
  return picture
}
const cells = (picture: MoneyPicture) => picture.calendar?.weeks.flat() ?? []

// The owner's entries of 2026-12-05: "I'm not sure", a release card of $200 that is not available, cash $4,000, checking
// $1,000 and savings $300 both counted, Food $40 and Bus $20 every day, Rent $600 and Phone $50 every month from Jan 2.
const OWNER = run(
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true },
  {
    type: 'setSnapshot',
    snapshot: {
      time: null,
      cash: known(400000),
      card: { amount: known(20000), access: 'unavailable' },
      bank: { checking: { amount: known(100000), counted: true }, savings: { amount: known(30000), counted: true } },
    },
  },
  daily('Food', 4000),
  daily('Bus or transport', 2000),
  monthlyBill('Rent or housing', 60000),
  monthlyBill('Phone', 5000),
  income('directDeposit'),
)

describe('the money picture and the pay day', () => {
  test('PD9 the owner entries: usable $5,300, the deposit counted from Jan 27 moves the first short day to Mon Feb 15, no circle', () => {
    // Ticket 64: the checking account is counted, so the $600 direct deposit is in the figures from the day it can be used;
    // the money was not short before it, so there is no circle.
    const picture = need(OWNER)
    expect(picture.usableTotal).toEqual({ figure: '$5,300', lines: [] })
    expect(picture.cardAccess).toBe('Card access: Not available')
    expect(
      cells(picture)
        .filter((cell) => cell.firstShort)
        .map((cell) => cell.date),
    ).toEqual(['2027-02-15'])
    expect(picture.months.map((month) => [month.key, month.summary === null])).toEqual([
      ['2026-12', true],
      ['2027-01', true],
      ['2027-02', true],
    ])
    const marked = cells(picture).filter((cell) => cell.payExpected)
    expect(marked.map((cell) => cell.date)).toEqual(['2027-01-27'])
    expect(marked.every((cell) => cell.payCounted)).toBe(true)
    expect(cells(picture).some((cell) => cell.backOnTrack)).toBe(false)
  })

  test('PD10 the pay month is a grid and a month with no mark of the three kinds stays a summary', () => {
    // Cash only, never short: the pay on Jan 26 is in January, which is a grid; the months with no mark are summaries.
    const calm = run(
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true },
      {
        type: 'setSnapshot',
        snapshot: { time: null, cash: known(400000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
      },
      daily('Food', 1000),
      income('cash'),
    )
    const picture = need(calm)
    expect(picture.months.map((month) => [month.key, month.summary === null])).toEqual([
      ['2026-12', true],
      ['2027-01', true],
      ['2027-02', false],
      ['2027-03', false],
      ['2027-04', false],
      ['2027-05', false],
    ])
  })
})
