// Rows MH1 to MH8 and MW2 to MW4 of ticket 45: how a monthly cost is worded under "How long it lasts" and on the sheet.
import { describe, expect, it } from 'vite-plus/test'
import { howLong } from './how-long'
import { foodInput, monthly, rentInput, sessionOf } from './monthly-test-support'
import { toForecastInput } from './to-forecast-input'
import type { ForecastInput, Session } from './types'
import {
  describeCost,
  describeHowLong,
  howLongCarriedHeading,
  howLongCarriedHeadingFor,
  howLongCarryClause,
  howLongCarryClauseFor,
  howLongCounting,
  howLongCountingFor,
} from './words'

const inputOf = (session: Session): ForecastInput => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return input
}
const wordsOf = (session: Session) => {
  const input = inputOf(session)
  return describeHowLong(
    howLong(input),
    input.window,
    (id) => input.costs.find((c) => c.id === id)?.label ?? id,
    input.costs.length,
  )
}
const plan = { start: '2026-12-01', lengthDays: 14 } as const
const M12 =
  'A monthly cost keeps coming due on the same day of each month, on the last day of a shorter month, until its last due date if it has one.'
const rentCarried = { label: 'Rent', value: '$600, each month through Sat May 1, 2027' }
const R = sessionOf(100000, [rentInput()])

describe('describeHowLong with a monthly cost', () => {
  it('MH1 R: covers 31 days, runs short Fri Jan 1, the monthly clause and the carried line', () => {
    const words = wordsOf(R)
    expect(words.covers).toBe('Covers your listed costs for 31 days.')
    expect(words.runsShort).toBe('(Money runs short Fri Jan 1)')
    expect(words.carryClause).toBe('Monthly costs carry on past the plan end.')
    expect(words.carried).toEqual([rentCarried])
    expect(words.counting).toContain(
      `A cost with a date counts on that date. ${M12} Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted.`,
    )
  })

  it('MH2 S: covers the 180 days, no short day, the same clause and carried line', () => {
    const words = wordsOf(sessionOf(400000, [rentInput()]))
    expect(words.covers).toBe('Covers your listed costs through the 180 days counted.')
    expect(words.runsShort).toBeNull()
    expect(words.carryClause).toBe('Monthly costs carry on past the plan end.')
    expect(words.carried).toEqual([rentCarried])
  })

  it('MH3 Rent and a daily Food: the clause and the heading name both', () => {
    const session = sessionOf(1000000, [foodInput(), rentInput()])
    const words = wordsOf(session)
    expect(words.carryClause).toBe('Daily and monthly costs carry on past the plan end.')
    expect(words.carried).toEqual([{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }, rentCarried])
    const how = howLong(inputOf(session))
    expect(howLongCarriedHeadingFor(how?.carried ?? [])).toBe('Daily and monthly costs carried past the plan end')
  })

  it('MH4 a session with only daily costs words the three strings as they stood', () => {
    const session = sessionOf(1000000, [foodInput()])
    const how = howLong(inputOf(session))
    expect(howLongCarryClauseFor(how?.carried ?? [])).toBe(howLongCarryClause)
    expect(howLongCarriedHeadingFor(how?.carried ?? [])).toBe(howLongCarriedHeading)
    expect(howLongCountingFor(how?.carried ?? [])).toBe(howLongCounting)
    expect(howLongCarryClause).toBe('Daily costs carry on past the plan end.')
    expect(howLongCarriedHeading).toBe('Daily costs carried past the plan end')
    expect(howLongCounting).toBe(
      'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.',
    )
  })

  it('MH5 the heading for only monthly, only daily and both', () => {
    const daily = { costId: 'c1', amount: { kind: 'known', cents: 600 }, through: '2027-05-29' } as const
    const month = {
      costId: 'c2',
      amount: { kind: 'known', cents: 600 },
      through: '2027-05-01',
      every: 'month',
    } as const
    expect(howLongCarriedHeadingFor([month])).toBe('Monthly costs carried past the plan end')
    expect(howLongCarriedHeadingFor([daily])).toBe('Daily costs carried past the plan end')
    expect(howLongCarriedHeadingFor([daily, month])).toBe('Daily and monthly costs carried past the plan end')
  })

  it('MH6 describeCost of Rent', () => {
    expect(
      describeCost(
        {
          amount: { kind: 'known', cents: 60000 },
          schedule: { kind: 'monthly', first: '2026-12-01' },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'otherBill',
          issuer: 'notApplicable',
        },
        plan,
      ),
    ).toBe(
      '$600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill',
    )
  })

  it('MH7 describeCost of a monthly cost that starts outside the plan, with and without a last due date', () => {
    const base = {
      amount: { kind: 'known', cents: 60000 },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'otherBill',
      issuer: 'notApplicable',
    } as const
    expect(describeCost({ ...base, schedule: { kind: 'monthly', first: '2027-01-01' } }, plan)).toBe(
      '$600; Every month on the 1st, from Fri Jan 1, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill',
    )
    expect(
      describeCost({ ...base, schedule: { kind: 'monthly', first: '2026-12-31', last: '2027-03-01' } }, plan),
    ).toBe(
      '$600; Every month on the 31st, from Thu Dec 31, 2026 through Mon Mar 1, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill',
    )
  })

  it('MH8 a session with no monthly cost words every string as before', () => {
    const words = wordsOf(sessionOf(1000000, [foodInput()]))
    expect(words.carryClause).toBe('Daily costs carry on past the plan end.')
    expect(words.carried).toEqual([{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }])
    expect(words.counting).toBe(howLongCounting)
  })

  it('a monthly cost with a last due date inside the plan carries nothing and words no carry clause', () => {
    const words = wordsOf(sessionOf(100000, [rentInput({ schedule: monthly(1, '2026-12-01', '2026-12-01') })]))
    expect(words.carryClause).toBeNull()
    expect(words.counting).toBe(howLongCounting)
  })
})

// Row MW2, findBannedPhrases, is in src/ui/screens/money/monthly-words.test.ts: the domain does not import the content package.
describe('the wording of a monthly cost promises nothing', () => {
  const strings = [
    'Monthly costs carry on past the plan end.',
    'Daily and monthly costs carry on past the plan end.',
    'Monthly costs carried past the plan end',
    'Daily and monthly costs carried past the plan end',
    '$600, each month through Sat May 1, 2027',
    M12,
  ]
  it('MW4 none of M9 to M12 says safe, covered, fine, all set, guaranteed, will be or you are', () => {
    for (const text of strings) {
      expect(text, text).not.toMatch(/\b(safe|covered|fine|all set|guaranteed|will be|you are)\b/i)
    }
  })
})
