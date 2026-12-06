// Unit suite money-picture-lead: ticket 56, decision 4. What the lead opens with, state by state, in the mockup's order.
// The figures themselves are pinned by money-picture.test.ts and are not repeated here.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  emptySession,
  reneeExampleSession,
  type Command,
  type Session,
} from '../../../packages/domain'
import { CANT_TELL, CANT_TELL_CASH, CANT_TELL_COST, moneyPicture } from './money-picture'

function run(session: Session, ...commands: Command[]): Session {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${command.type}: ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

const lead = (session: Session) => {
  const picture = moneyPicture(session)
  if (picture === null) throw new Error('no picture')
  return picture.lead
}

const food = (cents: number): Command => ({
  type: 'addCost',
  cost: {
    label: 'Food',
    amount: { kind: 'known', cents },
    schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'everyday',
    issuer: 'notApplicable',
  },
})

const plan: Command = { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }
const partialCard = (cash: number): Command => ({
  type: 'setSnapshot',
  snapshot: {
    time: null,
    cash: { kind: 'known', cents: cash },
    card: { amount: { kind: 'known', cents: 20000 }, access: 'unknown' },
  },
})
const cashOnly = (cash: number): Command => ({
  type: 'setSnapshot',
  snapshot: {
    time: null,
    cash: { kind: 'known', cents: cash },
    card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
  },
})

describe('the lead opens in the mockup order (ticket 56, decision 4)', () => {
  test('LD1 Dana: a first short day with complete figures leads with its date, then the day and its figure', () => {
    expect(lead(danaExampleSession)).toEqual({
      kind: 'date',
      label: 'First short day',
      poster: 'Fri Dec 11',
      sub: 'Day 11, −$7 short',
    })
  })

  test('LD2 Renee: the same order, on her own day', () => {
    expect(lead(reneeExampleSession)).toEqual({
      kind: 'date',
      label: 'First short day',
      poster: 'Sat Dec 12',
      sub: 'Day 12, −$10 short',
    })
  })

  test('LD3 a first short day with a figure that leaves something out keeps the end figure first', () => {
    // $100 cash and a card whose access is not known; Food $8 a day: short on Day 13, and the figures say what they leave out.
    const picture = moneyPicture(run(emptySession, plan, partialCard(10000), food(800)))
    expect(picture?.firstShort).not.toBeNull()
    expect(picture?.end.money.lines.length).toBeGreaterThan(0)
    expect(picture?.lead).toEqual({
      kind: 'figure',
      label: 'Money left at the end of Day 14, Mon Dec 14',
      poster: null,
      sub: null,
    })
  })

  test('LD4 no short day with complete figures leads with the sentence the app already says', () => {
    expect(lead(run(emptySession, plan, cashOnly(50000), food(200)))).toEqual({
      kind: 'sentence',
      label: 'First short day',
      poster: 'No short day in this plan for the costs listed.',
      sub: null,
    })
  })

  test('LD5 no short day with figures that leave something out leads with the caution sentence', () => {
    expect(lead(run(emptySession, plan, partialCard(10000), food(600)))).toEqual({
      kind: 'sentence',
      label: 'First short day',
      poster: 'No short day shows yet. These figures leave something out.',
      sub: null,
    })
  })

  test('LD6 no cash figure: I cannot tell yet, and what to enter', () => {
    expect(
      lead(
        run(emptySession, plan, {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: { kind: 'unknown' },
            card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
          },
        }),
      ),
    ).toEqual({
      kind: 'cant',
      label: null,
      poster: CANT_TELL,
      sub: CANT_TELL_CASH,
    })
  })

  test('LD7 no cost listed: I cannot tell yet, and what to add', () => {
    expect(lead(run(emptySession, plan, partialCard(10000)))).toEqual({
      kind: 'cant',
      label: null,
      poster: CANT_TELL,
      sub: CANT_TELL_COST,
    })
  })
})

describe("the box that stands in for the calendar names the plan's dates (ticket 56)", () => {
  test('PH1 with no cost listed the box says the dates, and the picture keeps its own words for what is missing', () => {
    const picture = moneyPicture(run(emptySession, plan, partialCard(10000)))
    expect(picture?.placeholderRange).toBe('Tue Dec 1 to Mon Dec 14.')
    expect(picture?.placeholder).toBe('The days fill in once a cost is listed.')
  })

  test('PH2 a calendar that draws has no box and no dates for it', () => {
    expect(moneyPicture(danaExampleSession)?.placeholderRange).toBeNull()
  })
})

describe('the Total costs fold rows (ticket 56)', () => {
  test("CR1 Dana: a name, a short amount in the app's words and the whole sentence for each cost", () => {
    const picture = moneyPicture(danaExampleSession)
    expect(picture?.costRows).toEqual([
      {
        name: 'Food',
        short: '$6 each day',
        full: 'Food: $6 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash or card. Paid from: Not decided.',
      },
      {
        name: 'Bus',
        short: '$4 each day',
        full: 'Bus: $4 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.',
      },
      {
        name: 'Contact',
        short: '$15 on Tue Dec 1',
        full: 'Contact: $15 on Day 1, Tue Dec 1. Can be paid by: Cash or card. Paid from: Not decided.',
      },
      {
        name: 'Family contribution',
        short: '$60 on Sat Dec 5',
        full: 'Family contribution: $60 on Day 5, Sat Dec 5. Can be paid by: Cash only.',
      },
    ])
    expect(picture?.costRows.map((row) => row.full)).toEqual(picture?.costs)
  })

  test('CR2 no cost, no row, and so no fold', () => {
    expect(moneyPicture(run(emptySession, plan, partialCard(10000)))?.costRows).toEqual([])
  })
})
