// Unit suite money-picture: rows M1 to M24 and CM1 to CM15, CW11 of ticket 42. Figures are the PRD's literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  danaPreWithdrawalCardFoodSession,
  emptySession,
  johnExampleSession,
  prdDanaSession,
  reneeExampleSession,
  type Command,
  type CostInput,
  type IncomeExpectation,
  type Session,
  type SnapshotInput,
} from '../../../packages/domain'
import {
  calendarDays,
  describeHowLong,
  describePay,
  incomeSourceWords,
  laterPaysLine,
  payRepeatWords,
  howLong,
  howLongCarriedHeading,
  howLongCounting,
  howLongHeading,
  howLongNoCostsSheet,
  howLongNoFigureSheet,
  howLongCarryClause,
  howLongPartial,
  toForecastInput,
} from '../../../packages/domain'
import { name as appName } from '../../../../app.config'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  CALENDAR_HEADING,
  CANT_TELL,
  FIRST_SHORT_AFTER_PLAN,
  CANT_TELL_CASH,
  CANT_TELL_COST,
  COVERS_ONLY,
  NOT_ALL_CLEAR,
  NO_COSTS_THIS_DAY,
  PAY_EXPECTED_TAG,
  PLACEHOLDER_CASH,
  PLACEHOLDER_COST,
  moneyPicture,
  type MoneyPicture,
} from './money-picture'

function run(session: Session, ...commands: Command[]): Session {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${command.type}: ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

function need(session: Session): MoneyPicture {
  const picture = moneyPicture(session)
  if (picture === null) throw new Error('no picture')
  return picture
}

const phone = (over: Partial<CostInput>): Command => ({
  type: 'addCost',
  cost: {
    label: 'Phone',
    amount: { kind: 'known', cents: 2500 },
    schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-20' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'otherBill',
    issuer: 'notApplicable',
    ...over,
  },
})

const DANA_NOTE =
  'Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.'
const RENEE_NOTE =
  'Fictional example. It assumes the card minimum can be paid from cash with no added fee. A real issuer may not accept cash.'

const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}

describe('moneyPicture, John (14-day $140/$38)', () => {
  const picture = need(johnExampleSession)

  test('M1 the plan, the money counted and the usable total', () => {
    expect(picture.planLine).toBe('Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.')
    expect(picture.countedLabel).toBe('Counted on Day 1, Tue Dec 1')
    expect(picture.cash).toBe('$140')
    expect(picture.card).toBe('$38')
    expect(picture.cardAccess).toBe('Card access: Available')
    expect(picture.usableTotal).toEqual({ figure: '$178', lines: [] })
  })

  test('M2 the lead, the first short day and no pocket shortfall', () => {
    expect(picture.end).toEqual({
      label: 'Money left at the end of Day 14, Mon Dec 14',
      money: { figure: '−$37 short', lines: [] },
    })
    expect(picture.firstShort).toEqual({
      label: 'First short day: Day 11, Fri Dec 11',
      money: { figure: '−$7 short', lines: [] },
    })
    expect(picture.noShortLine).toBeNull()
    expect(picture.pocketShort).toBeNull()
  })

  test('M3 the unresolved costs, the cost lines and the note', () => {
    expect(picture.unresolved).toEqual([
      'Food: not assigned to cash or card.',
      'Prepaid phone: not assigned to cash or card.',
    ])
    expect(picture.costs).toEqual([
      'Food: $6 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash or card. Paid from: Not decided.',
      'Bus: $4 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.',
      'Prepaid phone: $15 on Day 1, Tue Dec 1. Can be paid by: Cash or card. Paid from: Not decided.',
      'Family contribution: $60 on Day 5, Sat Dec 5. Can be paid by: Cash only.',
    ])
    expect(picture.fictionalNote).toBe(DANA_NOTE)
  })

  test('M4 the days and the two pockets', () => {
    expect(picture.days).toHaveLength(14)
    expect(picture.days[6]).toEqual({ label: 'Day 7, Mon Dec 7', money: { figure: '$33', lines: [] } })
    expect(picture.days[10]).toEqual({ label: 'Day 11, Fri Dec 11', money: { figure: '−$7 short', lines: [] } })
    expect(picture.days[13]).toEqual({ label: 'Day 14, Mon Dec 14', money: { figure: '−$37 short', lines: [] } })
    for (const day of picture.days) expect(day.money.lines).toEqual([])
    expect(picture.pockets).toHaveLength(2)
    expect(picture.pockets[0]?.label).toBe('Cash at the end of Day 14, Mon Dec 14')
    expect(picture.pockets[1]?.label).toBe('Card at the end of Day 14, Mon Dec 14')
    for (const pocket of picture.pockets)
      expect(pocket.money.lines).toEqual([
        'does not include: Food, not assigned to cash or card; Prepaid phone, not assigned to cash or card',
      ])
  })

  test('M5 expected pay is listed and nothing is owed later or without a date', () => {
    expect(picture.pay).toEqual([
      {
        heading: null,
        lines: [
          'Expected on: Tue Dec 15, 2026',
          "Amount: I don't know",
          "Usable on: I don't know",
          "How it is paid: I don't know",
          'Confirmed: No',
          'In the figures: not counted, the amount is not known',
        ],
      },
    ])
    expect(picture.owedLater).toEqual([])
    expect(picture.unscheduled).toEqual([])
  })
})

describe('moneyPicture, Renee and the other fixtures', () => {
  test('M6 Renee', () => {
    const picture = need(reneeExampleSession)
    expect(picture.cash).toBe('$150')
    expect(picture.card).toBe('No card')
    expect(picture.cardAccess).toBeNull()
    expect(picture.usableTotal).toEqual({ figure: '$150', lines: [] })
    expect(picture.end?.money).toEqual({ figure: '−$30 short', lines: [] })
    expect(picture.firstShort).toEqual({
      label: 'First short day: Day 12, Sat Dec 12',
      money: { figure: '−$10 short', lines: [] },
    })
    expect(picture.pocketShort).toEqual({
      label: 'Cash runs short first: Day 12, Sat Dec 12',
      money: { figure: '−$10 short', lines: [] },
    })
    const day = (n: number) => picture.days[n - 1]
    expect(day(9)).toEqual({ label: 'Day 9, Wed Dec 9', money: { figure: '$20', lines: [] } })
    expect(day(11)?.money.figure).toBe('$0')
    expect(day(13)?.money.figure).toBe('−$20 short')
    expect(day(14)?.money.figure).toBe('−$30 short')
    expect(picture.pockets.map((pocket) => pocket.money)).toEqual([
      { figure: '−$30 short', lines: [] },
      { figure: 'No card', lines: [] },
    ])
    expect(picture.unresolved).toEqual([])
    expect(picture.pay).toEqual([{ heading: null, lines: ['No expected pay is recorded.'] }])
    expect(picture.costs).toEqual([
      'Essentials: $10 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.',
      'Credit card minimum: $40 on Day 9, Wed Dec 9. Can be paid by: Cash only.',
    ])
    expect(picture.fictionalNote).toBe(RENEE_NOTE)
  })

  test('M7 the pre-withdrawal fixture with food and contact on the card', () => {
    const picture = need(danaPreWithdrawalCardFoodSession)
    expect(picture.cash).toBe('$40')
    expect(picture.card).toBe('$140')
    expect(picture.pocketShort).toEqual({
      label: 'Cash runs short first: Day 5, Sat Dec 5',
      money: { figure: '−$40 short', lines: [] },
    })
    expect(picture.unresolved).toEqual([])
    expect(picture.costs[0]?.endsWith('Can be paid by: Cash or card. Paid from: Card.')).toBe(true)
  })

  test('M8 no picture without a plan and a snapshot', () => {
    expect(moneyPicture(emptySession)).toBeNull()
    expect(moneyPicture(run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }))).toBeNull()
  })
})

describe('moneyPicture, changed sessions', () => {
  test('M9 a cost dated after the plan is owed later and changes nothing', () => {
    const picture = need(run(prdDanaSession, phone({})))
    expect(picture.owedLater).toEqual(['Phone: $25 on Sun Dec 20, 2026. Owed later, and not in the end figure.'])
    expect(picture.end?.money).toEqual({ figure: '−$37 short', lines: [] })
  })

  test('M10 a cost with no amount and no date is in no figure', () => {
    const picture = need(
      run(prdDanaSession, phone({ amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'unknown' } } })),
    )
    expect(picture.unscheduled).toEqual(["Phone: I don't know. No date yet, so it is in no figure."])
    expect(picture.end?.money).toEqual({ figure: '−$37 short', lines: ['does not include: Phone, no date'] })
    expect(picture.costs[picture.costs.length - 1]).toBe("Phone: I don't know with no date. Can be paid by: Cash only.")
  })

  test('M11 an unknown cash amount gives no figure and no short day', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: { kind: 'unknown' },
          card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
        },
      },
    )
    const picture = need(session)
    expect(picture.cash).toBe("I don't know")
    expect(picture.end?.money).toEqual({ figure: 'no figure yet', lines: ['missing: the cash amount'] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe(CANT_TELL)
    expect(picture.leadHelp).toBe(CANT_TELL_CASH)
  })

  test('M12 a cost that needs a bank stays unresolved and the figure says so', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: { kind: 'known', cents: 10000 },
          card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
        },
      },
      phone({
        label: 'Rent',
        amount: { kind: 'known', cents: 2000 },
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
        permitted: 'otherOrBank',
        assigned: 'unassigned',
      }),
    )
    const picture = need(session)
    expect(picture.unresolved).toEqual(['Rent: needs a bank or another way to pay.'])
    expect(picture.end?.money).toEqual({ figure: '$80', lines: ['payment method unresolved: Rent'] })
    expect(picture.noShortLine).toBe('No short day shows yet. These figures leave something out.')
    expect(picture.costs).toEqual(['Rent: $20 on Day 3, Thu Dec 3. Can be paid by: Needs a bank or another way.'])
  })

  test('M13 it reads a frozen session twice and gives the same picture', () => {
    const frozen = deepFreeze(structuredClone(prdDanaSession))
    const first = moneyPicture(frozen)
    const second = moneyPicture(frozen)
    expect(first).toEqual(second)
    expect(first).not.toBeNull()
  })
})

const NOT_COUNTED = ['Withdrawal on Day 2, Wed Dec 2 not counted: there is no card that can be used']
const cashOf = { kind: 'known', cents: 4000 } as const
const available = { amount: { kind: 'known', cents: 14000 }, access: 'available' } as const
const withdrawalSession = (card: SnapshotInput['card']): Session =>
  run(
    emptySession,
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    { type: 'setSnapshot', snapshot: { time: null, cash: cashOf, card: available } },
    {
      type: 'addWithdrawal',
      withdrawal: { on: '2026-12-02', cashReceived: 10000, fee: { kind: 'known', cents: 200 }, reflected: false },
    },
    { type: 'setSnapshot', snapshot: { time: null, cash: cashOf, card } },
  )

describe('moneyPicture, notes and withdrawals that stop counting', () => {
  test('M14 a withdrawal the forecast does not count is named in the sheet wording', () => {
    const card = available
    expect(need(withdrawalSession(card)).withdrawalsNotCounted).toEqual([])
    expect(need(withdrawalSession({ ...card, access: 'unavailable' })).withdrawalsNotCounted).toEqual(NOT_COUNTED)
    expect(need(withdrawalSession({ ...card, access: 'unknown' })).withdrawalsNotCounted).toEqual(NOT_COUNTED)
    expect(
      need(withdrawalSession({ amount: { kind: 'notApplicable' }, access: 'unknown' })).withdrawalsNotCounted,
    ).toEqual(NOT_COUNTED)
  })

  test('M16 the example note stays after Day 1 is locked by a print', () => {
    const locked = run(johnExampleSession, { type: 'lockDayOne' })
    expect(locked.dayOneLocked).toBe(true)
    expect(need(locked).fictionalNote).toBe(DANA_NOTE)
  })

  test('M15 the example note shows only while the session equals the loaded example', () => {
    expect(need(run(emptySession, { type: 'loadExample', example: 'john' })).fictionalNote).toBe(DANA_NOTE)
    expect(need(run(emptySession, { type: 'loadExample', example: 'dana' })).fictionalNote).toBe(
      'Fictional example. Made-up $4,000 release card balance and made-up $8.99 monthly card fee. This is not a fee schedule. Real fees depend on the actual card agreement.',
    )
    expect(need(run(emptySession, { type: 'loadExample', example: 'renee' })).fictionalNote).toBe(RENEE_NOTE)
    const edited = run(johnExampleSession, {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 1 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    })
    expect(edited.fictional).toBe('john')
    expect(need(edited).fictionalNote).toBeNull()
    expect(
      need(
        run(reneeExampleSession, {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: { kind: 'known', cents: 1 },
            card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
          },
        }),
      ).fictionalNote,
    ).toBeNull()
  })
})

// Rows M17 to M24: the result "How long it lasts" on the money picture, in the words of ticket 42.
const NO_ROWS = {
  partialNote: null,
  carryClause: null,
  leftOut: [],
  pocketAfterPlan: null,
  carried: [],
  counting: null,
}
const V1 = {
  ...NO_ROWS,
  covers: 'Covers your listed costs for 10 days.',
  runsShort: '(Money runs short Fri Dec 11)',
}
const V2 = {
  ...NO_ROWS,
  covers: 'Covers your listed costs for 11 days.',
  runsShort: '(Money runs short Sat Dec 12)',
}
const FOOD_THROUGH = [{ label: 'Food', value: '$10, each day through Sat May 29, 2027' }]
const COVERS_180 = 'Covers your listed costs through the 180 days counted.'
const V4 = {
  ...NO_ROWS,
  covers: 'Covers your listed costs for 30 days.',
  runsShort: '(Money runs short Thu Dec 31)',
  carryClause: 'Daily costs carry on past the plan end.',
  carried: FOOD_THROUGH,
  counting: howLongCounting,
}
const V6 = {
  ...NO_ROWS,
  covers: COVERS_180,
  runsShort: null,
  carryClause: 'Daily costs carry on past the plan end.',
  carried: FOOD_THROUGH,
  counting: howLongCounting,
}
const V11 = {
  ...NO_ROWS,
  covers: 'No figure yet, so how long my money lasts cannot be worked out.',
  runsShort: null,
}
const HINT = 'Set to 14 days. The picture shows how long it lasts.'

const noCard = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const
const food10: Command = {
  type: 'addCost',
  cost: {
    label: 'Food',
    amount: { kind: 'known', cents: 1000 },
    schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'everyday',
    issuer: 'notApplicable',
  },
}
const typed = (cents: number, ...commands: Command[]): Session =>
  run(
    emptySession,
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents }, card: noCard } },
    ...commands,
  )
const m10 = run(
  prdDanaSession,
  phone({ amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'unknown' } } }),
)
const m11 = run(
  emptySession,
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
  { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'unknown' }, card: noCard } },
)
const v10 = run(
  emptySession,
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
  {
    type: 'setSnapshot',
    snapshot: { time: null, cash: cashOf, card: { amount: { kind: 'known', cents: 14000 }, access: 'unknown' } },
  },
)
const h18 = run(
  emptySession,
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
  { type: 'setSnapshot', snapshot: { time: null, cash: cashOf, card: available } },
  {
    type: 'addWithdrawal',
    withdrawal: { on: '2026-12-01', cashReceived: 10000, fee: { kind: 'known', cents: 200 }, reflected: false },
  },
  food10,
)
// Sessions X and Y of ticket 38: $100 cash and a $200 card whose access is not known, so only the $100 counts.
const NOTE = 'These figures leave something out.'
const CARD_LINE = 'does not include: card money, access not confirmed'
const sessionX = run(
  emptySession,
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
  {
    type: 'setSnapshot',
    snapshot: {
      time: null,
      cash: { kind: 'known', cents: 10000 },
      card: { amount: { kind: 'known', cents: 20000 }, access: 'unknown' },
    },
  },
)
const food = (cents: number): Command => ({
  type: 'addCost',
  cost: { ...food10.cost, amount: { kind: 'known', cents } },
})
const sessionY = run(sessionX, food(600))
const sessionZ = run(sessionX, food(800))
const sessionN = typed(
  10000,
  phone({
    label: 'Phone',
    amount: { kind: 'known', cents: 2000 },
    schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
  }),
)
// Row EU26 of ticket 38: $100 cash, no card, and one cost listed that has no amount and no date.
const phoneOnly = typed(
  10000,
  phone({ amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'unknown' } } }),
)
// Row EU29 of ticket 38: $100 cash, no card, and a Phone cost with no amount on Sun Dec 20, after the plan end.
const phoneLater = typed(10000, phone({ amount: { kind: 'unknown' } }))
// Row EU28 of ticket 38, for M24: $0 cash, a $50 card, and a $100 withdrawal on Day 1 whose fee is not known. No cost.
const cardFirstNoCost = run(
  emptySession,
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
  {
    type: 'setSnapshot',
    snapshot: {
      time: null,
      cash: { kind: 'known', cents: 0 },
      card: { amount: { kind: 'known', cents: 5000 }, access: 'available' },
    },
  },
  {
    type: 'addWithdrawal',
    withdrawal: { on: '2026-12-01', cashReceived: 10000, fee: { kind: 'unknown' }, reflected: false },
  },
)
// Row CM9: $0 cash, a $1 card available and a $100 withdrawal with a $2 fee on Day 1, not yet in the balances.
const noCostShort = run(
  emptySession,
  { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
  {
    type: 'setSnapshot',
    snapshot: {
      time: null,
      cash: { kind: 'known', cents: 0 },
      card: { amount: { kind: 'known', cents: 100 }, access: 'available' },
    },
  },
  {
    type: 'addWithdrawal',
    withdrawal: { on: '2026-12-01', cashReceived: 10000, fee: { kind: 'known', cents: 200 }, reflected: false },
  },
)
const bus = prdDanaSession.costs.find((cost) => cost.label === 'Bus')
if (bus === undefined) throw new Error('no Bus in the Dana example')
const h23 = run(prdDanaSession, {
  type: 'editCost',
  id: bus.id,
  cost: { ...bus, amount: { kind: 'unknown' } },
})

describe('moneyPicture, how long it lasts', () => {
  test('M17 Dana: the result, and every other field as M1 to M16 give', () => {
    const picture = need(prdDanaSession)
    expect(picture.howLong).toEqual(V1)
    expect(picture.end?.money).toEqual({ figure: '−$37 short', lines: [] })
    expect(picture.firstShort?.label).toBe('First short day: Day 11, Fri Dec 11')
    expect(picture.noShortLine).toBeNull()
    expect(picture.pocketShort).toBeNull()
  })

  test('M18 Renee: the result, and the cash row of M6 stays', () => {
    const picture = need(reneeExampleSession)
    expect(picture.howLong).toEqual(V2)
    expect(picture.pocketShort?.label.startsWith('Cash runs short first')).toBe(true)
  })

  test('M19 short only after the plan: the lead stays and the section says when', () => {
    const picture = need(typed(30000, food10))
    expect(picture.end?.money).toEqual({ figure: '$160', lines: [] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day in this plan for the costs listed.')
    expect(picture.howLong).toEqual(V4)
  })

  test('M20 not short on any of the 180 days', () => {
    expect(need(typed(180000, food10)).howLong).toEqual(V6)
  })

  test('M21 a cost with no amount and no date makes the answer partial', () => {
    const picture = need(m10)
    expect(picture.howLong.partialNote).toBe(NOTE)
    expect(picture.howLong.covers).toBe('Covers your listed costs for 10 days.')
    expect(picture.howLong.runsShort).toBe('(Money runs short Fri Dec 11)')
    expect(picture.firstShort?.label).toBe('First short day: Day 11, Fri Dec 11')
  })

  test('M22 no figure yet', () => {
    const picture = need(m11)
    expect(picture.howLong).toEqual(V11)
    expect(picture.noShortLine).toBe(CANT_TELL)
    expect(picture.leadHelp).toBe(CANT_TELL_CASH)
  })

  test('M23 no picture without a plan and a snapshot, and so no result', () => {
    expect(moneyPicture(emptySession)).toBeNull()
    expect(moneyPicture(run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }))).toBeNull()
  })

  test('M24 no word of the result is a banned phrase', () => {
    const texts: string[] = [
      howLongHeading,
      howLongCarriedHeading,
      howLongCounting,
      howLongPartial,
      howLongNoCostsSheet,
      howLongNoFigureSheet,
      howLongCarryClause,
      HINT,
    ]
    const sessions = [
      prdDanaSession,
      reneeExampleSession,
      typed(30000, food10),
      typed(180000, food10),
      m10,
      m11,
      withdrawalSession(available),
      typed(10000, phone({ amount: { kind: 'known', cents: 12000 } })),
      h18,
      h23,
      v10,
      typed(10000),
      sessionX,
      sessionY,
      sessionZ,
      sessionN,
      phoneOnly,
      phoneLater,
      cardFirstNoCost,
      noCostShort,
    ]
    const hand = describeHowLong(
      {
        lookAheadEnd: '2027-05-29',
        asOfDay: 1,
        outcome: {
          kind: 'short',
          lastCovered: null,
          firstShort: { day: 7, date: '2026-12-07', cents: -500 },
          projected: { kind: 'complete', cents: -500 },
        },
        pocketFirst: null,
        pocketAfterPlan: null,
        carried: [],
      },
      { start: '2026-12-01', lengthDays: 14 },
      () => 'x',
      1,
    )
    const all = [...sessions.map((session) => need(session).howLong), hand]
    for (const how of all) {
      texts.push(how.covers, ...how.leftOut, ...how.carried.flatMap((c) => [c.label, c.value]))
      if (how.runsShort !== null) texts.push(how.runsShort)
      if (how.carryClause !== null) texts.push(how.carryClause)
      if (how.partialNote !== null) texts.push(how.partialNote)
      if (how.pocketAfterPlan !== null) texts.push(how.pocketAfterPlan.label, how.pocketAfterPlan.date)
      if (how.counting !== null) texts.push(how.counting)
    }
    expect(texts.length).toBeGreaterThan(40)
    for (const text of texts) expect(findBannedPhrases(text)).toEqual([])
  })

  test('M24 screen and paper agree: the result is what describeHowLong returns for the same input (S34)', () => {
    for (const session of [
      prdDanaSession,
      reneeExampleSession,
      typed(30000, food10),
      typed(180000, food10),
      v10,
      h18,
      h23,
      m11,
      sessionX,
      sessionY,
      phoneOnly,
      phoneLater,
      cardFirstNoCost,
    ]) {
      const input = toForecastInput(session)
      if (input === null) throw new Error('no input')
      const label = (id: string) => session.costs.find((cost) => cost.id === id)?.label ?? id
      expect(need(session).howLong).toEqual(describeHowLong(howLong(input), input.window, label, session.costs.length))
    }
  })

  test('EU12 partial with no cost listed: the lead says I cannot tell yet, and the how-long block is not shown', () => {
    const picture = need(sessionX)
    expect(picture.howLong).toEqual({
      ...NO_ROWS,
      partialNote: NOTE,
      covers: "Can't tell yet. No costs listed.",
      runsShort: null,
      leftOut: [CARD_LINE],
    })
    expect(picture.end?.money).toEqual({ figure: '$100', lines: [CARD_LINE] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe("I can't tell yet.")
    expect(picture.tray.showHowLong).toBe(false)
  })

  test('EU13 partial and short after the plan: the note, and the lead as before', () => {
    // Food $6 a day from cash: 100 - 6 x 14 = $16 at the plan end, $4 on Day 16 and -$2 on Day 17.
    const picture = need(sessionY)
    expect(picture.howLong).toEqual({
      ...NO_ROWS,
      partialNote: NOTE,
      covers: 'Covers your listed costs for 16 days.',
      runsShort: '(Money runs short Thu Dec 17)',
      carryClause: 'Daily costs carry on past the plan end.',
      carried: [{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }],
      counting: howLongCounting,
    })
    expect(picture.end?.money).toEqual({ figure: '$16', lines: [CARD_LINE] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day shows yet. These figures leave something out.')
  })

  test('EU26 a cost that cannot be counted is still a cost listed: the 180 days line, not the no-costs one', () => {
    expect(need(phoneOnly).howLong).toEqual({
      ...NO_ROWS,
      partialNote: NOTE,
      covers: COVERS_180,
      runsShort: null,
      leftOut: ['does not include: Phone, no date'],
      counting: howLongCounting,
    })
  })

  test('EU29 left out after the plan end: the lead says no short day in this plan, and the section opens with the note', () => {
    // Phone has no amount and falls on Sun Dec 20. The lead's figure stops at the plan end, Mon Dec 14, and leaves
    // nothing out. The count runs on to Day 180, passes Dec 20, and its combined figure leaves the Phone out.
    const picture = need(phoneLater)
    expect(picture.end?.money).toEqual({ figure: '$100', lines: [] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day in this plan for the costs listed.')
    expect(picture.howLong).toEqual({
      ...NO_ROWS,
      partialNote: NOTE,
      covers: COVERS_180,
      runsShort: null,
      leftOut: ['does not include: Phone, amount not known'],
      counting: howLongCounting,
    })
  })
})

// Rows CM1 to CM15 of ticket 42: the calendar, the day panel, the tray and the lead.
const cellOf = (picture: MoneyPicture, date: string) => {
  const cell = picture.calendar?.weeks.flat().find((c) => c.date === date)
  if (cell === undefined) throw new Error(`no cell for ${date}`)
  return cell
}
const panelOf = (picture: MoneyPicture, date: string) => {
  const panel = picture.panels.find((p) => p.date === date)
  if (panel === undefined) throw new Error(`no panel for ${date}`)
  return panel
}
const withPay = (session: Session, date: string): Session =>
  run(session, {
    type: 'setIncome',
    income: {
      amount: { kind: 'unknown' },
      expectedOn: { kind: 'known', date },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'no',
    },
  })

describe('moneyPicture, the calendar', () => {
  test('CM1 Dana: the lead as M2, W8 and W9 under it', () => {
    const picture = need(prdDanaSession)
    expect(picture.end?.money).toEqual({ figure: '−$37 short', lines: [] })
    expect(picture.firstShort).toEqual({
      label: 'First short day: Day 11, Fri Dec 11',
      money: { figure: '−$7 short', lines: [] },
    })
    expect(picture.pocketShort).toBeNull()
    expect(picture.noShortLine).toBeNull()
    expect(picture.caveat).toEqual(['Covers the costs you listed only.', 'Not an all-clear.'])
  })

  test('CM2 Dana: December 2026, 3 weeks of 7, Sunday first', () => {
    const picture = need(prdDanaSession)
    const calendar = picture.calendar
    if (calendar === null) throw new Error('no calendar')
    expect(calendar.caption).toBe('December 2026')
    expect(calendar.weeks).toHaveLength(3)
    expect(calendar.weeks.flat()).toHaveLength(21)
    expect(calendar.weeks.map((week) => week[0]?.date)).toEqual(['2026-11-29', '2026-12-06', '2026-12-13'])
    expect(cellOf(picture, '2026-11-29').kind).toBe('before')
    expect(cellOf(picture, '2026-11-30').kind).toBe('before')
    expect(cellOf(picture, '2026-11-30').figure).toBeNull()
    const dec1 = cellOf(picture, '2026-12-01')
    expect(dec1.figure).toEqual({ figure: '$153', lines: [] })
    expect(dec1.dateText).toBe('Dec 1')
    expect(dec1.oneOff).toEqual(['Contact −$15'])
    expect(dec1.name.endsWith('one-off cost: Contact −$15')).toBe(true)
    const dec5 = cellOf(picture, '2026-12-05')
    expect(dec5.figure?.figure).toBe('$53')
    expect(dec5.oneOff).toEqual(['Family contribution −$60'])
    expect(cellOf(picture, '2026-12-10').figure?.figure).toBe('$3')
    expect(cellOf(picture, '2026-12-10').short).toBe(false)
    const dec11 = cellOf(picture, '2026-12-11')
    expect(dec11.figure?.figure).toBe('−$7 short')
    expect(dec11.short).toBe(true)
    expect(dec11.firstShort).toBe(true)
    expect(dec11.name).toBe('Day 11, Fri Dec 11, money left −$7 short, first short day')
    expect(dec11.dateText).toBe('11')
    expect(cellOf(picture, '2026-12-12').figure?.figure).toBe('−$17 short')
    expect(cellOf(picture, '2026-12-12').firstShort).toBe(false)
    const dec14 = cellOf(picture, '2026-12-14')
    expect(dec14.figure?.figure).toBe('−$37 short')
    expect(dec14.planEnd).toBe(true)
    const dec15 = cellOf(picture, '2026-12-15')
    expect(dec15.kind).toBe('after')
    // Dec 15 is the day pay is expected, but the plan has 14 days: a cell that is not a drawn day carries no mark.
    expect(dec15.payExpected).toBe(false)
    expect(dec15.name).toBe('Tue Dec 15, 2026')
    expect(dec15.figure).toBeNull()
    for (const date of ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']) {
      expect(cellOf(picture, date).kind).toBe('after')
      expect(cellOf(picture, date).figure).toBeNull()
    }
    // Dana's combined figures are complete, so no cell carries a dagger and there is no legend.
    for (const cell of calendar.weeks.flat()) expect(cell.figure?.lines ?? []).toEqual([])
    expect(picture.legend).toEqual([])
    expect(picture.tabStop).toBe('2026-12-11')
  })

  test('CM3 session Y: 2 weeks to Day 14, the dagger on each figure, one legend line, no day after the plan', () => {
    const picture = need(sessionY)
    expect(picture.calendar?.weeks).toHaveLength(3)
    expect(cellOf(picture, '2026-12-14').figure).toEqual({ figure: '$16', lines: [CARD_LINE] })
    for (const date of ['2026-12-15', '2026-12-16', '2026-12-17']) {
      expect(cellOf(picture, date).kind).toBe('after')
      expect(cellOf(picture, date).figure).toBeNull()
      expect(cellOf(picture, date).firstShort).toBe(false)
    }
    expect(cellOf(picture, '2026-12-16').name).toBe('Wed Dec 16, 2026')
    expect(picture.legend).toEqual(['† does not include: card money, access not confirmed'])
    expect(picture.tabStop).toBe('2026-12-01')
  })

  test('CM4 session X: no calendar, I cannot tell yet, and Assets with the dagger', () => {
    const picture = need(sessionX)
    expect(picture.calendar).toBeNull()
    expect(picture.noShortLine).toBe(CANT_TELL)
    expect(picture.leadHelp).toBe(CANT_TELL_COST)
    expect(picture.leadAction).toEqual({ label: 'Add a cost', goes: 'cost' })
    expect(picture.placeholder).toBe(PLACEHOLDER_COST)
    expect(picture.caveat).toBeNull()
    expect(picture.cash).toBe('$100')
    expect(picture.card).toBe('$200')
    expect(picture.cardAccess).toBe("Card access: I don't know")
    expect(picture.usableTotal).toEqual({ figure: '$100', lines: [CARD_LINE] })
    expect(picture.tray.legend).toEqual(['† does not include: card money, access not confirmed'])
    expect(picture.tray.showHowLong).toBe(false)
    expect(picture.panels).toEqual([])
  })

  test('CM16 how long it lasts has its own legend lines, and the tray legend holds the usable total only', () => {
    // Session Y leaves the card out of the usable total. Its how-long answer opens with the partial note and lists nothing.
    const y = need(sessionY)
    expect(y.howLongLegend).toEqual([])
    expect(y.tray.legend).toEqual(['† does not include: card money, access not confirmed'])
    // Phone has no amount and falls after the plan: the usable total is complete, so the tray has no legend, and the
    // how-long answer says what it leaves out.
    const later = need(phoneLater)
    expect(later.tray.legend).toEqual([])
    expect(later.howLongLegend).toEqual(['† does not include: Phone, amount not known'])
    // No calendar, no how-long block, so no legend for it.
    expect(need(phoneOnly).howLongLegend).toEqual(['† does not include: Phone, no date'])
    expect(need(sessionX).howLongLegend).toEqual([])
    expect(need(prdDanaSession).howLongLegend).toEqual([])
  })

  test('CM5 no cash figure: I cannot tell yet, the cash line, the button and the placeholder', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: { kind: 'unknown' },
          card: { amount: { kind: 'known', cents: 5000 }, access: 'available' },
        },
      },
      food(600),
    )
    const picture = need(session)
    expect(picture.usableTotal.figure).toBe('no figure yet')
    expect(picture.noShortLine).toBe(CANT_TELL)
    expect(picture.leadHelp).toBe(CANT_TELL_CASH)
    expect(picture.leadAction).toEqual({ label: 'Enter cash', goes: 'cash' })
    expect(picture.placeholder).toBe(PLACEHOLDER_CASH)
    expect(picture.calendar).toBeNull()
  })

  test('CM6 Renee: exactly $0 is neutral and the next day is the first short day', () => {
    const picture = need(reneeExampleSession)
    const dec11 = cellOf(picture, '2026-12-11')
    expect(dec11.figure?.figure).toBe('$0')
    expect(dec11.short).toBe(false)
    expect(dec11.firstShort).toBe(false)
    const dec12 = cellOf(picture, '2026-12-12')
    expect(dec12.figure?.figure).toBe('−$10 short')
    expect(dec12.firstShort).toBe(true)
    expect(picture.howLong.covers).toBe('Covers your listed costs for 11 days.')
    expect(picture.howLong.runsShort).toBe('(Money runs short Sat Dec 12)')
  })

  test('CM7 session N: no short day, 14 cells with figures, the 180 days line and no sub-line', () => {
    const picture = need(sessionN)
    expect(picture.end?.money).toEqual({ figure: '$80', lines: [] })
    expect(picture.noShortLine).toBe('No short day in this plan for the costs listed.')
    const cells = picture.calendar?.weeks.flat().filter((cell) => cell.kind === 'day') ?? []
    expect(cells).toHaveLength(14)
    expect(cells.filter((cell) => cell.short)).toEqual([])
    expect(picture.howLong.covers).toBe(COVERS_180)
    expect(picture.howLong.runsShort).toBeNull()
  })

  test('CM8 session Z: the daggers, the first short day and W33 before the covers line', () => {
    const picture = need(sessionZ)
    expect(cellOf(picture, '2026-12-12').figure).toEqual({ figure: '$4', lines: [CARD_LINE] })
    const dec13 = cellOf(picture, '2026-12-13')
    expect(dec13.figure).toEqual({ figure: '−$4 short', lines: [CARD_LINE] })
    expect(dec13.firstShort).toBe(true)
    const dec14 = cellOf(picture, '2026-12-14')
    expect(dec14.figure).toEqual({ figure: '−$12 short', lines: [CARD_LINE] })
    expect(dec14.planEnd).toBe(true)
    expect(picture.howLong.partialNote).toBe(NOTE)
    expect(picture.howLong.covers).toBe('Covers your listed costs for 12 days.')
    expect(picture.howLong.runsShort).toBe('(Money runs short Sun Dec 13)')
  })

  test('CM9 no cost and short anyway: the short lead, the calendar and Short from Day 1', () => {
    const picture = need(noCostShort)
    expect(picture.firstShort).toEqual({
      label: 'First short day: Day 1, Tue Dec 1',
      money: { figure: '−$1 short', lines: [] },
    })
    expect(picture.noShortLine).toBeNull()
    expect(picture.leadAction).toBeNull()
    expect(picture.calendar).not.toBeNull()
    expect(picture.howLong.covers).toBe('Short from Day 1.')
    expect(picture.howLong.runsShort).toBe('(Money runs short Tue Dec 1)')
  })

  test('CM10 the day panel: Dana on Dec 5, and a cost that needs a bank', () => {
    const panel = panelOf(need(prdDanaSession), '2026-12-05')
    expect(panel.heading).toBe('Day 5, Sat Dec 5')
    expect(panel.moneyLeft).toEqual({ figure: '$53', lines: [] })
    expect(panel.debits).toEqual([
      { key: 'c1@2026-12-05', costId: 'c1', text: 'Food −$6 (cash or card, not decided)', link: true },
      { key: 'c2@2026-12-05', costId: 'c2', text: 'Bus −$4 (cash)', link: false },
      { key: 'c4@2026-12-05', costId: 'c4', text: 'Family contribution −$60 (cash)', link: false },
    ])
    expect(panel.noCosts).toBeNull()
    expect(panel.pay).toBeNull()
    const rent = run(
      typed(10000),
      phone({
        label: 'Rent',
        amount: { kind: 'known', cents: 2000 },
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
        permitted: 'otherOrBank',
        assigned: 'unassigned',
      }),
    )
    expect(panelOf(need(rent), '2026-12-03').debits).toEqual([
      { key: 'c1@2026-12-03', costId: 'c1', text: 'Rent −$20 (needs a bank or another way to pay)', link: false },
    ])
    expect(panelOf(need(rent), '2026-12-02').noCosts).toBe('No costs this day.')
  })

  test('CM11 expected pay on Wed Dec 9: the tag on the cell and the pay lines in the panel', () => {
    const picture = need(withPay(prdDanaSession, '2026-12-09'))
    const cell = cellOf(picture, '2026-12-09')
    expect(cell.figure?.figure).toBe('$13')
    expect(cell.payExpected).toBe(true)
    expect(cell.name.endsWith('pay expected, not counted')).toBe(true)
    expect(panelOf(picture, '2026-12-09').pay).toEqual([
      {
        heading: null,
        lines: [
          'Expected on: Day 9, Wed Dec 9',
          "Amount: I don't know",
          "Usable on: I don't know",
          "How it is paid: I don't know",
          'Confirmed: No',
          'In the figures: not counted, the amount is not known',
        ],
      },
    ])
  })

  test('CM12 expected pay on Tue Dec 29 has no cell and stays in the pay section', () => {
    const picture = need(withPay(prdDanaSession, '2026-12-29'))
    expect(picture.calendar?.weeks.flat().some((cell) => cell.date === '2026-12-29')).toBe(false)
    expect(picture.calendar?.weeks.flat().some((cell) => cell.payExpected)).toBe(false)
    expect(picture.pay[0]?.lines[0]).toBe('Expected on: Tue Dec 29, 2026')
  })

  test('CM13 a return on Day 7: the days before it are muted cells with no figure', () => {
    const returned: Session = {
      ...emptySession,
      plan: { start: '2026-12-01', lengthDays: 14 },
      snapshot: {
        asOf: '2026-12-07',
        time: null,
        cash: { kind: 'known', cents: 3200 },
        card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
      },
      costs: [
        {
          ...prdDanaSession.costs[0]!,
          schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } },
        },
        {
          ...prdDanaSession.costs[1]!,
          schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } },
        },
      ],
    }
    const picture = need(returned)
    for (const date of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']) {
      const cell = cellOf(picture, date)
      expect(cell.kind).toBe('before')
      expect(cell.figure).toBeNull()
      expect(cell.short).toBe(false)
    }
    expect(cellOf(picture, '2026-12-07').figure?.figure).toBe('$70')
    expect(cellOf(picture, '2026-12-14').figure?.figure).toBe('$0')
    expect(cellOf(picture, '2026-12-14').short).toBe(false)
  })

  test('CM14 the list: one row a day under the caption of W10', () => {
    const picture = need(prdDanaSession)
    expect(picture.calendarHeading).toBe('Money left at the end of each day')
    expect(picture.listDays).toHaveLength(14)
    expect(picture.listDays[0]).toEqual({ label: 'Day 1, Tue Dec 1', money: { figure: '$153', lines: [] } })
    expect(picture.listDays[10]).toEqual({ label: 'Day 11, Fri Dec 11', money: { figure: '−$7 short', lines: [] } })
  })

  test('CM15 a plan from Sun Dec 20 for 21 days crosses the new year', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-20', lengthDays: 21 },
      { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents: 100000 }, card: noCard } },
      {
        type: 'addCost',
        cost: {
          ...food10.cost,
          // The cost stops on the plan's last day, Jan 9. A daily cost that goes on past the plan end would run the
          // $1,000 out on Day 101 and the grid would run on to that day.
          schedule: { kind: 'daily', first: '2026-12-20', last: { kind: 'date', date: '2027-01-09' } },
        },
      },
    )
    const picture = need(session)
    expect(picture.calendar?.caption).toBe('December 2026 to January 2027')
    expect(picture.calendar?.weeks).toHaveLength(3)
    const dec31 = cellOf(picture, '2026-12-31')
    expect(dec31.dateText).toBe('Dec 31')
    expect(dec31.figure?.figure).toBe('$880')
    const jan1 = cellOf(picture, '2027-01-01')
    expect(jan1.dateText).toBe('Jan 1')
    expect(jan1.figure?.figure).toBe('$870')
    expect(picture.calendar?.weeks.flat().some((cell) => cell.short)).toBe(false)
  })

  test('CW11 every string of the redesign passes the banned phrases', () => {
    const picture = need(prdDanaSession)
    const strings = [
      CANT_TELL,
      CANT_TELL_COST,
      CANT_TELL_CASH,
      'Add a cost',
      'Enter cash',
      PLACEHOLDER_COST,
      PLACEHOLDER_CASH,
      COVERS_ONLY,
      NOT_ALL_CLEAR,
      CALENDAR_HEADING,
      'Show as a list',
      'Show as a calendar',
      'Short',
      'First short day',
      'Pay expected, not counted',
      'One-off cost',
      '† does not include: card money, access not confirmed',
      'Showing as a list because the calendar does not fit at this text size.',
      'Money left',
      'Debits',
      '(Money leaving on this day)',
      NO_COSTS_THIS_DAY,
      'Choose cash or card',
      PAY_EXPECTED_TAG,
      'Expected pay is not in any figure on this page.',
      'Assets',
      'Counted on Day 1, Tue Dec 1',
      'How long it lasts',
      'Covers your listed costs for 10 days.',
      'Short from Day 1.',
      'Covers your listed costs through the 180 days counted.',
      '(Money runs short Fri Dec 11)',
      'Daily costs carry on past the plan end.',
      'These figures leave something out.',
      'Total costs (4)',
      "Add the money I have now and the costs I need to cover. Not sure? Choose I don't know.",
      'Which days the calendar covers.',
      'Cash and card are kept apart.',
      'What must be paid in the plan.',
      'Set to 14 days. The picture shows how long it lasts.',
      'Assets so far',
      'Nothing counted yet.',
      'Costs listed: 4',
      'Costs listed: none yet',
      'Usable total $178 · 4 costs',
      'Assets so far: nothing counted yet',
      'Show assets so far',
      'Hide assets so far',
      'Food will be paid from cash.',
      'Food is not assigned to cash or card yet.',
      'Back to my money picture',
      'Card is not counted, so it cannot pay this yet.',
      'Costs and calendar',
      'Money left at the end of each day',
      'Actual:',
      'Costs and the calendar',
      'How days are counted',
      "Can't tell yet. No costs listed.",
      "Can't tell yet. No cash figure yet.",
      ...picture.panels.flatMap((panel) => [panel.heading, ...panel.debits.map((d) => d.text)]),
      ...(picture.calendar?.weeks.flat().map((cell) => cell.name) ?? []),
    ]
    expect(strings.length).toBeGreaterThan(60)
    for (const text of strings) expect(findBannedPhrases(text)).toEqual([])
  })
})

// The three lines under "Money left" in the day panel: money available, debits, money leftover.
const onDec3 = (label: string, cents: number | null): Command =>
  phone({
    label,
    amount: cents === null ? { kind: 'unknown' } : { kind: 'known', cents },
    schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
  })

/** The known amounts of an itemized list, in cents: every '−$N' in its lines. Unknown amounts have none. */
function listedCents(texts: string[]): number {
  let total = 0
  for (const text of texts) {
    const match = /−\$([\d,]+)(?:\.(\d\d))?/.exec(text)
    if (match !== null) total += Number((match[1] ?? '').replaceAll(',', '')) * 100 + Number(match[2] ?? '0')
  }
  return total
}

describe('the day panel money lines', () => {
  const MINUS = '−'
  /** Whole cents of a shown figure, read without floating point. '−$7 short' is -700, '−$25' is -2500. */
  function centsOfFigure(text: string): number {
    const match = /^(−?)\$([\d,]+)(?:\.(\d\d))?(?: short)?$/.exec(text)
    if (match === null) throw new Error(`not a figure: ${text}`)
    const cents = Number((match[2] ?? '').replaceAll(',', '')) * 100 + Number(match[3] ?? '0')
    return match[1] === MINUS ? -cents : cents
  }

  const SESSIONS: [string, Session][] = [
    ['Dana', prdDanaSession],
    ['Renee', reneeExampleSession],
    ['session X', sessionX],
    ['session Y', sessionY],
    ['session Z', sessionZ],
  ]

  test('PD1 Dana: the PRD figures on Days 1, 4, 5 and 11', () => {
    const picture = need(prdDanaSession)
    const lines = (date: string) => {
      const panel = panelOf(picture, date)
      return [panel.moneyAvailable, panel.debitsTotal, panel.moneyLeft]
    }
    expect(lines('2026-12-01')).toEqual([
      { figure: '$178', lines: [] },
      { figure: `${MINUS}$25`, lines: [] },
      { figure: '$153', lines: [] },
    ])
    expect(lines('2026-12-04')).toEqual([
      { figure: '$133', lines: [] },
      { figure: `${MINUS}$10`, lines: [] },
      { figure: '$123', lines: [] },
    ])
    expect(lines('2026-12-05')).toEqual([
      { figure: '$123', lines: [] },
      { figure: `${MINUS}$70`, lines: [] },
      { figure: '$53', lines: [] },
    ])
    expect(lines('2026-12-11')).toEqual([
      { figure: '$3', lines: [] },
      { figure: `${MINUS}$10`, lines: [] },
      { figure: `${MINUS}$7 short`, lines: [] },
    ])
  })

  test('PD2 available minus debits is leftover on every day of Dana, Renee and sessions X, Y and Z', () => {
    for (const [name, session] of SESSIONS) {
      const input = toForecastInput(session)
      if (input === null) throw new Error(`${name} has no forecast input`)
      const days = calendarDays(input)
      if (days === null) throw new Error(`${name} has no days`)
      expect(days.length, name).toBeGreaterThan(0)
      for (const day of days) {
        const { available: start, debitTotal, combined } = day
        if (start.kind !== 'complete' && start.kind !== 'partial') throw new Error(`${name} day ${day.day}`)
        if (debitTotal.kind !== 'complete' && debitTotal.kind !== 'partial') throw new Error(`${name} day ${day.day}`)
        if (combined.kind !== 'complete' && combined.kind !== 'partial') throw new Error(`${name} day ${day.day}`)
        expect(start.cents - debitTotal.cents, `${name} day ${day.day}`).toBe(combined.cents)
      }
      const picture = need(session)
      for (const panel of picture.panels) {
        const shown =
          centsOfFigure(panel.moneyAvailable.figure) +
          centsOfFigure(panel.debitsTotal.figure) -
          centsOfFigure(panel.moneyLeft.figure)
        expect(shown, `${name} ${panel.heading}`).toBe(0)
      }
    }
    // Dana, Renee and session Y draw a calendar, so each of those has a panel on every day with a figure.
    expect(need(prdDanaSession).panels).toHaveLength(14)
    expect(need(sessionY).panels).toHaveLength(14)
    // Not sure runs session Y to its first short day, Day 17, and its panels add up the same way.
    const unsure = needUnsure(sessionY)
    expect(unsure.panels).toHaveLength(17)
    for (const panel of unsure.panels) {
      const shown =
        centsOfFigure(panel.moneyAvailable.figure) +
        centsOfFigure(panel.debitsTotal.figure) -
        centsOfFigure(panel.moneyLeft.figure)
      expect(shown, `unsure ${panel.heading}`).toBe(0)
    }
  })

  test('PD3 the first panel of a returned session starts from the counted money', () => {
    const returned: Session = {
      ...emptySession,
      plan: { start: '2026-12-01', lengthDays: 14 },
      snapshot: {
        asOf: '2026-12-07',
        time: null,
        cash: { kind: 'known', cents: 3200 },
        card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
      },
      costs: [
        {
          ...prdDanaSession.costs[0]!,
          schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } },
        },
      ],
    }
    const picture = need(returned)
    expect(panelOf(picture, '2026-12-07').moneyAvailable).toEqual({ figure: '$70', lines: [] })
    expect(panelOf(picture, '2026-12-07').debitsTotal).toEqual({ figure: '$0', lines: [] })
    expect(panelOf(picture, '2026-12-08').moneyAvailable).toEqual({ figure: '$70', lines: [] })
    expect(panelOf(picture, '2026-12-08').debitsTotal).toEqual({ figure: `${MINUS}$6`, lines: [] })
  })

  test('PD4 a day with no cost shows $0 debits and the same figure twice', () => {
    const panel = panelOf(need(run(typed(10000), onDec3('Phone', 2000))), '2026-12-02')
    expect(panel.moneyAvailable).toEqual({ figure: '$100', lines: [] })
    expect(panel.debitsTotal).toEqual({ figure: '$0', lines: [] })
    expect(panel.moneyLeft).toEqual({ figure: '$100', lines: [] })
    expect(panel.noCosts).toBe(NO_COSTS_THIS_DAY)
  })

  test('PD5 an unknown debit amount: debits are partial, and available and leftover keep their own lines', () => {
    const NOT_KNOWN = 'does not include: Phone, amount not known'
    const picture = need(run(typed(10000), onDec3('Food', 600), onDec3('Phone', null)))
    const dec3 = panelOf(picture, '2026-12-03')
    expect(dec3.moneyAvailable).toEqual({ figure: '$100', lines: [] })
    expect(dec3.debitsTotal).toEqual({ figure: `${MINUS}$6`, lines: [NOT_KNOWN] })
    expect(dec3.moneyLeft).toEqual({ figure: '$94', lines: [NOT_KNOWN] })
    const dec4 = panelOf(picture, '2026-12-04')
    expect(dec4.moneyAvailable).toEqual({ figure: '$94', lines: [NOT_KNOWN] })
    expect(dec4.debitsTotal).toEqual({ figure: '$0', lines: [] })
    expect(picture.legend).toEqual([`† ${NOT_KNOWN}`])
  })

  test('PD6 only unknown debits: no figure, never $0, and the missing line joins the legend', () => {
    const picture = need(run(typed(10000), onDec3('Phone', null)))
    const dec3 = panelOf(picture, '2026-12-03')
    expect(dec3.debitsTotal).toEqual({ figure: 'no figure yet', lines: ['missing: Phone, amount not known'] })
    expect(dec3.moneyLeft).toEqual({ figure: '$100', lines: ['does not include: Phone, amount not known'] })
    expect(picture.legend).toContain('† missing: Phone, amount not known')
    expect(picture.legend).toContain('† does not include: Phone, amount not known')
  })

  test('PD7 card access not confirmed marks available and leftover but not the debits', () => {
    const picture = need(sessionY)
    const dec2 = panelOf(picture, '2026-12-02')
    expect(dec2.moneyAvailable).toEqual({ figure: '$94', lines: [CARD_LINE] })
    expect(dec2.debitsTotal).toEqual({ figure: `${MINUS}$6`, lines: [] })
    expect(dec2.moneyLeft).toEqual({ figure: '$88', lines: [CARD_LINE] })
    expect(panelOf(picture, '2026-12-01').moneyAvailable).toEqual({ figure: '$100', lines: [CARD_LINE] })
    expect(picture.legend).toEqual([`† ${CARD_LINE}`])
  })

  test('PD8 a withdrawal fee on the day is a debit, so the identity holds', () => {
    const picture = need(noCostShort)
    const day1 = panelOf(picture, '2026-12-01')
    expect(day1.moneyAvailable).toEqual({ figure: '$1', lines: [] })
    expect(day1.debitsTotal).toEqual({ figure: `${MINUS}$2`, lines: [] })
    expect(day1.moneyLeft).toEqual({ figure: `${MINUS}$1 short`, lines: [] })
  })

  // Bus was due on Day 5, before the count on Day 7, and is still owed, so it counts on Day 7 with Food from Day 8.
  const carriedBus: Session = {
    ...emptySession,
    plan: { start: '2026-12-01', lengthDays: 14 },
    snapshot: {
      asOf: '2026-12-07',
      time: null,
      cash: { kind: 'known', cents: 3200 },
      card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
    },
    costs: [
      {
        ...prdDanaSession.costs[1]!,
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
        stillOwed: [{ date: '2026-12-05', on: '2026-12-07' }],
      },
      {
        ...prdDanaSession.costs[0]!,
        schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } },
      },
    ],
  }
  const unknownFee = run(
    typed(10000),
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 0 },
        card: { amount: { kind: 'known', cents: 20000 }, access: 'available' },
      },
    },
    {
      type: 'addWithdrawal',
      withdrawal: { on: '2026-12-02', cashReceived: 5000, fee: { kind: 'unknown' }, reflected: false },
    },
    onDec3('Phone', 1000),
  )

  test('PD10 the itemized list adds up to the Debits line on every day of every session', () => {
    const all: [string, Session][] = [
      ...SESSIONS,
      ['carried Bus', carriedBus],
      ['fee on Day 1', noCostShort],
      ['unknown fee', unknownFee],
      ['Dana release example', danaExampleSession],
      ['unknown amount', run(typed(10000), onDec3('Food', 600), onDec3('Phone', null))],
      ['only unknown', run(typed(10000), onDec3('Phone', null))],
      ['card fee', withdrawalSession(available)],
    ]
    for (const [name, session] of all) {
      const picture = moneyPicture(session)
      if (picture === null) continue
      for (const panel of picture.panels) {
        const figure = panel.debitsTotal.figure
        const total = /^[−$]/.test(figure) ? Math.abs(centsOfFigure(figure)) : 0
        expect(listedCents(panel.debits.map((line) => line.text)), `${name} ${panel.heading}`).toBe(total)
      }
    }
    expect(need(carriedBus).panels.length).toBeGreaterThan(0)
  })

  test('PD11 a cost carried onto the count day is listed there with where it was due', () => {
    const picture = need(carriedBus)
    const day7 = panelOf(picture, '2026-12-07')
    expect(day7.debits).toEqual([
      { key: 'c2@2026-12-05', costId: 'c2', text: 'Bus −$4 (cash). Still owed: Day 5, Sat Dec 5', link: false },
    ])
    expect(day7.noCosts).toBeNull()
    expect(day7.moneyAvailable).toEqual({ figure: '$70', lines: [] })
    expect(day7.debitsTotal).toEqual({ figure: `${MINUS}$4`, lines: [] })
    expect(day7.moneyLeft).toEqual({ figure: '$66', lines: [] })
  })

  test('PD12 an unreflected withdrawal fee is listed on its day, known or not', () => {
    const day1 = panelOf(need(noCostShort), '2026-12-01')
    expect(day1.debits).toEqual([
      { key: 'withdrawal-w1@2026-12-01', costId: 'withdrawal-w1', text: `Withdrawal fee ${MINUS}$2`, link: false },
    ])
    expect(day1.noCosts).toBeNull()
    const day2 = panelOf(need(unknownFee), '2026-12-02')
    expect(day2.debits.map((line) => line.text)).toEqual(["Withdrawal fee amount I don't know"])
    expect(day2.debitsTotal.figure).toBe('no figure yet')
  })

  test('PD13 a cost with no date marks the leftover but not the money available on Day 1', () => {
    const picture = need(
      run(
        typed(10000),
        onDec3('Food', 600),
        phone({ label: 'Phone', schedule: { kind: 'once', on: { kind: 'unknown' } } }),
      ),
    )
    const day1 = panelOf(picture, '2026-12-01')
    expect(day1.moneyAvailable).toEqual(need(typed(10000)).usableTotal)
    expect(day1.moneyAvailable).toEqual({ figure: '$100', lines: [] })
    expect(day1.moneyLeft).toEqual({ figure: '$100', lines: ['does not include: Phone, no date'] })
    expect(panelOf(picture, '2026-12-02').moneyAvailable.lines).toEqual(['does not include: Phone, no date'])
  })

  // Family contribution c4, agreed as $23 on Dec 3 and $37 on Dec 5. Both were due before the count on Day 7 and are
  // still owed, so both count on Day 7, where Family contribution is listed twice.
  const twoInstallments: Session = {
    ...prdDanaSession,
    snapshot: {
      asOf: '2026-12-07',
      time: null,
      cash: { kind: 'known', cents: 3200 },
      card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
    },
    costs: [
      { ...prdDanaSession.costs[0]!, schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } } },
      { ...prdDanaSession.costs[1]!, schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } } },
      { ...prdDanaSession.costs[2]!, paid: ['2026-12-01'] },
      {
        ...prdDanaSession.costs[3]!,
        stillOwed: [
          { date: '2026-12-03', on: '2026-12-07' },
          { date: '2026-12-05', on: '2026-12-07' },
        ],
      },
    ],
    timingRequests: [
      {
        costId: 'c4',
        original: { on: '2026-12-05', cents: 6000 },
        proposed: [
          { on: '2026-12-03', cents: 2300 },
          { on: '2026-12-05', cents: 3700 },
        ],
        agreedInPart: null,
        status: 'agreedInFull',
      },
    ],
  }

  test('PD14 a cost listed twice on one day: both lines, distinct keys, and the list still sums to Debits', () => {
    const picture = need(twoInstallments)
    const day7 = panelOf(picture, '2026-12-07')
    expect(day7.debits).toEqual([
      {
        key: 'c4@2026-12-03',
        costId: 'c4',
        text: 'Family contribution −$23 (cash). Still owed: Day 3, Thu Dec 3',
        link: false,
      },
      {
        key: 'c4@2026-12-05',
        costId: 'c4',
        text: 'Family contribution −$37 (cash). Still owed: Day 5, Sat Dec 5',
        link: false,
      },
    ])
    expect(day7.debitsTotal).toEqual({ figure: `${MINUS}$60`, lines: [] })
    expect(listedCents(day7.debits.map((line) => line.text))).toBe(6000)
    for (const panel of picture.panels) {
      const keys = panel.debits.map((line) => line.key)
      expect(new Set(keys).size, panel.heading).toBe(keys.length)
    }
    // A carried line is not a one-off of the day it lands on.
    expect(cellOf(picture, '2026-12-07').oneOff).toEqual([])
  })

  test('PD9 the new labels pass the banned-phrase check', () => {
    for (const text of ['Money available', 'Debits', 'Money leftover'])
      expect(findBannedPhrases(text), text).toEqual([])
  })
})

// Rows PL1 to PL9: which days the calendar and the list draw. A plan chosen as 14 or 21 days draws the plan's days only.
// "I'm not sure" (the session's `planLengthUnsure`, set by the plan command from Enter's radio) draws Day 1 to the first short day.
const DASH = '−'
const needUnsure = (session: Session): MoneyPicture => need({ ...session, planLengthUnsure: true })
const drawnDates = (picture: MoneyPicture): string[] =>
  picture.calendar?.weeks
    .flat()
    .filter((cell) => cell.kind === 'day')
    .map((cell) => cell.date) ?? []
const DEC_1_TO_14 = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)

describe('moneyPicture, the days drawn', () => {
  test('PL1 plan chosen, money short on Day 17: the calendar, the list and the panels stop on Day 14', () => {
    const picture = need(sessionY)
    expect(drawnDates(picture)).toEqual(DEC_1_TO_14)
    expect(picture.listDays).toHaveLength(14)
    expect(picture.listDays.at(-1)).toEqual({
      label: 'Day 14, Mon Dec 14',
      money: { figure: '$16', lines: [CARD_LINE] },
    })
    expect(picture.panels.map((panel) => panel.date)).toEqual(DEC_1_TO_14)
    expect(cellOf(picture, '2026-12-15').kind).toBe('after')
    expect(cellOf(picture, '2026-12-15').figure).toBeNull()
    expect(cellOf(picture, '2026-12-17').figure).toBeNull()
    expect(cellOf(picture, '2026-12-17').name).toBe('Thu Dec 17, 2026')
  })

  test('PL2 plan chosen, first short day after the plan: no cell carries the mark, and the how-long line still names the day', () => {
    const picture = need(sessionY)
    expect(picture.calendar?.weeks.flat().some((cell) => cell.firstShort)).toBe(false)
    expect(picture.tabStop).toBe('2026-12-01')
    expect(picture.howLong.covers).toBe('Covers your listed costs for 16 days.')
    expect(picture.howLong.runsShort).toBe('(Money runs short Thu Dec 17)')
    expect(picture.legend).toEqual(['† does not include: card money, access not confirmed'])
  })

  test('PL3 plan chosen, money lasts longer than the plan: the plan days only, and the how-long line is as before', () => {
    const picture = need(typed(30000, food10))
    expect(drawnDates(picture)).toEqual(DEC_1_TO_14)
    expect(picture.listDays).toHaveLength(14)
    expect(picture.howLong).toEqual(V4)
    expect(picture.firstShort).toBeNull()
  })

  test('PL4 plan chosen as 21 days: Day 1 to Day 21 and no later day', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 21 },
      { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents: 30000 }, card: noCard } },
      food10,
    )
    const picture = need(session)
    expect(drawnDates(picture).at(-1)).toBe('2026-12-21')
    expect(picture.listDays).toHaveLength(21)
    expect(picture.howLong.runsShort).toBe('(Money runs short Thu Dec 31)')
  })

  test('PL5 plan chosen, short inside the plan: the first short day is marked as before', () => {
    const picture = need(prdDanaSession)
    expect(cellOf(picture, '2026-12-11').firstShort).toBe(true)
    expect(picture.listDays).toHaveLength(14)
  })

  test('PL6 not sure, short on Day 17: Day 1 to Day 17, the first short day marked, and nothing marks the plan end', () => {
    const picture = needUnsure(sessionY)
    expect(drawnDates(picture)).toEqual([...DEC_1_TO_14, '2026-12-15', '2026-12-16', '2026-12-17'])
    expect(picture.listDays).toHaveLength(17)
    expect(picture.listDays.at(-1)?.money.figure).toBe(`${DASH}$2 short`)
    expect(picture.panels).toHaveLength(17)
    const dec17 = cellOf(picture, '2026-12-17')
    expect(dec17.firstShort).toBe(true)
    expect(dec17.name).toBe('Day 17, Thu Dec 17, money left −$2 short, leaves something out, first short day')
    expect(picture.tabStop).toBe('2026-12-17')
    // Every drawn day keeps its number past Day 14, in the cells, the list and the panel headings.
    expect(picture.listDays.map((day) => day.label).slice(13)).toEqual([
      'Day 14, Mon Dec 14',
      'Day 15, Tue Dec 15',
      'Day 16, Wed Dec 16',
      'Day 17, Thu Dec 17',
    ])
    expect(picture.panels.map((panel) => panel.heading).slice(14)).toEqual([
      'Day 15, Tue Dec 15',
      'Day 16, Wed Dec 16',
      'Day 17, Thu Dec 17',
    ])
    expect(cellOf(picture, '2026-12-15').name).toMatch(/^Day 15, Tue Dec 15, money left \$10/)
    for (const cell of picture.calendar?.weeks.flat() ?? []) {
      expect(cell.planEnd, cell.date).toBe(false)
      expect(cell.name.toLowerCase(), cell.date).not.toContain('plan end')
      expect(cell.name.toLowerCase(), cell.date).not.toContain('after the plan')
    }
    for (const panel of picture.panels)
      expect(JSON.stringify(panel).toLowerCase(), panel.date).not.toContain('plan ends')
    expect(picture.planLine).toBe('Plan: from Day 1, Tue Dec 1 (no end date chosen).')
    expect(picture.end).toBeNull()
    expect(picture.pockets).toEqual([])
    expect(picture.firstShort).toEqual({
      label: 'First short day: Day 17, Thu Dec 17',
      money: { figure: `${DASH}$2 short`, lines: [CARD_LINE] },
    })
    expect(picture.noShortLine).toBeNull()
    expect(picture.lead).toEqual({
      kind: 'figure',
      label: 'First short day: Day 17, Thu Dec 17',
      poster: null,
      sub: null,
    })
  })

  test('PL7 not sure, no short day within 180 days: all 180 days, Day 1 to Day 180', () => {
    const picture = needUnsure(typed(180000, food10))
    const dates = drawnDates(picture)
    expect(dates).toHaveLength(180)
    expect(dates[0]).toBe('2026-12-01')
    expect(dates.at(-1)).toBe('2027-05-29')
    expect(picture.listDays).toHaveLength(180)
    expect(picture.listDays.at(-1)?.label).toBe('Day 180, Sat May 29')
    expect(picture.panels).toHaveLength(180)
    expect(picture.calendar?.caption).toBe('December 2026 to May 2027')
    expect(picture.calendar?.weeks.flat().some((cell) => cell.firstShort)).toBe(false)
    expect(picture.calendar?.weeks.flat().some((cell) => cell.planEnd)).toBe(false)
    expect(picture.planLine).toBe('Plan: from Day 1, Tue Dec 1 (no end date chosen).')
    expect(picture.end).toBeNull()
    expect(picture.pockets).toEqual([])
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day in the 180 days counted for the costs listed.')
    expect(picture.lead).toEqual({
      kind: 'sentence',
      label: 'First short day',
      poster: 'No short day in the 180 days counted for the costs listed.',
      sub: null,
    })
  })

  test('PL10 pay expected after the drawn days: no pay cell, the grid ends on the last drawn day, the pay stays in its section', () => {
    // Dana's plan is Dec 1 to Dec 14. Pay on Tue Dec 15 is the next day, in the last week of the grid.
    const picture = need(withPay(prdDanaSession, '2026-12-15'))
    expect(picture.calendar?.weeks.flat().some((cell) => cell.payExpected)).toBe(false)
    expect(picture.calendar?.weeks.flat().some((cell) => cell.name.includes('pay expected'))).toBe(false)
    expect(picture.panels.every((panel) => panel.pay === null)).toBe(true)
    expect(picture.listDays.map((day) => day.label)).toEqual(need(prdDanaSession).listDays.map((day) => day.label))
    expect(picture.pay[0]?.lines[0]).toBe('Expected on: Tue Dec 15, 2026')
    // The pay marker does not move the grid: the same weeks as with no pay at all.
    expect(picture.calendar?.weeks.map((week) => week.map((cell) => cell.date))).toEqual(
      need(prdDanaSession).calendar?.weeks.map((week) => week.map((cell) => cell.date)),
    )
  })

  test('PL11 not sure with pay on a drawn day marks it, and pay after the 180 counted days marks nothing', () => {
    // Dana is short on Day 11 (Dec 11). Ticket 53: the days run on through seven days after the pay day.
    const on = needUnsure(withPay(prdDanaSession, '2026-12-09'))
    expect(cellOf(on, '2026-12-09').payExpected).toBe(true)
    expect(drawnDates(on).at(-1)).toBe('2026-12-16')
    const after = needUnsure(withPay(prdDanaSession, '2026-12-12'))
    expect(cellOf(after, '2026-12-12').payExpected).toBe(true)
    expect(drawnDates(after).at(-1)).toBe('2026-12-19')
    const beyond = needUnsure(withPay(prdDanaSession, '2027-06-02'))
    expect(beyond.calendar?.weeks.flat().some((cell) => cell.payExpected)).toBe(false)
    expect(drawnDates(beyond).at(-1)).toBe('2026-12-11')
  })

  test('PL8 not sure, short late: the run reaches Day 31 and the lead follows it with no Day 14 end figure', () => {
    const picture = needUnsure(typed(30000, food10))
    expect(picture.listDays).toHaveLength(31)
    expect(picture.listDays.at(-1)).toEqual({
      label: 'Day 31, Thu Dec 31',
      money: { figure: `${DASH}$10 short`, lines: [] },
    })
    expect(cellOf(picture, '2026-12-31').firstShort).toBe(true)
    expect(picture.calendar?.caption).toBe('December 2026')
    expect(picture.planLine).toBe('Plan: from Day 1, Tue Dec 1 (no end date chosen).')
    expect(picture.end).toBeNull()
    expect(picture.pockets).toEqual([])
    expect(picture.firstShort).toEqual({
      label: 'First short day: Day 31, Thu Dec 31',
      money: { figure: `${DASH}$10 short`, lines: [] },
    })
    expect(picture.lead).toEqual({
      kind: 'date',
      label: 'First short day',
      poster: 'Thu Dec 31',
      sub: `Day 31, ${DASH}$10 short`,
    })
    expect(picture.howLong).toEqual(V4)
  })

  test('PL9 not sure, complete short day past Day 14, single-pocket shortfall, partial notShort, and cant-tell states', () => {
    // Complete short day past Day 14: $240 cash + $10/day food -> Day 25, Fri Dec 25.
    const day25 = needUnsure(typed(24000, food10))
    expect(day25.planLine).toBe('Plan: from Day 1, Tue Dec 1 (no end date chosen).')
    expect(day25.end).toBeNull()
    expect(day25.pockets).toEqual([])
    expect(day25.lead).toEqual({
      kind: 'date',
      label: 'First short day',
      poster: 'Fri Dec 25',
      sub: `Day 25, ${DASH}$10 short`,
    })
    expect(day25.firstShortAfterPlan).toBeNull()

    // Single-pocket shortfall on Day 16 before combined shortfall on Day 25.
    const pocketFirst = needUnsure(
      run(
        emptySession,
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true },
        {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: { kind: 'known', cents: 15000 },
            card: { amount: { kind: 'known', cents: 9000 }, access: 'available' },
          },
        },
        food10,
      ),
    )
    expect(pocketFirst.pocketShort).toEqual({
      label: 'Cash runs short first: Day 16, Wed Dec 16',
      money: { figure: `${DASH}$10 short`, lines: [] },
    })
    expect(pocketFirst.firstShort).toEqual({
      label: 'First short day: Day 25, Fri Dec 25',
      money: { figure: `${DASH}$10 short`, lines: [] },
    })
    expect(pocketFirst.lead).toEqual({
      kind: 'date',
      label: 'First short day',
      poster: 'Fri Dec 25',
      sub: `Day 25, ${DASH}$10 short`,
    })
    expect(pocketFirst.end).toBeNull()
    expect(pocketFirst.pockets).toEqual([])

    // Partial notShort over 180 days: unknown card access, $20 one-off Phone on Day 1.
    const partialNotShort = needUnsure(
      run(
        emptySession,
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true },
        {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: { kind: 'known', cents: 10000 },
            card: { amount: { kind: 'known', cents: 20000 }, access: 'unknown' },
          },
        },
        phone({
          amount: { kind: 'known', cents: 2000 },
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-01' } },
        }),
      ),
    )
    expect(partialNotShort.noShortLine).toBe('No short day shows yet. These figures leave something out.')
    expect(partialNotShort.lead).toEqual({
      kind: 'sentence',
      label: 'First short day',
      poster: 'No short day shows yet. These figures leave something out.',
      sub: null,
    })
    expect(partialNotShort.end).toBeNull()
    expect(partialNotShort.pockets).toEqual([])

    // No cash or no costs still yields CANT_TELL with no Day 14 end or placeholderRange.
    const noCash = needUnsure(
      run(
        emptySession,
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true },
        { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'unknown' }, card: noCard } },
        food10,
      ),
    )
    expect(noCash.lead).toEqual({ kind: 'cant', label: null, poster: CANT_TELL, sub: CANT_TELL_CASH })
    expect(noCash.end).toBeNull()
    expect(noCash.pockets).toEqual([])
    expect(noCash.placeholderRange).toBeNull()

    const noCosts = needUnsure(typed(10000))
    expect(noCosts.lead).toEqual({ kind: 'cant', label: null, poster: CANT_TELL, sub: CANT_TELL_COST })
    expect(noCosts.end).toBeNull()
    expect(noCosts.pockets).toEqual([])
    expect(noCosts.placeholderRange).toBeNull()
  })
})

// Rows FS1 to FS5: the first short day after the plan end is told under "How long it lasts", in its own figure row.
describe('moneyPicture, a first short day after the plan', () => {
  // $150 cash and Food $10 a day through the plan, and a Phone with no amount on Tue Dec 15, after the plan end.
  const phoneAfter = typed(
    15000,
    food10,
    phone({ amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-15' } } }),
  )

  test('FS1 partial: the figure, its day and the line its figure carries', () => {
    const picture = need(phoneAfter)
    expect(picture.firstShortAfterPlan).toEqual({
      label: 'First short day after the plan: Wed Dec 16, 2026',
      money: { figure: `${DASH}$10 short`, lines: ['does not include: Phone, amount not known'] },
    })
    expect(picture.firstShort).toBeNull()
    expect(picture.howLong.runsShort).toBe('(Money runs short Wed Dec 16)')
  })

  test('FS2 a cost due the day after the plan ends: $0 at the plan end, then Tue Dec 15 at −$47', () => {
    const afterPlan = typed(
      14000,
      food10,
      phone({
        amount: { kind: 'known', cents: 3700 },
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-15' } },
      }),
    )
    const picture = need(afterPlan)
    expect(picture.end?.money).toEqual({ figure: '$0', lines: [] })
    expect(picture.firstShort).toBeNull()
    expect(picture.firstShortAfterPlan).toEqual({
      label: 'First short day after the plan: Tue Dec 15, 2026',
      money: { figure: `${DASH}$47 short`, lines: [] },
    })
  })

  test('FS3 a first short day inside the plan, no short day, and a short day under "not sure" have no such row', () => {
    expect(need(prdDanaSession).firstShortAfterPlan).toBeNull()
    expect(need(typed(180000, food10)).firstShortAfterPlan).toBeNull()
    expect(needUnsure(phoneAfter).firstShortAfterPlan).toBeNull()
  })

  test('FS4 the row changes no other figure: the lead, the days and the tray line are the same', () => {
    const picture = need(phoneAfter)
    expect(picture.end?.money).toEqual({ figure: '$10', lines: [] })
    expect(picture.listDays).toHaveLength(14)
    expect(picture.howLong.partialNote).toBe(howLongPartial)
  })

  test('FS5 the new label passes the banned phrases', () => {
    expect(findBannedPhrases(FIRST_SHORT_AFTER_PLAN)).toEqual([])
  })
})

// Rows MB1 to MB6: the drawn days split by month. The first month and the month with the first short day show as grids;
// every month between shows its money available, debits and money leftover.
const foodThrough = (first: string, last: string): Command => ({
  type: 'addCost',
  cost: { ...food10.cost, schedule: { kind: 'daily', first, last: { kind: 'date', date: last } } },
})
const summariesOf = (picture: MoneyPicture) =>
  picture.months.map((month) =>
    month.summary === null
      ? null
      : [month.summary.available.figure, month.summary.debits.figure, month.summary.leftover.figure],
  )
// $1,800 and Food at $10 a day on each of the 180 days: the money ends exactly on $0 on Day 180, and no day is short.
const all180 = needUnsure(typed(180000, food10))
// $1,000 and $10 a day: the money runs short on Day 101, Thu Mar 11, which "not sure" draws as the last day.
const shortInMarch = needUnsure(typed(100000, food10))

describe('moneyPicture, the months', () => {
  test('MB1 not sure, no short day in 180 days: the first month is a grid and five months are summaries', () => {
    expect(all180.months.map((month) => month.heading)).toEqual([
      'December 2026',
      'January 2027',
      'February 2027',
      'March 2027',
      'April 2027',
      'May 2027',
    ])
    expect(all180.months.map((month) => month.key)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
    ])
    expect(summariesOf(all180)).toEqual([
      null,
      ['$1,490', `${DASH}$310`, '$1,180'],
      ['$1,180', `${DASH}$280`, '$900'],
      ['$900', `${DASH}$310`, '$590'],
      ['$590', `${DASH}$300`, '$290'],
      ['$290', `${DASH}$290`, '$0'],
    ])
    // The money at the start of a month is the leftover of the day before: the last day of the month before.
    expect(cellOf(all180, '2026-12-31').figure?.figure).toBe('$1,490')
    expect(cellOf(all180, '2027-05-29').figure?.figure).toBe('$0')
    expect(all180.months.map((month) => month.dates.length)).toEqual([31, 31, 28, 31, 30, 29])
    expect(all180.months.flatMap((month) => month.dates)).toEqual(drawnDates(all180))
  })

  test('MB2 the first month is the same grid as the continuous one, for that month only', () => {
    const first = all180.months[0]
    expect(first?.weeks.map((week) => week[0]?.date)).toEqual([
      '2026-11-29',
      '2026-12-06',
      '2026-12-13',
      '2026-12-20',
      '2026-12-27',
    ])
    // The last week holds Dec 27 to Jan 2: the days of January in it are blank date cells with no figure, and a month's
    // grid has no month name on its last day.
    const week = first?.weeks[4] ?? []
    expect(week.map((cell) => cell.kind)).toEqual(['day', 'day', 'day', 'day', 'day', 'after', 'after'])
    expect(week.map((cell) => cell.dateText)).toEqual(['27', '28', '29', '30', '31', '1', '2'])
    expect(week[5]?.figure).toBeNull()
    expect(all180.months[1]?.weeks[0]?.map((cell) => cell.kind)).toEqual([
      'before',
      'before',
      'before',
      'before',
      'before',
      'day',
      'day',
    ])
    expect(all180.months[1]?.weeks[0]?.map((cell) => cell.dateText)).toEqual([
      '27',
      '28',
      '29',
      '30',
      '31',
      'Jan 1',
      '2',
    ])
  })

  test('MB3 not sure, short in March: December is a grid, January and February are summaries, March is a grid', () => {
    expect(shortInMarch.months.map((month) => month.heading)).toEqual([
      'December 2026',
      'January 2027',
      'February 2027',
      'March 2027',
    ])
    expect(summariesOf(shortInMarch)).toEqual([
      null,
      ['$690', `${DASH}$310`, '$380'],
      ['$380', `${DASH}$280`, '$100'],
      null,
    ])
    expect(cellOf(shortInMarch, '2027-03-11').firstShort).toBe(true)
    expect(shortInMarch.months[3]?.dates.at(-1)).toBe('2027-03-11')
    expect(shortInMarch.tabStop).toBe('2027-03-11')
  })

  test('MB4 a chosen plan that stays in one month, and one that crosses the new year, split the same way', () => {
    expect(need(prdDanaSession).months.map((month) => month.key)).toEqual(['2026-12'])
    expect(need(prdDanaSession).months[0]?.summary).toBeNull()
    expect(need(prdDanaSession).calendar?.captionEnds).toEqual({ first: 'December 2026', last: null })
    const crossing = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-20', lengthDays: 21 },
      { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents: 100000 }, card: noCard } },
      foodThrough('2026-12-20', '2027-01-09'),
    )
    const picture = need(crossing)
    expect(picture.months.map((month) => month.heading)).toEqual(['December 2026', 'January 2027'])
    expect(summariesOf(picture)).toEqual([null, ['$880', `${DASH}$90`, '$790']])
  })

  test('MB5 the caption has its two ends, and the caption text still says to', () => {
    expect(all180.calendar?.caption).toBe('December 2026 to May 2027')
    expect(all180.calendar?.captionEnds).toEqual({ first: 'December 2026', last: 'May 2027' })
    expect(shortInMarch.calendar?.captionEnds).toEqual({ first: 'December 2026', last: 'March 2027' })
  })

  test('MB6 a partial month keeps the dagger lines and the legend, and an unknown debit shows no figure', () => {
    const rent = phone({
      label: 'Rent',
      amount: { kind: 'unknown' },
      schedule: { kind: 'once', on: { kind: 'known', date: '2027-01-10' } },
    })
    const picture = needUnsure(
      run(
        emptySession,
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
        {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: { kind: 'known', cents: 10000 },
            card: { amount: { kind: 'known', cents: 20000 }, access: 'unknown' },
          },
        },
        rent,
      ),
    )
    const january = picture.months[1]?.summary
    expect(january?.available).toEqual({ figure: '$100', lines: [CARD_LINE] })
    expect(january?.debits).toEqual({
      figure: 'no figure yet',
      lines: ['missing: Rent, amount not known'],
    })
    expect(january?.leftover.figure).toBe('$100')
    expect(january?.leftover.lines).toEqual([`${CARD_LINE}; Rent, amount not known`])
    expect(picture.legend).toContain(`† ${CARD_LINE}`)
    expect(picture.legend).toContain(`† ${CARD_LINE}; Rent, amount not known`)
    expect(picture.legend).toContain('† missing: Rent, amount not known')
    // February starts from January's leftover and takes nothing.
    expect(picture.months[2]?.summary?.debits.figure).toBe('$0')
  })

  test('MB7 a later month that begins already short is a grid, with no summary', () => {
    // $100 and Food at $10 a day from Sun Dec 20: short on Day 11, Wed Dec 30, and short on every day of January.
    const picture = need(
      run(
        emptySession,
        { type: 'setPlan', start: '2026-12-20', lengthDays: 21 },
        { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents: 10000 }, card: noCard } },
        foodThrough('2026-12-20', '2027-01-09'),
      ),
    )
    expect(picture.months.map((month) => month.heading)).toEqual(['December 2026', 'January 2027'])
    expect(cellOf(picture, '2026-12-30').firstShort).toBe(true)
    expect(cellOf(picture, '2027-01-01').short).toBe(true)
    expect(cellOf(picture, '2027-01-01').firstShort).toBe(false)
    expect(summariesOf(picture)).toEqual([null, null])
  })

  test('MB8 a later month with no short day stays a summary, in the same chosen plan', () => {
    // $350 and Food at $10 a day from Dec 20: $230 on Dec 31 and $140 on Jan 9. No day is short.
    const clear = need(
      run(
        emptySession,
        { type: 'setPlan', start: '2026-12-20', lengthDays: 21 },
        { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents: 35000 }, card: noCard } },
        foodThrough('2026-12-20', '2027-01-09'),
      ),
    )
    expect(summariesOf(clear)).toEqual([null, ['$230', `${DASH}$90`, '$140']])
  })

  test('MB9 each month carries the short label of its button', () => {
    expect(all180.months.map((month) => month.label)).toEqual([
      'Dec 2026',
      'Jan 2027',
      'Feb 2027',
      'Mar 2027',
      'Apr 2027',
      'May 2027',
    ])
    expect(need(prdDanaSession).months.map((month) => month.label)).toEqual(['Dec 2026'])
  })
})

// Rows EM1 to EM3 and EM6 of ticket 47: the picture of a plan of any length. Expected values are the ticket's literals.
const planOf = (start: string, lengthDays: number, cents: number): Session =>
  run(
    emptySession,
    { type: 'setPlan', start, lengthDays },
    { type: 'setSnapshot', snapshot: { time: null, cash: { kind: 'known', cents }, card: noCard } },
    { type: 'addCost', cost: { ...food10.cost, schedule: { kind: 'daily', first: start, last: { kind: 'planEnd' } } } },
  )
const weekRows = (picture: MoneyPicture): number => picture.calendar?.weeks.length ?? 0
const planEndDates = (picture: MoneyPicture): string[] =>
  picture.calendar?.weeks
    .flat()
    .filter((cell) => cell.planEnd)
    .map((cell) => cell.date) ?? []

describe('moneyPicture, a plan of any length', () => {
  test('EM1 10 days from Dec 1', () => {
    const picture = need(planOf('2026-12-01', 10, 10000))
    expect(picture.planLine).toBe('Plan: Day 1, Tue Dec 1 to Day 10, Thu Dec 10.')
    expect(drawnDates(picture)).toHaveLength(10)
    expect(weekRows(picture)).toBe(2)
    expect(planEndDates(picture)).toEqual(['2026-12-10'])
  })

  test('EM2 30 days from Dec 20', () => {
    const picture = need(planOf('2026-12-20', 30, 30000))
    expect(picture.calendar?.caption).toBe('December 2026 to January 2027')
    expect(weekRows(picture)).toBe(5)
    expect(planEndDates(picture)).toEqual(['2027-01-18'])
    expect(picture.end?.label).toBe('Money left at the end of Day 30, Mon Jan 18')
  })

  test('EM3 180 days: the first month is a grid and the five others are summaries', () => {
    const picture = need(planOf('2026-12-01', 180, 180000))
    expect(picture.calendar?.caption).toBe('December 2026 to May 2027')
    expect(weekRows(picture)).toBe(26)
    expect(picture.months.map((month) => month.heading)).toEqual([
      'December 2026',
      'January 2027',
      'February 2027',
      'March 2027',
      'April 2027',
      'May 2027',
    ])
    expect(picture.months.map((month) => month.summary === null)).toEqual([true, false, false, false, false, false])
    expect(planEndDates(picture)).toEqual(['2027-05-29'])
    expect(drawnDates(picture)).toHaveLength(180)
  })

  test('EM3b a month with a short day is a grid', () => {
    const picture = need(planOf('2026-12-01', 180, 120000))
    const short = picture.months.filter((month) => month.summary === null).map((month) => month.key)
    expect(short).toEqual(['2026-12', '2027-03', '2027-04', '2027-05'])
  })
})

const bankSession = (
  bank: NonNullable<SnapshotInput['bank']> | undefined,
  permitted: CostInput['permitted'],
  cashCents = 4000,
): Session =>
  run(
    emptySession,
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: cashCents },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
        ...(bank === undefined ? {} : { bank }),
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Food',
        amount: { kind: 'known', cents: 1000 },
        schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
        permitted,
        assigned: 'unassigned',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
  )
const both = {
  checking: { amount: { kind: 'known', cents: 20000 }, counted: true },
  savings: { amount: { kind: 'known', cents: 50000 }, counted: false },
} as const

describe('bank accounts in the money picture (ticket 46)', () => {
  test('KM1 the assets list each account, the pockets list the bank, and the usable total counts only checking', () => {
    const picture = need(bankSession(both, 'cash'))
    expect(picture.bank).toEqual(['Checking: $200, counted', 'Savings: $500, not counted'])
    expect(picture.usableTotal).toEqual({ figure: '$240', lines: [] })
    expect(picture.pocketsHeading).toBe('Cash, card and bank')
    expect(picture.pockets.map((pocket) => [pocket.label, pocket.money.figure])).toEqual([
      ['Cash at the end of Day 14, Mon Dec 14', '−$100 short'],
      ['Card at the end of Day 14, Mon Dec 14', 'No card'],
      ['Bank at the end of Day 14, Mon Dec 14', '$200'],
    ])
    expect(picture.pocketShort).toEqual({
      label: 'Cash runs short first: Day 5, Sat Dec 5',
      money: { figure: '−$10 short', lines: [] },
    })
  })

  test('KM2 a session with no bank account reads as before', () => {
    for (const session of [prdDanaSession, reneeExampleSession]) {
      const picture = need(session)
      expect(picture.bank).toEqual([])
      expect(picture.pocketsHeading).toBe('Cash and card')
      expect(picture.pockets).toHaveLength(2)
    }
  })

  test('KM3 a Bank only cost with no counted bank money is listed as unresolved, and the day panel says so', () => {
    const picture = need(bankSession({ checking: both.checking, savings: both.savings }, 'bank'))
    expect(picture.unresolved).toEqual([])
    const none = need(bankSession({ checking: { ...both.checking, counted: false }, savings: both.savings }, 'bank'))
    expect(none.unresolved).toEqual(['Food: set to bank, and no bank money is counted.'])
    expect(none.pocketsHeading).toBe('Cash and card')
    const panel = none.panels.find((entry) => entry.date === '2026-12-05')
    expect(panel?.debits[0]?.text).toBe('Food −$10 (set to bank, and no bank money is counted)')
  })

  test('KM4 the bank pocket can run short first', () => {
    const picture = need(bankSession({ checking: { amount: { kind: 'known', cents: 2000 }, counted: true } }, 'bank'))
    expect(picture.pocketShort).toEqual({
      label: 'Bank runs short first: Day 3, Thu Dec 3',
      money: { figure: '−$10 short', lines: [] },
    })
  })

  test('KM5 a counted account marked I do not know makes the total partial and names the account', () => {
    const picture = need(bankSession({ checking: { amount: { kind: 'unknown' }, counted: true } }, 'cash'))
    expect(picture.usableTotal).toEqual({ figure: '$40', lines: ['does not include: the checking amount'] })
    expect(picture.tray.usableDagger).toBe(true)
    expect(picture.tray.legend).toEqual(['† does not include: the checking amount'])
    expect(picture.bank).toEqual(["Checking: I don't know, counted"])
  })

  test('KM8 the calendar reads the combined figure and a cash debit says cash', () => {
    const picture = need(bankSession(both, 'cash'))
    const day5 = picture.panels.find((entry) => entry.date === '2026-12-05')
    expect(day5?.moneyLeft).toEqual({ figure: '$190', lines: [] })
    expect(day5?.debits[0]?.text).toBe('Food −$10 (cash)')
    const bank = need(bankSession(both, 'bank'))
    expect(bank.panels.find((entry) => entry.date === '2026-12-05')?.debits[0]?.text).toBe('Food −$10 (bank)')
  })

  test('the bank words trip no banned phrase', () => {
    const picture = need(bankSession(both, 'bank'))
    const texts = [...picture.bank, picture.pocketsHeading, ...picture.pockets.map((pocket) => pocket.label)]
    for (const text of texts) expect(findBannedPhrases(text)).toEqual([])
  })
})

const onDay = (date: string) => ({ kind: 'known', date }) as const
const cents54 = (cents: number) => ({ kind: 'known', cents }) as const

describe('ticket 54: the picture with more than one income', () => {
  const W2: IncomeExpectation = {
    amount: cents54(20000),
    expectedOn: onDay('2026-12-10'),
    usableOn: onDay('2026-12-12'),
    method: 'check',
    confirmed: 'yes',
  }
  const IW2: IncomeExpectation = {
    amount: cents54(8000),
    expectedOn: onDay('2026-12-04'),
    usableOn: onDay('2026-12-05'),
    method: 'payCard',
    confirmed: 'unknown',
    source: 'unemployment',
    repeats: 'weekly',
  }
  const W2_LINES = [
    'Expected on: Day 10, Thu Dec 10',
    'Amount: $200',
    'Usable on: Day 12, Sat Dec 12',
    'How it is paid: Check',
    'Confirmed: Yes',
    'In the figures: not counted, it is paid by check, pay card or another way',
  ]
  const foodDaily: CostInput = {
    label: 'Food',
    amount: cents54(1000),
    schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'everyday',
    issuer: 'notApplicable',
  }
  /** Day 1 is Dec 1; a plan of 14 days, or "I'm not sure"; Food $10 every day, cash only; then the incomes. */
  const sessionOf = (cash: number, unsure: boolean, incomes: IncomeExpectation[]): Session =>
    run(
      emptySession,
      unsure
        ? { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true }
        : { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: { time: null, cash: cents54(cash), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
      },
      { type: 'addCost', cost: foodDaily },
      { type: 'setIncomes', incomes },
    )
  const weekly = (cents: number, expected: string, usable: string): IncomeExpectation => ({
    amount: cents54(cents),
    expectedOn: onDay(expected),
    usableOn: onDay(usable),
    method: 'cash',
    confirmed: 'unknown',
    repeats: 'weekly',
  })
  const once = (cents: number | null, date: string): IncomeExpectation => ({
    amount: cents === null ? { kind: 'unknown' } : cents54(cents),
    expectedOn: onDay(date),
    usableOn: onDay(date),
    method: 'cash',
    confirmed: 'unknown',
  })

  test('IM1 Dana: one block with no heading, the five lines of today and the line that says it is not counted', () => {
    const blocks = need(prdDanaSession).pay
    expect(blocks).toHaveLength(1)
    expect(blocks[0]?.heading).toBeNull()
    expect(blocks[0]?.lines).toHaveLength(6)
    expect(blocks[0]?.lines.at(-1)).toBe('In the figures: not counted, the amount is not known')
  })

  test('IM2 no income: one block that says so', () => {
    expect(need(reneeExampleSession).pay).toEqual([{ heading: null, lines: ['No expected pay is recorded.'] }])
  })

  test('IM3 two incomes: each under its kind, a repeating one in the lines of J17', () => {
    expect(need(sessionOf(4000, false, [W2, IW2])).pay).toEqual([
      { heading: 'Pay from a job', lines: W2_LINES },
      {
        heading: 'Unemployment',
        lines: [
          'First pay day: Day 4, Fri Dec 4',
          'How often: Every week',
          'Amount each payment: $80',
          'First usable day: Day 5, Sat Dec 5',
          'How it is paid: Pay card',
          "Confirmed: I don't know",
          'In the figures: not counted, it is paid by check, pay card or another way',
        ],
      },
    ])
  })

  test('IM4 two incomes of one kind are told apart', () => {
    expect(need(sessionOf(4000, false, [W2, W2])).pay.map((block) => block.heading)).toEqual([
      'Pay from a job, 1 of 2',
      'Pay from a job, 2 of 2',
    ])
  })

  test('IM4b a lone income that is not from a job is headed by its kind', () => {
    const lone: IncomeExpectation = { ...once(10000, '2026-12-06'), source: 'socialSecurity' }
    const blocks = need(sessionOf(4000, false, [lone])).pay
    expect(blocks.map((block) => block.heading)).toEqual(['Social Security or disability'])
    expect(blocks[0]?.lines).toHaveLength(6)
    // A cash pay with a known amount and day counts, and the line says so (ticket 64, P12).
    expect(blocks[0]?.lines.at(-1)).toBe('In the figures: counted from the day it can be used')
  })

  test('IM5 a day two incomes pay lists both; a later payment shows its own days', () => {
    const twoPaid = need(sessionOf(4000, false, [once(10000, '2026-12-06'), weekly(8000, '2026-12-06', '2026-12-06')]))
    expect(panelOf(twoPaid, '2026-12-06').pay?.map((block) => block.heading)).toEqual([
      'Pay from a job, 1 of 2',
      'Pay from a job, 2 of 2',
    ])
    const later = need(sessionOf(4000, false, [weekly(8000, '2026-12-06', '2026-12-07')]))
    // The pay counts on the day it can be used, Dec 14, so that is the day whose panel holds its lines.
    const lines = panelOf(later, '2026-12-14').pay?.[0]?.lines ?? []
    expect(lines).toContain('Expected on: Day 13, Sun Dec 13')
    expect(lines).toContain('Amount each payment: $80')
    expect(lines).toContain('Usable on: Day 14, Mon Dec 14')
    expect(lines.at(-1)).toBe('In the figures: counted from the day it can be used')
    expect(panelOf(later, '2026-12-13').pay).toBeNull()
  })

  test('IM6 the circle with an amount left out: the pay with no amount is not counted, never as $0, and the figure is complete', () => {
    const picture = need(sessionOf(55000, true, [once(null, '2027-01-26'), once(60000, '2027-01-28')]))
    const day = panelOf(picture, '2027-01-28')
    expect(day.ringNote).toBe('Back at $0 or above on this day if the pay I expect comes.')
    expect(day.moneyLeft).toEqual({ figure: '$560', lines: [] })
    expect(day.payCredit).toEqual({ label: 'Pay counted', text: '+$600' })
    expect(picture.legend).toEqual([])
    const left = panelOf(picture, '2027-01-26')
    expect(left.payTag).toBe('Pay expected, not counted')
    expect(left.payCredit).toBeNull()
    expect(left.pay?.[0]?.lines.at(-1)).toBe('In the figures: not counted, the amount is not known')
  })

  test('IM7 a month shown as a summary lists its later pay days as counted, with the credit row', () => {
    const picture = need(
      sessionOf(400000, true, [{ ...weekly(5000, '2026-12-04', '2026-12-04'), usableOn: { kind: 'unknown' } }]),
    )
    const january = picture.months.find((month) => month.key === '2027-01')
    expect(january?.summary).not.toBeNull()
    expect(january?.summary?.credits).toBe('+$250')
    expect(january?.laterPays).toBe('Pay expected, counted: Fri Jan 1, Fri Jan 8, Fri Jan 15, Fri Jan 22, Fri Jan 29')
    expect(picture.months[0]?.laterPays).toBeNull()
  })

  test('IM8 a weekly pay shows its credit on each pay day; the circle sentence is on the one day, the figure is its own', () => {
    const one = need(sessionOf(4000, false, [weekly(8000, '2026-12-06', '2026-12-06')]))
    const day6 = panelOf(one, '2026-12-06')
    expect(day6.ringNote).toBe('Back at $0 or above on this day if the pay I expect comes.')
    expect(day6.moneyLeft).toEqual({ figure: '$60', lines: [] })
    expect(day6.payCredit).toEqual({ label: 'Pay counted', text: '+$80' })
    expect(panelOf(one, '2026-12-13').payCredit).toEqual({ label: 'Pay counted', text: '+$80' })
    expect(panelOf(one, '2026-12-13').ringNote).toBeNull()
    expect(panelOf(one, '2026-12-08').payCredit).toBeNull()
  })

  test('IW4 the words of more than one income promise nothing', () => {
    const picture = need(sessionOf(4000, false, [W2, IW2, W2]))
    const plan = { start: '2026-12-01', lengthDays: 14 }
    const texts = [
      ...picture.pay.flatMap((block) => [block.heading ?? '', ...block.lines]),
      ...Object.values(payRepeatWords),
      ...Object.values(incomeSourceWords),
      describePay(IW2, plan),
      laterPaysLine(['2027-01-08', '2027-01-22']),
      laterPaysLine(['2027-01-08', '2027-01-22'], true),
      ', pay expected from 2 incomes, counted',
      ', pay expected from 2 incomes, 1 counted',
      ', pay expected, counted +$80',
      ', counts expected pay',
    ]
    for (const text of texts) {
      expect(findBannedPhrases(text), text).toEqual([])
      for (const banned of ['safe', 'enough', 'will arrive', appName.toLowerCase()]) {
        expect(text.toLowerCase(), text).not.toContain(banned)
      }
    }
  })
})
