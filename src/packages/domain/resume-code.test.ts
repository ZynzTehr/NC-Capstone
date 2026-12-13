// Unit suite resume-code: rows RC1 to RC20, RK1 to RK9 and RV1 to RV6 of ticket 60, for the 18-word form of 2026-12-07 (lines of
// five data words and a check word, a short last line, and the tighter packing). Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { addDays } from './dates'
import {
  danaAgreed20Session,
  danaAgreed37Session,
  danaAsked37Session,
  danaDrafted20Session,
  prdDanaSession,
  danaNoAnswer37Session,
  danaPartAgreed20Session,
  danaRefused37Session,
  reneeConfirmedSession,
  reneeExampleSession,
} from './fixtures'
import { forecast } from './forecast'
import {
  checkWordOf,
  dataWordsOf,
  decodeResume,
  encodeResume,
  frameOf,
  headerOf,
  judgeNumbers,
  resumeBody,
  resumeStream,
  resumeWord,
  resumeWordNumber,
  wordsOfStream,
  DATA_PER_LINE,
  RESUME_NAMES,
  RESUME_VERSION,
  WORDS_PER_LINE,
  type Judgement,
} from './resume-code'
import { RESUME_WORDS } from './resume-words'
import { fromReturnValues, returnLineNumbers, toReturnValues } from './return-values'
import type { ReturnAction, ReturnCost, ReturnSchedule, ReturnValues } from './return-values'
import { toForecastInput } from './to-forecast-input'
import type { Amount, ExampleId, ForecastResult, IncomeExpectation, LocalDate, Session, TimingStatus } from './types'

/** The number of lines of a whole code, the data words in its last line and its data words. */
const shapeOf = (numbers: readonly number[]): { lines: number; lastData: number; data: number } => {
  const data = dataWordsOf(numbers)
  const lines = Math.ceil(data / DATA_PER_LINE)
  return { lines, lastData: data - (lines - 1) * DATA_PER_LINE, data }
}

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

/** The numbers of the code with every check word made right again, for a code of `data` data words. */
function withChecks(numbers: number[], data: number): number[] {
  const out = [...numbers]
  const lines = Math.ceil(data / DATA_PER_LINE)
  for (let line = 1; line <= lines; line++) {
    const own = line < lines ? DATA_PER_LINE : data - (lines - 1) * DATA_PER_LINE
    const at = (line - 1) * WORDS_PER_LINE
    out[at + own] = checkWordOf(out.slice(at, at + own), line, data)
  }
  return out
}
const wordsOfNumbers = (numbers: readonly number[]): string[] => numbers.map(resumeWord)
const bitsOf = (value: number, width: number): number[] =>
  Array.from({ length: width }, (_, place) => Math.floor(value / 2 ** (width - 1 - place)) % 2)

// ---------------------------------------------------------------- the rows

const danaValues = valuesOf(prdDanaSession)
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
    // Whole dollars: 0, the 4-bit width and 7 bits below the top bit of 140 (8 wide) = 12 bits. With cents: 10, the 4-bit
    // width and 13 bits below the top bit of 14,001 (14 wide) = 19 bits.
    expect((cents?.length ?? 0) - (whole?.length ?? 0)).toBe(7)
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

  test('RC14: a day near the plan is 5 bits, a day up to 255 away 10, any other 15; each reads back', () => {
    const near = lengthWith(START)
    expect(lengthWith('2026-12-16')).toBe(near) // day 15, the last of the 4-bit form for a 14-day plan
    expect(lengthWith('2026-12-17')).toBe(near + 5) // day 16: 2 + 8 bits instead of 1 + 4
    expect(lengthWith('2027-08-13')).toBe(near + 5) // 255 days after 2026-12-01
    expect(lengthWith('2027-08-14')).toBe(near + 10) // 256 days: 2 + 13 bits
    expect(lengthWith('2026-11-30')).toBe(near + 10) // one before
    for (const on of [START, '2026-12-16', '2026-12-17', '2027-08-13', '2027-08-14', '2026-11-30']) {
      expect(roundTrip(base({ costs: [cost(9, { schedule: { kind: 'once', on } })] })).costs[0]?.schedule).toEqual({
        kind: 'once',
        on,
      })
    }
  })

  test('RC15: values that need more than 63 lines cannot be coded; the largest that fits reads back', () => {
    const costs = Array.from({ length: 200 }, (_, at) => cost(9 + at, { label: `Typed cost number ${at}` }))
    expect(encodeResume(base({ costs }), null)).toEqual({ ok: false, reason: 'tooBig' })
    expect(encodeResume(base({ costs: Array.from({ length: 400 }, (_, at) => cost(9 + at)) }), null)).toEqual({
      ok: false,
      reason: 'tooBig',
    })
    // Find the most costs that fit, and read that code back: it has 63 lines or close to it.
    let fits = 0
    for (let count = 1; count < 400; count++) {
      const code = encodeResume(base({ costs: Array.from({ length: count }, (_, at) => cost(9 + at)) }), null)
      if (!code.ok) break
      fits = count
    }
    expect(fits).toBeGreaterThan(40)
    const values = base({ costs: Array.from({ length: fits }, (_, at) => cost(9 + at)) })
    const code = encodeResume(values, null)
    expect(code.ok).toBe(true)
    if (code.ok) {
      expect(code.lines.length).toBeLessThanOrEqual(63)
      expect(readOk(code.words).values).toEqual(same(values))
    }
  })

  test('RC16: Dana is 18 words in 3 lines, Renee 12 in 2, and the heavy plan 58 in 10', () => {
    const dana = wordsOf(danaValues, 'dana')
    const renee = wordsOf(reneeValues, 'renee')
    const heavyWords = wordsOf(heavy(), null)
    expect(Math.ceil(dana.length / WORDS_PER_LINE)).toBe(3)
    expect(Math.ceil(renee.length / WORDS_PER_LINE)).toBe(2)
    expect(Math.ceil(heavyWords.length / WORDS_PER_LINE)).toBe(10)
    expect([dana.length, renee.length, heavyWords.length]).toEqual([18, 12, 58])
  })

  test('RC17: 2,000 generated values each decode equal to themselves', () => {
    // A generated value that needs more than 63 lines cannot be coded (RC15), so the next seed is taken in its place:
    // every one of the 2,000 that are checked is coded and read back, and the seeds passed over are counted exactly.
    let checked = 0
    let skipped = 0
    let escapes = 0
    for (let seed = 1; checked < 2000; seed++) {
      const { values, fictional } = generated(seed)
      const code = encodeResume(values, fictional)
      if (!code.ok) {
        expect(code.reason).toBe('tooBig')
        skipped++
        continue
      }
      checked++
      const data = code.words.length - code.lines.length
      if (data >= 63) escapes++
      const read = readOk(code.words)
      expect(read.values).toEqual(same(values))
      expect(read.fictional).toBe(fictional)
    }
    expect(skipped).toBe(0)
    expect(escapes).toBeGreaterThan(0)
  })

  test("RC18: Dana's and Renee's golden codes are pinned as literal words", () => {
    // Re-pinned on 2026-12-07 when the owner chose the shorter code (option C), and once more the same day when the fictional
    // mark widened from 2 bits to 4 for the six new example people (ticket 63): version 1 was never deployed and no reader of
    // an earlier form is kept. The word list and its hash (RW4) are unchanged. These literals are never regenerated after this.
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

  test('RC19: a padding bit that is 1 and a fictional mark of 11 to 15 all read as unreadable, with no values', () => {
    // Renee's code, not Dana's: with the 4-bit mark Dana's values fill her 13 data words with no padding bit left.
    const body = resumeBody(reneeValues, 'renee') ?? []
    const words = wordsOf(reneeValues, 'renee')
    const stream = resumeStream(words)
    const paddingAt = 10 + body.length
    expect(stream.length - paddingAt).toBeGreaterThan(0)
    const flipped = [...stream]
    flipped[paddingAt] = 1
    const padded = decodeResume(wordsOfStream(flipped))
    expect(padded).toEqual({ ok: false, reason: 'unreadable' })
    // The mark is 4 bits, right after word 1's 10 bits of header. 0 is none and 1 to 10 are the ten example people.
    for (let mark = 11; mark <= 15; mark++) {
      const marked = [...stream]
      for (const [at, bit] of bitsOf(mark, 4).entries()) marked[10 + at] = bit
      expect(decodeResume(wordsOfStream(marked)), `mark ${mark}`).toEqual({ ok: false, reason: 'unreadable' })
    }
  })

  test('RC21: the mark is 4 bits and each example person has its own number, 1 to 10', () => {
    const people: readonly ExampleId[] = [
      'dana',
      'renee',
      'alma',
      'tomas',
      'wendell',
      'noor',
      'lena',
      'gus',
      'john',
      'payday',
    ]
    for (const [at, person] of people.entries()) {
      const words = wordsOf(danaValues, person)
      const stream = resumeStream(words)
      expect(stream.slice(10, 14), person).toEqual(bitsOf(at + 1, 4))
      const read = readOk(words)
      expect(read.fictional, person).toBe(person)
      expect(read.values, person).toEqual(same(danaValues))
    }
    expect(resumeStream(wordsOf(danaValues, null)).slice(10, 14)).toEqual([0, 0, 0, 0])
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

/** A plan with 10 typed costs: more than 63 data words, so the header of word 1 says "63 or more" and word 2 the rest. */
const bigValues = (): ReturnValues =>
  base({ costs: Array.from({ length: 10 }, (_, at) => cost(9 + at, { label: `Typed cost number ${at}` })) })

const codes: [string, string[]][] = [
  ['Dana', wordsOf(danaValues, 'dana')],
  ['Renee', wordsOf(reneeValues, 'renee')],
  ['the heavy plan', wordsOf(heavy(), null)],
  ['a big plan (the escape header)', wordsOf(bigValues(), null)],
]

/** The words of line `line` (from 1) in a code of these numbers: where it starts and how many data words it has. */
const lineOf = (numbers: readonly number[], line: number): { start: number; data: number } => {
  const { lines, lastData } = shapeOf(numbers)
  return { start: (line - 1) * WORDS_PER_LINE, data: line < lines ? DATA_PER_LINE : lastData }
}
const isCheckPlace = (numbers: readonly number[], at: number): boolean => {
  const line = Math.floor(at / WORDS_PER_LINE) + 1
  const own = lineOf(numbers, line)
  return at === own.start + own.data
}

describe('the check', () => {
  test('RK0: the big plan has 63 or more data words, and every other code has fewer', () => {
    const sizes = codes.map(([, words]) => shapeOf(numbersOf(words)).data)
    expect(sizes[3]).toBeGreaterThanOrEqual(63)
    expect(Math.max(...sizes.slice(0, 3))).toBeLessThan(63)
    expect(readOk(codes[3]?.[1] ?? []).values).toEqual(same(bigValues()))
  })

  test('RK1: every single wrong word is caught and points at its line', () => {
    let tried = 0
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length; at++) {
        const line = Math.floor(at / WORDS_PER_LINE) + 1
        for (let other = 0; other < 1024; other++) {
          if (other === numbers[at]) continue
          const changed = [...numbers]
          changed[at] = other
          const found = judgeNumbers(changed)
          tried++
          if (line === 1) {
            expect(found.kind).toBe('firstLine')
          } else {
            expect(found).toEqual({ kind: 'lines', bad: [line] })
          }
        }
      }
    }
    expect(tried).toBeGreaterThan(100_000)
  })

  test('RK2: two neighbouring words swapped in a line: at least 99 percent are caught', () => {
    let swaps = 0
    let missed = 0
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length - 1; at++) {
        if (isCheckPlace(numbers, at)) continue
        if (numbers[at] === numbers[at + 1]) continue
        swaps++
        const changed = [...numbers]
        changed[at] = numbers[at + 1] ?? 0
        changed[at + 1] = numbers[at] ?? 0
        if (judgeNumbers(changed).kind === 'read') missed++
      }
    }
    expect(missed / swaps).toBeLessThan(0.01)
  })

  test('RK3: two whole lines swapped (not line 1, not a short last line) are caught and both are named', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const { lines, lastData } = shapeOf(numbers)
      const full = lastData === DATA_PER_LINE ? lines : lines - 1
      for (let a = 2; a <= full; a++) {
        for (let b = a + 1; b <= full; b++) {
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
      const { lines, lastData } = shapeOf(numbers)
      for (let gap = 2; gap < lines; gap++) {
        const changed = numbers.filter((_, at) => Math.floor(at / WORDS_PER_LINE) + 1 !== gap)
        const found = judgeNumbers(changed)
        if (gap === lines - 1 && lastData < DATA_PER_LINE) {
          // The short last line now stands where the gap was and is plainly short.
          expect(found).toEqual({ kind: 'shortLine', line: gap, have: lastData + 1, need: DATA_PER_LINE + 1 })
        } else {
          expect(found).toEqual({ kind: 'fewer', total: lines, have: lines - 1, from: gap })
        }
      }
    }
  })

  test('RK5: a line typed twice is more words than the code has', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const { lines } = shapeOf(numbers)
      for (let line = 1; line <= lines; line++) {
        const own = lineOf(numbers, line)
        const end = own.start + own.data + 1
        const doubled = [...numbers.slice(0, end), ...numbers.slice(own.start)]
        expect(judgeNumbers(doubled)).toEqual({ kind: 'more', total: lines })
      }
    }
  })

  test('RK6: the last line left out, or cut to any number of its words', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      const { lines, lastData } = shapeOf(numbers)
      const cut = (keep: number) => numbers.slice(0, numbers.length - (lastData + 1) + keep)
      expect(judgeNumbers(cut(0))).toEqual({ kind: 'fewer', total: lines, have: lines - 1, from: lines })
      for (let keep = 1; keep <= lastData; keep++)
        expect(judgeNumbers(cut(keep))).toEqual({ kind: 'shortLine', line: lines, have: keep, need: lastData + 1 })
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

  test('RK8: a later version is refused before any count; fewer words than a line 1 is a short line 1', () => {
    const numbers = numbersOf(wordsOf(danaValues, 'dana'))
    const data = shapeOf(numbers).data
    const later = withChecks([(RESUME_VERSION + 1) * 64 + 5, ...[1, 2, 3, 4].slice(0, DATA_PER_LINE - 1), 0], data)
    expect(headerOf(later[0] ?? 0)).toEqual({ version: RESUME_VERSION + 1, count: 5 })
    expect(kindOf(wordsOfNumbers(later))).toBe('later')
    // Later again, with the words of a code of another length: still only "later".
    const mixed = withChecks([(RESUME_VERSION + 1) * 64 + data, ...numbers.slice(1, 2 * WORDS_PER_LINE)], data)
    expect(kindOf(wordsOfNumbers(mixed))).toBe('later')
    expect(judgeNumbers(numbers.slice(0, DATA_PER_LINE))).toEqual({ kind: 'short', have: DATA_PER_LINE })
  })

  test('RK9: a code with a word dropped or one added in the middle is never read as a code', () => {
    for (const [, words] of codes) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length; at++) {
        const dropped = numbers.filter((_, place) => place !== at)
        expect(judgeNumbers(dropped).kind).not.toBe('read')
        const added = [...numbers.slice(0, at), 0, ...numbers.slice(at)]
        expect(judgeNumbers(added).kind).not.toBe('read')
      }
    }
  })
})

const withVersion = (version: number): string[] => {
  const numbers = numbersOf(wordsOf(danaValues, 'dana'))
  const { count } = headerOf(numbers[0] ?? 0)
  const changed = [...numbers]
  changed[0] = version * 64 + count
  return wordsOfNumbers(withChecks(changed, shapeOf(numbers).data))
}

describe('the version', () => {
  test('RV1: version 0 with every check right is an earlier version, and nothing else is said', () => {
    expect(judged(withVersion(0))).toEqual({ kind: 'earlier' })
  })

  test('RV2: versions 2 and 15 are a different version', () => {
    expect(judged(withVersion(2))).toEqual({ kind: 'later' })
    expect(judged(withVersion(15))).toEqual({ kind: 'later' })
  })

  test('RV3: this version reads', () => {
    expect(judged(withVersion(RESUME_VERSION)).kind).toBe('read')
  })

  test('RV4: data words that all match but data cut short: three costs promised, bits for none, cannot be read', () => {
    // mark 0, plan start, usual length, counted on the first day, cash $0, card $0 and access 0, no incomes, then "3 costs".
    const body = [
      ...bitsOf(0, 4),
      ...bitsOf(334, 13),
      ...bitsOf(0, 1),
      ...bitsOf(0, 1),
      ...bitsOf(0, 5),
      ...bitsOf(0, 5),
      ...bitsOf(0, 2),
      ...bitsOf(0, 2),
      ...bitsOf(3, 4),
    ]
    // Whatever follows is zero padding of fewer than a line, which is fewer bits than three costs need.
    const frame = frameOf(body.length)
    const stream = [...bitsOf(RESUME_VERSION, 4), ...bitsOf(frame.data, 6), ...body]
    while (stream.length < frame.data * 10) stream.push(0)
    const words = wordsOfStream(stream)
    expect(decodeResume(words)).toEqual({ ok: false, reason: 'unreadable' })
  })

  test('RV5: a code that says it has fewer data words than a line, with its line 1 check right, cannot be read', () => {
    for (const count of Array.from({ length: DATA_PER_LINE }, (_, at) => at)) {
      const numbers = withChecks(
        [RESUME_VERSION * 64 + count, 5, 6, 7, 8].slice(0, DATA_PER_LINE).concat([0]),
        DATA_PER_LINE,
      )
      expect(decodeResume(wordsOfNumbers(numbers))).toEqual({ ok: false, reason: 'unreadable' })
    }
  })

  test('RV6: a short last line in a code that has full lines only cannot be read, and the other way round is a mismatch', () => {
    const numbers = numbersOf(wordsOf(danaValues, 'dana'))
    const { count } = headerOf(numbers[0] ?? 0)
    // One data word more than the code has: the words are all there but line counts and the last line's size differ.
    const grown = [...numbers]
    grown[0] = RESUME_VERSION * 64 + count + 1
    const checked = withChecks(grown, count + 1)
    expect(judgeNumbers(checked).kind).not.toBe('read')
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

// ---------------------------------------------------------------- the reviewer's adversarial cases (2026-12-07)

/** The entry of a list at an index, which must be there. */
function entryAt<T>(list: readonly T[], index: number): T {
  const found = list[index]
  if (found === undefined) throw new Error(`no entry ${index}`)
  return found
}

/** A seeded generator of any session the types allow, odd ones included: every kind and issuer, plans of 1 to 256 days, days
 *  at the edges of each width, names with accents and symbols, and every list at its escape sizes. */
function typeSpace(): () => { values: ReturnValues; fictional: ExampleId | null } {
  let state = 12345
  const rnd = (): number => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  const ri = (low: number, high: number): number => low + Math.floor(rnd() * (high - low + 1))
  const pick = <T>(list: readonly T[]): T => entryAt(list, ri(0, list.length - 1))
  const chance = (p: number): boolean => rnd() < p
  const EPOCH = '2026-01-01'
  const LAST = '2048-06-05'
  const clampDay = (found: string): string => (found < EPOCH ? EPOCH : found > LAST ? LAST : found)
  const cents = (): number => {
    const mode = ri(0, 5)
    if (mode === 0) return 0
    if (mode === 1) return ri(1, 99)
    if (mode === 2) return ri(1, 5000) * 100
    if (mode === 3) return ri(1, 99_999_999)
    if (mode === 4)
      return pick([1, 2, 99, 100, 101, 32767, 32768, 65535, 65536, 99_999_999, 2 ** 31 - 1, 2 ** 31 - 100, 2 ** 30])
    return ri(1, 100000)
  }
  const amount = (
    kinds: readonly Amount['kind'][] = ['known', 'known', 'known', 'unknown', 'notEntered', 'notApplicable'],
  ): Amount => {
    const kind = pick(kinds)
    return kind === 'known' ? known(cents()) : { kind }
  }
  const NAMES = [
    '',
    'a',
    "Mom's rent",
    "Child's school",
    'Rides to work',
    'A'.repeat(60),
    'x y z',
    'Rent/utilities',
    'naïve café',
    '日本語',
    'Food ',
    ' food',
    'FOOD',
    'Bus',
    '0',
    '   ',
    'tab\there',
    'emoji 😀',
    '9'.repeat(60),
    'a-b_c.d,e',
  ]
  const name = (): string =>
    chance(0.5)
      ? pick(RESUME_NAMES)
      : chance(0.5)
        ? pick(NAMES)
        : Array.from({ length: ri(0, 60) }, () => String.fromCharCode(ri(32, 126))).join('')
  const anyDay = (first: string, length: number): string => {
    const mode = ri(0, 7)
    if (mode <= 2) return addDays(first, ri(0, Math.max(0, length - 1)))
    if (mode === 3) return addDays(first, ri(0, 255))
    if (mode === 4) return addDays(first, ri(256, 1000))
    if (mode === 5) return addDays(first, -ri(1, 200))
    if (mode === 6)
      return pick([
        EPOCH,
        LAST,
        addDays(first, 15),
        addDays(first, 16),
        addDays(first, 255),
        addDays(first, 256),
        addDays(first, length - 1),
        addDays(first, length),
      ])
    return addDays(EPOCH, ri(0, 8191))
  }
  const dayOf = (first: string, length: number): string => clampDay(anyDay(first, length))
  const schedule = (first: string, length: number): ReturnSchedule => {
    switch (ri(0, 4)) {
      case 0:
        return { kind: 'noDate' }
      case 1:
        return { kind: 'once', on: dayOf(first, length) }
      case 2:
        return {
          kind: 'daily',
          first: chance(0.5) ? first : dayOf(first, length),
          last: chance(0.5) ? { kind: 'planEnd' } : { kind: 'date', date: dayOf(first, length) },
        }
      default: {
        const start = dayOf(first, length)
        const found: ReturnSchedule = { kind: 'monthly', first: start }
        if (chance(0.4)) found.last = dayOf(first, length)
        if (chance(0.5)) found.dayOfMonth = chance(0.5) ? Number(start.slice(8, 10)) : ri(1, 31)
        return found
      }
    }
  }
  const dateValue = (first: string, length: number) =>
    chance(0.3) ? ({ kind: 'unknown' } as const) : ({ kind: 'known', date: dayOf(first, length) } as const)
  const incomeOf = (first: string, length: number): IncomeExpectation => ({
    amount: amount(),
    expectedOn: dateValue(first, length),
    usableOn: dateValue(first, length),
    method: pick(['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown'] as const),
    confirmed: pick(['yes', 'no', 'unknown'] as const),
    ...(chance(0.5) ? { source: pick(['job', 'socialSecurity', 'unemployment', 'other'] as const) } : {}),
    ...(chance(0.5) ? { repeats: pick(['once', 'weekly', 'everyTwoWeeks', 'monthly'] as const) } : {}),
  })
  const factOf = (first: string, length: number) => ({ reported: chance(0.5), on: dateValue(first, length) })
  return () => {
    const length = chance(0.5) ? 14 : chance(0.5) ? ri(1, 180) : pick([1, 2, 15, 16, 17, 32, 33, 180, 256])
    const first = chance(0.3)
      ? '2026-12-01'
      : chance(0.1)
        ? pick([EPOCH, addDays(LAST, -length - 300)])
        : clampDay(addDays(EPOCH, ri(0, 3000)))
    const cardKind = pick(['known', 'known', 'unknown', 'notEntered', 'notApplicable'] as const)
    const card: Amount = cardKind === 'known' ? known(cents()) : { kind: cardKind }
    const costCount = chance(0.4) ? ri(0, 3) : chance(0.5) ? ri(4, 20) : pick([0, 1, 14, 15, 16, 17, 30])
    const costs: ReturnCost[] = Array.from({ length: costCount }, (_, at) => {
      const permitted = pick(['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown'] as const)
      const found: ReturnCost = {
        line: 9 + at,
        label: name(),
        amount: amount(),
        schedule: schedule(first, length),
        permitted,
        assigned: chance(0.5)
          ? permitted === 'cash' || permitted === 'card' || permitted === 'bank'
            ? permitted
            : 'unassigned'
          : pick(['cash', 'card', 'bank', 'unassigned'] as const),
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
      }
      if (chance(0.3))
        found.stillOwed = Array.from({ length: ri(1, 5) }, () => ({
          date: dayOf(first, length),
          on: dayOf(first, length),
        }))
      return found
    })
    const incomes = Array.from({ length: pick([0, 0, 1, 1, 2, 3, 6]) }, () => incomeOf(first, length))
    const bankMode = ri(0, 3)
    const bank = {
      ...(bankMode === 1 || bankMode === 3 || chance(0.3)
        ? { checking: { amount: amount(['known', 'unknown']), counted: chance(0.5) } }
        : {}),
      ...(bankMode >= 2 || chance(0.3)
        ? { savings: { amount: amount(['known', 'unknown']), counted: chance(0.5) } }
        : {}),
    }
    const hasBank = bankMode !== 0 && (bank.checking !== undefined || bank.savings !== undefined)
    const requests = Array.from({ length: pick([0, 0, 0, 1, 2, 3]) }, () => ({
      line: ri(0, 127),
      status: pick(['drafted', 'asked', 'refused', 'noAnswer', 'agreedInFull', 'agreedInPart'] as const),
      proposed: Array.from({ length: pick([0, 1, 2, 3, 4, 5]) }, () => ({ on: dayOf(first, length), cents: cents() })),
      inEffect: Array.from({ length: pick([0, 1, 2, 3, 4]) }, () => ({
        on: dayOf(first, length),
        cents: cents(),
        paid: chance(0.5),
      })),
    }))
    const values: ReturnValues = {
      planStart: first,
      planLength: length,
      countedOn: chance(0.5) ? first : dayOf(first, length),
      countedTime: null,
      cash: amount(),
      card,
      cardAccess: cardKind === 'notApplicable' ? null : pick(['available', 'unavailable', 'unknown', null] as const),
      withdrawals: Array.from({ length: pick([0, 0, 1, 2, 3, 4, 9]) }, () => ({
        on: dayOf(first, length),
        cashReceived: cents(),
        fee: amount(),
      })),
      income: incomes[0] ?? null,
      ...(incomes.length > 1 ? { moreIncome: incomes.slice(1) } : {}),
      costs,
      ...(requests.length > 0 ? { timingRequests: requests } : {}),
      ...(hasBank ? { bank } : {}),
    }
    const actionCount = pick([0, 0, 0, 1, 2, 6])
    if (actionCount > 0) {
      const next = returnLineNumbers(values).next
      values.actionSummaries = Array.from({ length: actionCount }, (_, at): ReturnAction => {
        const found: ReturnAction = {
          line: next + at,
          subject: pick(['assistance', 'cardBalanceReturn'] as const),
          routeId: pick([null, 'california', 'somewhere-else']),
          channel: pick([null, 'online', 'phone', 'mail', 'fax', 'in-person', 'paper-form', 'directory']),
          started: factOf(first, length),
          submitted: factOf(first, length),
          evidenceHeld: chance(0.5),
          verificationRequested: factOf(first, length),
          response: factOf(first, length),
          issued: pick(['yes', 'no', 'unknown'] as const),
          usable: pick(['yes', 'no', 'unknown'] as const),
          access: pick(['available', 'unavailable', 'unknown', 'notApplicable'] as const),
        }
        if (chance(0.5)) found.responseKind = pick(['approved', 'notApproved', 'other'] as const)
        return found
      })
    }
    return { values, fictional: pick([null, null, 'dana', 'renee'] as const) }
  }
}

/** One cost that is a card minimum, with the name and the issuer given. */
const cardMinimum = (label: string, issuer: ReturnCost['issuer']): ReturnValues =>
  base({ costs: [cost(9, { label, kind: 'currentCardMinimum', issuer })] })
const bodyBits = (values: ReturnValues): number => resumeBody(values, null)?.length ?? 0

describe('the reviewer cases: any session the types allow reads back equal', () => {
  test('RC21: 3,000 type-space sessions, odd ones included, each read back equal, or too big and said so', () => {
    const next = typeSpace()
    let checked = 0
    for (let at = 0; at < 3000; at++) {
      const { values, fictional } = next()
      const code = encodeResume(values, fictional)
      if (!code.ok) {
        expect(code.reason).toBe('tooBig')
        continue
      }
      const read = readOk(code.words)
      expect(read.values).toEqual(same(values))
      expect(read.fictional).toBe(fictional)
      checked++
    }
    // The rest are plans too big for 63 lines (a 30-cost plan with a still-owed list on a third of them), each said to be too big.
    expect(checked).toBeGreaterThan(2000)
  })

  test('RC22: every list at 0 to 4 entries, and the cost counts at the escape, read back equal', () => {
    const START_DAY = '2026-12-10'
    let step = 0
    const amounts: Amount[] = [
      known(0),
      known(1),
      known(100),
      known(12345),
      known(99_999_999),
      { kind: 'unknown' },
      { kind: 'notEntered' },
      known(2 ** 31 - 1),
      known(2 ** 31 - 100),
    ]
    const money = (): Amount => entryAt(amounts, step++ % 9)
    const names = [
      'Food',
      'Bus',
      "Mom's rent",
      '',
      'Rent or housing',
      'x'.repeat(60),
      'Credit card bill',
      'Release card fee',
      'Essentials',
      'naïve',
    ]
    const schedules: ReturnSchedule[] = [
      { kind: 'noDate' },
      { kind: 'once', on: START_DAY },
      { kind: 'once', on: '2026-01-01' },
      { kind: 'once', on: '2048-06-05' },
      { kind: 'daily', first: START_DAY, last: { kind: 'planEnd' } },
      { kind: 'daily', first: addDays(START_DAY, 3), last: { kind: 'date', date: addDays(START_DAY, 400) } },
      { kind: 'monthly', first: '2026-01-31', dayOfMonth: 31 },
      { kind: 'monthly', first: '2026-02-28', dayOfMonth: 31, last: '2027-02-28' },
      { kind: 'monthly', first: START_DAY },
      { kind: 'monthly', first: START_DAY, dayOfMonth: 10 },
      { kind: 'once', on: addDays(START_DAY, 15) },
      { kind: 'once', on: addDays(START_DAY, 16) },
      { kind: 'once', on: addDays(START_DAY, -1) },
      { kind: 'once', on: addDays(START_DAY, 255) },
      { kind: 'once', on: addDays(START_DAY, 256) },
    ]
    const permits: ReturnCost['permitted'][] = ['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown']
    const pockets: ReturnCost['assigned'][] = ['cash', 'card', 'bank', 'unassigned']
    const kinds: ReturnCost['kind'][] = [
      'everyday',
      'voluntaryHousehold',
      'currentCardMinimum',
      'otherBill',
      'oldDormant',
      'collector',
      'courtOrdered',
      'uncertain',
    ]
    const issuers: ReturnCost['issuer'][] = ['original', 'other', 'unknown', 'notApplicable']
    const costAt = (at: number): ReturnCost => ({
      line: 9 + at,
      label: entryAt(names, at % names.length),
      amount: money(),
      schedule: entryAt(schedules, at % 15),
      permitted: entryAt(permits, at % 6),
      assigned: entryAt(pockets, (at * 3) % 4),
      kind: entryAt(kinds, at % 8),
      issuer: entryAt(issuers, (at + 1) % 4),
      ...(at % 3 === 0
        ? {
            stillOwed: Array.from({ length: (at % 5) + 1 }, (_entry, step2) => ({
              date: addDays(START_DAY, -step2 - 1),
              on: addDays(START_DAY, step2),
            })),
          }
        : {}),
    })
    const methods: IncomeExpectation['method'][] = ['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown']
    const confirms: IncomeExpectation['confirmed'][] = ['yes', 'no', 'unknown']
    const sources: NonNullable<IncomeExpectation['source']>[] = ['job', 'socialSecurity', 'unemployment', 'other']
    const repeats: NonNullable<IncomeExpectation['repeats']>[] = ['once', 'weekly', 'everyTwoWeeks', 'monthly']
    const incomeAt = (at: number): IncomeExpectation => ({
      amount: money(),
      expectedOn: at % 2 ? { kind: 'unknown' } : { kind: 'known', date: addDays(START_DAY, at) },
      usableOn: at % 3 ? { kind: 'known', date: addDays(START_DAY, at + 1) } : { kind: 'unknown' },
      method: entryAt(methods, at % 6),
      confirmed: entryAt(confirms, at % 3),
      ...(at % 2 ? { source: entryAt(sources, at % 4) } : {}),
      ...(at % 3 === 1 ? { repeats: entryAt(repeats, at % 4) } : {}),
    })
    const statuses: TimingStatus[] = ['drafted', 'asked', 'refused', 'noAnswer', 'agreedInFull', 'agreedInPart']
    const build = (nc: number, ni: number, nw: number, nr: number, bank: number): ReturnValues => {
      const incomes = Array.from({ length: ni }, (_entry, at) => incomeAt(at))
      return {
        planStart: START_DAY,
        planLength: 14,
        countedOn: addDays(START_DAY, nc % 3),
        countedTime: null,
        cash: money(),
        card: money(),
        cardAccess: 'unavailable',
        withdrawals: Array.from({ length: nw }, (_entry, at) => ({
          on: addDays(START_DAY, -at),
          cashReceived: 100 * at + 1,
          fee: money(),
        })),
        income: incomes[0] ?? null,
        ...(incomes.length > 1 ? { moreIncome: incomes.slice(1) } : {}),
        costs: Array.from({ length: nc }, (_entry, at) => costAt(at)),
        ...(nr > 0
          ? {
              timingRequests: Array.from({ length: nr }, (_entry, at) => ({
                line: 9 + at,
                status: entryAt(statuses, at % 6),
                proposed: Array.from({ length: (at % 2) + 1 }, (_one, j) => ({
                  on: addDays(START_DAY, j),
                  cents: 100 * (j + 1) + at,
                })),
                inEffect: Array.from({ length: (at % 3) + 1 }, (_one, j) => ({
                  on: addDays(START_DAY, j),
                  cents: 5 + j,
                  paid: j % 2 === 0,
                })),
              })),
            }
          : {}),
        ...(bank > 0
          ? {
              bank: {
                ...(bank & 1 ? { checking: { amount: money(), counted: true } } : {}),
                ...(bank & 2 ? { savings: { amount: money(), counted: false } } : {}),
              },
            }
          : {}),
      }
    }
    let read = 0
    for (const nc of [0, 1, 2, 3, 4, 14, 15, 16, 17])
      for (const ni of [0, 1, 3, 6])
        for (const nw of [0, 1, 3, 4])
          for (const nr of [0, 1, 3])
            for (const bank of [0, 1, 2, 3]) {
              const values = build(nc, ni, nw, nr, bank)
              for (const fictional of [null, 'dana'] as const) {
                const code = encodeResume(values, fictional)
                if (!code.ok) {
                  expect(code.reason).toBe('tooBig')
                  continue
                }
                const back = readOk(code.words)
                expect(back.values).toEqual(same(values))
                expect(back.fictional).toBe(fictional)
                read++
              }
            }
    expect(read).toBeGreaterThan(2000)
  })

  test('RC23: the limits: 2^31 - 1 cents reads, 2^31 and negative cents, 257 days and a 61-letter name are too big', () => {
    const baseValues = base()
    const tries: [string, ReturnValues, boolean][] = [
      ['cents 2^31 - 1', { ...baseValues, cash: known(2 ** 31 - 1) }, true],
      ['cents 2^31', { ...baseValues, cash: known(2 ** 31) }, false],
      ['cents -1', { ...baseValues, cash: known(-1) }, false],
      ['plan of 256 days', { ...baseValues, planLength: 256 }, true],
      ['plan of 257 days', { ...baseValues, planLength: 257 }, false],
      ['plan of 1 day', { ...baseValues, planLength: 1 }, true],
      ['a 60-letter name', { ...baseValues, costs: [cost(9, { label: 'y'.repeat(60) })] }, true],
      ['a 61-letter name', { ...baseValues, costs: [cost(9, { label: 'y'.repeat(61) })] }, false],
      [
        '66 withdrawals',
        {
          ...baseValues,
          withdrawals: Array.from({ length: 66 }, () => ({ on: START, cashReceived: 1, fee: known(1) })),
        },
        true,
      ],
      [
        '67 withdrawals',
        {
          ...baseValues,
          withdrawals: Array.from({ length: 67 }, () => ({ on: START, cashReceived: 1, fee: known(1) })),
        },
        false,
      ],
    ]
    for (const [label, values, fits] of tries) {
      const code = encodeResume(values, null)
      expect(code.ok, label).toBe(fits)
      if (code.ok) expect(readOk(code.words).values, label).toEqual(same(values))
      else expect(code.reason, label).toBe('tooBig')
    }
  })

  test('RC24: the cost-name table: a preset name costs fewer bits than a lower-case copy of it typed', () => {
    for (const label of RESUME_NAMES) {
      const preset = resumeBody(base({ costs: [cost(9, { label })] }), null)?.length ?? 0
      const typed =
        resumeBody(
          base({ costs: [cost(9, { label: label.toLowerCase() === label ? `${label}.` : label.toLowerCase() })] }),
          null,
        )?.length ?? 0
      expect(preset, label).toBeLessThan(typed)
    }
  })

  test('RC25: a card minimum is read back with each issuer, whatever its name: the usual one costs a bit and nothing else', () => {
    // "Credit card minimum" has no issuer assumed, and Enter stores unknown unless an issuer is picked, so unknown is cheapest.
    for (const label of ['Credit card minimum', 'Credit card bill', 'Typed card bill'])
      for (const issuer of ['original', 'other', 'unknown'] as const) {
        expect(roundTrip(cardMinimum(label, issuer)).costs[0]?.issuer, `${label} ${issuer}`).toBe(issuer)
      }
    expect(bodyBits(cardMinimum('Credit card minimum', 'unknown'))).toBeLessThan(
      bodyBits(cardMinimum('Credit card minimum', 'original')),
    )
    expect(bodyBits(cardMinimum('Credit card bill', 'unknown')) + 3).toBeLessThanOrEqual(
      bodyBits(cardMinimum('Typed card bill', 'unknown')),
    )
    // A kind and an issuer that disagree (the app never makes them) are still read back as they are.
    for (const label of ['Credit card minimum', 'Credit card bill', 'Food']) {
      roundTrip(
        base({
          costs: [
            cost(9, { label, kind: 'currentCardMinimum', issuer: 'notApplicable' }),
            cost(10, { label, kind: 'everyday', issuer: 'original' }),
          ],
        }),
      )
    }
  })
})

describe('the reviewer cases: the check on big plans and on every other mistake', () => {
  /** The heavy plan's costs repeated: plans of 54 to 249 words, with and without the 63-or-more header. */
  const bigCodes = (): [string, string[]][] => {
    const found: [string, string[]][] = []
    for (const count of [10, 14, 15, 16, 25, 40, 55]) {
      const plan = heavy()
      const costs = Array.from({ length: count }, (_, at) => ({
        ...entryAt(plan.costs, at % plan.costs.length),
        line: 9 + at,
      }))
      const { timingRequests: _requests, ...rest } = plan
      const code = encodeResume({ ...rest, costs, withdrawals: [] }, null)
      if (code.ok) found.push([`${count} costs`, code.words])
    }
    return found
  }
  const wordCodes: [string, string[]][] = [
    ['Dana', wordsOf(danaValues, 'dana')],
    ['Renee', wordsOf(reneeValues, 'renee')],
    ['the heavy plan', wordsOf(heavy(), null)],
    ...bigCodes(),
  ]

  test('RK10: every single wrong word is caught and its line named, in the big plans too', () => {
    let tried = 0
    for (const [label, words] of wordCodes) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length; at++) {
        const line = Math.floor(at / WORDS_PER_LINE) + 1
        for (let other = 0; other < 1024; other++) {
          if (other === numbers[at]) continue
          const changed = [...numbers]
          changed[at] = other
          const found = judgeNumbers(changed)
          tried++
          if (line === 1) expect(found.kind, `${label} word ${at + 1}`).toBe('firstLine')
          else expect(found, `${label} word ${at + 1}`).toEqual({ kind: 'lines', bad: [line] })
        }
      }
    }
    expect(tried).toBeGreaterThan(900_000)
  })

  test('RK11: a word dropped, a word added anywhere, any prefix and any word appended are never read as a code', () => {
    for (const [label, words] of wordCodes.slice(0, 5)) {
      const numbers = numbersOf(words)
      for (let at = 0; at < numbers.length; at++) {
        expect(judgeNumbers(numbers.filter((_, place) => place !== at)).kind, `${label} drop ${at}`).not.toBe('read')
        for (const extra of [0, 1, 511, 1023])
          expect(
            judgeNumbers([...numbers.slice(0, at), extra, ...numbers.slice(at)]).kind,
            `${label} add ${extra} at ${at}`,
          ).not.toBe('read')
      }
      for (let keep = 0; keep < numbers.length; keep++)
        expect(judgeNumbers(numbers.slice(0, keep)).kind, `${label} prefix ${keep}`).not.toBe('read')
      for (let extra = 0; extra < 1024; extra++)
        expect(judgeNumbers([...numbers, extra]).kind, `${label} appended ${extra}`).not.toBe('read')
    }
  })

  test("RK12: the swap of a line's last data word with its check word is the known hole, about 1 time in 256, and no more", () => {
    // The page claims only that one wrong word is caught (point 3 of the owner's choice): this row records the size of the
    // hole outside that claim, so a change that widened it would be seen.
    let swaps = 0
    let missed = 0
    for (const [, words] of wordCodes) {
      const numbers = numbersOf(words)
      for (let at = 0; at + 1 < numbers.length; at++) {
        if (!isCheckPlace(numbers, at + 1) || numbers[at] === numbers[at + 1]) continue
        swaps++
        const changed = [...numbers]
        changed[at] = numbers[at + 1] ?? 0
        changed[at + 1] = numbers[at] ?? 0
        if (judgeNumbers(changed).kind === 'read') missed++
      }
    }
    expect(swaps).toBeGreaterThan(100)
    expect(missed / swaps).toBeLessThan(0.02)
  })

  test('RC26: codes of 62, 63 and 64 data words, either side of the escape header, read back equal', () => {
    const plan = heavy()
    const sizes = new Set<number>()
    for (let length = 0; length <= 60; length++)
      for (let count = 0; count < 130; count++) {
        const costs = Array.from({ length: count }, (_, at) => ({
          ...entryAt(plan.costs, 1),
          line: 9 + at,
          label: at === 0 ? 'z'.repeat(length) : 'Bus',
        }))
        const values: ReturnValues = { ...plan, costs, withdrawals: [] }
        delete values.timingRequests
        const code = encodeResume(values, null)
        if (!code.ok) break
        sizes.add(dataWordsOf(numbersOf(code.words)))
        expect(readOk(code.words).values).toEqual(same(values))
        if (count > 40) count += 5
      }
    for (const size of [62, 63, 64]) expect(sizes.has(size), `${size} data words`).toBe(true)
  })

  test('ticket 19: frozen v1 resume code refuses a session with a hardshipRequest rather than dropping it', () => {
    const values = toReturnValues(reneeConfirmedSession)
    if (values === null) throw new Error('expected values')
    expect(encodeResume(values, 'renee')).toEqual({ ok: false, reason: 'tooBig' })
  })
})

const GOLDEN_DANA =
  'basalt balloon oregano lodge bloom kale aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
const GOLDEN_RENEE = 'barbell bucket oregano lovebird jonquil mesa castle dugout cobalt moth abalone jonquil'
