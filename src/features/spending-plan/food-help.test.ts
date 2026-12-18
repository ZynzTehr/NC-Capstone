// src/features/spending-plan/food-help.test.ts
// Ticket 51: the date of S9 is the date of the picture's own "Money runs short" line, written by one function.
import { describe, expect, test } from 'vite-plus/test'
import { calfreshLimits, shortHeading } from '../../content/index'
import {
  describeHowLong,
  foodHelpHint,
  howLong,
  livePay,
  runsShortDate,
  toForecastInput,
  type Session,
} from '../../domain'
import { prdDanaSession } from '../../domain/fixtures'

const gate = { kind: 'current', limits: calfreshLimits() } as const

/** $40 cash, no card, and one $100 cost on `date`, with Day 1 on 2026-12-01 and a 14 day plan. */
function sessionWithCostOn(date: string): Session {
  return {
    ...prdDanaSession,
    fictional: null,
    snapshot: {
      asOf: '2026-12-01',
      time: null,
      cash: { kind: 'known', cents: 4000 },
      card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
    },
    costs: [
      {
        id: 'c1',
        label: 'Rent share',
        amount: { kind: 'known', cents: 10_000 },
        schedule: { kind: 'once', on: { kind: 'known', date } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
        paid: [],
      },
    ],
    income: null,
  }
}

function runsShortLine(session: Session): string | null {
  const input = toForecastInput(session)
  if (input === null) return null
  const labelOf = (id: string): string => session.costs.find((cost) => cost.id === id)?.label ?? id
  return describeHowLong(howLong(input), input.window, labelOf, input.costs.length, livePay(input)).runsShort
}

describe('the date of the food help short day heading', () => {
  test.each([
    ['inside the plan', '2026-12-05', 'Sat Dec 5'],
    ['after the plan end', '2026-12-20', 'Sun Dec 20'],
    ['in the next year', '2027-01-05', 'Tue Jan 5'],
  ])('a short day %s is written as the how long line writes it', (_name, date, written) => {
    const session = sessionWithCostOn(date)
    const hint = foodHelpHint(session, gate)
    if (hint === null || hint.shortOn === null) throw new Error('no short day')
    expect(hint.shortOn).toBe(date)
    expect(runsShortDate(hint.shortOn)).toBe(written)
    expect(runsShortLine(session)).toBe(`(${shortHeading(runsShortDate(hint.shortOn))})`)
    expect(shortHeading(runsShortDate(hint.shortOn))).toBe(`Money runs short ${written}`)
  })

  test('Dana: both read Fri Dec 11', () => {
    const hint = foodHelpHint(prdDanaSession, gate)
    expect(hint?.shortOn).toBe('2026-12-11')
    expect(runsShortLine(prdDanaSession)).toBe('(Money runs short Fri Dec 11)')
  })
})
