// Unit suite expected-pay-picture: the picture rows of ticket 64 (CP1, CP3, CP3b, CP4, CP5, CP11, CP13) and the strings P6,
// P8, P12, P14, P15 and P16, read through the money picture. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  emptySession,
  exampleSessions,
  type Command,
  type CostInput,
  type IncomeExpectation,
  type PayMethod,
  type Session,
} from '../../../packages/domain'
import { moneyPicture, type MoneyPicture } from './money-picture'

const known = (cents: number) => ({ kind: 'known', cents }) as const
const on = (date: string) => ({ kind: 'known', date }) as const
function run(...commands: Command[]): Session {
  return runOn(emptySession, ...commands)
}
function runOn(start: Session, ...commands: Command[]): Session {
  let current = start
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${command.type}: ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const food8: CostInput = {
  label: 'Food',
  amount: known(800),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
}
/** The no-person run of the end-to-end rows: $80 cash, $40 card not available, Food $8 a day for 14 days, and $100 on Day 13. */
function np1(method: PayMethod, over: Partial<IncomeExpectation> = {}, cash: number = 8000): Session {
  return run(
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: { time: null, cash: known(cash), card: { amount: known(4000), access: 'unavailable' } },
    },
    { type: 'addCost', cost: food8 },
    {
      type: 'setIncome',
      income: {
        amount: known(10000),
        expectedOn: on('2026-12-13'),
        usableOn: { kind: 'unknown' },
        method,
        confirmed: 'unknown',
        ...over,
      },
    },
  )
}
function need(session: Session): MoneyPicture {
  const picture = moneyPicture(session)
  if (picture === null) throw new Error('no picture')
  return picture
}
const left = (picture: MoneyPicture): string[] => picture.panels.map((panel) => panel.moneyLeft.figure)
const cell = (picture: MoneyPicture, date: string) => {
  const found = picture.calendar?.weeks.flat().find((c) => c.date === date)
  if (found === undefined) throw new Error(`no cell ${date}`)
  return found
}
const payLines = (picture: MoneyPicture): string[] => picture.pay.flatMap((block) => block.lines)
// Ticket 61, stage 3b (U3 A and U4 B): the screen's own words. The paper keeps the old sentences (P8 and the removal line).
const REMOVE = 'If it does not come, remove it or change its day.'
const NOT_COUNTED_NOTE = 'Pay I expect that is not counted is listed under Expected pay, with its reason.'

describe('the no-person run (CP3, CP3b)', () => {
  test('CP3 with Cash: Day 11 is −$8, Day 13 is $76 with the circle and the bar, Day 14 is $68, usable $80', () => {
    const picture = need(np1('cash'))
    expect(left(picture).slice(9)).toEqual(['$0', '−$8 short', '−$16 short', '$76', '$68'])
    expect(picture.end?.money.figure).toBe('$68')
    expect(picture.usableTotal.figure).toBe('$80')
    expect(picture.lead.sub).toBe('Day 11, −$8 short')
    expect(cell(picture, '2026-12-13').backOnTrack).toBe(true)
    expect(cell(picture, '2026-12-13').payCounted).toBe(true)
    expect(cell(picture, '2026-12-14').includesPay).toBe(true)
    expect(cell(picture, '2026-12-12').includesPay).toBe(false)
    expect(payLines(picture).at(-1)).toBe('In the figures: counted from the day it is paid')
    expect(picture.headlinePayNote).toBe(
      'These figures count the pay I expect, from Sun Dec 13. Without that pay, Day 14, Mon Dec 14 reads −$32 short.',
    )
  })

  test('CP3b left at I do not know: Day 11 to 14 are −$8, −$16, −$24, −$32, no circle, and the reason is said', () => {
    const picture = need(np1('unknown'))
    expect(left(picture).slice(10)).toEqual(['−$8 short', '−$16 short', '−$24 short', '−$32 short'])
    expect(picture.calendar?.weeks.flat().some((c) => c.backOnTrack)).toBe(false)
    expect(cell(picture, '2026-12-13').name.endsWith('pay expected, not counted')).toBe(true)
    expect(payLines(picture).at(-1)).toBe('In the figures: not counted, how it will be paid is not known')
    expect(picture.headlinePayNote).toBeNull()
    expect(picture.payNote).toEqual([NOT_COUNTED_NOTE])
  })
})

const reason = (session: Session): string | undefined => payLines(need(session)).at(-1)

describe('why a pay is not counted (CP5, CP23, P12)', () => {
  test('each way of being paid that does not count says so in its own words', () => {
    for (const method of ['check', 'payCard', 'other'] as const)
      expect(reason(np1(method)), method).toBe(
        'In the figures: not counted, it is paid by check, pay card or another way',
      )
    expect(reason(np1('unknown'))).toBe('In the figures: not counted, how it will be paid is not known')
  })
  test('a direct deposit with no counted bank account says so, and a counted one counts', () => {
    expect(reason(np1('directDeposit'))).toBe('In the figures: not counted, no bank account is counted')
    const counted = run(
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: known(8000),
          card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
          bank: { checking: { amount: known(0), counted: true } },
        },
      },
      { type: 'addCost', cost: food8 },
      {
        type: 'setIncome',
        income: {
          amount: known(10000),
          expectedOn: on('2026-12-13'),
          usableOn: { kind: 'unknown' },
          method: 'directDeposit',
          confirmed: 'unknown',
        },
      },
    )
    expect(reason(counted)).toBe('In the figures: counted from the day it is paid')
  })
  test('an amount not known, a day not known, a pay before the day counted and a pay on it each say their own reason', () => {
    expect(reason(np1('cash', { amount: { kind: 'unknown' } }))).toBe(
      'In the figures: not counted, the amount is not known',
    )
    expect(reason(np1('cash', { expectedOn: { kind: 'unknown' }, usableOn: { kind: 'unknown' } }))).toBe(
      'In the figures: not counted, the day it can be used is not known',
    )
    // Counted again on Day 5, a pay of Day 3 is before the day counted, and one on Day 5 is on it (decision 3).
    const recounted = (date: string): Session =>
      runOn(np1('cash', { expectedOn: on(date) }), {
        type: 'replaceSnapshot',
        asOf: '2026-12-05',
        snapshot: { time: null, cash: known(2000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
      })
    expect(reason(recounted('2026-12-03'))).toBe('In the figures: not counted, it is before the day I counted')
    expect(reason(recounted('2026-12-05'))).toBe('In the figures: not counted, it is on the day I counted')
    expect(reason(recounted('2026-12-08'))).toBe('In the figures: counted from the day it is paid')
  })
  test('a pay dated on the day counted adds nothing to the figures (CP13)', () => {
    const on1 = need(np1('cash', { expectedOn: on('2026-12-01'), usableOn: on('2026-12-01') }))
    expect(left(on1).slice(0, 3)).toEqual(['$72', '$64', '$56'])
    expect(on1.headlinePayNote).toBeNull()
  })
})

describe('Gus and the six example people (CP4)', () => {
  test('CP4 Gus: Dec 13 reads Pay expected, not counted, and its line says the amount is not known', () => {
    const picture = need(exampleSessions.gus)
    const dec13 = cell(picture, '2026-12-13')
    expect(dec13.payExpected).toBe(true)
    expect(dec13.payCounted).toBe(false)
    expect(dec13.name.endsWith('pay expected, not counted')).toBe(true)
    expect(picture.panels.find((panel) => panel.date === '2026-12-13')?.payTag).toBe('Pay expected, not counted')
    expect(payLines(picture).at(-1)).toBe('In the figures: not counted, the amount is not known')
    expect(picture.headlinePayNote).toBeNull()
    expect(picture.payNote).toEqual([NOT_COUNTED_NOTE])
  })
  test('CP4 Tomas, Noor, Lena and Gus have no counted pay, so no bar, no circle and no headline note', () => {
    for (const id of ['tomas', 'noor', 'lena', 'gus'] as const) {
      const picture = need(exampleSessions[id])
      const cells = picture.calendar?.weeks.flat() ?? []
      expect(
        cells.some((c) => c.includesPay || c.payCounted || c.backOnTrack),
        id,
      ).toBe(false)
      expect(picture.headlinePayNote, id).toBeNull()
    }
  })
})

describe('the sentences that say pay counts (P6, P8, P14, P15, P16)', () => {
  test('P15 a plan with counted pay and no short day says if the pay comes, and a plan without counted pay does not', () => {
    const counted = need(np1('cash', {}, 20000))
    expect(counted.noShortLine).toBe('No short day in this plan for the costs listed, if the pay I expect comes.')
    const without = need(np1('check', {}, 20000))
    expect(without.noShortLine).toBe('No short day in this plan for the costs listed.')
  })
  test('P16 how long it lasts carries "if the pay I expect comes" only when the cover rests on counted pay', () => {
    // $80 and Food $8 a day: the $100 on Day 10 carries the cover from 10 days to 22.
    const early = { expectedOn: on('2026-12-10') } as const
    expect(need(np1('cash', early)).howLong.covers).toBe(
      'Covers your listed costs for 22 days, if the pay I expect comes.',
    )
    expect(need(np1('check', early)).howLong.covers).toBe('Covers your listed costs for 10 days.')
  })
  test('P6 several counted payments are named by their number, and the sentence says where to remove them', () => {
    const picture = need(
      run(
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
        {
          type: 'setSnapshot',
          snapshot: { time: null, cash: known(2000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
        },
        { type: 'addCost', cost: food8 },
        {
          type: 'setIncome',
          income: {
            amount: known(5000),
            expectedOn: on('2026-12-04'),
            usableOn: on('2026-12-04'),
            method: 'cash',
            confirmed: 'unknown',
            repeats: 'weekly',
          },
        },
      ),
    )
    expect(picture.payNote).toEqual([
      'The green bar under a day means its figure counts the 2 expected payments, from Fri Dec 4.',
      REMOVE,
    ])
  })
})

/** The runs of the review of ticket 64: a plan under "I'm not sure" (14 days, the calendar runs on) and a weekly cash pay. */
function weekly(
  cash: number,
  usableOn: string,
  first: string = '2026-12-04',
  amount: number = 5000,
  length: number = 14,
  unsure: boolean = true,
): Session {
  return run(
    { type: 'setPlan', start: '2026-12-01', lengthDays: length, ...(unsure ? { unsure: true } : {}) },
    {
      type: 'setSnapshot',
      snapshot: { time: null, cash: known(cash), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
    },
    {
      type: 'addCost',
      cost: { ...food8, amount: known(1000) },
    },
    {
      type: 'setIncome',
      income: {
        amount: known(amount),
        expectedOn: on(first),
        usableOn: on(usableOn),
        method: 'cash',
        confirmed: 'unknown',
        repeats: 'weekly',
      },
    },
  )
}
const panel = (picture: MoneyPicture, date: string) => {
  const found = picture.panels.find((entry) => entry.date === date)
  if (found === undefined) throw new Error(`no panel ${date}`)
  return found
}

describe('a pay that falls past the 180 days counted (review findings 1, 6 and 13)', () => {
  test('a pay day usable after Day 180 is not counted, in the tag, the lines and the figures', () => {
    const picture = need(weekly(176000, '2026-12-07'))
    const may28 = panel(picture, '2027-05-28')
    expect(may28.payTag).toBe('Pay expected, not counted')
    expect(may28.payCredit).toBeNull()
    expect(may28.pay?.[0]?.lines).toContain('Usable on: Mon May 31, 2027')
    expect(may28.pay?.[0]?.lines.at(-1)).toBe(
      'In the figures: not counted, it can be used only after the 180 days counted',
    )
    expect(may28.payCounts).toEqual([false])
    expect(cell(picture, '2027-05-28').payCounted).toBe(false)
  })
  test('a once-only pay due on Day 178 and usable on Day 185 is not counted and never says its day is not known', () => {
    const picture = need(
      runOn(weekly(176000, '2026-12-07'), {
        type: 'setIncome',
        income: {
          amount: known(5000),
          expectedOn: on('2027-05-27'),
          usableOn: on('2027-06-03'),
          method: 'cash',
          confirmed: 'unknown',
        },
      }),
    )
    expect(payLines(picture).at(-1)).toBe('In the figures: not counted, it can be used only after the 180 days counted')
    expect(panel(picture, '2027-05-27').pay?.[0]?.lines.at(-1)).toBe(
      'In the figures: not counted, it can be used only after the 180 days counted',
    )
    expect(payLines(picture).join(' ')).not.toContain('is not known')
  })
  test('a pay whose usable day is inside the days counted still reads counted in its panel', () => {
    const picture = need(weekly(176000, '2026-12-07'))
    expect(panel(picture, '2026-12-07').pay?.[0]?.lines.at(-1)).toBe(
      'In the figures: counted from the day it can be used',
    )
    expect(panel(picture, '2026-12-07').payCounts).toEqual([true])
  })
})

describe('the panel counts what its own day counts (review findings 2 and 3)', () => {
  test('a weekly pay says one payment on its first day and the number counted so far on the days after', () => {
    const picture = need(weekly(10000, '2026-12-04'))
    const remove = ` ${REMOVE}`
    expect(panel(picture, '2026-12-04').payNote).toBe('Counting the expected pay ($50 on Fri Dec 4).' + remove)
    expect(panel(picture, '2026-12-05').payNote).toBe(
      'Counting the expected pay ($50 on Fri Dec 4), from Fri Dec 4.' + remove,
    )
    expect(panel(picture, '2026-12-11').payNote).toBe('Counting the 2 expected payments.' + remove)
    expect(panel(picture, '2026-12-12').payNote).toBe('Counting the 2 expected payments, from Fri Dec 4.' + remove)
  })
  test('a pay that falls after the plan end moves no figure of the plan, so no headline note says it counts', () => {
    const picture = need(weekly(55000, '2027-01-26', '2027-01-26', 10000, 14, false))
    expect(picture.noShortLine).toBe('No short day in this plan for the costs listed.')
    expect(picture.headlinePayNote).toBeNull()
  })
  test('under unsure mode, headlinePayNote reports howLong withoutPay for pay before and after Day 14, partial and notShort', () => {
    const beforeDay14 = need(weekly(10000, '2026-12-04'))
    expect(beforeDay14.end).toBeNull()
    expect(beforeDay14.pockets).toEqual([])
    expect(beforeDay14.headlinePayNote).toBe(
      'These figures count the pay I expect, from Fri Dec 4. Without that pay, money runs short on Day 11, Fri Dec 11 (−$10 short).',
    )

    const afterDay14 = need(weekly(55000, '2027-01-26', '2027-01-26', 10000))
    expect(afterDay14.end).toBeNull()
    expect(afterDay14.firstShort).toEqual({
      label: 'First short day: Day 56, Mon Jan 25',
      money: { figure: '−$10 short', lines: [] },
    })
    expect(afterDay14.headlinePayNote).toBe(
      'These figures count the pay I expect, from Tue Jan 26. Without that pay, money runs short on Day 56, Mon Jan 25 (−$10 short).',
    )

    const partialUnsure = need(
      runOn(weekly(55000, '2026-12-04'), {
        type: 'setSnapshot',
        snapshot: { time: null, cash: known(55000), card: { amount: known(4000), access: 'unknown' } },
      }),
    )
    expect(partialUnsure.headlinePayNote).toBe(
      'These figures count the pay I expect, from Fri Dec 4. Without that pay, money runs short on Day 56, Mon Jan 25 (−$10 short) (does not include: card money, access not confirmed).',
    )

    const notShortWithoutPay = need(weekly(200000, '2026-12-04'))
    expect(notShortWithoutPay.noShortLine).toBe(
      'No short day in the 180 days counted for the costs listed, if the pay I expect comes.',
    )
    expect(notShortWithoutPay.headlinePayNote).toBe(
      'These figures count the pay I expect, from Fri Dec 4. Without that pay, Day 180 (Sat May 29) reads $200.',
    )
  })
})

const payBy = (method: PayMethod): IncomeExpectation => ({
  amount: known(10000),
  expectedOn: on('2026-12-13'),
  usableOn: { kind: 'unknown' },
  method,
  confirmed: 'unknown',
})

describe('a day with one counted pay and one that is not (review finding 8)', () => {
  test('the panel says which block counts, so each income gets its own tag and the one left out its sentence', () => {
    const picture = need(runOn(np1('cash'), { type: 'setIncomes', incomes: [payBy('cash'), payBy('check')] }))
    const dec13 = panel(picture, '2026-12-13')
    expect(dec13.payCounts).toEqual([true, false])
    expect(dec13.pay?.map((block) => block.lines.at(-1))).toEqual([
      'In the figures: counted from the day it is paid',
      'In the figures: not counted, it is paid by check, pay card or another way',
    ])
    expect(cell(picture, '2026-12-13').name).toContain('pay expected from 2 incomes, 1 counted')
  })
})

describe('Gate 3 blockers L1-B2 and L1-B3', () => {
  test('L1-B2 counted pay with unknown expectedOn and known usableOn keeps its panel block and Confirmed: No', () => {
    const usableOnly: IncomeExpectation = {
      amount: known(10000),
      expectedOn: { kind: 'unknown' },
      usableOn: on('2026-12-10'),
      method: 'cash',
      confirmed: 'no',
    }
    const single = need(runOn(np1('cash'), { type: 'setIncome', income: usableOnly }))
    const dec10Single = panel(single, '2026-12-10')
    expect(dec10Single.payCounts).toEqual([true])
    expect(dec10Single.pay?.[0]?.lines).toContain('Confirmed: No')
    expect(dec10Single.pay?.[0]?.lines.at(-1)).toBe('In the figures: counted from the day it can be used')

    const checkSameDay: IncomeExpectation = {
      amount: known(5000),
      expectedOn: on('2026-12-10'),
      usableOn: { kind: 'unknown' },
      method: 'check',
      confirmed: 'unknown',
    }
    const mixed = need(runOn(np1('cash'), { type: 'setIncomes', incomes: [usableOnly, checkSameDay] }))
    const dec10Mixed = panel(mixed, '2026-12-10')
    expect(dec10Mixed.payCounts).toEqual([true, false])
    expect(dec10Mixed.pay?.map((block) => block.lines.at(-1))).toEqual([
      'In the figures: counted from the day it can be used',
      'In the figures: not counted, it is paid by check, pay card or another way',
    ])
  })

  test('L1-B3 headlinePayNote includes the missing lines when the end balance without pay is partial', () => {
    const partial = runOn(np1('cash'), {
      type: 'setSnapshot',
      snapshot: { time: null, cash: known(8000), card: { amount: known(4000), access: 'unknown' } },
    })
    expect(need(partial).headlinePayNote).toBe(
      'These figures count the pay I expect, from Sun Dec 13. Without that pay, Day 14, Mon Dec 14 reads −$32 short (does not include: card money, access not confirmed).',
    )
  })
})
