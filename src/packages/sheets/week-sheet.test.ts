// Unit suite week-sheet: rows S1 to S36. Expected values are literals from the PRD tables and the ticket rows.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  danaPreWithdrawalCardFoodSession,
  danaPreWithdrawalSession,
  describeHowLong,
  emptySession,
  howLong,
  howLongCounting,
  reneeExampleSession,
  toForecastInput,
  type Amount,
  type Command,
  type CostInput,
  type Session,
  type SnapshotInput,
} from '../domain'
import { toCopyText, toPlainText } from './to-plain-text'
import type { Block, Cell, FieldRow, SheetModel, SheetSection } from './types'
import { checkLine, returnLines, weekSheet, type WeekSheetOptions } from './week-sheet'

const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const FIVE: WeekSheetOptions = {
  sections: ['balances', 'costs', 'firstGap', 'returnBlock', 'handwriting'],
  applicationFacts: [],
}
const START = '2026-12-01'
const MINUS = '−'
const known = (cents: number): Amount => ({ kind: 'known', cents })
const PAY_W1 =
  "Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No"
const PLAN_LINE = 'Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)'
const EVERYDAY = 'Everyday (food, transport or contact)'
const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const snap = (cash: Amount, card: Amount, time: string | null = null): SnapshotInput => ({
  time,
  cash,
  card: { amount: card, access: 'available' },
})
const planned = (snapshot: SnapshotInput): Session =>
  run(emptySession, { type: 'setPlan', start: START, lengthDays: 14 }, { type: 'setSnapshot', snapshot })
const cost = (over: Partial<CostInput>): CostInput => ({
  label: 'Phone',
  amount: known(500),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  ...over,
})
const noCard: Amount = { kind: 'notApplicable' }

const build = (session: Session, options: WeekSheetOptions = FIVE): SheetModel => {
  const model = weekSheet(session, options, FOOTER)
  if (model === null) throw new Error('no sheet')
  return model
}
const lines = (session: Session) => {
  const found = returnLines(session)
  if (found === null) throw new Error('no lines')
  return found
}
const section = (model: SheetModel, id: string): SheetSection => {
  const found = model.sections.find((candidate) => candidate.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}
const cellText = (cell: Cell): string => {
  switch (cell.kind) {
    case 'text':
      return cell.text
    case 'money':
      return cell.figure + cell.lines.map((line) => ` (${line})`).join('')
    case 'tag':
      return cell.word
    case 'blank':
      return '_'
    default:
      throw new Error('unhandled cell')
  }
}
const fieldBlocks = (blocks: Block[]): Extract<Block, { kind: 'fields' }>[] =>
  blocks.flatMap((block) => (block.kind === 'fields' ? [block] : []))
const fieldRows = (model: SheetModel, id: string): FieldRow[] =>
  fieldBlocks(section(model, id).blocks).flatMap((block) => (block.heading === null ? block.rows : []))
const pairs = (rowList: FieldRow[]): [string, string][] => rowList.map((r) => [r.label, cellText(r.cell)])
const listUnder = (model: SheetModel, id: string, heading: string): [string, string][] => {
  const found = fieldBlocks(section(model, id).blocks).find((block) => block.heading === heading)
  return found === undefined ? [] : pairs(found.rows)
}
/** The headings of a section's lists. `listUnder` gives [] for a list that is missing and for one that is empty. */
const listHeadings = (model: SheetModel, id: string): (string | null)[] =>
  fieldBlocks(section(model, id).blocks).map((block) => block.heading)
const table = (model: SheetModel) => {
  const found = section(model, 'costs').blocks.find((block) => block.kind === 'table')
  if (found === undefined || found.kind !== 'table') throw new Error('no table')
  return found
}
const dayRow = (model: SheetModel, day: number) => {
  const found = table(model).rows[day - 1]
  if (found === undefined) throw new Error(`no row ${day}`)
  return found
}

describe('returnLines', () => {
  test('S1 Dana lines 1 to 8', () => {
    expect(lines(danaExampleSession).slice(0, 8)).toEqual([
      { number: '1', label: 'Plan start, Day 1', value: 'Tue Dec 1, 2026' },
      { number: '2', label: 'Plan length', value: '14 days' },
      { number: '3', label: 'Balances counted on', value: 'Day 1, Tue Dec 1' },
      { number: '4', label: 'Cash', value: '$140' },
      { number: '5', label: 'Card', value: '$38' },
      { number: '6', label: 'Card access', value: 'Available' },
      { number: '7', label: 'Withdrawal not yet in these balances', value: 'None' },
      { number: '8', label: 'Expected pay', value: PAY_W1 },
    ])
  })

  test('S2 Dana cost lines', () => {
    expect(lines(danaExampleSession).slice(8, 12)).toEqual([
      {
        number: '9',
        label: 'Food',
        value: `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: ${EVERYDAY}`,
      },
      {
        number: '10',
        label: 'Bus',
        value: `$4; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
      },
      {
        number: '11',
        label: 'Contact',
        value: `$15; One day: Day 1, Tue Dec 1; Can be paid by: Cash or card; Paid from: Not decided; Kind: ${EVERYDAY}`,
      },
      {
        number: '12',
        label: 'Family contribution',
        value:
          '$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make',
      },
    ])
  })

  test('S3 the two printed lines are not numbered', () => {
    const all = lines(danaExampleSession)
    expect(all).toHaveLength(14)
    expect(all.slice(12)).toEqual([
      { number: '', label: 'Source versions', value: 'None used on this sheet' },
      { number: '', label: 'Check', value: CHECK_DANA },
    ])
  })

  test('S6 Renee has no card and no expected pay', () => {
    const all = lines(reneeExampleSession)
    expect(all.slice(3, 8)).toEqual([
      { number: '4', label: 'Cash', value: '$150' },
      { number: '5', label: 'Card', value: 'No card' },
      { number: '6', label: 'Card access', value: 'Does not apply (no card)' },
      { number: '7', label: 'Withdrawal not yet in these balances', value: 'None' },
      { number: '8', label: 'Expected pay', value: 'None' },
    ])
    expect(all[8]).toEqual({
      number: '9',
      label: 'Essentials',
      value: `$10; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
    })
    expect(all[9]).toEqual({
      number: '10',
      label: 'Credit card minimum',
      value:
        "$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer",
    })
  })

  test('S7 a withdrawal not yet in the balances is line 7', () => {
    const all = lines(danaPreWithdrawalSession)
    expect(all[6]).toEqual({
      number: '7',
      label: 'Withdrawal not yet in these balances',
      value: 'Day 1, Tue Dec 1; cash received $100; fee $2',
    })
    expect(all[3]?.value).toBe('$40')
    expect(all[4]?.value).toBe('$140')
  })

  test('S21 no plan gives null for all three functions', () => {
    expect(weekSheet(emptySession, FIVE, FOOTER)).toBeNull()
    expect(returnLines(emptySession)).toBeNull()
    expect(checkLine(emptySession)).toBeNull()
  })

  test('S22 a time is printed after the counted day', () => {
    const s = planned(snap(known(10000), known(5000), '9:30 am'))
    const model = build(s)
    expect(lines(s)[2]).toEqual({ number: '3', label: 'Balances counted on', value: 'Day 1, Tue Dec 1 at 9:30 am' })
    expect(pairs(fieldRows(model, 'balances'))[0]).toEqual(['Counted on', 'Day 1, Tue Dec 1 at 9:30 am'])
  })
})

describe('checkLine', () => {
  test('S4 Dana', () => {
    expect(checkLine(danaExampleSession)).toBe(CHECK_DANA)
  })

  test('S5 Renee', () => {
    expect(checkLine(reneeExampleSession)).toBe(
      `End of plan, Day 14, Mon Dec 14: ${MINUS}$30 short. First short day: Day 12, Sat Dec 12, ${MINUS}$10 short.`,
    )
  })

  test('S8 an unknown cash amount gives no figure', () => {
    const s = planned(snap({ kind: 'unknown' }, known(5000)))
    expect(checkLine(s)).toBe(
      'End of plan, Day 14, Mon Dec 14: no figure yet (missing: the cash amount). First short day: no figure yet.',
    )
  })

  test('S9 a cost that needs a bank leaves the figure partial', () => {
    const s = run(planned(snap(known(10000), noCard)), {
      type: 'addCost',
      cost: cost({ label: 'Rent', amount: known(2000), permitted: 'otherOrBank', assigned: 'unassigned' }),
    })
    expect(checkLine(s)).toBe(
      'End of plan, Day 14, Mon Dec 14: $80 (payment method unresolved: Rent). First short day: none shows yet, and these figures leave something out.',
    )
  })

  test('S10 an unknown cost amount leaves the figure partial', () => {
    const s = run(planned(snap(known(10000), noCard)), {
      type: 'addCost',
      cost: cost({ amount: { kind: 'unknown' } }),
    })
    expect(checkLine(s)).toBe(
      'End of plan, Day 14, Mon Dec 14: $100 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.',
    )
  })
})

describe('weekSheet', () => {
  const dana = build(danaExampleSession)

  test('S11 the model and its plain text', () => {
    expect(dana.kind).toBe('weekSheet')
    expect(dana.title).toBe('My week sheet')
    expect(dana.fictional).toBe(true)
    expect(dana.pages).toBeNull()
    expect(dana.footer).toEqual(FOOTER)
    expect(dana.sections.map((part) => part.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
    ])
    const text = toPlainText(dana).split('\n')
    expect(text.slice(0, 4)).toEqual([
      'My week sheet',
      'Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)',
      '',
      'To continue on the website',
    ])
    expect(text[4]).toBe('1. Plan start, Day 1: Tue Dec 1, 2026')
    expect(text).toContain('4. Cash: $140')
    expect(text).toContain('12. Family contribution: ' + (lines(danaExampleSession)[11]?.value ?? ''))
    expect(text.slice(-3)).toEqual([
      'Source versions: None used on this sheet',
      `Check: ${CHECK_DANA}`,
      'After re-entering these values, compare the Check line with what the website shows.',
    ])
    expect(text).toHaveLength(4 + 12 + 3)
  })

  test('S12 the balances section', () => {
    expect(pairs(fieldRows(dana, 'balances'))).toEqual([
      ['Counted on', 'Day 1, Tue Dec 1'],
      ['Cash', '$140'],
      ['Card', '$38'],
      ['Card access', 'Available'],
      ['Usable total', '$178'],
      ['Expected pay, not counted', PAY_W1],
    ])
    expect(fieldRows(dana, 'balances')[4]?.cell).toEqual({ kind: 'money', figure: '$178', lines: [] })
  })

  test('S13 the day-by-day table', () => {
    expect(table(dana).caption).toBe('Day by day')
    expect(table(dana).columns).toEqual(['Day', 'Combined money at the end of the day', 'Actual'])
    expect(table(dana).rows).toHaveLength(14)
    const at = (day: number) => [
      cellText(dayRow(dana, day)[0] ?? { kind: 'blank' }),
      cellText(dayRow(dana, day)[1] ?? { kind: 'blank' }),
    ]
    expect(at(7)).toEqual(['Day 7, Mon Dec 7', '$33'])
    expect(at(10)).toEqual(['Day 10, Thu Dec 10', '$3'])
    expect(at(11)).toEqual(['Day 11, Fri Dec 11', `${MINUS}$7 short`])
    expect(at(14)).toEqual(['Day 14, Mon Dec 14', `${MINUS}$37 short`])
    for (const cells of table(dana).rows) expect(cells[2]).toEqual({ kind: 'blank' })
  })

  test('S14 the first gap section', () => {
    expect(pairs(fieldRows(dana, 'firstGap'))).toEqual([
      ['End of plan, Day 14, Mon Dec 14', `${MINUS}$37 short`],
      ['Gap through Day 14, Mon Dec 14', '$37'],
      ['First short day', `Day 11, Fri Dec 11, ${MINUS}$7 short`],
      [
        'How long my money lasts',
        'My money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.',
      ],
    ])
    expect(listUnder(dana, 'firstGap', 'Payment method unresolved')).toEqual([
      ['Food', 'not assigned to cash or card'],
      ['Contact', 'not assigned to cash or card'],
    ])
    const blocks = section(dana, 'firstGap').blocks
    expect(blocks.at(-1)).toEqual({
      kind: 'paragraph',
      text: 'This is a list of the needs I entered, not an all-clear result. A figure marked short is unmet need.',
    })
  })

  test('S15 Renee has no card row and a short end', () => {
    const renee = build(reneeExampleSession)
    const balances = pairs(fieldRows(renee, 'balances'))
    expect(balances).toContainEqual(['Card', 'No card'])
    expect(balances.map(([label]) => label)).not.toContain('Card access')
    expect(balances).toContainEqual(['Usable total', '$150'])
    const at = (day: number) => cellText(dayRow(renee, day)[1] ?? { kind: 'blank' })
    expect(at(9)).toBe('$20')
    expect(at(11)).toBe('$0')
    expect(at(12)).toBe(`${MINUS}$10 short`)
    expect(at(13)).toBe(`${MINUS}$20 short`)
    expect(at(14)).toBe(`${MINUS}$30 short`)
    expect(pairs(fieldRows(renee, 'firstGap'))).toContainEqual(['Gap through Day 14, Mon Dec 14', '$30'])
  })

  test('S16 a pocket that runs short first has its own row', () => {
    const model = build(danaPreWithdrawalCardFoodSession)
    expect(pairs(fieldRows(model, 'firstGap'))).toContainEqual([
      'Cash runs short first',
      `Day 5, Sat Dec 5, ${MINUS}$40 short`,
    ])
    expect(listUnder(model, 'firstGap', 'Payment method unresolved')).toEqual([])
  })

  test('S17 a withdrawal not yet in the balances has its row', () => {
    const model = build(danaPreWithdrawalSession)
    const balances = pairs(fieldRows(model, 'balances'))
    expect(balances).toContainEqual(['Cash', '$40'])
    expect(balances).toContainEqual(['Card', '$140'])
    expect(balances).toContainEqual(['Usable total', '$180'])
    expect(balances).toContainEqual(['Withdrawal on Day 1, Tue Dec 1', 'cash received $100, fee $2'])
    expect(cellText(dayRow(model, 7)[1] ?? { kind: 'blank' })).toBe('$33')
  })

  test('S18 a cost with no date and a cost after the plan end', () => {
    const s = run(
      planned(snap(known(10000), noCard)),
      {
        type: 'addCost',
        cost: cost({ label: 'Undated', amount: known(2000), schedule: { kind: 'once', on: { kind: 'unknown' } } }),
      },
      {
        type: 'addCost',
        cost: cost({
          label: 'Deposit',
          amount: known(2000),
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-20' } },
        }),
      },
    )
    const model = build(s)
    expect(listUnder(model, 'firstGap', 'No date yet')).toEqual([['Undated', '$20']])
    expect(listUnder(model, 'firstGap', 'Owed after the plan ends')).toEqual([['Deposit', '$20 on Sun Dec 20, 2026']])
    for (const cells of table(model).rows) {
      const cell = cells[1]
      expect(cell?.kind).toBe('money')
      expect(cell?.kind === 'money' ? cell.lines : []).toContain('does not include: Undated, no date')
    }
  })

  test("S18b a blank amount reads I don't know in both lists, as the return line does", () => {
    const blank: Amount = { kind: 'notEntered' }
    const s = run(
      planned(snap(known(10000), noCard)),
      {
        type: 'addCost',
        cost: cost({ label: 'Undated', amount: blank, schedule: { kind: 'once', on: { kind: 'unknown' } } }),
      },
      {
        type: 'addCost',
        cost: cost({
          label: 'Deposit',
          amount: blank,
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-20' } },
        }),
      },
    )
    const model = build(s)
    expect(listUnder(model, 'firstGap', 'No date yet')).toEqual([['Undated', "I don't know"]])
    expect(listUnder(model, 'firstGap', 'Owed after the plan ends')).toEqual([
      ['Deposit', "I don't know on Sun Dec 20, 2026"],
    ])
  })

  test('S19 only the chosen sections print', () => {
    const model = build(danaExampleSession, { sections: ['balances', 'handwriting'], applicationFacts: [] })
    expect(model.sections.map((part) => part.id)).toEqual(['plan', 'balances', 'handwriting'])
    expect(toPlainText(model)).toBe('My week sheet\nPlan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)')
  })

  test('S20 the application summary prints the chosen facts only', () => {
    const model = build(danaExampleSession, { sections: ['applicationSummary'], applicationFacts: ['cash', 'card'] })
    const summary = section(model, 'applicationSummary')
    expect(summary.heading).toBe('Facts for an official application')
    expect(summary.blocks[0]).toEqual({ kind: 'paragraph', text: 'Money on hand, not income' })
    expect(pairs(fieldRows(model, 'applicationSummary'))).toEqual([
      ['Cash on hand', '$140'],
      ['Card money', '$38; access: Available; counted Day 1, Tue Dec 1'],
    ])
    expect(summary.blocks.at(-1)).toEqual({
      kind: 'paragraph',
      text: 'I counted these amounts myself. The agency decides what it needs.',
    })
    const none = build(danaExampleSession, { sections: ['applicationSummary'], applicationFacts: [] })
    expect(section(none, 'applicationSummary').blocks).toHaveLength(2)
  })

  test('S23 a partial end figure keeps its line in every cell that shows it', () => {
    const s = run(planned(snap(known(10000), noCard)), {
      type: 'addCost',
      cost: cost({ label: 'Rent', amount: known(2000), permitted: 'otherOrBank', assigned: 'unassigned' }),
    })
    const model = build(s)
    const found = fieldRows(model, 'firstGap')
    expect(found[0]?.label).toBe('End of plan, Day 14, Mon Dec 14')
    expect(found[0]?.cell).toEqual({ kind: 'money', figure: '$80', lines: ['payment method unresolved: Rent'] })
    expect([found[1]?.label, cellText(found[1]?.cell ?? { kind: 'blank' })]).toEqual([
      'Gap through Day 14, Mon Dec 14',
      '$0 (payment method unresolved: Rent)',
    ])
    expect(cellText(found[2]?.cell ?? { kind: 'blank' })).toBe('none shows yet, and these figures leave something out')
    expect(listUnder(model, 'firstGap', 'Payment method unresolved')).toEqual([
      ['Rent', 'needs a bank or another way to pay'],
    ])
  })
  test('S24 the copy text of a fictional example starts with FICTIONAL on its own line', () => {
    const copied = toCopyText(build(danaExampleSession, { sections: ['returnBlock'], applicationFacts: [] })).split(
      '\n',
    )
    expect(copied.slice(0, 3)).toEqual(['FICTIONAL', 'My week sheet', PLAN_LINE])
    const renee = toCopyText(build(reneeExampleSession, { sections: ['returnBlock'], applicationFacts: [] }))
    expect(renee.split('\n')[0]).toBe('FICTIONAL')
    expect(toPlainText(build(danaExampleSession)).split('\n')[0]).toBe('My week sheet')
  })

  test('S25 the copy text of a typed session is the plain text and starts with My week sheet', () => {
    const typed = { ...danaExampleSession, fictional: null }
    const model = build(typed, { sections: ['returnBlock'], applicationFacts: [] })
    expect(toCopyText(model)).toBe(toPlainText(model))
    expect(toCopyText(model).split('\n').slice(0, 2)).toEqual(['My week sheet', PLAN_LINE])
  })

  test('S26 no short day in a complete plan reads none inside this plan', () => {
    const s = planned(snap(known(10000), known(5000)))
    expect(checkLine(s)).toBe('End of plan, Day 14, Mon Dec 14: $150. First short day: none inside this plan.')
    expect(pairs(fieldRows(build(s), 'firstGap'))).toContainEqual(['First short day', 'none inside this plan'])
  })

  test('S27 a card that runs short first has its own row', () => {
    const s = run(planned(snap(known(10000), known(1000))), {
      type: 'addCost',
      cost: cost({ label: 'Deposit', amount: known(5000), permitted: 'card', assigned: 'card' }),
    })
    expect(pairs(fieldRows(build(s), 'firstGap'))).toContainEqual([
      'Card runs short first',
      `Day 3, Thu Dec 3, ${MINUS}$40 short`,
    ])
  })

  test('S28 a withdrawal with no usable card is listed as not counted', () => {
    const snapshot = danaPreWithdrawalSession.snapshot
    if (snapshot === null) throw new Error('no snapshot')
    const s: Session = {
      ...danaPreWithdrawalSession,
      snapshot: { ...snapshot, card: { ...snapshot.card, access: 'unavailable' } },
    }
    const balances = pairs(fieldRows(build(s), 'balances'))
    expect(balances).toContainEqual(['Withdrawal on Day 1, Tue Dec 1 not counted', 'there is no card that can be used'])
    expect(balances.map(([label]) => label)).not.toContain('Withdrawal on Day 1, Tue Dec 1')
  })
})

// Rows S29 to S36: the result "How long my money lasts" on the first gap section.
const food10: Command = {
  type: 'addCost',
  cost: cost({
    label: 'Food',
    amount: known(1000),
    schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
  }),
}
const noCardSnap = (cents: number): SnapshotInput => ({
  time: null,
  cash: known(cents),
  card: { amount: noCard, access: 'unknown' },
})
const m19 = run(planned(noCardSnap(30000)), food10)
const m20 = run(planned(noCardSnap(180000)), food10)
const v10 = planned({ time: null, cash: known(4000), card: { amount: known(14000), access: 'unknown' } })
const h18 = run(
  planned(snap(known(4000), known(14000))),
  {
    type: 'addWithdrawal',
    withdrawal: { on: START, cashReceived: 10000, fee: known(200), reflected: false },
  },
  food10,
)
const bus = danaExampleSession.costs.find((entry) => entry.label === 'Bus')
if (bus === undefined) throw new Error('no Bus in the Dana example')
const h23 = run(danaExampleSession, { type: 'editCost', id: bus.id, cost: { ...bus, amount: { kind: 'unknown' } } })
const m22 = planned({ time: null, cash: { kind: 'unknown' }, card: { amount: noCard, access: 'unknown' } })
const howRow = (model: SheetModel) =>
  pairs(fieldRows(model, 'firstGap')).find(([label]) => label === 'How long my money lasts')
const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}
const CLOSING = 'This is a list of the needs I entered, not an all-clear result. A figure marked short is unmet need.'
// Sessions X, Y and Z of ticket 38: $100 cash and a $200 card whose access is not known, so only the $100 counts.
const sessionX = planned({ time: null, cash: known(10000), card: { amount: known(20000), access: 'unknown' } })
const foodAt = (cents: number): Command => ({ type: 'addCost', cost: { ...food10.cost, amount: known(cents) } })
const sessionY = run(sessionX, foodAt(600))
const sessionZ = run(sessionX, foodAt(800))
// Row EU27 of ticket 38: $100 cash, no card, and one cost listed that has no amount and no date.
const phoneOnly = run(planned(noCardSnap(10000)), {
  type: 'addCost',
  cost: cost({ label: 'Phone', amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'unknown' } } }),
})
// Rows EU28 and EU29 of ticket 38, for S34. EU28: $0 cash, a $50 card, and a $100 withdrawal on Day 1 whose fee is
// not known, with no cost. EU29: $100 cash, no card, and a Phone cost with no amount on Sun Dec 20, after the plan end.
const cardFirstNoCost = run(planned(snap(known(0), known(5000))), {
  type: 'addWithdrawal',
  withdrawal: { on: START, cashReceived: 10000, fee: { kind: 'unknown' }, reflected: false },
})
const phoneLater = run(planned(noCardSnap(10000)), {
  type: 'addCost',
  cost: cost({ amount: { kind: 'unknown' }, schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-20' } } }),
})

describe('weekSheet, how long my money lasts', () => {
  test('S29 Renee', () => {
    expect(pairs(fieldRows(build(reneeExampleSession), 'firstGap'))).toContainEqual([
      'How long my money lasts',
      'My money covers the costs I entered for 11 days from the day I counted it, through Day 11, Fri Dec 11. The first short day is shown above.',
    ])
  })

  test('S30 short only after the plan: rows, carried block, note and closing paragraph', () => {
    const model = build(m19)
    const rowPairs = pairs(fieldRows(model, 'firstGap'))
    const at = rowPairs.findIndex(([label]) => label === 'First short day')
    expect(rowPairs[at]).toEqual(['First short day', 'none inside this plan'])
    expect(rowPairs.slice(at + 1)).toEqual([
      [
        'How long my money lasts',
        'If the costs I entered keep going after the plan, my money covers them for 30 days from the day I counted it, through Wed Dec 30, 2026.',
      ],
      ['First short day after the plan', `Thu Dec 31, 2026, ${MINUS}$10 short`],
    ])
    expect(listUnder(model, 'firstGap', 'Daily costs carried past the plan end')).toEqual([
      ['Food', '$10, each day through Sat May 29, 2027'],
    ])
    const blocks = section(model, 'firstGap').blocks
    expect(blocks.at(-2)).toEqual({ kind: 'paragraph', text: howLongCounting })
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: CLOSING })
  })

  test('S31 not short and partial with no cost listed: the note, the left out line in brackets, then the answer', () => {
    const model = build(v10)
    expect(howRow(model)).toEqual([
      'How long my money lasts',
      'These figures leave something out. (does not include: card money, access not confirmed) No costs are listed, so how long my money lasts cannot be worked out.',
    ])
    expect(listHeadings(model, 'firstGap')).not.toContain('Daily costs carried past the plan end')
    expect(section(model, 'firstGap').blocks).not.toContainEqual({ kind: 'paragraph', text: howLongCounting })
  })

  test('S32 the first short day after the plan, then the pocket row', () => {
    const rowPairs = pairs(fieldRows(build(h18), 'firstGap'))
    const at = rowPairs.findIndex(([label]) => label === 'First short day after the plan')
    expect(rowPairs.slice(at)).toEqual([
      ['First short day after the plan', `Fri Dec 18, 2026, ${MINUS}$2 short`],
      ['Cash runs short first after the plan', `Tue Dec 15, 2026, ${MINUS}$10 short`],
    ])
  })

  test('S33 no figure yet', () => {
    const model = build(m22)
    expect(howRow(model)).toEqual([
      'How long my money lasts',
      'No figure yet, so how long my money lasts cannot be worked out.',
    ])
    const blocks = section(model, 'firstGap').blocks
    expect(listUnder(model, 'firstGap', 'Daily costs carried past the plan end')).toEqual([])
    expect(blocks).not.toContainEqual({ kind: 'paragraph', text: howLongCounting })
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: CLOSING })
  })

  test('S34 screen and paper agree: the sheet row is the words (the picture half is in money-picture.test.ts M24)', () => {
    const sessions = [
      danaExampleSession,
      reneeExampleSession,
      m19,
      m20,
      v10,
      h18,
      h23,
      m22,
      sessionX,
      sessionY,
      phoneOnly,
      cardFirstNoCost,
      phoneLater,
    ]
    for (const session of sessions) {
      const input = toForecastInput(session)
      if (input === null) throw new Error('no input')
      const label = (id: string) => session.costs.find((entry) => entry.id === id)?.label ?? id
      const words = describeHowLong(howLong(input), input.window, label, session.costs.length)
      const parts = [words.partialNote, ...words.leftOut.map((line) => `(${line})`), words.answer]
      expect(howRow(build(session))?.[1]).toBe(parts.filter((part) => part !== null).join(' '))
    }
  })

  test('S35 the Check line, the return lines and the copy text do not carry the result', () => {
    expect(checkLine(danaExampleSession)).toBe(CHECK_DANA)
    expect(checkLine(reneeExampleSession)).toBe(
      `End of plan, Day 14, Mon Dec 14: ${MINUS}$30 short. First short day: Day 12, Sat Dec 12, ${MINUS}$10 short.`,
    )
    expect(checkLine(m19)).toBe('End of plan, Day 14, Mon Dec 14: $160. First short day: none inside this plan.')
    for (const session of [danaExampleSession, reneeExampleSession, m19]) {
      for (const line of lines(session)) expect(line.label + line.value).not.toContain('How long')
    }
    expect(lines(danaExampleSession)).toHaveLength(14)
    const copy = toCopyText(build(m19, { sections: ['returnBlock'], applicationFacts: [] }))
    expect(copy.split('\n').filter((line) => line.includes('How long'))).toEqual([])
  })

  test('S36 a frozen session gives equal models, and no return values gives no sheet', () => {
    const frozen = deepFreeze(structuredClone(m19))
    expect(build(frozen)).toEqual(build(frozen))
    expect(weekSheet(emptySession, FIVE, FOOTER)).toBeNull()
  })
})

describe('weekSheet, the opening note and no cost listed', () => {
  test('EU9 partial with no cost listed: one row, no carried block and no counting paragraph', () => {
    const model = build(sessionX)
    expect(howRow(model)?.[1]).toBe(
      'These figures leave something out. (does not include: card money, access not confirmed) No costs are listed, so how long my money lasts cannot be worked out.',
    )
    const blocks = section(model, 'firstGap').blocks
    expect(listHeadings(model, 'firstGap')).not.toContain('Daily costs carried past the plan end')
    expect(blocks).not.toContainEqual({ kind: 'paragraph', text: howLongCounting })
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: CLOSING })
  })

  test('EU10 partial and short after the plan: the note opens the row, and the rows after it stay', () => {
    // Food $6 a day from cash: 100 - 6 x 16 = $4 on Day 16 (Wed Dec 16) and 100 - 6 x 17 = -$2 on Day 17.
    const model = build(sessionY)
    const rowPairs = pairs(fieldRows(model, 'firstGap'))
    const at = rowPairs.findIndex(([label]) => label === 'How long my money lasts')
    expect(rowPairs.slice(at)).toEqual([
      [
        'How long my money lasts',
        'These figures leave something out. If the costs I entered keep going after the plan, my money covers them for 16 days from the day I counted it, through Wed Dec 16, 2026.',
      ],
      [
        'First short day after the plan',
        `Thu Dec 17, 2026, ${MINUS}$2 short (does not include: card money, access not confirmed)`,
      ],
    ])
    expect(listUnder(model, 'firstGap', 'Daily costs carried past the plan end')).toEqual([
      ['Food', '$6, each day through Sat May 29, 2027'],
    ])
    const blocks = section(model, 'firstGap').blocks
    expect(blocks.at(-2)).toEqual({ kind: 'paragraph', text: howLongCounting })
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: CLOSING })
  })

  test('EU11 partial and short inside the plan: the note opens the row', () => {
    // Food $8 a day from cash: 100 - 8 x 12 = $4 on Day 12 (Sat Dec 12) and 100 - 8 x 13 = -$4 on Day 13.
    expect(howRow(build(sessionZ))?.[1]).toBe(
      'These figures leave something out. My money covers the costs I entered for 12 days from the day I counted it, through Day 12, Sat Dec 12. The first short day is shown above.',
    )
  })

  test('EU27 a cost that cannot be counted is still a cost listed: the 180 days sentence and the counting paragraph', () => {
    const model = build(phoneOnly)
    expect(howRow(model)?.[1]).toBe(
      'These figures leave something out. (does not include: Phone, no date) None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
    )
    const blocks = section(model, 'firstGap').blocks
    expect(listHeadings(model, 'firstGap')).not.toContain('Daily costs carried past the plan end')
    expect(blocks.at(-2)).toEqual({ kind: 'paragraph', text: howLongCounting })
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: CLOSING })
  })

  test('EU28 and EU29 on paper: the row prints the words of those rows, and EU29 keeps its first short day row', () => {
    expect(howRow(build(cardFirstNoCost))?.[1]).toBe(
      'These figures leave something out. (does not include: a withdrawal fee, amount not known) Card runs short first on Day 1, Tue Dec 1, shown above. No costs are listed, so how long my money lasts cannot be worked out.',
    )
    const later = build(phoneLater)
    expect(pairs(fieldRows(later, 'firstGap'))).toContainEqual(['First short day', 'none inside this plan'])
    expect(howRow(later)?.[1]).toBe(
      'These figures leave something out. (does not include: Phone, amount not known) None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
    )
  })
})
