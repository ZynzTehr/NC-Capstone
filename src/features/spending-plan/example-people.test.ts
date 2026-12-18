// src/features/spending-plan/example-people.test.ts
// Unit suite example-people: rows EX2 to EX9 of ticket 63. Hand-checked daily/headline figures and resume-code round-trips
// for the six cast people plus Dana, John, and Renee, verified directly against live domain primitives.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  backOnTrackOf,
  bankCountedIn,
  calendarDays,
  calendarGrid,
  dayLabel,
  decodeResume,
  describeBankAccount,
  emptySession,
  encodeResume,
  exampleSessions,
  forecast,
  formatAmount,
  formatDate,
  formatMoney,
  howLong,
  incomesOf,
  payMarks,
  pocketName,
  toForecastInput,
  toReturnValues,
  type ExampleId,
  type Session,
} from '../../domain'

type Person = {
  usable: string
  end: string
  firstShortDate: string | null
  ring: { date: string; figure: string } | null
  pays: string[]
  afterPlanDate: string | null
  runsShort: string | null
  costs: string[]
  left: string[]
}

const CAST: Record<'alma' | 'tomas' | 'wendell' | 'noor' | 'lena' | 'gus', Person> = {
  alma: {
    usable: '$80',
    end: '$88',
    firstShortDate: '2026-12-07',
    ring: { date: '2026-12-10', figure: '$120' },
    pays: ['2026-12-10'],
    afterPlanDate: null,
    runsShort: 'Cash runs short first: Day 7, Mon Dec 7',
    costs: ['$8', '$8', '$8', '$38', '$8', '$8', '$8', '$8', '$8', '$8', '$8', '$8', '$8', '$8'],
    left: [
      '$72',
      '$64',
      '$56',
      '$18',
      '$10',
      '$2',
      '−$6 short',
      '−$14 short',
      '−$22 short',
      '$120',
      '$112',
      '$104',
      '$96',
      '$88',
    ],
  },
  tomas: {
    usable: '$180',
    end: '−$16 short',
    firstShortDate: '2026-12-12',
    ring: null,
    pays: [],
    afterPlanDate: null,
    runsShort: 'Cash runs short first: Day 12, Sat Dec 12',
    costs: ['$6', '$6', '$6', '$6', '$66', '$6', '$6', '$6', '$58', '$6', '$6', '$6', '$6', '$6'],
    left: [
      '$174',
      '$168',
      '$162',
      '$156',
      '$90',
      '$84',
      '$78',
      '$72',
      '$14',
      '$8',
      '$2',
      '−$4 short',
      '−$10 short',
      '−$16 short',
    ],
  },
  wendell: {
    usable: '$200',
    end: '$62',
    firstShortDate: '2026-12-10',
    ring: { date: '2026-12-11', figure: '$98' },
    pays: ['2026-12-11'],
    afterPlanDate: null,
    runsShort: 'Bank runs short first: Day 10, Thu Dec 10',
    costs: ['$12', '$12', '$12', '$12', '$12', '$102', '$12', '$12', '$12', '$12', '$12', '$12', '$12', '$12'],
    left: ['$188', '$176', '$164', '$152', '$140', '$38', '$26', '$14', '$2', '−$10 short', '$98', '$86', '$74', '$62'],
  },
  noor: {
    usable: '$650',
    end: '$20',
    firstShortDate: null,
    ring: null,
    pays: [],
    afterPlanDate: '2027-01-18',
    runsShort: null,
    costs: [
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$36',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$306',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$6',
      '$36',
      '$6',
      '$6',
      '$6',
      '$6',
    ],
    left: [
      '$644',
      '$638',
      '$632',
      '$626',
      '$620',
      '$614',
      '$608',
      '$602',
      '$596',
      '$560',
      '$554',
      '$548',
      '$542',
      '$536',
      '$530',
      '$524',
      '$518',
      '$512',
      '$506',
      '$200',
      '$194',
      '$188',
      '$182',
      '$176',
      '$170',
      '$164',
      '$158',
      '$152',
      '$146',
      '$140',
      '$134',
      '$128',
      '$122',
      '$116',
      '$110',
      '$104',
      '$98',
      '$92',
      '$86',
      '$80',
      '$44',
      '$38',
      '$32',
      '$26',
      '$20',
    ],
  },
  lena: {
    usable: '$170',
    end: '−$25 short',
    firstShortDate: '2026-12-12',
    ring: null,
    pays: [],
    afterPlanDate: null,
    runsShort: 'Cash runs short first: Day 11, Fri Dec 11',
    costs: ['$12', '$14', '$12', '$12', '$12', '$12', '$12', '$12', '$37', '$12', '$12', '$12', '$12', '$12'],
    left: [
      '$158',
      '$144',
      '$132',
      '$120',
      '$108',
      '$96',
      '$84',
      '$72',
      '$35',
      '$23',
      '$11',
      '−$1 short',
      '−$13 short',
      '−$25 short',
    ],
  },
  gus: {
    usable: '$60',
    end: '−$10 short',
    firstShortDate: '2026-12-13',
    ring: null,
    pays: ['2026-12-13'],
    afterPlanDate: null,
    runsShort: 'Cash runs short first: Day 13, Sun Dec 13',
    costs: ['$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5', '$5'],
    left: ['$55', '$50', '$45', '$40', '$35', '$30', '$25', '$20', '$15', '$10', '$5', '$0', '−$5 short', '−$10 short'],
  },
}

function loaded(example: ExampleId): Session {
  const result = apply(emptySession, { type: 'loadExample', example })
  if (!('session' in result)) throw new Error('loadExample failed')
  return result.session
}

function evaluated(example: ExampleId) {
  const session = loaded(example)
  const input = toForecastInput(session)
  if (input === null) throw new Error(`no input for ${example}`)
  const result = forecast(input)
  const labelOf = (id: string): string => session.costs.find((c) => c.id === id)?.label ?? id
  const incomes = incomesOf(session)
  const marks = payMarks(incomes, input.window.start, bankCountedIn(input))
  const ring = backOnTrackOf(input, 'plan', incomes)
  const days = calendarDays(input, 'plan') ?? []
  const grid = calendarGrid(input, marks, labelOf, 'plan', ring?.date ?? null)
  const cells = grid?.weeks.flat().filter((c) => c.kind === 'day') ?? []
  const how = howLong(input)
  return { session, input, result, labelOf, ring, days, cells, how }
}

const ids = ['alma', 'tomas', 'wendell', 'noor', 'lena', 'gus'] as const
const everyone = ['dana', 'john', 'renee', ...ids] as const

describe('the six example people and their figures', () => {
  test.each(ids)('EX2 %s: the headline figures are the hand-checked ones', (id) => {
    const want = CAST[id]
    const { session, input, result, labelOf, cells, how } = evaluated(id)
    expect(session.fictional).toBe(id)
    expect(formatMoney(result.usableTotal, labelOf).figure).toBe(want.usable)
    expect(formatMoney(result.endBalance, labelOf).figure).toBe(want.end)
    expect(result.firstShortDay?.date ?? null).toBe(want.firstShortDate)
    const pocket = result.pocketShortfall
    const runsShort =
      pocket === null ? null : `${pocketName[pocket.pocket]} runs short first: ${dayLabel(input.window, pocket.date)}`
    expect(runsShort).toBe(want.runsShort)
    const afterPlan =
      result.firstShortDay === null && how?.outcome.kind === 'short' ? how.outcome.firstShort.date : null
    expect(afterPlan).toBe(want.afterPlanDate)
    expect(cells.find((cell) => cell.firstShort)?.date ?? null).toBe(want.firstShortDate)
  })

  test.each(ids)('EX2 %s: every plan day spends and ends at the hand-checked figure', (id) => {
    const want = CAST[id]
    const { days, labelOf } = evaluated(id)
    expect(
      days.map((day) =>
        formatAmount({
          kind: 'known',
          cents: day.debitTotal.kind === 'complete' || day.debitTotal.kind === 'partial' ? day.debitTotal.cents : 0,
        }),
      ),
    ).toEqual(want.costs)
    expect(days.map((day) => formatMoney(day.combined, labelOf).figure)).toEqual(want.left)
    for (let at = 1; at < days.length; at++) {
      expect(formatMoney(days[at]!.available, labelOf).figure).toBe(want.left[at - 1])
    }
  })

  test('EX3 Alma: back on track on Dec 10 with $120, pay of $150 counted from that day, usable total $80', () => {
    const { result, days, cells, labelOf } = evaluated('alma')
    expect(cells.filter((cell) => cell.backOnTrack).map((cell) => cell.date)).toEqual(['2026-12-10'])
    expect(cells.filter((cell) => cell.includesPay).map((cell) => cell.date)).toEqual([
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
    ])
    const dec10 = days.find((day) => day.date === '2026-12-10')
    expect(formatMoney(dec10!.available, labelOf).figure).toBe('−$22 short')
    expect(dec10?.credits).toBe(15_000)
    expect(formatMoney(dec10!.combined, labelOf).figure).toBe('$120')
    expect(formatMoney(result.usableTotal, labelOf).figure).toBe('$80')
  })

  test('EX4 Wendell: first deposit Dec 11 brings balance to $98; savings stay not counted', () => {
    const { session, result, days, cells, labelOf } = evaluated('wendell')
    expect(cells.filter((cell) => cell.backOnTrack).map((cell) => cell.date)).toEqual(['2026-12-11'])
    const dec11 = days.find((day) => day.date === '2026-12-11')
    expect(dec11?.credits).toBe(12_000)
    expect(formatMoney(dec11!.combined, labelOf).figure).toBe('$98')
    expect(formatMoney(result.usableTotal, labelOf).figure).toBe('$200')
    expect(describeBankAccount(session.snapshot!.bank!.savings!)).toBe('$300, not counted')
  })

  test.each(['tomas', 'noor', 'lena', 'gus'] as const)(
    '%s: no back-on-track ring because no counted pay recovers a shortfall',
    (id) => {
      expect(evaluated(id).cells.some((cell) => cell.backOnTrack)).toBe(false)
    },
  )

  test('the pay marks are the hand-checked ones: only Alma, Wendell and Gus expect pay', () => {
    for (const id of ids) {
      expect(
        evaluated(id)
          .cells.filter((cell) => cell.payExpected)
          .map((cell) => cell.date),
        id,
      ).toEqual(CAST[id].pays)
    }
  })

  test('EX6 Noor: no short day in the 45-day plan, rent and phone bill owed later', () => {
    const { result, days, labelOf } = evaluated('noor')
    expect(result.firstShortDay).toBeNull()
    expect(days).toHaveLength(45)
    expect(
      result.owedLater.map((item) => `${labelOf(item.costId)}: ${formatAmount(item.amount)} on ${item.on}`),
    ).toEqual(['Phone: $30 on 2027-02-10', 'Rent or housing: $300 on 2027-01-20'])
  })

  test('EX7 Lena: cash runs short Dec 11, combined Dec 12, and $2 withdrawal fee lands on Dec 2', () => {
    const { result, days } = evaluated('lena')
    expect(result.pocketShortfall).toMatchObject({ pocket: 'cash', date: '2026-12-11' })
    expect(result.firstShortDay?.date).toBe('2026-12-12')
    const dec2 = days.find((day) => day.date === '2026-12-02')
    expect(dec2?.fees).toEqual([{ withdrawalId: 'w1', amount: { kind: 'known', cents: 200 } }])
    expect(dec2?.debitTotal).toEqual({ kind: 'complete', cents: 1400 })
  })

  test('EX8 Gus: partial figures state every omission and unknown phone amount is never zero', () => {
    const { result, labelOf } = evaluated('gus')
    expect(formatMoney(result.usableTotal, labelOf).lines).toEqual([
      'does not include: card money, access not confirmed',
    ])
    expect(formatMoney(result.endBalance, labelOf).lines).toEqual([
      'does not include: card money, access not confirmed; Phone, amount not known; Calling card, no date',
    ])
    expect(result.unscheduled.map((item) => `${labelOf(item.costId)}: ${formatAmount(item.amount)}`)).toEqual([
      'Calling card: $15',
    ])
    expect(
      result.owedLater.map((item) => `${labelOf(item.costId)}: ${formatAmount(item.amount)} on ${item.on}`),
    ).toEqual(['Rent or housing: $350 on 2026-12-28'])
  })

  test('Dana, John and Renee show their expected headline figures', () => {
    const dana = evaluated('dana')
    expect(formatDate(dana.result.firstShortDay!.date)).toBe('Fri Jan 1')
    expect(formatMoney(dana.result.usableTotal, dana.labelOf).figure).toBe('$4,000')
    expect(formatMoney(dana.result.endBalance, dana.labelOf).figure).toBe('−$1,282.98 short')

    const john = evaluated('john')
    expect(formatDate(john.result.firstShortDay!.date)).toBe('Fri Dec 11')
    expect(formatMoney(john.result.usableTotal, john.labelOf).figure).toBe('$178')
    expect(formatMoney(john.result.endBalance, john.labelOf).figure).toBe('−$37 short')

    const renee = evaluated('renee')
    expect(formatDate(renee.result.firstShortDay!.date)).toBe('Sat Dec 12')
    expect(formatMoney(renee.result.usableTotal, renee.labelOf).figure).toBe('$150')
    expect(formatMoney(renee.result.endBalance, renee.labelOf).figure).toBe('−$30 short')
  })

  test('loading each person gives that person and no other, and ten are on offer', () => {
    expect(Object.keys(exampleSessions)).toEqual([
      'dana',
      'john',
      'renee',
      'alma',
      'tomas',
      'wendell',
      'noor',
      'lena',
      'gus',
      'payday',
    ])
    for (const id of everyone) {
      expect(exampleSessions[id].fictional).toBe(id)
      expect(loaded(id)).toEqual(exampleSessions[id])
    }
  })
})

describe('the resume code of each person', () => {
  test.each(everyone)('EX9 %s: the code round-trips with its mark', (id) => {
    const session = exampleSessions[id]
    const values = toReturnValues(session)
    if (values === null) throw new Error('no values')
    const code = encodeResume(values, id)
    if (!code.ok) throw new Error(code.reason)
    const read = decodeResume(code.words)
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.fictional).toBe(id)
    expect(read.values).toEqual({ ...values, countedTime: null })
    expect(code.words.length).toBeGreaterThan(0)
    expect(code.lines.length).toBeGreaterThan(0)
  })

  test('EX9 no two people share a code', () => {
    const codes = everyone.map((id) => {
      const values = toReturnValues(exampleSessions[id])
      const code = values === null ? null : encodeResume(values, id)
      return code?.ok === true ? code.words.join(' ') : ''
    })
    expect(new Set(codes).size).toBe(9)
    expect(codes.every((code) => code !== '')).toBe(true)
  })
})
