// Unit suite to-plain-text: rows T1 to T6.
import { describe, expect, test } from 'vite-plus/test'
import { blankWeekSheet } from './blank-week-sheet'
import { toPlainText } from './to-plain-text'
import type { Block, Cell, SheetModel, SheetSection } from './types'

const input = { siteUrl: 'site.invalid', printDate: '2026-12-02' }

function sheetOf(sections: SheetSection[]): SheetModel {
  return {
    kind: 'blankWeekSheet',
    title: 'Test',
    fictional: false,
    sections,
    footer: { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] },
    pages: null,
  }
}
function section(heading: string, blocks: Block[], copyByHand = true): SheetSection {
  return { id: heading, heading, boxed: copyByHand, copyByHand, blocks }
}
function oneLine(cell: Cell): SheetModel {
  return sheetOf([
    section('Check', [
      {
        kind: 'numbered',
        newValuesColumn: false,
        lines: [{ number: 1, label: 'End of plan', hint: null, values: [{ label: null, cell }] }],
      },
    ]),
  ])
}
function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const inner of Object.values(value)) deepFreeze(inner)
    Object.freeze(value)
  }
  return value
}

const EXPECTED_FIRST_ELEVEN = [
  'To continue on the website',
  'These numbered lines are the values the website asks for. Write a changed value in the new value column.',
  '1. Plan start, Day 1 (a date): ________',
  '2. Plan length (a number of days, 1 to 180): ________',
  '3. Balances counted on (a day in the plan, and a time if I want): ________',
  "4. Cash (an amount, or I don't know): ________",
  "5. Card (an amount, I don't know, or No card): ________",
  '6. Card access (available, unavailable or unknown): ________',
  "7. Withdrawal not yet in these balances (only when one is recorded): Day ________; Cash received ________; Fee, or I don't know ________",
  '8. Expected pay (optional, one line for each income I expect, and any part may be unknown; write more incomes under Notes by hand): Day ________; Amount ________; Usable day ________; Method ________; Confirmed ________; How often ________; Kind ________',
  "9. Cost: Label ________; Amount, or I don't know ________; One day, first and last day, through plan end, or no date ________; Can be paid by ________; Paid from ________; Kind ________; Issuer, for a card minimum ________",
]

describe('toPlainText', () => {
  test('T1 the blank week sheet gives the return block as plain text', () => {
    const text = toPlainText(blankWeekSheet(input))
    const lines = text.split('\n')
    expect(lines.slice(0, 11)).toEqual(EXPECTED_FIRST_ELEVEN)
    expect(lines.filter((line) => /^\d+\. /.test(line))).toHaveLength(16)
    expect(lines).toContain('Request block')
    expect(text).not.toContain('Balances and plan dates')
    expect(text.endsWith('\n')).toBe(false)
  })
  test('T2 a money cell is its figure then each line in round brackets', () => {
    const cell: Cell = { kind: 'money', figure: '−$7 short', lines: ['does not include: Phone, amount not known'] }
    expect(toPlainText(oneLine(cell))).toBe(
      'Check\n1. End of plan: −$7 short (does not include: Phone, amount not known)',
    )
  })
  test('T3 a tag, a text and a blank cell', () => {
    expect(toPlainText(oneLine({ kind: 'tag', word: 'PENDING' }))).toBe('Check\n1. End of plan: [PENDING]')
    expect(toPlainText(oneLine({ kind: 'text', text: 'Day 5, Sat Dec 5' }))).toBe(
      'Check\n1. End of plan: Day 5, Sat Dec 5',
    )
    expect(toPlainText(oneLine({ kind: 'blank' }))).toBe('Check\n1. End of plan: ________')
  })
  test('T4 no copyByHand section gives the empty string', () => {
    expect(toPlainText(sheetOf([section('A', [{ kind: 'paragraph', text: 'x' }], false)]))).toBe('')
    expect(toPlainText(sheetOf([]))).toBe('')
  })
  test('T5 table, write-in, checklist and source blocks', () => {
    const sheet = sheetOf([
      section('Parts', [
        {
          kind: 'table',
          caption: 'Days',
          columns: ['Day', 'Left'],
          rows: [[{ kind: 'text', text: '1' }, { kind: 'blank' }]],
        },
        { kind: 'writeIn', label: 'Notes', lines: 3 },
        { kind: 'checklist', items: ['Bring copies'] },
        { kind: 'source', label: 'Official page', url: 'site.invalid/page' },
      ]),
    ])
    expect(toPlainText(sheet)).toBe(
      'Parts\nDays\nDay | Left\n1 | ________\nNotes: ________\n[ ] Bring copies\nOfficial page: site.invalid/page',
    )
  })
  test('T6 two sections are separated by one empty line and the input is not changed', () => {
    const sheet = deepFreeze(
      sheetOf([
        section('One', [{ kind: 'paragraph', text: 'first' }]),
        section('Two', [{ kind: 'paragraph', text: 'second' }]),
      ]),
    )
    const before = JSON.stringify(sheet)
    expect(toPlainText(sheet)).toBe('One\nfirst\n\nTwo\nsecond')
    expect(JSON.stringify(sheet)).toBe(before)
  })
  test('a fields block with a heading and a hint', () => {
    const sheet = sheetOf([
      section('S', [
        {
          kind: 'fields',
          heading: 'Request block',
          rows: [
            { label: 'Status', hint: 'a word', cell: { kind: 'blank' } },
            { label: 'Other', hint: null, cell: { kind: 'blank' } },
          ],
        },
      ]),
    ])
    expect(toPlainText(sheet)).toBe('S\nRequest block\nStatus (a word): ________\nOther: ________')
  })

  test('T7 an unhandled cell throws a message with no label and no cents', () => {
    const sheet = sheetOf([
      section('S', [
        {
          kind: 'fields',
          heading: null,
          // @ts-expect-error a cell of an unknown kind is a defect the compiler normally prevents
          rows: [{ label: 'L', hint: null, cell: { kind: 'bogus', label: 'SEED-LABEL-KQ7', cents: 73119 } }],
        },
      ]),
    ])
    let message = ''
    try {
      toPlainText(sheet)
    } catch (error) {
      message = error instanceof Error ? error.message : ''
    }
    expect(message).toContain('unhandled sheet value')
    expect(message).not.toContain('SEED-LABEL-KQ7')
    expect(message).not.toContain('73119')
  })
})
