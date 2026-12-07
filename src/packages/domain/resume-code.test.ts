// Unit suite resume-code: rows RC1 to RC20, RK1 to RK8 and RV1 to RV5 of ticket 60. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  danaAgreed20Session,
  danaAgreed37Session,
  danaAsked37Session,
  danaDrafted20Session,
  danaExampleSession,
  danaNoAnswer37Session,
  danaPartAgreed20Session,
  danaRefused37Session,
  reneeExampleSession,
} from './fixtures'
import { forecast } from './forecast'
import {
  checkWordOf,
  decodeResume,
  encodeResume,
  headerOf,
  judgeNumbers,
  resumeBody,
  resumeStream,
  resumeWord,
  resumeWordNumber,
  wordsOfStream,
  WORDS_PER_LINE,
  type Judgement,
} from './resume-code'
import { RESUME_WORDS } from './resume-words'
import { fromReturnValues, returnLineNumbers, toReturnValues } from './return-values'
import type { ReturnAction, ReturnCost, ReturnValues } from './return-values'
import { toForecastInput } from './to-forecast-input'
import type { Amount, ExampleId, ForecastResult, IncomeExpectation, LocalDate, Session, TimingStatus } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const START = '2026-12-01'

const valuesOf = (session: Session, actionIds?: string[]): ReturnValues => {
  const found = toReturnValues(session, actionIds === undefined ? {} : { actionIds })
  if (found === null) throw new Error('no values')
  return found
}
const same = (values: ReturnValues): ReturnValues => ({ ...values, countedTime: null })
const wordsOf = (values: ReturnValues, fictional: ExampleId | null = null): string[] => {
  const code = encodeResume(values, fictional)
  if (!code.ok) throw new Error(`cannot encode: ${code.reason}`)
  return code.words
}
const readOk = (words: readonly string[]): { values: ReturnValues; fictional: ExampleId | null } => {
  const read = decodeResume(words)
  if (!read.ok) throw new Error(`cannot read: ${read.reason}`)
  return read
}
const numbersOf = (words: readonly string[]): number[] =>
  words.map((word) => {
    const found = resumeWordNumber(word)
    if (found === null) throw new Error(`not a word: ${word}`)
    return found
  })
const roundTrip = (values: ReturnValues, fictional: ExampleId | null = null): ReturnValues => {
  const read = readOk(wordsOf(values, fictional))
  expect(read.values).toEqual(same(values))
  expect(read.fictional).toBe(fictional)
  return read.values
}
const day = (result: ForecastResult, n: number) => {
  const found = result.days.find((d) => d.day === n)
  if (!found) throw new Error(`no day ${n}`)
  return found
}
const forecastOfValues = (values: ReturnValues): ForecastResult => {
  const rebuilt = fromReturnValues(values)
  if (!rebuilt.ok) throw new Error('not rebuilt: ' + JSON.stringify(rebuilt.errors))
  const input = toForecastInput(rebuilt.session)
  if (input === null) throw new Error('no forecast input')
  return forecast(input)
}

const base = (over: Partial<ReturnValues> = {}): ReturnValues => ({
  planStart: START,
  planLength: 14,
  countedOn: START,
  countedTime: null,
  cash: known(10000),
  card: known(5000),
  cardAccess: 'available',
  withdrawals: [],
  income: null,
  costs: [],
  ...over,
})
const cost = (line: number, over: Partial<ReturnCost> = {}): ReturnCost => ({
  line,
  label: 'Phone',
  amount: known(500),
  schedule: { kind: 'noDate' },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  ...over,
})
const pay = (over: Partial<IncomeExpectation> = {}): IncomeExpectation => ({
  amount: known(25000),
  expectedOn: { kind: 'known', date: '2026-12-10' },
  usableOn: { kind: 'known', date: '2026-12-11' },
  method: 'directDeposit',
  confirmed: 'yes',
  ...over,
})

/** The heavy plan of the ticket: eight costs, one with a typed name, two incomes, both bank accounts, one request. */
const heavy = (): ReturnValues => {
  const daily = { kind: 'daily', first: START, last: { kind: 'planEnd' } } as const
  const costs: ReturnCost[] = [
    cost(9, { label: 'Food', amount: known(600), schedule: daily, permitted: 'either', assigned: 'unassigned' }),
    cost(10, { label: 'Bus', amount: known(400), schedule: daily }),
    cost(11, { label: 'Contact', amount: known(1500), schedule: { kind: 'once', on: START } }),
    cost(12, {
      label: 'Family contribution',
      amount: known(6000),
      schedule: { kind: 'once', on: '2026-12-05' },
      kind: 'voluntaryHousehold',
    }),
    cost(13, {
      label: 'Phone',
      amount: known(3500),
      schedule: { kind: 'monthly', first: '2026-12-09', dayOfMonth: 9 },
      permitted: 'bank',
      assigned: 'bank',
    }),
    cost(14, {
      label: 'Rent or housing',
      amount: { kind: 'unknown' },
      schedule: { kind: 'noDate' },
      permitted: 'unknown',
      assigned: 'unassigned',
    }),
    cost(15, {
      label: 'Rides to work',
      amount: known(1250),
      schedule: { kind: 'daily', first: '2026-12-03', last: { kind: 'date', date: '2026-12-10' } },
    }),
    cost(16, {
      label: 'Credit card minimum',
      amount: known(3500),
      schedule: { kind: 'once', on: '2026-12-12' },
      permitted: 'card',
      assigned: 'card',
      kind: 'currentCardMinimum',
      issuer: 'original',
    }),
  ]
  return base({
    cash: known(14000),
    card: known(3800),
    bank: {
      checking: { amount: known(2500), counted: true },
      savings: { amount: { kind: 'unknown' }, counted: false },
    },
    income: pay(),
    moreIncome: [
      pay({ amount: { kind: 'unknown' }, expectedOn: { kind: 'unknown' }, source: 'unemployment', repeats: 'weekly' }),
    ],
    costs,
    timingRequests: [
      {
        line: 12,
        status: 'asked',
        proposed: [
          { on: '2026-12-05', cents: 2300 },
          { on: '2026-12-15', cents: 3700 },
        ],
        inEffect: [{ on: '2026-12-05', cents: 6000, paid: false }],
      },
    ],
  })
}

// ---------------------------------------------------------------- generated values (RC17)

function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const date = (offset: number): LocalDate => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString().slice(0, 10)

function generated(seed: number): { values: ReturnValues; fictional: ExampleId | null } {
  const next = seeded(seed)
  const int = (low: number, high: number): number => low + Math.floor(next() * (high - low + 1))
  const pick = <T>(list: readonly T[]): T => {
    const item = list[int(0, list.length - 1)]
    if (item === undefined) throw new Error('empty list')
    return item
  }
  const planStart = date(int(-300, 4000))
  const at = (offset: number): LocalDate =>
    new Date(
      Date.UTC(
        Number(planStart.slice(0, 4)),
        Number(planStart.slice(5, 7)) - 1,
        Number(planStart.slice(8, 10)) + offset,
      ),
    )
      .toISOString()
      .slice(0, 10)
  const amount = (kinds: readonly Amount['kind'][]): Amount => {
    const kind = pick(kinds)
    return kind === 'known' ? known(pick([0, 1, 99, 100, 14000, 14001, int(0, 99_999_999)])) : { kind }
  }
  const dateValue = () =>
    next() < 0.7 ? ({ kind: 'known', date: at(int(-30, 400)) } as const) : ({ kind: 'unknown' } as const)
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 é—#'
  const label = (): string => {
    if (next() < 0.65) return pick(['Food', 'Bus', 'Contact', 'Phone', 'Rent or housing', 'Release card fee'])
    return Array.from({ length: int(0, 8) }, () => letters.charAt(int(0, letters.length - 1))).join('')
  }
  const costCount = int(0, 12)
  const costs: ReturnCost[] = Array.from({ length: costCount }, (_, index) => {
    const choice = int(0, 4)
    const schedule: ReturnCost['schedule'] =
      choice === 0
        ? { kind: 'once', on: at(int(-20, 300)) }
        : choice === 1
          ? { kind: 'noDate' }
          : choice === 2
            ? {
                kind: 'daily',
                first: at(int(0, 40)),
                last: next() < 0.5 ? { kind: 'planEnd' } : { kind: 'date', date: at(int(41, 90)) },
              }
            : choice === 3
              ? {
                  kind: 'monthly',
                  first: at(int(0, 60)),
                  ...(next() < 0.5 ? { last: at(int(61, 400)) } : {}),
                  ...(next() < 0.4 ? { dayOfMonth: int(1, 31) } : {}),
                }
              : { kind: 'daily', first: planStart, last: { kind: 'planEnd' } }
    const owed = next() < 0.2 ? [{ date: at(int(-10, -1)), on: at(int(0, 20)) }] : []
    return {
      line: 9 + index,
      label: label(),
      amount: amount(['known', 'known', 'unknown']),
      schedule,
      permitted: pick(['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown'] as const),
      assigned: pick(['cash', 'card', 'bank', 'unassigned'] as const),
      kind: pick([
        'everyday',
        'voluntaryHousehold',
        'currentCardMinimum',
        'otherBill',
        'oldDormant',
        'collector',
        'courtOrdered',
        'uncertain',
      ] as const),
      issuer: pick(['original', 'other', 'unknown', 'notApplicable'] as const),
      ...(owed.length > 0 ? { stillOwed: owed } : {}),
    }
  })
  const incomeCount = int(0, 6)
  const incomes: IncomeExpectation[] = Array.from({ length: incomeCount }, () => ({
    amount: amount(['known', 'unknown', 'notEntered']),
    expectedOn: dateValue(),
    usableOn: dateValue(),
    method: pick(['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown'] as const),
    confirmed: pick(['yes', 'no', 'unknown'] as const),
    ...(next() < 0.5 ? { source: pick(['job', 'socialSecurity', 'unemployment', 'other'] as const) } : {}),
    ...(next() < 0.5 ? { repeats: pick(['once', 'weekly', 'everyTwoWeeks', 'monthly'] as const) } : {}),
  }))
  const hasCard = next() < 0.7
  const bank =
    next() < 0.5
      ? {
          ...(next() < 0.7 ? { checking: { amount: amount(['known', 'unknown']), counted: next() < 0.5 } } : {}),
          ...(next() < 0.7 ? { savings: { amount: amount(['known', 'unknown']), counted: next() < 0.5 } } : {}),
        }
      : undefined
  const hasBank = bank !== undefined && (bank.checking !== undefined || bank.savings !== undefined)
  const requests =
    costCount > 0 && next() < 0.3
      ? [
          {
            line: 9 + int(0, costCount - 1),
            status: pick(['drafted', 'asked', 'refused', 'noAnswer', 'agreedInFull', 'agreedInPart'] as const),
            proposed: [{ on: at(int(0, 20)), cents: int(0, 20000) }],
            inEffect: [{ on: at(int(0, 20)), cents: int(0, 20000), paid: next() < 0.5 }],
          },
        ]
      : []
  const values: ReturnValues = {
    planStart,
    planLength: int(1, 180),
    countedOn: at(int(0, 13)),
    countedTime: null,
    cash: amount(['known', 'known', 'unknown']),
    card: hasCard ? amount(['known', 'unknown']) : { kind: 'notApplicable' },
    cardAccess: hasCard ? pick(['available', 'unavailable', 'unknown'] as const) : null,
    withdrawals: Array.from({ length: int(0, 3) }, () => ({
      on: at(int(0, 13)),
      cashReceived: int(0, 50000),
      fee: amount(['known', 'unknown']),
    })),
    income: incomes[0] ?? null,
    ...(incomes.length > 1 ? { moreIncome: incomes.slice(1) } : {}),
    costs,
    ...(requests.length > 0 ? { timingRequests: requests } : {}),
    ...(hasBank ? { bank } : {}),
  }
  const actionCount = next() < 0.3 ? int(1, 3) : 0
  if (actionCount === 0) return { values, fictional: pick([null, 'dana', 'renee'] as const) }
  const first = returnLineNumbers(values).next
  const actions: ReturnAction[] = Array.from({ length: actionCount }, (_, index) => {
    const assistance = next() < 0.6
    const fact = () => ({ reported: next() < 0.5, on: dateValue() })
    const kind = pick([null, 'approved', 'notApproved', 'other'] as const)
    return {
      line: first + index,
      subject: assistance ? 'assistance' : 'cardBalanceReturn',
      routeId: assistance ? pick(['california', 'somewhere-else']) : null,
      channel: assistance
        ? pick(['online', 'phone', 'mail', 'fax', 'in-person', 'paper-form', 'directory', null])
        : null,
      started: fact(),
      submitted: fact(),
      evidenceHeld: next() < 0.5,
      verificationRequested: fact(),
      response: fact(),
      ...(kind === null ? {} : { responseKind: kind }),
      issued: pick(['yes', 'no', 'unknown'] as const),
      usable: pick(['yes', 'no', 'unknown'] as const),
      access: assistance ? 'notApplicable' : pick(['available', 'unavailable', 'unknown'] as const),
    } satisfies ReturnAction
  })
  return { values: { ...values, actionSummaries: actions }, fictional: pick([null, 'dana', 'renee'] as const) }
}

// ---------------------------------------------------------------- crafted codes

/** The numbers of the code with every check word made right again for `lines` lines. */
function withChecks(numbers: number[], lines: number): number[] {
  const out = [...numbers]
  for (let line = 1; line <= lines; line++) {
    const at = (line - 1) * WORDS_PER_LINE
    out[at + 3] = checkWordOf([out[at] ?? 0, out[at + 1] ?? 0, out[at + 2] ?? 0], line, lines)
  }
  return out
}
const wordsOfNumbers = (numbers: readonly number[]): string[] => numbers.map(resumeWord)
const bitsOf = (value: number, width: number): number[] =>
  Array.from({ length: width }, (_, place) => Math.floor(value / 2 ** (width - 1 - place)) % 2)

// ---------------------------------------------------------------- the rows

const danaValues = valuesOf(danaExampleSession)
const reneeValues = valuesOf(reneeExampleSession)

const fact = (reported: boolean, on: string | null) => ({
  reported,
  on: on === null ? ({ kind: 'unknown' } as const) : ({ kind: 'known', date: on } as const),
})

const lengthWith = (on: string): number =>
  resumeBody(base({ costs: [cost(9, { schedule: { kind: 'once', on } })] }), null)?.length ?? 0

describe('the codec', () => {
  test("RC1: Dana's values encode and decode to equal values, twice the same, marked dana", () => {
    const words = wordsOf(danaValues, 'dana')
    expect(wordsOf(danaValues, 'dana')).toEqual(words)
    const read = readOk(words)
    expect(read.values).toEqual(same(danaValues))
    expect(read.fictional).toBe('dana')
  })

  test("RC2: Renee's values: no card reads back as not applicable, never zero or unknown", () => {
    const read = readOk(wordsOf(reneeValues, 'renee'))
    expect(read.values).toEqual(same(reneeValues))
    expect(read.values.card).toEqual({ kind: 'notApplicable' })
    expect(read.values.cardAccess).toBeNull()
    expect(read.fictional).toBe('renee')
  })

  test("RC3: Dana in each of the six request statuses reads and replays to the PRD's Dana rows", () => {
    const statuses: [TimingStatus, Session, [number, number, number | null]][] = [
      ['drafted', danaDrafted20Session, [3300, -3700, 11]],
      ['asked', danaAsked37Session, [3300, -3700, 11]],
      ['refused', danaRefused37Session, [3300, -3700, 11]],
      ['noAnswer', danaNoAnswer37Session, [3300, -3700, 11]],
      ['agreedInFull', danaAgreed20Session, [5300, -1700, 13]],
      ['agreedInPart', danaPartAgreed20Session, [5300, -1700, 13]],
    ]
    for (const [status, session, [day7, day14, short]] of statuses) {
      const values = valuesOf(session)
      expect(values.timingRequests?.[0]?.status).toBe(status)
      const read = readOk(wordsOf(values, 'dana'))
      expect(read.values).toEqual(same(values))
      const result = forecastOfValues(read.values)
      expect(day(result, 7).combined).toEqual({ kind: 'complete', cents: day7 })
      expect(day(result, 14).combined).toEqual({ kind: 'complete', cents: day14 })
      expect(result.firstShortDay?.day ?? null).toBe(short)
      if (short !== null) expect(result.firstShortDay?.cents).toBe(-700)
    }
    const full = forecastOfValues(readOk(wordsOf(valuesOf(danaAgreed37Session), 'dana')).values)
    expect(day(full, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(full, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(full.firstShortDay).toBeNull()
  })

  test('RC4: every amount kind reads back as its own kind; zero is never unknown', () => {
    const known99 = 99_999_999
    for (const cash of [
      known(0),
      known(1),
      known(known99),
      known(14001),
      { kind: 'unknown' },
      { kind: 'notEntered' },
    ] as Amount[]) {
      const back = roundTrip(base({ cash }))
      expect(back.cash).toEqual(cash)
    }
    const noCard = roundTrip(base({ card: { kind: 'notApplicable' }, cardAccess: null }))
    expect(noCard.card).toEqual({ kind: 'notApplicable' })
    expect(roundTrip(base({ cash: known(0) })).cash).toEqual({ kind: 'known', cents: 0 })
    expect(roundTrip(base({ cash: { kind: 'unknown' } })).cash).toEqual({ kind: 'unknown' })
  })

  test('RC5: cash of $140.00 takes the whole-dollar form and $140.01 the cents form', () => {
    const whole = resumeBody(base({ cash: known(14000) }), null)
    const cents = resumeBody(base({ cash: known(14001) }), null)
    expect(whole).not.toBeNull()
    expect(cents).not.toBeNull()
    // 140 dollars is 8 bits wide and 14,001 cents is 14 bits wide.
    expect((cents?.length ?? 0) - (whole?.length ?? 0)).toBe(6)
    expect(roundTrip(base({ cash: known(14000) })).cash).toEqual(known(14000))
    expect(roundTrip(base({ cash: known(14001) })).cash).toEqual(known(14001))
  })

  test('RC6: incomes round trip with absent keys still absent', () => {
    expect(roundTrip(base()).income).toBeNull()
    const plain = roundTrip(base({ income: pay() }))
    expect(plain.income).toEqual(pay())
    expect(plain.income).not.toHaveProperty('source')
    expect(plain.income).not.toHaveProperty('repeats')
    expect(plain).not.toHaveProperty('moreIncome')
    const sources = ['job', 'socialSecurity', 'unemployment', 'other'] as const
    const repeats = ['once', 'weekly', 'everyTwoWeeks', 'monthly'] as const
    const each = sources.map((source, at) => pay({ source, repeats: repeats[at] ?? 'once' }))
    const [first, ...more] = each
    expect(roundTrip(base({ income: first ?? null, moreIncome: more })).moreIncome).toEqual(more)
    const six = Array.from({ length: 6 }, (_, at) =>
      pay({ amount: known(1000 + at), method: at % 2 === 0 ? 'cash' : 'check' }),
    )
    const back = roundTrip(base({ income: six[0] ?? null, moreIncome: six.slice(1) }))
    expect(back.moreIncome?.at(-1)).toEqual(six[5])
    const unknownDays = roundTrip(
      base({ income: pay({ expectedOn: { kind: 'unknown' }, usableOn: { kind: 'unknown' } }) }),
    )
    expect(unknownDays.income?.expectedOn).toEqual({ kind: 'unknown' })
    expect(unknownDays.income?.usableOn).toEqual({ kind: 'unknown' })
  })

  test('RC7: monthly, daily and undated costs keep their dates and their day of the month only where paper has it', () => {
    const values = base({
      planStart: '2026-02-20',
      planLength: 60,
      countedOn: '2026-02-20',
      costs: [
        cost(9, { schedule: { kind: 'monthly', first: '2026-02-28', dayOfMonth: 31 } }),
        cost(10, { schedule: { kind: 'monthly', first: '2026-03-31', last: '2026-05-31' } }),
        cost(11, { schedule: { kind: 'monthly', first: '2026-02-20' } }),
        cost(12, { schedule: { kind: 'daily', first: '2026-02-22', last: { kind: 'date', date: '2026-03-02' } } }),
        cost(13, { schedule: { kind: 'daily', first: '2026-02-20', last: { kind: 'planEnd' } } }),
        cost(14, { schedule: { kind: 'noDate' } }),
      ],
    })
    const back = roundTrip(values)
    expect(back.costs[0]?.schedule).toEqual({ kind: 'monthly', first: '2026-02-28', dayOfMonth: 31 })
    expect(back.costs[1]?.schedule).not.toHaveProperty('dayOfMonth')
    expect(back.costs[2]?.schedule).not.toHaveProperty('last')
  })

  test('RC8: still-owed days and three withdrawals with an unknown fee', () => {
    const values = base({
      costs: [
        cost(9, {
          schedule: { kind: 'once', on: '2026-11-28' },
          stillOwed: [
            { date: '2026-11-28', on: '2026-12-03' },
            { date: '2026-11-21', on: '2026-12-05' },
          ],
        }),
      ],
      withdrawals: [
        { on: START, cashReceived: 10000, fee: known(200) },
        { on: '2026-12-02', cashReceived: 5000, fee: { kind: 'unknown' } },
        { on: '2026-12-03', cashReceived: 5050, fee: known(0) },
      ],
    })
    expect(roundTrip(values).withdrawals).toEqual(values.withdrawals)
  })

  test('RC9: bank accounts: one, the other, both, counted or not, none stays absent', () => {
    const checking = { amount: known(25000), counted: true }
    const savings = { amount: { kind: 'unknown' } as Amount, counted: false }
    expect(roundTrip(base({ bank: { checking } })).bank).toEqual({ checking })
    expect(roundTrip(base({ bank: { savings } })).bank).toEqual({ savings })
    expect(roundTrip(base({ bank: { checking, savings } })).bank).toEqual({ checking, savings })
    expect(
      roundTrip(base({ bank: { checking: { ...checking, counted: false }, savings: { ...savings, counted: true } } }))
        .bank,
    ).toEqual({
      checking: { ...checking, counted: false },
      savings: { ...savings, counted: true },
    })
    expect(roundTrip(base())).not.toHaveProperty('bank')
  })

  test('RC10: names, preset or typed, read back letter for letter; a preset is shorter than the same name typed', () => {
    for (const label of [
      'Food',
      'Credit card minimum',
      'Release card fee',
      'Rides to work',
      'x'.repeat(60),
      'Café — rent #2',
      '',
    ]) {
      expect(roundTrip(base({ costs: [cost(9, { label })] })).costs[0]?.label).toBe(label)
    }
    const preset = resumeBody(base({ costs: [cost(9, { label: 'Food' })] }), null)
    // The same letters, with one more, are typed: 'Food ' is not a preset.
    const typed = resumeBody(base({ costs: [cost(9, { label: 'Food ' })] }), null)
    expect(preset?.length ?? 0).toBeLessThan(typed?.length ?? 0)
  })

  test('RC11: action summaries: route, channel and response kind; line numbers follow the cost lines', () => {
    const values = base({ costs: [cost(9)] })
    const first = returnLineNumbers(values).next
    const channels = ['online', 'phone', 'mail', 'fax', 'in-person', 'paper-form']
    const actions: ReturnAction[] = [
      ...channels.map((channel, at): ReturnAction => ({
        line: first + at,
        subject: 'assistance',
        routeId: 'california',
        channel,
        started: fact(true, '2026-12-02'),
        submitted: fact(false, null),
        evidenceHeld: at % 2 === 0,
        verificationRequested: fact(false, null),
        response: fact(false, null),
        issued: 'no',
        usable: 'unknown',
        access: 'notApplicable',
      })),
      {
        line: first + channels.length,
        subject: 'cardBalanceReturn',
        routeId: null,
        channel: null,
        started: fact(true, START),
        submitted: fact(true, START),
        evidenceHeld: true,
        verificationRequested: fact(true, '2026-12-03'),
        response: fact(true, '2026-12-05'),
        responseKind: 'notApproved',
        issued: 'yes',
        usable: 'yes',
        access: 'available',
      },
    ]
    const back = roundTrip({ ...values, actionSummaries: actions })
    expect(back.actionSummaries?.map((entry) => entry.line)).toEqual(actions.map((entry) => entry.line))
    expect(back.actionSummaries?.[0]).not.toHaveProperty('responseKind')
    expect(back.actionSummaries?.at(-1)?.responseKind).toBe('notApproved')
    const firstAction = actions[0]
    if (firstAction === undefined) throw new Error('no action')
    for (const kind of ['approved', 'notApproved', 'other'] as const) {
      const one = { ...firstAction, responseKind: kind, response: fact(true, null) }
      expect(roundTrip({ ...values, actionSummaries: [one] }).actionSummaries?.[0]?.responseKind).toBe(kind)
    }
    const elsewhere = { ...firstAction, routeId: 'somewhere-else', channel: 'directory' }
    expect(roundTrip({ ...values, actionSummaries: [elsewhere] }).actionSummaries?.[0]?.channel).toBe('directory')
  })

  test('RC12: an action summary whose route id is not in the table cannot be coded', () => {
    const odd: ReturnAction = {
      line: 9,
      subject: 'assistance',
      routeId: 'ca-alameda',
      channel: null,
      started: { reported: false, on: { kind: 'unknown' } },
      submitted: { reported: false, on: { kind: 'unknown' } },
      evidenceHeld: false,
      verificationRequested: { reported: false, on: { kind: 'unknown' } },
      response: { reported: false, on: { kind: 'unknown' } },
      issued: 'unknown',
      usable: 'unknown',
      access: 'notApplicable',
    }
    expect(encodeResume({ ...base(), actionSummaries: [odd] }, null)).toEqual({ ok: false, reason: 'unknownId' })
    expect(
      encodeResume(
        { ...base(), actionSummaries: [{ ...odd, routeId: 'california', channel: 'carrier-pigeon' }] },
        null,
      ),
    ).toEqual({
      ok: false,
      reason: 'unknownId',
    })
  })

  test('RC13: a plan starting outside 2026-01-01 to 2048-06-05 cannot be coded; the two ends can', () => {
    expect(encodeResume(base({ planStart: '2025-12-31', countedOn: '2025-12-31' }), null)).toEqual({
      ok: false,
      reason: 'dateOutOfRange',
    })
    expect(encodeResume(base({ planStart: '2048-06-06', countedOn: '2048-06-06' }), null)).toEqual({
      ok: false,
      reason: 'dateOutOfRange',
    })
    for (const start of ['2026-01-01', '2048-06-05']) {
      roundTrip(
        base({ planStart: start, countedOn: start, costs: [cost(9, { schedule: { kind: 'once', on: start } })] }),
      )
    }
    expect(encodeResume(base({ costs: [cost(9, { schedule: { kind: 'once', on: '2050-01-01' } })] }), null)).toEqual({
      ok: false,
      reason: 'dateOutOfRange',
    })
  })

  test('RC14: a day 0, 255 days from the first day uses the short form; 256 and before use the long form', () => {
    const zero = lengthWith(START)
    expect(lengthWith('2027-08-13')).toBe(zero) // 255 days after 2026-12-01
    expect(lengthWith('2027-08-14')).toBe(zero + 5) // 256 days
    expect(lengthWith('2026-11-30')).toBe(zero + 5) // one before
    for (const on of [START, '2027-08-13', '2027-08-14', '2026-11-30']) {
      expect(roundTrip(base({ costs: [cost(9, { schedule: { kind: 'once', on } })] })).costs[0]?.schedule).toEqual({
        kind: 'once',
        on,
      })
    }
  })

  test('RC15: values that need more than 63 lines cannot be coded', () => {
    const costs = Array.from({ length: 40 }, (_, at) => cost(9 + at, { label: `Typed cost number ${at}` }))
    expect(encodeResume(base({ costs }), null)).toEqual({ ok: false, reason: 'tooBig' })
    expect(encodeResume(base({ costs: Array.from({ length: 80 }, (_, at) => cost(9 + at)) }), null)).toEqual({
      ok: false,
      reason: 'tooBig',
    })
  })

  test('RC16: every code is a whole number of lines of four words, and these lengths are measured', () => {
    const dana = wordsOf(danaValues, 'dana')
    const renee = wordsOf(reneeValues, 'renee')
    const heavyWords = wordsOf(heavy(), null)
    for (const words of [dana, renee, heavyWords]) expect(words.length % WORDS_PER_LINE).toBe(0)
    process.stdout.write(
      `resume code lengths: Dana ${dana.length} words, Renee ${renee.length}, heavy ${heavyWords.length}\n`,
    )
    expect(dana.length).toBeLessThanOrEqual(40)
    expect(dana.length / WORDS_PER_LINE).toBeLessThanOrEqual(10)
    expect(renee.length).toBeLessThanOrEqual(28)
    expect(heavyWords.length).toBeLessThanOrEqual(116)
    expect([dana.length, renee.length, heavyWords.length]).toEqual([36, 20, 88])
  })

  test('RC17: 2,000 generated values each decode equal to themselves', () => {
    // A generated value that needs more than 63 lines cannot be coded (RC15), so the next seed is taken in its place:
    // every one of the 2,000 that are checked is coded and read back, and the seeds passed over are counted exactly.
    let checked = 0
    let skipped = 0
    for (let seed = 1; checked < 2000; seed++) {
      const { values, fictional } = generated(seed)
      const code = encodeResume(values, fictional)
      if (!code.ok) {
        expect(code.reason).toBe('tooBig')
        skipped++
        continue
      }
      checked++
      const read = readOk(code.words)
      expect(read.values).toEqual(same(values))
      expect(read.fictional).toBe(fictional)
    }
    expect(skipped).toBe(0)
  })

  test("RC18: Dana's and Renee's golden codes are pinned as literal words", () => {
    // Provisional until the owner has read the word list (ticket 60, decision 15): one re-pin is allowed after the
    // owner's word. After that these literals are never regenerated.
    const dana = GOLDEN_DANA.split(' ')
    const renee = GOLDEN_RENEE.split(' ')
    const readDana = readOk(dana)
    expect(readDana.values).toEqual(same(danaValues))
    expect(readDana.fictional).toBe('dana')
    const readRenee = readOk(renee)
    expect(readRenee.values).toEqual(same(reneeValues))
    expect(readRenee.fictional).toBe('renee')
    expect(wordsOf(danaValues, 'dana')).toEqual(dana)
    expect(wordsOf(reneeValues, 'renee')).toEqual(renee)
  })

  test('RC19: a padding bit that is 1 and a fictional mark of 3 both read as unreadable, with no values', () => {
    const body = resumeBody(danaValues, 'dana') ?? []
    const words = wordsOf(danaValues, 'dana')
    const stream = resumeStream(words)
    const paddingAt = 10 + body.length
    expect(stream.length - paddingAt).toBeGreaterThan(0)
    const flipped = [...stream]
    flipped[paddingAt] = 1
    const padded = decodeResume(wordsOfStream(flipped))
    expect(padded).toEqual({ ok: false, reason: 'unreadable' })
    const marked = [...stream]
    marked[10] = 1
    marked[11] = 1
    expect(decodeResume(wordsOfStream(marked))).toEqual({ ok: false, reason: 'unreadable' })
  })

  test('RC20: the fictional mark is carried outside the values', () => {
    const none = wordsOf(danaValues, null)
    const marked = wordsOf(danaValues, 'dana')
    expect(readOk(none).values).toEqual(readOk(marked).values)
    expect(readOk(none).fictional).toBeNull()
    expect(readOk(marked).fictional).toBe('dana')
    expect(none).not.toEqual(marked)
  })
})

// ---------------------------------------------------------------- the check

const kindOf = (words: readonly string[]): Judgement['kind'] => judgeNumbers(numbersOf(words)).kind
const judged = (words: readonly string[]): Judgement => judgeNumbers(numbersOf(words))

const codes: [string, string[]][] = [
  ['Dana', wordsOf(danaValues, 'dana')],
  ['Renee', wordsOf(reneeValues, 'renee')],
  ['the heavy plan', wordsOf(heavy(), null)],
]

describe('the check', () => {
  test('RK1: every single wrong word is caught and points at its line', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length; at++) {
        const line = Math.floor(at / WORDS_PER_LINE) + 1
        for (let other = 0; other < 1024; other++) {
          if (other === numbers[at]) continue
          const changed = [...numbers]
          changed[at] = other
          const found = judgeNumbers(changed)
          if (line === 1) {
            expect(found.kind).toBe('firstLine')
          } else {
            expect(found).toEqual({ kind: 'lines', bad: [line] })
          }
        }
      }
    }
  })

  test('RK2: two neighbouring words swapped in a line: at least 99 percent are caught', () => {
    let swaps = 0
    let missed = 0
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length; at++) {
        if (at % WORDS_PER_LINE === 3) continue
        if (numbers[at] === numbers[at + 1]) continue
        swaps++
        const changed = [...numbers]
        changed[at] = numbers[at + 1] ?? 0
        changed[at + 1] = numbers[at] ?? 0
        if (judgeNumbers(changed).kind === 'read') missed++
      }
    }
    process.stdout.write(`resume code swaps: ${missed} of ${swaps} neighbouring swaps in a line were not caught\n`)
    expect(missed / swaps).toBeLessThan(0.01)
  })

  test('RK3: two whole lines swapped (not line 1) are caught and both are named', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const lines = numbers.length / WORDS_PER_LINE
      for (let a = 2; a <= lines; a++) {
        for (let b = a + 1; b <= lines; b++) {
          const changed = [...numbers]
          for (let place = 0; place < WORDS_PER_LINE; place++) {
            changed[(a - 1) * WORDS_PER_LINE + place] = numbers[(b - 1) * WORDS_PER_LINE + place] ?? 0
            changed[(b - 1) * WORDS_PER_LINE + place] = numbers[(a - 1) * WORDS_PER_LINE + place] ?? 0
          }
          expect(judgeNumbers(changed)).toEqual({ kind: 'lines', bad: [a, b] })
        }
      }
    }
  })

  test('RK4: a middle line left out says where the gap is and shows no line mismatch', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const lines = numbers.length / WORDS_PER_LINE
      for (let gap = 2; gap < lines; gap++) {
        const changed = numbers.filter((_, at) => Math.floor(at / WORDS_PER_LINE) + 1 !== gap)
        expect(judgeNumbers(changed)).toEqual({ kind: 'fewer', total: lines, have: lines - 1, from: gap })
      }
    }
  })

  test('RK5: a line typed twice is more words than the code has', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const lines = numbers.length / WORDS_PER_LINE
      for (let line = 1; line <= lines; line++) {
        const at = (line - 1) * WORDS_PER_LINE
        const doubled = [...numbers.slice(0, at + WORDS_PER_LINE), ...numbers.slice(at)]
        expect(judgeNumbers(doubled)).toEqual({ kind: 'more', total: lines })
      }
    }
  })

  test('RK6: the last line left out, or cut to one or three words', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const lines = numbers.length / WORDS_PER_LINE
      const cut = (keep: number) => numbers.slice(0, numbers.length - WORDS_PER_LINE + keep)
      expect(judgeNumbers(cut(0))).toEqual({ kind: 'fewer', total: lines, have: lines - 1, from: lines })
      expect(judgeNumbers(cut(1))).toEqual({ kind: 'shortLine', line: lines, have: 1 })
      expect(judgeNumbers(cut(3))).toEqual({ kind: 'shortLine', line: lines, have: 3 })
    }
  })

  test('RK7: a changed line 1 is the only line named', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const changed = [...numbers]
      changed[1] = ((changed[1] ?? 0) + 1) % 1024
      expect(judgeNumbers(changed)).toEqual({ kind: 'firstLine' })
    }
  })

  test('RK8: a later version is refused before any count; three words of version 1 is a short line 1', () => {
    const numbers = numbersOf(wordsOf(danaValues, 'dana'))
    const lines = headerOf(numbers[0] ?? 0).lines
    const later = withChecks([2 * 64 + 5, 1, 2, 0], 1)
    expect(headerOf(later[0] ?? 0)).toEqual({ version: 2, lines: 5 })
    expect(kindOf(wordsOfNumbers(later))).toBe('later')
    // Version 2 with the words of a version 1 code of another length: still only "later".
    const mixed = withChecks([2 * 64 + lines, ...numbers.slice(1, 8)], 2)
    expect(kindOf(wordsOfNumbers(mixed))).toBe('later')
    expect(judgeNumbers(numbers.slice(0, 3))).toEqual({ kind: 'short', have: 3 })
  })
})

const withVersion = (version: number): string[] => {
  const numbers = numbersOf(wordsOf(danaValues, 'dana'))
  const { lines } = headerOf(numbers[0] ?? 0)
  const changed = [...numbers]
  changed[0] = version * 64 + lines
  return wordsOfNumbers(withChecks(changed, lines))
}

describe('the version', () => {
  test('RV1: version 0 with every check right is an earlier version, and nothing else is said', () => {
    expect(judged(withVersion(0))).toEqual({ kind: 'earlier' })
  })

  test('RV2: versions 2 and 15 are a different version', () => {
    expect(judged(withVersion(2))).toEqual({ kind: 'later' })
    expect(judged(withVersion(15))).toEqual({ kind: 'later' })
  })

  test('RV3: version 1 reads', () => {
    expect(judged(withVersion(1)).kind).toBe('read')
  })

  test('RV4: lines that all match but data cut short: three costs promised, bits for none, cannot be read', () => {
    // mark 0, plan start, length 14, counted day, cash $0, no card, no bank, no withdrawals, no incomes, then "3 costs".
    const body = [
      ...bitsOf(0, 2),
      ...bitsOf(334, 13),
      ...bitsOf(13, 8),
      ...bitsOf(0, 9),
      ...bitsOf(0, 8),
      ...bitsOf(3, 2),
      ...bitsOf(0, 2),
      ...bitsOf(0, 2),
      ...bitsOf(0, 2),
      ...bitsOf(3, 2),
      ...bitsOf(0, 6),
    ]
    const lines = Math.ceil((10 + body.length) / 30)
    const stream = [...bitsOf(1, 4), ...bitsOf(lines, 6), ...body]
    while (stream.length < lines * 30) stream.push(0)
    const words = wordsOfStream(stream)
    expect(decodeResume(words)).toEqual({ ok: false, reason: 'unreadable' })
  })

  test('RV5: a code that says it has 0 lines, with its line 1 check right, cannot be read', () => {
    const numbers = withChecks([1 * 64 + 0, 5, 6, 0], 1)
    const found = decodeResume(wordsOfNumbers(numbers))
    expect(found).toEqual({ ok: false, reason: 'unreadable' })
  })
})

describe('the words', () => {
  test('the list has the number of every word it holds', () => {
    for (const [at, word] of RESUME_WORDS.entries()) {
      expect(resumeWordNumber(word)).toBe(at)
      expect(resumeWord(at)).toBe(word)
    }
    expect(resumeWordNumber('zzzzzz')).toBeNull()
  })

  test('a code whose words are not all on the list is not read', () => {
    expect(decodeResume(['frame', 'zzzzzz', 'millpond', 'banana'])).toEqual({ ok: false, reason: 'unlisted' })
  })
})

const GOLDEN_DANA =
  'banyan dogwood jonquil nutria papyrus agate meteor teapot bold listen grow octave noble aspen deep thimble bright plate agate tambour bracket marjoram amber fuchsia caribou abalone flour tame bakery jasper acacia mirror arctic abalone abalone field'
const GOLDEN_RENEE =
  'bamboo lounge jonquil steady papyrus agate nuthatch brick agate parcel fresh mulch dustpan griffin pipit hangar alert carpet abalone veranda'
