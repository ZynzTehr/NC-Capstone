// Unit suite blank-week-sheet: rows B1 to B6.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config'
import { blankWeekSheet } from './blank-week-sheet'
import type { Block, Cell, SheetModel } from './types'

const input = { siteUrl: 'site.invalid', printDate: '2026-12-02' }
const sheet = blankWeekSheet(input)

function section(model: SheetModel, id: string) {
  const found = model.sections.find((candidate) => candidate.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}
function tables(blocks: Block[]) {
  return blocks.flatMap((block) => (block.kind === 'table' ? [block] : []))
}
function cellsOf(cell: Cell): string[] {
  return [
    ...(cell.kind === 'text' ? [cell.text] : []),
    ...(cell.kind === 'money' ? [cell.figure, ...cell.lines] : []),
    ...(cell.kind === 'tag' ? [cell.word] : []),
  ]
}
function strings(model: SheetModel): string[] {
  const out = [model.kind, model.title, model.footer.siteUrl, model.footer.printDate]
  for (const part of model.sections) {
    out.push(part.id, part.heading)
    for (const block of part.blocks) {
      if (block.kind === 'paragraph') out.push(block.text)
      if (block.kind === 'fields') {
        if (block.heading !== null) out.push(block.heading)
        for (const row of block.rows)
          out.push(row.label, ...(row.hint === null ? [] : [row.hint]), ...cellsOf(row.cell))
      }
      if (block.kind === 'numbered') {
        for (const line of block.lines) {
          out.push(line.label, ...(line.hint === null ? [] : [line.hint]))
          for (const value of line.values)
            out.push(...(value.label === null ? [] : [value.label]), ...cellsOf(value.cell))
        }
      }
      if (block.kind === 'table') {
        out.push(block.caption, ...block.columns)
        for (const row of block.rows) for (const cell of row) out.push(...cellsOf(cell))
      }
      if (block.kind === 'writeIn') out.push(block.label)
      if (block.kind === 'checklist') out.push(...block.items)
      if (block.kind === 'source') out.push(block.label, block.url)
    }
  }
  return out
}

describe('blankWeekSheet', () => {
  test('B1 kind, title, footer and the section ids in order', () => {
    expect(sheet.kind).toBe('blankWeekSheet')
    expect(sheet.title).toBe('Blank week sheet')
    expect(sheet.fictional).toBe(false)
    expect(sheet.footer).toEqual({ siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] })
    expect(sheet.pages).toBeNull()
    expect(sheet.sections.map((part) => part.id)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'requests',
      'actions',
      'nextStep',
      'returnBlock',
      'handwriting',
    ])
  })

  test('B2 the day by day table', () => {
    const [table] = tables(section(sheet, 'costs').blocks)
    expect(table?.caption).toBe('Day by day')
    expect(table?.columns).toEqual(['Day', 'Date', 'Costs this day', 'Cash left', 'Card left', 'Total left', 'Actual'])
    expect(table?.rows).toHaveLength(21)
    const firsts = table?.rows.map((row) => row[0])
    expect(firsts?.[13]).toEqual({ kind: 'text', text: '14' })
    expect(firsts?.[14]).toEqual({ kind: 'text', text: '15 (longer plan)' })
    expect(firsts?.[20]).toEqual({ kind: 'text', text: '21 (longer plan)' })
    expect(section(sheet, 'costs').blocks).toContainEqual({
      kind: 'paragraph',
      text: 'The rows run to Day 21. For a longer plan, write the next days on a second sheet.',
    })
    for (const row of table?.rows ?? []) {
      expect(row).toHaveLength(7)
      expect(row.slice(1).every((cell) => cell.kind === 'blank')).toBe(true)
    }
  })

  test('EP9 the plan length and plan end hints', () => {
    const block = section(sheet, 'balances').blocks.find((candidate) => candidate.kind === 'fields')
    if (block?.kind !== 'fields') throw new Error('no fields block')
    expect(block.rows.slice(0, 3).map((row) => [row.label, row.hint])).toEqual([
      ['Plan start, Day 1', 'a date'],
      ['Plan length', 'a number of days, 1 to 180'],
      ['Plan end', 'the last day of the plan'],
    ])
  })

  test('B3 the sixteen numbered lines and who is boxed', () => {
    const block = section(sheet, 'returnBlock').blocks.find((candidate) => candidate.kind === 'numbered')
    if (block?.kind !== 'numbered') throw new Error('no numbered block')
    expect(block.newValuesColumn).toBe(true)
    expect(block.lines.map((line) => line.number)).toEqual(Array.from({ length: 16 }, (_, index) => index + 1))
    expect(block.lines[0]).toMatchObject({ label: 'Plan start, Day 1', hint: 'a date' })
    expect(block.lines[6]?.values.map((value) => value.label)).toEqual(['Day', 'Cash received', "Fee, or I don't know"])
    // J23 of ticket 54: one line for each income, with How often and Kind as two more write-in parts.
    expect(block.lines[7]).toMatchObject({
      label: 'Expected pay',
      hint: 'optional, one line for each income I expect, and any part may be unknown; write more incomes under Notes by hand',
    })
    expect(block.lines[7]?.values.map((value) => value.label)).toEqual([
      'Day',
      'Amount',
      'Usable day',
      'Method',
      'Confirmed',
      'How often',
      'Kind',
    ])
    for (const line of block.lines.slice(8)) {
      expect(line.label).toBe('Cost')
      expect(line.hint).toBeNull()
      expect(line.values.map((value) => value.label)).toEqual([
        'Label',
        "Amount, or I don't know",
        'One day, first and last day, through plan end, or no date',
        'Can be paid by',
        'Paid from',
        'Kind',
        'Issuer, for a card minimum',
      ])
    }
    for (const line of block.lines) for (const value of line.values) expect(value.cell).toEqual({ kind: 'blank' })
    for (const line of block.lines.slice(0, 6)) {
      expect(line.values).toHaveLength(1)
      expect(line.values[0]?.label).toBeNull()
    }
    const flagged = sheet.sections.filter((part) => part.boxed || part.copyByHand).map((part) => part.id)
    expect(flagged).toEqual(['returnBlock'])
    expect(section(sheet, 'returnBlock')).toMatchObject({ boxed: true, copyByHand: true })
  })

  test('B4 the four fields blocks of the return block', () => {
    const fields = section(sheet, 'returnBlock').blocks.flatMap((block) => (block.kind === 'fields' ? [block] : []))
    expect(fields.map((block) => [block.heading, block.rows.length])).toEqual([
      ['Request block', 2],
      ['If it is a payment timing request', 4],
      ['If it is a card bill request', 7],
      ['Action summary', 1],
    ])
  })

  test('B5 the same input twice is equal and a new date changes only the footer', () => {
    expect(blankWeekSheet(input)).toEqual(blankWeekSheet(input))
    const other = blankWeekSheet({ ...input, printDate: '2026-12-03' })
    expect(other).toEqual({ ...sheet, footer: { ...sheet.footer, printDate: '2026-12-03' } })
    expect(other).not.toEqual(sheet)
  })

  test('B6 no name, no figure and no web address in the model', () => {
    const own = strings(sheet).filter((text) => text !== 'site.invalid')
    for (const text of own) {
      expect(text.includes(name)).toBe(false)
      expect(/\$\d/.test(text)).toBe(false)
      expect(text.includes('http')).toBe(false)
    }
  })

  test('the other fixed wording of the sections', () => {
    expect(sheet.sections.map((part) => part.heading)).toEqual([
      'Balances and plan dates',
      'Costs and day by day',
      'First gap and payment limits',
      'Requests',
      'What happened',
      'Next official step',
      'To continue on the website',
      'Notes by hand',
    ])
    const writeIn = section(sheet, 'handwriting').blocks[0]
    expect(writeIn).toEqual({
      kind: 'writeIn',
      label: 'Changed balances, paid costs, answers and my next check day',
      lines: 8,
    })
  })
  test('KP9 the balances rows have Checking and Savings and the new usable total hint', () => {
    const [block] = section(sheet, 'balances').blocks
    if (block === undefined || block.kind !== 'fields') throw new Error('no rows')
    expect(block.rows.map((row) => [row.label, row.hint])).toEqual([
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
    ])
  })
})
