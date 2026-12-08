// src/packages/sheets/blank-week-sheet.ts
import type { Block, Cell, FieldRow, NumberedLine, SheetModel, SheetSection } from './types'

const blank: Cell = { kind: 'blank' }

function fieldRows(labels: string[]): FieldRow[] {
  return labels.map((label) => ({ label, hint: null, cell: blank }))
}
const paragraph = (text: string): Block => ({ kind: 'paragraph', text })
const fields = (heading: string | null, labels: string[]): Block => ({
  kind: 'fields',
  heading,
  rows: fieldRows(labels),
})
const writeIn = (label: string, lines: number): Block => ({ kind: 'writeIn', label, lines })

function plain(id: string, heading: string, blocks: Block[]): SheetSection {
  return { id, heading, boxed: false, copyByHand: false, blocks }
}

function single(number: number, label: string, hint: string): NumberedLine {
  return { number, label, hint, values: [{ label: null, cell: blank }] }
}
function multi(number: number, label: string, hint: string | null, valueLabels: string[]): NumberedLine {
  return { number, label, hint, values: valueLabels.map((valueLabel) => ({ label: valueLabel, cell: blank })) }
}

const COST_VALUES = [
  'Label',
  "Amount, or I don't know",
  'One day, first and last day, through plan end, or no date',
  'Can be paid by',
  'Paid from',
  'Kind',
  'Issuer, for a card minimum',
]

function returnLines(): NumberedLine[] {
  return [
    single(1, 'Plan start, Day 1', 'a date'),
    single(2, 'Plan length', 'a number of days, 1 to 180'),
    single(3, 'Balances counted on', 'a day in the plan, and a time if I want'),
    single(4, 'Cash', "an amount, or I don't know"),
    single(5, 'Card', "an amount, I don't know, or No card"),
    single(6, 'Card access', 'available, unavailable or unknown'),
    multi(7, 'Withdrawal not yet in these balances', 'only when one is recorded', [
      'Day',
      'Cash received',
      "Fee, or I don't know",
    ]),
    multi(
      8,
      'Expected pay',
      'optional, one line for each income I expect, and any part may be unknown; write more incomes under Notes by hand',
      ['Day', 'Amount', 'Usable day', 'Method', 'Confirmed', 'How often', 'Kind'],
    ),
    ...Array.from({ length: 8 }, (_, index) => multi(9 + index, 'Cost', null, COST_VALUES)),
  ]
}

function dayRows(): Cell[][] {
  return Array.from({ length: 21 }, (_, index) => {
    const day = index + 1
    const text = day <= 14 ? String(day) : `${day} (longer plan)`
    return [{ kind: 'text', text }, blank, blank, blank, blank, blank, blank]
  })
}

/** The handwriting section. The filled week sheet uses it as it is. */
export function handwritingSection(): SheetSection {
  return plain('handwriting', 'Notes by hand', [
    writeIn('Changed balances, paid costs, answers and my next check day', 8),
  ])
}

/** The blank week sheet: every section of the filled sheet, every cell empty. Reads no clock. */
export function blankWeekSheet(input: { siteUrl: string; printDate: string }): SheetModel {
  const sections: SheetSection[] = [
    plain('balances', 'Balances and plan dates', [
      {
        kind: 'fields',
        heading: null,
        rows: [
          ['Plan start, Day 1', 'a date'],
          ['Plan length', 'a number of days, 1 to 180'],
          ['Plan end', 'the last day of the plan'],
          ['Balances counted on', 'a day in the plan, and a time if I want'],
          ['Cash', "an amount, or I don't know"],
          ['Card', "an amount, I don't know, or No card"],
          ['Card access', 'available, unavailable or unknown'],
          ['Checking', "an amount or I don't know, and counted or not counted"],
          ['Savings', "an amount or I don't know, and counted or not counted"],
          ['Usable total', 'cash, plus counted bank money, plus card money only when the card can be used'],
        ].map(([label = '', hint = '']) => ({ label, hint, cell: blank })),
      },
      paragraph(
        'Count only money already received. Expected pay, pending aid and a check that cannot be used yet are not counted.',
      ),
    ]),
    plain('costs', 'Costs and day by day', [
      paragraph('Write each cost once, on lines 9 to 16 in the box "To continue on the website".'),
      {
        kind: 'table',
        caption: 'Day by day',
        columns: ['Day', 'Date', 'Costs this day', 'Cash left', 'Card left', 'Total left', 'Actual'],
        rows: dayRows(),
      },
      paragraph('The rows run to Day 21. For a longer plan, write the next days on a second sheet.'),
    ]),
    plain('firstGap', 'First gap and payment limits', [
      {
        kind: 'fields',
        heading: null,
        rows: [
          { label: 'First short day', hint: 'the first day the total goes below zero', cell: blank },
          { label: 'Short by', hint: null, cell: blank },
          { label: 'Total left at plan end', hint: null, cell: blank },
        ],
      },
      writeIn('This figure does not include', 2),
      writeIn('Costs with no settled way to pay', 2),
      paragraph('A figure below zero means a need that is not met. It is not permission to overdraw.'),
    ]),
    plain('requests', 'Requests', [
      paragraph('Write a request and its answer in the request block in the box "To continue on the website".'),
      paragraph(
        'The first terms stay in force until someone agrees to a change. Money moved to a later day is still owed.',
      ),
    ]),
    plain('actions', 'What happened', [
      fields(null, [
        'Started, and the day',
        'Reported as sent or handed in, and the day',
        'Evidence I hold',
        'Proof asked for, and the day',
        'Answer, and the day',
        'Issued',
        'Usable',
      ]),
      paragraph('Sent or handed in does not mean accepted. Opening a website files nothing.'),
    ]),
    plain('nextStep', 'Next official step', [
      writeIn('My next step', 2),
      fields(null, ['Place this step is for', 'Next day I will check']),
      paragraph('A day I choose to check is not an agency deadline.'),
    ]),
    {
      id: 'returnBlock',
      heading: 'To continue on the website',
      boxed: true,
      copyByHand: true,
      blocks: [
        paragraph(
          'These numbered lines are the values the website asks for. Write a changed value in the new value column.',
        ),
        { kind: 'numbered', lines: returnLines(), newValuesColumn: true },
        fields('Request block', ['Cost line number', 'Status']),
        fields('If it is a payment timing request', [
          'Proposed first amount and day',
          'Proposed later amount and day',
          'Agreed first amount and day, and paid or not',
          'Agreed later amount and day, and paid or not',
        ]),
        fields('If it is a card bill request', [
          'Proposed payment',
          'Confirmed payment, and paid or not',
          'Confirmed from day',
          'Confirmed through day',
          'Confirmed on',
          'Reported fee or catch-up amount, and day',
          'Questions still unanswered',
        ]),
        fields('Action summary', ['What I choose to copy from What happened']),
      ],
    },
    handwritingSection(),
  ]
  return {
    kind: 'blankWeekSheet',
    title: 'Blank week sheet',
    fictional: false,
    sections,
    footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions: [] },
    pages: null,
  }
}
