// Unit suite week-sheet: rows S1 to S36 and CS1 to CS4, CS6, CS7 of ticket 42. Expected values are literals from the PRD tables and the ticket rows.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaAgreed37Session,
  danaAsked37Session,
  danaDrafted20Session,
  danaExampleSession,
  danaPreWithdrawalCardFoodSession,
  danaPreWithdrawalSession,
  describeHowLong,
  emptySession,
  exampleSessions,
  forecast,
  fromReturnValues,
  howLong,
  howLongCounting,
  danaNoAnswer37Session,
  danaPartAgreed20Session,
  danaRefused37Session,
  reneeConfirmedSession,
  reneeDraftedSession,
  reneeExampleSession,
  reneeReturnDay9EndSession,
  returnLineNumbers,
  toForecastInput,
  toReturnValues,
  type Amount,
  type Command,
  type CostInput,
  type IncomeExpectation,
  type Session,
  type SnapshotInput,
} from '../domain'
import { blankWeekSheet } from './blank-week-sheet'
import { hardshipSummaryBlocks } from './hardship-request'
import { toCopyText, toPlainText } from './to-plain-text'
import type { Block, Cell, FieldRow, SheetModel, SheetSection } from './types'
import { cardGuide, guideWithdrawnNotice, longDate, register, timingRequestWords } from '../content/index'
import { checkedDate } from '../content/register-dates'
import {
  checkLine,
  figuresOf,
  hasRequest,
  noVersionsText,
  returnLines,
  versionsText,
  weekSheet,
  weekSheetFigures,
  type WeekSheetOptions,
} from './week-sheet'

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
const calendar = (model: SheetModel) => {
  const found = section(model, 'costs').blocks.find((block) => block.kind === 'calendar')
  if (found === undefined || found.kind !== 'calendar') throw new Error('no calendar')
  return found
}
const dayCell = (model: SheetModel, date: number) => {
  // The date of the month, 1 to 31, of a cell that has a figure.
  const found = calendar(model)
    .weeks.flat()
    .find((cell) => (cell.date === String(date) || cell.date === `Dec ${date}`) && cell.figure !== null)
  if (found === undefined) throw new Error(`no cell ${date}`)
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

  test('S12 the balances section, under the heading Assets (W49)', () => {
    expect(section(dana, 'balances').heading).toBe('Assets')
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

  test('S13 the calendar block in place of the day table (CS1)', () => {
    expect(section(dana, 'costs').heading).toBe('Costs and calendar')
    expect(section(dana, 'costs').blocks.some((block) => block.kind === 'table')).toBe(false)
    expect(section(dana, 'costs').blocks.at(-1)?.kind).toBe('calendar')
    const block = calendar(dana)
    expect(block.caption).toBe('Money left at the end of each day')
    expect(block.weeks).toHaveLength(3)
    expect(block.weeks.flat()).toHaveLength(21)
    expect(block.legend).toEqual([])
    const dec11 = dayCell(dana, 11)
    expect(dec11).toEqual({
      date: '11',
      figure: { kind: 'money', figure: `${MINUS}$7 short`, lines: [] },
      tags: ['First short day'],
      oneOff: [],
      actualLine: true,
    })
    expect(dayCell(dana, 7).figure).toEqual({ kind: 'money', figure: '$33', lines: [] })
    expect(dayCell(dana, 14).figure).toEqual({ kind: 'money', figure: `${MINUS}$37 short`, lines: [] })
    const [first, second] = block.weeks[0] ?? []
    expect(first).toEqual({ date: null, figure: null, tags: [], oneOff: [], actualLine: false })
    expect(second).toEqual({ date: null, figure: null, tags: [], oneOff: [], actualLine: false })
    // Dec 15 is the day pay is expected, after the last figure. It is not a drawn day, so it carries no tag and no
    // write-in line. The pay stays in the Assets section.
    const trailing = block.weeks[2]?.[2]
    expect(trailing).toEqual({ date: '15', figure: null, tags: [], oneOff: [], actualLine: false })
    expect(block.weeks.flat().some((cell) => cell.tags.includes('Pay expected, not counted'))).toBe(false)
    // A one-off cost is its own list, printed under the date and above the figure, not a tag after the figure.
    expect(dayCell(dana, 1).oneOff).toEqual(['Contact −$15'])
    expect(dayCell(dana, 1).tags).toEqual([])
  })

  test('S14 the first gap section', () => {
    expect(pairs(fieldRows(dana, 'firstGap'))).toEqual([
      ['End of plan, Day 14, Mon Dec 14', `${MINUS}$37 short`],
      ['Gap through Day 14, Mon Dec 14', '$37'],
      ['First short day', `Day 11, Fri Dec 11, ${MINUS}$7 short`],
      ['How long it lasts', 'Covers your listed costs for 10 days. (Money runs short Fri Dec 11)'],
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
    const at = (day: number) => cellText(dayCell(renee, day).figure ?? { kind: 'blank' })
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
    expect(cellText(dayCell(model, 7).figure ?? { kind: 'blank' })).toBe('$33')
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
    for (const cell of calendar(model).weeks.flat()) {
      if (cell.figure === null) continue
      expect(cell.figure.kind).toBe('money')
      expect(cell.figure.kind === 'money' ? cell.figure.lines : []).toContain('does not include: Undated, no date')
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
  pairs(fieldRows(model, 'firstGap')).find(([label]) => label === 'How long it lasts')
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
      'How long it lasts',
      'Covers your listed costs for 11 days. (Money runs short Sat Dec 12)',
    ])
  })

  test('S30 short only after the plan: rows, carried block, note and closing paragraph', () => {
    const model = build(m19)
    const rowPairs = pairs(fieldRows(model, 'firstGap'))
    const at = rowPairs.findIndex(([label]) => label === 'First short day')
    expect(rowPairs[at]).toEqual(['First short day', 'none inside this plan'])
    expect(rowPairs.slice(at + 1)).toEqual([
      [
        'How long it lasts',
        'Covers your listed costs for 30 days. (Money runs short Thu Dec 31) Daily costs carry on past the plan end.',
      ],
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
      'How long it lasts',
      "These figures leave something out. (does not include: card money, access not confirmed) Can't tell yet. No costs listed.",
    ])
    expect(listHeadings(model, 'firstGap')).not.toContain('Daily costs carried past the plan end')
    expect(section(model, 'firstGap').blocks).not.toContainEqual({ kind: 'paragraph', text: howLongCounting })
  })

  test('S32 the how-long row, then the pocket row', () => {
    const rowPairs = pairs(fieldRows(build(h18), 'firstGap'))
    const at = rowPairs.findIndex(([label]) => label === 'How long it lasts')
    expect(rowPairs.slice(at)).toEqual([
      [
        'How long it lasts',
        'Covers your listed costs for 17 days. (Money runs short Fri Dec 18) Daily costs carry on past the plan end.',
      ],
      ['Cash runs short first after the plan', `Tue Dec 15, 2026, ${MINUS}$10 short`],
    ])
  })

  test('S33 no figure yet', () => {
    const model = build(m22)
    expect(howRow(model)).toEqual(['How long it lasts', "Can't tell yet. No cash figure yet."])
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
      const parts = [
        words.partialNote,
        ...words.leftOut.map((line) => `(${line})`),
        input === null ? null : howLong(input) === null ? "Can't tell yet. No cash figure yet." : words.covers,
        howLong(input) === null ? null : words.runsShort,
        howLong(input) === null ? null : words.carryClause,
      ]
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
      "These figures leave something out. (does not include: card money, access not confirmed) Can't tell yet. No costs listed.",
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
    const at = rowPairs.findIndex(([label]) => label === 'How long it lasts')
    expect(rowPairs.slice(at)).toEqual([
      [
        'How long it lasts',
        'These figures leave something out. Covers your listed costs for 16 days. (Money runs short Thu Dec 17) Daily costs carry on past the plan end.',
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
      'These figures leave something out. Covers your listed costs for 12 days. (Money runs short Sun Dec 13)',
    )
  })

  test('EU27 a cost that cannot be counted is still a cost listed: the 180 days sentence and the counting paragraph', () => {
    const model = build(phoneOnly)
    expect(howRow(model)?.[1]).toBe(
      'These figures leave something out. (does not include: Phone, no date) Covers your listed costs through the 180 days counted.',
    )
    const blocks = section(model, 'firstGap').blocks
    expect(listHeadings(model, 'firstGap')).not.toContain('Daily costs carried past the plan end')
    expect(blocks.at(-2)).toEqual({ kind: 'paragraph', text: howLongCounting })
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: CLOSING })
  })

  test('EU28 and EU29 on paper: the row prints the words of those rows, and EU29 keeps its first short day row', () => {
    expect(howRow(build(cardFirstNoCost))?.[1]).toBe(
      "These figures leave something out. (does not include: a withdrawal fee, amount not known) Can't tell yet. No costs listed.",
    )
    const later = build(phoneLater)
    expect(pairs(fieldRows(later, 'firstGap'))).toContainEqual(['First short day', 'none inside this plan'])
    expect(howRow(later)?.[1]).toBe(
      'These figures leave something out. (does not include: Phone, amount not known) Covers your listed costs through the 180 days counted.',
    )
  })
})

describe('weekSheet, the calendar of ticket 42', () => {
  test('CS1 Dana: the headings in order, and the calendar at the end of the costs section', () => {
    const model = build(danaExampleSession)
    expect(model.sections.map((part) => part.heading)).toEqual([
      'My week sheet',
      'Assets',
      'Costs and calendar',
      'First gap and payment limits',
      'To continue on the website',
      'Notes by hand',
    ])
    expect(calendar(model).caption).toBe('Money left at the end of each day')
    expect(dayCell(model, 11).date).toBe('11')
    expect(dayCell(model, 11).actualLine).toBe(true)
  })

  test('CS2 session Y: the legend once under the caption, the dagger on Dec 14, and no day after the plan', () => {
    const model = build(sessionY)
    expect(calendar(model).legend).toEqual(['† does not include: card money, access not confirmed'])
    const dec14 = dayCell(model, 14).figure
    expect(dec14?.kind === 'money' ? dec14.lines : []).toEqual(['does not include: card money, access not confirmed'])
    // Money runs short on Dec 17, after the plan. The paper draws the plan's days only, so Dec 15 to Dec 17 have no figure.
    const cells = calendar(model).weeks.flat()
    expect(cells.filter((cell) => cell.figure !== null)).toHaveLength(14)
    expect(cells.some((cell) => cell.tags.includes('First short day'))).toBe(false)
    expect(cells.some((cell) => cell.tags.includes('After the plan ends'))).toBe(false)
    for (const n of [15, 16, 17]) expect(() => dayCell(model, n)).toThrow(`no cell ${n}`)
  })

  test("CS3 Dana: the return lines and the Check line are today's", () => {
    expect(checkLine(danaExampleSession)).toBe(CHECK_DANA)
    const text = lines(danaExampleSession)
    expect(text).toHaveLength(14)
    expect(text.map((line) => line.number).slice(0, 8)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
    expect(text[13]).toEqual({ number: '', label: 'Check', value: CHECK_DANA })
  })

  test('CS4 Dana: the plain text is the return block alone, as before', () => {
    const text = toPlainText(build(danaExampleSession))
    expect(text.split('\n')).toHaveLength(4 + 12 + 3)
    expect(text).not.toContain('Money left at the end of each day')
    expect(text).not.toContain('Actual')
  })

  test('CS7 session X: the how-long row says it cannot tell, and there is no calendar', () => {
    const model = build(sessionX)
    expect(howRow(model)?.[1]).toContain("Can't tell yet. No costs listed.")
    expect(section(model, 'costs').blocks.some((block) => block.kind === 'calendar')).toBe(false)
  })
})

const only = (session: Session) => build(session, { sections: ['requests'], applicationFacts: [] })
const WITH: WeekSheetOptions = {
  sections: ['balances', 'costs', 'firstGap', 'requests', 'returnBlock', 'handwriting'],
  applicationFacts: [],
}
const E1_ORIGINAL = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`
const E1_PROPOSED = 'End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.'
const PROPOSED_37 = '$23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026'
const textOf = (row: FieldRow): string =>
  row.cell.kind === 'text' ? row.cell.text : row.cell.kind === 'tag' ? `[${row.cell.word}]` : `<${row.cell.kind}>`
const rowsOf = (block: Block | undefined): [string, string][] => {
  if (block === undefined || block.kind !== 'fields') throw new Error('not fields')
  return block.rows.map((row) => [row.label, textOf(row)])
}
const paragraphs = (sec: SheetSection): string[] =>
  sec.blocks.flatMap((block) => (block.kind === 'paragraph' ? [block.text] : []))

describe('weekSheet, requests (ticket 17)', () => {
  test('W1 the asked $37 request', () => {
    const model = only(danaAsked37Session)
    expect(model.sections.map((sec) => sec.id)).toEqual(['plan', 'requests'])
    const requests = section(model, 'requests')
    expect(requests.heading).toBe('Requests')
    expect(requests.boxed).toBe(false)
    expect(requests.copyByHand).toBe(false)
    const block = requests.blocks[0]
    expect(block !== undefined && block.kind === 'fields' && block.heading).toBe('Family contribution')
    expect(rowsOf(block)).toEqual([
      ['Original', '$60 on Day 5, Sat Dec 5'],
      ['Proposed', PROPOSED_37],
      ['In effect', '$60 on Day 5, Sat Dec 5 (not paid)'],
      ['Status', '[WAITING FOR AN ANSWER]'],
      ['If nothing changes', E1_ORIGINAL],
      ['If this is agreed in full', E1_PROPOSED],
    ])
    expect(paragraphs(requests)).toEqual([timingRequestWords.zeroIfAgreed, timingRequestWords.weekClosing])
    expect(timingRequestWords.weekClosing).toBe(
      'A request changes nothing until someone agrees. Money moved to a later day is still owed.',
    )
  })

  test('W2 the drafted $20 request', () => {
    const requests = section(only(danaDrafted20Session), 'requests')
    expect(rowsOf(requests.blocks[0])).toEqual([
      ['Original', '$60 on Day 5, Sat Dec 5'],
      ['Proposed', '$40 on Day 5, Sat Dec 5; $20 on Tue Dec 15, 2026'],
      ['In effect', '$60 on Day 5, Sat Dec 5 (not paid)'],
      ['Status', '[DRAFTED]'],
      ['If nothing changes', E1_ORIGINAL],
      [
        'If this is agreed in full',
        `End of plan, Day 14, Mon Dec 14: ${MINUS}$17 short. First short day: Day 13, Sun Dec 13, ${MINUS}$7 short.`,
      ],
    ])
    expect(paragraphs(requests)).toEqual([timingRequestWords.weekClosing])
  })

  test('W3 a refusal and no answer keep the original terms', () => {
    for (const [session, tag] of [
      [danaRefused37Session, '[REFUSED]'],
      [danaNoAnswer37Session, '[NO ANSWER]'],
    ] as const) {
      const requests = section(only(session), 'requests')
      expect(rowsOf(requests.blocks[0])).toEqual([
        ['Original', '$60 on Day 5, Sat Dec 5'],
        ['Proposed', PROPOSED_37],
        ['In effect', '$60 on Day 5, Sat Dec 5 (not paid)'],
        ['Status', tag],
      ])
      expect(paragraphs(requests)).toEqual([timingRequestWords.weekKept, timingRequestWords.weekClosing])
      expect(timingRequestWords.weekKept).toBe('The original terms stay in effect.')
    }
  })

  test('W4 agreed in full', () => {
    const requests = section(only(danaAgreed37Session), 'requests')
    expect(rowsOf(requests.blocks[0])).toEqual([
      ['Original', '$60 on Day 5, Sat Dec 5'],
      ['Proposed', PROPOSED_37],
      ['In effect', '$23 on Day 5, Sat Dec 5 (not paid); $37 on Tue Dec 15, 2026 (not paid)'],
      ['Status', '[AGREED IN FULL]'],
    ])
    expect(paragraphs(requests)).toEqual([timingRequestWords.zeroInEffect, timingRequestWords.weekClosing])
  })

  test('W5 agreed in part', () => {
    const requests = section(only(danaPartAgreed20Session), 'requests')
    expect(rowsOf(requests.blocks[0])).toEqual([
      ['Original', '$60 on Day 5, Sat Dec 5'],
      ['Proposed', PROPOSED_37],
      ['Agreed', '$40 on Day 5, Sat Dec 5; $20 on Tue Dec 15, 2026'],
      ['In effect', '$40 on Day 5, Sat Dec 5 (not paid); $20 on Tue Dec 15, 2026 (not paid)'],
      ['Status', '[AGREED TO SOMETHING DIFFERENT]'],
    ])
    expect(paragraphs(requests)).toEqual([timingRequestWords.weekClosing])
  })

  test('W6 the sections come in the fixed order', () => {
    expect(build(danaAsked37Session, WITH).sections.map((sec) => sec.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'requests',
      'returnBlock',
      'handwriting',
    ])
    const more: WeekSheetOptions = {
      sections: [...WITH.sections, 'applicationSummary'],
      applicationFacts: ['cash'],
    }
    expect(build(danaAsked37Session, more).sections.map((sec) => sec.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'requests',
      'applicationSummary',
      'returnBlock',
      'handwriting',
    ])
  })

  test('W7 no request leaves the sheet as it was', () => {
    const withBox = build(danaExampleSession, WITH)
    expect(withBox).toEqual(build(danaExampleSession, FIVE))
    expect(withBox.sections.some((sec) => sec.id === 'requests')).toBe(false)
  })

  test('W8 the return line of a request', () => {
    const found = lines(danaAsked37Session)
    const base = lines(danaExampleSession)
    expect(found.slice(0, 12)).toEqual(base.slice(0, 12))
    expect(found[12]).toEqual({
      number: '13',
      label: 'Request for line 12, Family contribution',
      value:
        'Status: [WAITING FOR AN ANSWER]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)',
    })
    expect(found[13]?.label).toBe('Source versions')
    expect(found[14]?.label).toBe('Check')
  })

  test('W9 the request line follows the cost lines after a return', () => {
    const later = run(
      danaAgreed37Session,
      {
        type: 'replaceSnapshot',
        asOf: '2026-12-07',
        snapshot: { time: null, cash: known(3200), card: { amount: known(3800), access: 'available' } },
      },
      { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
      { type: 'markPaid', costId: 'c2', on: '2026-12-07' },
      { type: 'markPaid', costId: 'c3', on: START },
      { type: 'markPaid', costId: 'c4', on: '2026-12-05' },
    )
    const found = lines(later)
    expect(found.slice(8, 11).map((line) => `${line.number} ${line.label}`)).toEqual([
      '9 Food',
      '10 Bus',
      '11 Family contribution',
    ])
    expect(found[11]).toEqual({
      number: '12',
      label: 'Request for line 11, Family contribution',
      value:
        'Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)',
    })
  })

  test('W10 the copy-by-hand text carries the request line before the source versions', () => {
    const text = toPlainText(build(danaAsked37Session, WITH))
    const line =
      '13. Request for line 12, Family contribution: Status: [WAITING FOR AN ANSWER]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)'
    expect(text).toContain(line)
    expect(text.indexOf(line)).toBeLessThan(text.indexOf('Source versions'))
  })

  test('W11 the check line and figures of an agreed request', () => {
    expect(checkLine(danaAgreed37Session)).toBe(
      'End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.',
    )
    const figures = weekSheetFigures(danaAgreed37Session)
    expect(figures?.usableTotal.figure).toBe('$178')
    expect(figures?.end.figure).toBe('$0')
  })

  test('W12 the amount owed after the plan ends', () => {
    const firstGap = section(build(danaAgreed37Session), 'firstGap')
    const owed = firstGap.blocks.find(
      (block) => block.kind === 'fields' && block.heading === 'Owed after the plan ends',
    )
    expect(rowsOf(owed)).toEqual([['Family contribution', '$37 on Tue Dec 15, 2026']])
  })

  test('W13 hasRequest for Dana with and without a timing request', () => {
    expect(hasRequest(danaExampleSession)).toBe(false)
    expect(hasRequest(danaAsked37Session)).toBe(true)
  })

  // Rows W13 (third value) and W14 name ticket 18's fixture of Renee with a card bill request, which is not built.
  // These two check the same reading on Dana with a hand-written card bill request, so they are not those rows.
  const withCardBill: Session = {
    ...danaExampleSession,
    hardshipRequest: {
      costId: 'c4',
      proposed: { kind: 'known', cents: 1500 },
      unknownTerms: [],
      reportedExtras: [],
      confirmed: null,
      status: 'drafted',
    },
  }

  test('W13b a card bill request counts as a request', () => {
    expect(hasRequest(withCardBill)).toBe(true)
  })

  test('W14b a card bill request alone gives no timing block and no closing line', () => {
    const requests = section(only(withCardBill), 'requests')
    expect(only(withCardBill).sections.map((sec) => sec.id)).toEqual(['plan', 'requests'])
    expect(requests.blocks).toEqual(hardshipSummaryBlocks(withCardBill))
    expect(JSON.stringify(requests.blocks)).not.toContain(timingRequestWords.weekClosing)
  })
})

describe('bank accounts on the week sheet (ticket 46)', () => {
  const bank = {
    checking: { amount: known(20000), counted: true },
    savings: { amount: known(50000), counted: false },
  }
  const food = (permitted: CostInput['permitted'] = 'cash'): CostInput =>
    cost({
      label: 'Food',
      amount: known(1000),
      schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
      permitted,
      assigned: permitted === 'bank' ? 'bank' : 'cash',
    })
  const withBank = (b: NonNullable<SnapshotInput['bank']>, costs: CostInput[] = [food()], cash = 4000): Session =>
    run(
      planned({ time: null, cash: known(cash), card: { amount: noCard, access: 'unknown' }, bank: b }),
      ...costs.map((input): Command => ({ type: 'addCost', cost: input })),
    )

  test('KM6 the balances rows list each account before the usable total', () => {
    const model = build(withBank(bank))
    const rows = pairs(fieldRows(model, 'balances'))
    expect(rows).toEqual([
      ['Counted on', 'Day 1, Tue Dec 1'],
      ['Cash', '$40'],
      ['Card', 'No card'],
      ['Checking', '$200, counted'],
      ['Savings', '$500, not counted'],
      ['Usable total', '$240'],
    ])
  })

  test('KM6 an account marked I do not know prints its word, and the total leaves it out', () => {
    const model = build(withBank({ checking: { amount: { kind: 'unknown' }, counted: true } }))
    const rows = pairs(fieldRows(model, 'balances'))
    expect(rows).toContainEqual(['Checking', "I don't know, counted"])
    expect(rows).toContainEqual(['Usable total', '$40 (does not include: the checking amount)'])
  })

  test('KM2 a session with no bank account prints no bank row', () => {
    const labels = pairs(fieldRows(build(danaExampleSession), 'balances')).map(([label]) => label)
    expect(labels).not.toContain('Checking')
    expect(labels).not.toContain('Savings')
    expect(returnLines(danaExampleSession)?.map((line) => line.number)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
      '',
      '',
    ])
  })

  test('KM7 the return block prints the accounts after the cost line and before an action summary', () => {
    const session = withBank(bank)
    const found = lines(session)
    const numbered = found.filter((line) => line.number !== '')
    expect(numbered.slice(8)).toEqual([
      { number: '9', label: 'Food', value: expect.stringContaining('Every day') },
      { number: '10', label: 'Checking', value: '$200, counted' },
      { number: '11', label: 'Savings', value: '$500, not counted' },
    ])
    const withSummary = run(session, {
      type: 'addAction',
      action: {
        subject: 'cardBalanceReturn',
        routeId: null,
        channel: null,
        started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
        submitted: { reported: false, on: { kind: 'unknown' } },
        evidenceHeld: false,
        verificationRequested: { reported: false, on: { kind: 'unknown' } },
        response: { reported: false, on: { kind: 'unknown' } },
        issued: 'unknown',
        usable: 'unknown',
        access: 'unknown',
        note: null,
      },
    })
    const chosen = { actionIds: withSummary.actionRecords.map((r) => r.id) }
    const all = returnLines(withSummary, [], chosen) ?? []
    expect(all.filter((line) => line.number !== '').map((line) => [line.number, line.label])).toContainEqual([
      '12',
      expect.any(String),
    ])
    expect(all.find((line) => line.number === '11')?.label).toBe('Savings')
  })

  test('KM4 the bank pocket can run short first', () => {
    const session = withBank({ checking: { amount: known(2000), counted: true } }, [food('bank')])
    const model = build(session)
    expect(pairs(fieldRows(model, 'firstGap'))).toContainEqual([
      'Bank runs short first',
      `Day 3, Thu Dec 3, ${MINUS}$10 short`,
    ])
  })

  test('KM3 a Bank only cost with no counted bank money is listed as unresolved', () => {
    const model = build(withBank({ checking: { amount: known(20000), counted: false } }, [food('bank')]))
    expect(listUnder(model, 'firstGap', 'Payment method unresolved')).toEqual([
      ['Food', 'set to bank, and no bank money is counted'],
    ])
  })
})

const eights = (session: Session) =>
  lines(session)
    .filter((line) => line.number === '8')
    .map((line) => [line.label, line.value])
const rebuiltOf = (session: Session): Session => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  const result = fromReturnValues(values)
  if (!result.ok) throw new Error('not rebuilt')
  return result.session
}

describe('ticket 54: each income on paper', () => {
  const W2: IncomeExpectation = {
    amount: known(20000),
    expectedOn: { kind: 'known', date: '2026-12-10' },
    usableOn: { kind: 'known', date: '2026-12-12' },
    method: 'check',
    confirmed: 'yes',
  }
  const IW2: IncomeExpectation = {
    amount: known(8000),
    expectedOn: { kind: 'known', date: '2026-12-04' },
    usableOn: { kind: 'known', date: '2026-12-05' },
    method: 'payCard',
    confirmed: 'unknown',
    source: 'unemployment',
    repeats: 'weekly',
  }
  const W2_WORDS =
    'Day: Day 10, Thu Dec 10; Amount: $200; Usable day: Day 12, Sat Dec 12; Method: Check; Confirmed: Yes'
  const IW2_WORDS =
    "Day: Day 4, Fri Dec 4; Amount: $80; Usable day: Day 5, Sat Dec 5; Method: Pay card; Confirmed: I don't know; How often: Every week; Kind: Unemployment"
  const food = cost({
    label: 'Food',
    amount: known(1000),
    schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
  })
  const ip2 = (): Session =>
    run(planned(snap(known(4000), noCard)), { type: 'addCost', cost: food }, { type: 'setIncomes', incomes: [W2, IW2] })

  test('IP2 two incomes print two lines numbered 8, in order, and the cost is line 9', () => {
    expect(eights(ip2())).toEqual([
      ['Expected pay', W2_WORDS],
      ['Expected pay', IW2_WORDS],
    ])
    expect(lines(ip2()).find((line) => line.label === 'Food')?.number).toBe('9')
  })

  test('IP4 and IP5 a lone Social Security income prints its kind, and How often when it repeats; Continue keeps both', () => {
    const ss: IncomeExpectation = {
      amount: known(90000),
      expectedOn: { kind: 'known', date: '2026-12-03' },
      usableOn: { kind: 'unknown' },
      method: 'directDeposit',
      confirmed: 'unknown',
      source: 'socialSecurity',
    }
    const once = run(
      planned(snap(known(4000), noCard)),
      { type: 'addCost', cost: food },
      { type: 'setIncome', income: ss },
    )
    expect(eights(once)).toEqual([
      [
        'Expected pay',
        "Day: Day 3, Thu Dec 3; Amount: $900; Usable day: I don't know; Method: Direct deposit; Confirmed: I don't know; Kind: Social Security or disability",
      ],
    ])
    expect(lines(rebuiltOf(once))).toEqual(lines(once))
    const monthly = run(once, { type: 'setIncome', income: { ...ss, repeats: 'monthly' } })
    expect(eights(monthly)[0]?.[1]?.endsWith('; How often: Every month; Kind: Social Security or disability')).toBe(
      true,
    )
    expect(lines(rebuiltOf(monthly))).toEqual(lines(monthly))
  })

  test('IP8 two Assets rows, and two rows on the application facts when chosen', () => {
    const model = build(ip2(), { sections: ['balances', 'applicationSummary'], applicationFacts: ['expectedPay'] })
    expect(pairs(fieldRows(model, 'balances')).filter(([label]) => label === 'Expected pay, not counted')).toEqual([
      ['Expected pay, not counted', W2_WORDS],
      ['Expected pay, not counted', IW2_WORDS],
    ])
    expect(pairs(fieldRows(model, 'applicationSummary'))).toEqual([
      ['Expected pay, not received', W2_WORDS],
      ['Expected pay, not received', IW2_WORDS],
    ])
  })

  test('IP9 $80 every week from Day 6 tags Dec 6 and Dec 13; Dana and Renee print as before', () => {
    const weekly: IncomeExpectation = {
      ...W2,
      amount: known(8000),
      expectedOn: { kind: 'known', date: '2026-12-06' },
      usableOn: { kind: 'known', date: '2026-12-06' },
      method: 'cash',
      repeats: 'weekly',
    }
    const session = run(
      planned(snap(known(4000), noCard)),
      { type: 'addCost', cost: food },
      {
        type: 'setIncome',
        income: weekly,
      },
    )
    const model = build(session)
    const tagged = calendar(model)
      .weeks.flat()
      .filter((cell) => cell.tags.includes('Pay expected, counted'))
      .map((cell) => cell.date)
    expect(tagged).toEqual(['6', '13'])
    // Dana's and Renee's sheets are pinned word for word by the unedited rows above; each keeps its one line 8.
    expect(eights(danaExampleSession)).toEqual([['Expected pay', PAY_W1]])
    expect(eights(reneeExampleSession)).toEqual([['Expected pay', 'None']])
  })
})

// Row CP16 of ticket 64: Alma's week sheet counts her $150 pay from Dec 10, says so on paper and says where to remove it.
describe('ticket 64: the week sheet with counted pay', () => {
  const alma = exampleSessions.alma
  const model = build(alma)
  const tagsOn = (date: string): string[] =>
    calendar(model)
      .weeks.flat()
      .filter((cell) => cell.date === date)
      .flatMap((cell) => cell.tags)

  test('CP16 the pay day carries Pay expected, counted, and each later day Counts pay', () => {
    expect(tagsOn('10')).toEqual(['Pay expected, counted'])
    for (const date of ['11', '12', '13', '14']) expect(tagsOn(date), date).toEqual(['Counts pay'])
    for (const date of ['8', '9']) expect(tagsOn(date), date).not.toContain('Counts pay')
    expect(dayCell(model, 14).figure).toEqual({ kind: 'money', figure: '$88', lines: [] })
  })

  test('BD4-U4e the paper keeps the long not-counted sentence of P8 for a pay that is left out, and the old removal sentence', () => {
    const gus = build(exampleSessions.gus)
    const sentences = section(gus, 'costs').blocks.flatMap((block) => (block.kind === 'paragraph' ? [block.text] : []))
    expect(sentences).toContain(
      'Pay I expect is listed and not counted when its amount or day is not known, when it is paid by check, pay card, another way or a way I do not know, when it is paid by direct deposit with no bank account counted, or when it can be used only after the 180 days counted.',
    )
    expect(sentences.join(' ')).not.toContain('is listed under Expected pay, with its reason')
    expect(sentences.join(' ')).not.toContain('Change or remove expected pay')
  })

  test('CP16 the sentence under the calendar and where to remove the pay, then the Assets row', () => {
    const sentences = section(model, 'costs').blocks.flatMap((block) =>
      block.kind === 'paragraph' ? [block.text] : [],
    )
    expect(sentences).toContain(
      'Under a day, "Counts pay" means that day\'s figure includes the expected pay ($150 on Thu Dec 10), from Thu Dec 10.',
    )
    expect(sentences).toContain(
      'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.',
    )
    expect(pairs(fieldRows(model, 'balances')).map(([label]) => label)).toContain(
      'Expected pay, in the day figures only',
    )
    expect(pairs(fieldRows(model, 'balances')).map(([label]) => label)).not.toContain('Expected pay, not counted')
  })

  test('CP16 the Gap rows name the short days a counted pay made up, and the Check line equals the site', () => {
    const gapRows = pairs(fieldRows(model, 'firstGap'))
    expect(gapRows).toContainEqual([
      'Short at the end of Day 14, Mon Dec 14',
      'No. The money is $0 or above, with the pay I expect counted',
    ])
    expect(gapRows).toContainEqual(['Short days before then', 'Mon Dec 7 to Wed Dec 9'])
    expect(gapRows.map(([label]) => label)).not.toContain('Gap through Day 14, Mon Dec 14')
    expect(checkLine(alma)).toBe(
      `End of plan, Day 14, Mon Dec 14: $88. First short day: Day 7, Mon Dec 7, ${MINUS}$6 short.`,
    )
  })

  test('CP16 a pay that is not counted keeps its old tag and its old Assets row', () => {
    const session = run(
      planned(snap(known(4000), noCard)),
      { type: 'addCost', cost: cost({}) },
      {
        type: 'setIncome',
        income: {
          amount: known(8000),
          expectedOn: { kind: 'known', date: '2026-12-06' },
          usableOn: { kind: 'known', date: '2026-12-06' },
          method: 'check',
          confirmed: 'unknown',
        },
      },
    )
    const sheet = build(session)
    expect(pairs(fieldRows(sheet, 'balances')).map(([label]) => label)).toContain('Expected pay, not counted')
    expect(
      calendar(sheet)
        .weeks.flat()
        .flatMap((cell) => cell.tags),
    ).toContain('Pay expected, not counted')
  })

  const almaPay = exampleSessions.alma.income
  const almaWith = (over: Partial<IncomeExpectation>): Session => {
    if (almaPay === null) throw new Error('Alma has no pay')
    return run(alma, { type: 'setIncome', income: { ...almaPay, ...over } })
  }
  const assetLabels = (session: Session): string[] =>
    pairs(fieldRows(build(session), 'balances')).map(([label]) => label)

  test('CP16 an Assets row says the pay is in the day figures only when the figures add it', () => {
    expect(assetLabels(alma)).toContain('Expected pay, in the day figures only')
    // No day is known, so no figure counts it, and the paper says so as the screen does.
    const noDay = almaWith({ expectedOn: { kind: 'unknown' }, usableOn: { kind: 'unknown' } })
    expect(assetLabels(noDay)).toContain('Expected pay, not counted')
    expect(assetLabels(noDay)).not.toContain('Expected pay, in the day figures only')
    // Dated the day counted, the typed balance is the truth for that day and the pay is not added.
    const onTheDay = almaWith({
      expectedOn: { kind: 'known', date: '2026-12-01' },
      usableOn: { kind: 'known', date: '2026-12-01' },
    })
    expect(assetLabels(onTheDay)).toContain('Expected pay, not counted')
    expect(assetLabels(onTheDay)).not.toContain('Expected pay, in the day figures only')
    // Usable past the 180 days counted: no figure holds it.
    const late = almaWith({
      expectedOn: { kind: 'known', date: '2027-05-28' },
      usableOn: { kind: 'known', date: '2027-06-02' },
    })
    expect(assetLabels(late)).toContain('Expected pay, not counted')
  })

  test('CP16 a Gap row beside a short day keeps what a partial end figure leaves out', () => {
    const unknownGas = run(alma, {
      type: 'addCost',
      cost: cost({
        label: 'Gas',
        amount: { kind: 'unknown' },
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-12' } },
      }),
    })
    const rows = pairs(fieldRows(build(unknownGas), 'firstGap'))
    const end = rows.find(([label]) => label === 'Short at the end of Day 14, Mon Dec 14')
    expect(end?.[1]).toContain('No. The money is $0 or above, with the pay I expect counted (')
    expect(end?.[1]).toContain('Gas')
  })

  test('CP16 short days that are not one run are listed run by run', () => {
    if (almaPay === null) throw new Error('Alma has no pay')
    const second: IncomeExpectation = {
      ...almaPay,
      expectedOn: { kind: 'known', date: '2026-12-13' },
      usableOn: { kind: 'known', date: '2026-12-13' },
    }
    const session = run(
      alma,
      { type: 'setIncomes', incomes: [almaPay, second] },
      {
        type: 'addCost',
        cost: cost({
          label: 'Repair',
          amount: known(14000),
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-11' } },
        }),
      },
    )
    const rows = pairs(fieldRows(build(session), 'firstGap'))
    expect(rows).toContainEqual(['Short days before then', 'Mon Dec 7 to Wed Dec 9, Fri Dec 11 to Sat Dec 12'])
  })

  test('Gate 3 L1-B4: counted-pay disclosure and removal stay on First gap, Requests and weekSheetFigures when Costs is unticked', () => {
    const removal =
      'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.'
    const noCosts = build(alma, { sections: ['balances', 'firstGap'], applicationFacts: [] })
    const firstGapText = section(noCosts, 'firstGap').blocks.flatMap((b) => (b.kind === 'paragraph' ? [b.text] : []))
    expect(firstGapText).toContain(`These figures count the pay I expect, from Thu Dec 10. ${removal}`)

    const danaWithPay = run(danaAsked37Session, {
      type: 'setIncome',
      income: {
        amount: known(10000),
        expectedOn: { kind: 'known', date: '2026-12-10' },
        usableOn: { kind: 'known', date: '2026-12-10' },
        method: 'cash',
        confirmed: 'no',
      },
    })
    const requestsOnly = build(danaWithPay, { sections: ['requests'], applicationFacts: [] })
    const reqText = section(requestsOnly, 'requests').blocks.flatMap((b) => (b.kind === 'paragraph' ? [b.text] : []))
    expect(reqText).toContain(`These figures count the pay I expect, from Thu Dec 10. ${removal}`)

    expect(weekSheetFigures(alma)?.payNote).toBe(`These figures count the pay I expect, from Thu Dec 10. ${removal}`)
    expect(weekSheetFigures(danaAgreed37Session)?.payNote).toBeNull()
    const danaFirstGap = section(build(danaAgreed37Session), 'firstGap').blocks.flatMap((b) =>
      b.kind === 'paragraph' ? [b.text] : [],
    )
    expect(danaFirstGap.join(' ')).not.toContain('Remove expected pay')
  })
})

describe('ticket 19: week sheet hardship request blocks and return line (Q19 to Q26)', () => {
  const WITH_REQUESTS: WeekSheetOptions = {
    sections: ['balances', 'costs', 'firstGap', 'requests', 'returnBlock', 'handwriting'],
    applicationFacts: [],
  }

  test('Q19 weekSheet of reneeConfirmedSession includes requests in print order with hardship blocks', () => {
    const model = weekSheet(reneeConfirmedSession, WITH_REQUESTS, FOOTER)
    if (model === null) throw new Error('expected sheet')
    expect(model.sections.map((s) => s.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'requests',
      'returnBlock',
      'handwriting',
    ])
    const req = model.sections.find((s) => s.id === 'requests')
    expect(req?.heading).toBe('Requests')
    expect(req?.blocks).toEqual(hardshipSummaryBlocks(reneeConfirmedSession))
  })

  test('Q19b weekSheet with only a card bill request omits timing blocks and weekClosing', () => {
    const model = weekSheet(reneeConfirmedSession, { sections: ['requests'], applicationFacts: [] }, FOOTER)
    if (model === null) throw new Error('expected sheet')
    const req = model.sections.find((s) => s.id === 'requests')
    expect(req?.blocks).toEqual(hardshipSummaryBlocks(reneeConfirmedSession))
    expect(JSON.stringify(req?.blocks)).not.toContain(timingRequestWords.weekClosing)
  })

  test('Q20 weekSheet of Dana with requests ticked omits requests and equals sheet without it', () => {
    const withOpt = weekSheet(danaExampleSession, WITH_REQUESTS, FOOTER)
    const withoutOpt = weekSheet(danaExampleSession, FIVE, FOOTER)
    expect(withOpt).toEqual(withoutOpt)
    expect(withOpt?.sections.map((s) => s.id)).not.toContain('requests')
  })

  test('Q21 returnBlock of Q19 prints line 11 for the card bill request before Source versions and Check', () => {
    const values = toReturnValues(reneeConfirmedSession)
    if (values === null) throw new Error('expected values')
    const retLines = returnLines(reneeConfirmedSession)
    if (retLines === null) throw new Error('expected return lines')
    const expectedNumber = String(returnLineNumbers(values).hardship)
    expect(expectedNumber).toBe('11')
    const hardshipLine = retLines.find((line) => line.number === expectedNumber)
    expect(hardshipLine).toEqual({
      number: '11',
      label: 'Card bill request for line 10, Credit card minimum',
      value:
        'Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: Day 2, Wed Dec 2; Reported fee or catch-up amount, and day: None; Questions still unanswered: None',
    })
    expect(retLines.at(-2)?.label).toBe('Source versions')
    expect(retLines.at(-1)?.label).toBe('Check')
  })

  test('Q22 reneeReturnDay9EndSession prints (paid) on line 11 and matching check line', () => {
    const retLines = returnLines(reneeReturnDay9EndSession)
    if (retLines === null) throw new Error('expected lines')
    const line11 = retLines.find((line) => line.number === '11')
    expect(line11?.label).toBe('Card bill request for line 10, Credit card minimum')
    expect(line11?.value).toContain('Confirmed payment, and paid or not: $15 (paid)')
    expect(checkLine(reneeReturnDay9EndSession)).toBe(
      `End of plan, Day 14, Mon Dec 14: ${MINUS}$5 short. First short day: Day 14, Mon Dec 14, ${MINUS}$5 short.`,
    )
  })

  test('Q23 toPlainText of Q19 returnBlock holds line 11 before Source versions and Check', () => {
    const model = weekSheet(reneeConfirmedSession, { sections: ['returnBlock'], applicationFacts: [] }, FOOTER)
    if (model === null) throw new Error('expected sheet')
    const plain = toPlainText(model)
    const line11 =
      '11. Card bill request for line 10, Credit card minimum: Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: Day 2, Wed Dec 2; Reported fee or catch-up amount, and day: None; Questions still unanswered: None'
    expect(plain).toContain(line11)
    expect(plain.indexOf(line11)).toBeLessThan(plain.indexOf('Source versions'))
    expect(plain.indexOf('Source versions')).toBeLessThan(plain.indexOf('Check'))
  })

  test('Q24 part labels of line 11 match blank week sheet card bill rows in order', () => {
    const retLines = returnLines(reneeConfirmedSession)
    const value = retLines?.find((line) => line.number === '11')?.value ?? ''
    const labels = value.split('; ').map((part) => part.slice(0, part.indexOf(':')))
    const blank = blankWeekSheet({ siteUrl: 'site.invalid', printDate: '2026-12-02' })
    const ret = blank.sections.find((s) => s.id === 'returnBlock')
    if (ret === undefined) throw new Error('expected returnBlock')
    const reqBlock = ret.blocks.find((b) => b.kind === 'fields' && b.heading === 'Request block')
    const cardBlock = ret.blocks.find((b) => b.kind === 'fields' && b.heading === 'If it is a card bill request')
    if (reqBlock?.kind !== 'fields' || cardBlock?.kind !== 'fields') throw new Error('expected blank request fields')
    const statusLabel = reqBlock.rows.find((r) => r.label === 'Status')?.label
    expect(labels).toEqual([statusLabel, ...cardBlock.rows.map((r) => r.label)])
  })

  test('Q25 Source versions row reads footer versions for hardship-request and noVersionsText for Dana', () => {
    const withVer = weekSheet(reneeConfirmedSession, WITH_REQUESTS, {
      ...FOOTER,
      versions: [{ id: 'hardship-request', version: 1 }],
    })
    if (withVer === null) throw new Error('expected sheet')
    const plain = toPlainText(withVer)
    expect(plain).toContain('Source versions: hardship-request, version 1')

    const dana = weekSheet(danaExampleSession, FIVE, FOOTER)
    if (dana === null) throw new Error('expected sheet')
    expect(toPlainText(dana)).toContain(`Source versions: ${noVersionsText}`)
  })

  test('Q26 versionsText formats empty, one and two versions, and figuresOf matches weekSheetFigures', () => {
    expect(versionsText([])).toBe('None used on this sheet')
    expect(versionsText([{ id: 'hardship-request', version: 1 }])).toBe('hardship-request, version 1')
    expect(
      versionsText([
        { id: 'hardship-request', version: 1 },
        { id: 'card-guide', version: 2 },
      ]),
    ).toBe('hardship-request, version 1; card-guide, version 2')
    const input = toForecastInput(reneeDraftedSession)
    if (input === null) throw new Error('expected input')
    expect(figuresOf(reneeDraftedSession, forecast(input))).toEqual(weekSheetFigures(reneeDraftedSession))
  })

  test('ticket 64: week sheet Requests section includes counted-pay disclosure for hardship request alone', () => {
    const withPay = run(reneeDraftedSession, {
      type: 'setIncome',
      income: {
        amount: known(10000),
        expectedOn: { kind: 'known', date: '2026-12-10' },
        usableOn: { kind: 'known', date: '2026-12-10' },
        method: 'cash',
        confirmed: 'no',
      },
    })
    const model = weekSheet(withPay, { sections: ['requests'], applicationFacts: [] }, FOOTER)
    if (model === null) throw new Error('expected sheet')
    const reqParagraphs =
      model.sections
        .find((s) => s.id === 'requests')
        ?.blocks.flatMap((b) => (b.kind === 'paragraph' ? [b.text] : [])) ?? []
    expect(reqParagraphs).toContain(
      'These figures count the pay I expect, from Thu Dec 10. If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.',
    )
  })
})

describe('weekSheet, guide sections (K1 to K6 of ticket 20)', () => {
  const guideView = cardGuide('2026-12-02')
  if (guideView === null || !('defaultQuestion' in guideView)) throw new Error('expected shipped guide view')
  const guideInput = { content: guideView, question: guideView.defaultQuestion }

  test('K1 FIVE with guide supplied adds no guide section', () => {
    const without = weekSheet(danaExampleSession, FIVE, FOOTER)
    const withGuide = weekSheet(danaExampleSession, { ...FIVE, guide: guideInput }, FOOTER)
    expect(withGuide).toEqual(without)
  })

  test('K2 both guide ids sit between firstGap and returnBlock and footer lists card-guide version 1', () => {
    const base = weekSheet(danaExampleSession, FIVE, FOOTER)
    const model = weekSheet(
      danaExampleSession,
      { ...FIVE, sections: [...FIVE.sections, 'balanceReturnQuestions', 'bankingQuestions'], guide: guideInput },
      { ...FOOTER, versions: [{ id: 'card-guide', version: 1 }] },
    )
    if (base === null || model === null) throw new Error('expected sheets')
    expect(model.sections.map((sec) => sec.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'balanceReturnQuestions',
      'bankingQuestions',
      'returnBlock',
      'handwriting',
    ])
    expect(section(model, 'balanceReturnQuestions').blocks[0]).toEqual({
      kind: 'paragraph',
      text: `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
    })
    expect(section(model, 'bankingQuestions').blocks[0]).toEqual({
      kind: 'paragraph',
      text: `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
    })
    expect(toPlainText(base)).toContain(`Source versions: ${noVersionsText}`)
    expect(toPlainText(model)).toContain('Source versions: card-guide, version 1')
    expect(checkLine(danaExampleSession)).not.toBeNull()
    expect(toPlainText(model)).toContain(`Check: ${checkLine(danaExampleSession) ?? ''}`)
  })

  test('K3 guide ids without guide option omit both sections and do not throw', () => {
    const base = weekSheet(danaExampleSession, FIVE, FOOTER)
    const model = weekSheet(
      danaExampleSession,
      { ...FIVE, sections: [...FIVE.sections, 'balanceReturnQuestions', 'bankingQuestions'] },
      FOOTER,
    )
    expect(model).toEqual(base)
  })

  test('K4 applicationSummary comes before balanceReturnQuestions, bankingQuestions and returnBlock', () => {
    const model = weekSheet(
      danaExampleSession,
      {
        sections: ['returnBlock', 'bankingQuestions', 'applicationSummary', 'balanceReturnQuestions'],
        applicationFacts: ['cash'],
        guide: guideInput,
      },
      FOOTER,
    )
    if (model === null) throw new Error('expected sheet')
    expect(model.sections.map((sec) => sec.id)).toEqual([
      'plan',
      'applicationSummary',
      'balanceReturnQuestions',
      'bankingQuestions',
      'returnBlock',
    ])
  })

  test('K5 unavailable card $50 leaves usable total $0 and no money cell or $ enters guide sections', () => {
    const sess = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: { time: null, cash: known(0), card: { amount: known(5000), access: 'unavailable' } },
      },
    )
    const model = weekSheet(
      sess,
      { sections: ['balances', 'balanceReturnQuestions', 'bankingQuestions'], applicationFacts: [], guide: guideInput },
      FOOTER,
    )
    if (model === null) throw new Error('expected sheet')
    const balances = section(model, 'balances')
    const fields = balances.blocks[0]
    if (fields?.kind !== 'fields') throw new Error('expected fields block')
    const usable = fields.rows.find((entry) => entry.label === 'Usable total')
    expect(usable?.cell).toEqual({ kind: 'money', figure: '$0', lines: [] })
    for (const id of ['balanceReturnQuestions', 'bankingQuestions']) {
      const sec = section(model, id)
      expect(JSON.stringify(sec)).not.toContain('"money"')
      expect(JSON.stringify(sec)).not.toContain('$')
    }
  })

  test('K6 withdrawn guide prints checked line and withdrawn notice only in both sections', () => {
    const withdrawnRegister = register.map((record) =>
      record.kind === 'cardGuide' ? { ...record, withdrawn: true } : record,
    )
    const withdrawn = cardGuide('2026-12-02', withdrawnRegister)
    if (withdrawn === null) throw new Error('expected withdrawn guide')
    const model = weekSheet(
      danaExampleSession,
      {
        sections: ['balanceReturnQuestions', 'bankingQuestions'],
        applicationFacts: [],
        guide: { content: withdrawn, question: 'Q' },
      },
      FOOTER,
    )
    if (model === null) throw new Error('expected sheet')
    for (const id of ['balanceReturnQuestions', 'bankingQuestions']) {
      const sec = section(model, id)
      expect(sec.blocks).toEqual([
        { kind: 'paragraph', text: `Official sources checked ${longDate(checkedDate('card-guide'))}.` },
        { kind: 'paragraph', text: guideWithdrawnNotice },
      ])
    }
  })
})
