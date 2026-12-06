// src/ui/screens/money/food-help.test.ts
// Ticket 51: the date of S9 is the date of the picture's own "Money runs short" line, written by one function.
import { describe, expect, test } from 'vite-plus/test'
import { calfreshLimits, shortHeading } from '../../../packages/content/index'
import { danaExampleSession, foodHelpHint, runsShortDate, type Session } from '../../../packages/domain'
import { moneyPicture } from './money-picture'

const gate = { kind: 'current', limits: calfreshLimits() } as const

/** $40 cash, no card, and one $100 cost on `date`, with Day 1 on 2026-12-01 and a 14 day plan. */
function sessionWithCostOn(date: string): Session {
  return {
    ...danaExampleSession,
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
  return moneyPicture(session)?.howLong.runsShort ?? null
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
    const hint = foodHelpHint(danaExampleSession, gate)
    expect(hint?.shortOn).toBe('2026-12-11')
    expect(runsShortLine(danaExampleSession)).toBe('(Money runs short Fri Dec 11)')
  })
})
