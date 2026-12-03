// Unit suite money-picture: rows M1 to M24. Figures are the PRD's literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  danaPreWithdrawalCardFoodSession,
  emptySession,
  reneeExampleSession,
  type Command,
  type CostInput,
  type Session,
  type SnapshotInput,
} from '../../../packages/domain'
import {
  describeHowLong,
  howLong,
  howLongCarriedHeading,
  howLongCounting,
  howLongHeading,
  howLongNoCosts,
  howLongPartial,
  toForecastInput,
} from '../../../packages/domain'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { moneyPicture, type MoneyPicture } from './money-picture'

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

const NOT_INCLUDED = 'does not include: Food, not assigned to cash or card; Contact, not assigned to cash or card'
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

describe('moneyPicture, Dana', () => {
  const picture = need(danaExampleSession)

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
      'Contact: not assigned to cash or card.',
    ])
    expect(picture.costs).toEqual([
      'Food: $6 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash or card. Paid from: Not decided.',
      'Bus: $4 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.',
      'Contact: $15 on Day 1, Tue Dec 1. Can be paid by: Cash or card. Paid from: Not decided.',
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
    for (const pocket of picture.pockets) expect(pocket.money.lines).toEqual([NOT_INCLUDED])
  })

  test('M5 expected pay is listed and nothing is owed later or without a date', () => {
    expect(picture.pay).toEqual([
      'Expected on: Tue Dec 15, 2026',
      "Amount: I don't know",
      "Usable on: I don't know",
      "How it is paid: I don't know",
      'Confirmed: No',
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
    expect(picture.end.money).toEqual({ figure: '−$30 short', lines: [] })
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
    expect(picture.pay).toEqual(['No expected pay is recorded.'])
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
    const picture = need(run(danaExampleSession, phone({})))
    expect(picture.owedLater).toEqual(['Phone: $25 on Sun Dec 20, 2026. Owed later, and not in the end figure.'])
    expect(picture.end.money).toEqual({ figure: '−$37 short', lines: [] })
  })

  test('M10 a cost with no amount and no date is in no figure', () => {
    const picture = need(
      run(
        danaExampleSession,
        phone({ amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'unknown' } } }),
      ),
    )
    expect(picture.unscheduled).toEqual(["Phone: I don't know. No date yet, so it is in no figure."])
    expect(picture.end.money).toEqual({ figure: '−$37 short', lines: ['does not include: Phone, no date'] })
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
    expect(picture.end.money).toEqual({ figure: 'no figure yet', lines: ['missing: the cash amount'] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day can be shown yet.')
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
    expect(picture.end.money).toEqual({ figure: '$80', lines: ['payment method unresolved: Rent'] })
    expect(picture.noShortLine).toBe('No short day shows yet. These figures leave something out.')
    expect(picture.costs).toEqual(['Rent: $20 on Day 3, Thu Dec 3. Can be paid by: Needs a bank or another way.'])
  })

  test('M13 it reads a frozen session twice and gives the same picture', () => {
    const frozen = deepFreeze(structuredClone(danaExampleSession))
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
    const locked = run(danaExampleSession, { type: 'lockDayOne' })
    expect(locked.dayOneLocked).toBe(true)
    expect(need(locked).fictionalNote).toBe(DANA_NOTE)
  })

  test('M15 the example note shows only while the session equals the loaded example', () => {
    expect(need(run(emptySession, { type: 'loadExample', example: 'dana' })).fictionalNote).toBe(DANA_NOTE)
    expect(need(run(emptySession, { type: 'loadExample', example: 'renee' })).fictionalNote).toBe(RENEE_NOTE)
    const edited = run(danaExampleSession, {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 1 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    })
    expect(edited.fictional).toBe('dana')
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

// Rows M17 to M24: the result "How long my money lasts" on the money picture.
const NO_ROWS = {
  partialNote: null,
  leftOut: [],
  firstShortAfterPlan: null,
  pocketAfterPlan: null,
  carried: [],
  counting: null,
}
const V1 = {
  answer:
    'My money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.',
  ...NO_ROWS,
}
const V2 = {
  answer:
    'My money covers the costs I entered for 11 days from the day I counted it, through Day 11, Fri Dec 11. The first short day is shown above.',
  ...NO_ROWS,
}
const FOOD_THROUGH = [{ label: 'Food', value: '$10, each day through Sat May 29, 2027' }]
const V4 = {
  partialNote: null,
  answer:
    'If the costs I entered keep going after the plan, my money covers them for 30 days from the day I counted it, through Wed Dec 30, 2026.',
  leftOut: [],
  firstShortAfterPlan: {
    label: 'First short day after the plan',
    date: 'Thu Dec 31, 2026',
    money: { figure: '−$10 short', lines: [] },
  },
  pocketAfterPlan: null,
  carried: FOOD_THROUGH,
  counting: howLongCounting,
}
const V6 = {
  partialNote: null,
  answer:
    'If the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
  leftOut: [],
  firstShortAfterPlan: null,
  pocketAfterPlan: null,
  carried: FOOD_THROUGH,
  counting: howLongCounting,
}
const V11 = { answer: 'No figure yet, so how long my money lasts cannot be worked out.', ...NO_ROWS }
const HINT =
  'Choose 21 days when pay is delayed. Not sure? Choose 14 days. The money picture also shows how long this money lasts.'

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
  danaExampleSession,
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
const sessionY = run(sessionX, {
  type: 'addCost',
  cost: { ...food10.cost, amount: { kind: 'known', cents: 600 } },
})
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
const bus = danaExampleSession.costs.find((cost) => cost.label === 'Bus')
if (bus === undefined) throw new Error('no Bus in the Dana example')
const h23 = run(danaExampleSession, {
  type: 'editCost',
  id: bus.id,
  cost: { ...bus, amount: { kind: 'unknown' } },
})

describe('moneyPicture, how long my money lasts', () => {
  test('M17 Dana: the result, and every other field as M1 to M16 give', () => {
    const picture = need(danaExampleSession)
    expect(picture.howLong).toEqual(V1)
    expect(picture.end.money).toEqual({ figure: '−$37 short', lines: [] })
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
    expect(picture.end.money).toEqual({ figure: '$160', lines: [] })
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
    expect(picture.howLong.answer).toBe(
      'My money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.',
    )
    expect(picture.firstShort?.label).toBe('First short day: Day 11, Fri Dec 11')
  })

  test('M22 no figure yet', () => {
    const picture = need(m11)
    expect(picture.howLong).toEqual(V11)
    expect(picture.noShortLine).toBe('No short day can be shown yet.')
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
      howLongNoCosts,
      HINT,
    ]
    const sessions = [
      danaExampleSession,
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
      phoneOnly,
      phoneLater,
      cardFirstNoCost,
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
      texts.push(how.answer, ...how.leftOut, ...how.carried.flatMap((c) => [c.label, c.value]))
      if (how.partialNote !== null) texts.push(how.partialNote)
      for (const row of [how.firstShortAfterPlan, how.pocketAfterPlan])
        if (row !== null) texts.push(row.label, row.date)
      if (how.counting !== null) texts.push(how.counting)
    }
    expect(texts.length).toBeGreaterThan(40)
    for (const text of texts) expect(findBannedPhrases(text)).toEqual([])
  })

  test('M24 screen and paper agree: the result is what describeHowLong returns for the same input (S34)', () => {
    for (const session of [
      danaExampleSession,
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

  test('EU12 partial with no cost listed: the note, the card line and the no-costs sentence, under the same lead', () => {
    const picture = need(sessionX)
    expect(picture.howLong).toEqual({
      ...NO_ROWS,
      partialNote: NOTE,
      answer: 'No costs are listed, so how long my money lasts cannot be worked out.',
      leftOut: [CARD_LINE],
    })
    expect(picture.end.money).toEqual({ figure: '$100', lines: [CARD_LINE] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day shows yet. These figures leave something out.')
  })

  test('EU13 partial and short after the plan: the note, and the lead as before', () => {
    // Food $6 a day from cash: 100 - 6 x 14 = $16 at the plan end, $4 on Day 16 and -$2 on Day 17.
    const picture = need(sessionY)
    expect(picture.howLong).toEqual({
      partialNote: NOTE,
      answer:
        'If the costs I entered keep going after the plan, my money covers them for 16 days from the day I counted it, through Wed Dec 16, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Thu Dec 17, 2026',
        money: { figure: '−$2 short', lines: [CARD_LINE] },
      },
      pocketAfterPlan: null,
      carried: [{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }],
      counting: howLongCounting,
    })
    expect(picture.end.money).toEqual({ figure: '$16', lines: [CARD_LINE] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day shows yet. These figures leave something out.')
  })

  test('EU26 a cost that cannot be counted is still a cost listed: the 180 days sentence, not the no-costs one', () => {
    expect(need(phoneOnly).howLong).toEqual({
      partialNote: NOTE,
      answer:
        'None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
      leftOut: ['does not include: Phone, no date'],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
      counting: howLongCounting,
    })
  })

  test('EU29 left out after the plan end: the lead says no short day in this plan, and the section opens with the note', () => {
    // Phone has no amount and falls on Sun Dec 20. The lead's figure stops at the plan end, Mon Dec 14, and leaves
    // nothing out. The count runs on to Day 180, passes Dec 20, and its combined figure leaves the Phone out.
    const picture = need(phoneLater)
    expect(picture.end.money).toEqual({ figure: '$100', lines: [] })
    expect(picture.firstShort).toBeNull()
    expect(picture.noShortLine).toBe('No short day in this plan for the costs listed.')
    expect(picture.howLong).toEqual({
      partialNote: NOTE,
      answer:
        'None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
      leftOut: ['does not include: Phone, amount not known'],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
      counting: howLongCounting,
    })
  })
})
