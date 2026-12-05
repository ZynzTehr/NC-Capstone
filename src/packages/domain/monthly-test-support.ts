// The sessions of the monthly rows of ticket 45. Test support only: nothing in the app imports it.
import { apply } from './apply'
import { emptySession } from './session'
import type { Amount, Command, CostInput, Schedule, Session } from './types'

export const known = (cents: number): Amount => ({ kind: 'known', cents })
export const monthly = (dayOfMonth: number, first: string, last?: string): Schedule =>
  last === undefined ? { kind: 'monthly', dayOfMonth, first } : { kind: 'monthly', dayOfMonth, first, last }

/** "Rent" of the ticket: $600 on the 1st, from Day 1, paid in cash, kind Another bill. */
export const rentInput = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Rent',
  amount: known(60000),
  schedule: monthly(1, '2026-12-01'),
  permitted: 'cash',
  assigned: 'cash',
  kind: 'otherBill',
  issuer: 'notApplicable',
  ...over,
})

/** The Phone cost of session C: $100 on the 31st, from 2026-12-31. */
export const phoneInput = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Phone',
  amount: known(10000),
  schedule: monthly(31, '2026-12-31'),
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  ...over,
})

export const foodInput = (): CostInput => ({
  label: 'Food',
  amount: known(600),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
})

export function run(session: Session, ...commands: Command[]): Session {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

/** A session on a plan from 2026-12-01, no card, the given cash, and the costs added in order (c1, c2, ...). */
export function sessionOf(
  cashCents: number,
  costs: CostInput[],
  options: { lengthDays?: 14 | 21; unsure?: boolean; start?: string } = {},
): Session {
  const start = options.start ?? '2026-12-01'
  const setup = run(
    emptySession,
    options.unsure === true
      ? { type: 'setPlan', start, lengthDays: options.lengthDays ?? 14, unsure: true }
      : { type: 'setPlan', start, lengthDays: options.lengthDays ?? 14 },
    {
      type: 'setSnapshot',
      snapshot: { time: null, cash: known(cashCents), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
    },
  )
  return run(setup, ...costs.map((cost): Command => ({ type: 'addCost', cost })))
}

/** The same session with the count moved to `asOf` and the cash recounted. */
export function countedOn(session: Session, asOf: string, cashCents: number): Session {
  return run(session, {
    type: 'replaceSnapshot',
    asOf,
    snapshot: { time: null, cash: known(cashCents), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
  })
}
