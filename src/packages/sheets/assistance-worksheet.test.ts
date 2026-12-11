// src/packages/sheets/assistance-worksheet.test.ts
// Unit suite assistance-worksheet: rows H1 to H8 of ticket 21.
import { describe, expect, test } from 'vite-plus/test'
import { assistanceWorksheet, longDate, register } from '../content/index'
import { checkedDate, firstStaleDay } from '../content/register-dates'
import { assistanceWorksheetSheet } from './assistance-worksheet'
import { toPlainText } from './to-plain-text'
import type { SheetModel, SheetSection } from './types'

const INPUT = { siteUrl: 'site.invalid', printDate: '2026-12-02' }

function currentWorksheet() {
  const worksheet = assistanceWorksheet('2026-12-02')
  if (worksheet === null) throw new Error('expected assistance-worksheet')
  return worksheet
}

function sectionOf(sheet: SheetModel, id: string): SheetSection {
  const found = sheet.sections.find((section) => section.id === id)
  if (found === undefined) throw new Error(`missing section ${id}`)
  return found
}

function directoryUrlFromRegister(): string {
  const record = register.find((candidate) => candidate.id === 'assistance-worksheet')
  if (record === undefined || !('links' in record) || record.links[0] === undefined) {
    throw new Error('missing assistance-worksheet link in register')
  }
  return record.links[0].url
}

function collectStrings(value: unknown, path = ''): { path: string; text: string }[] {
  if (typeof value === 'string') return [{ path, text: value }]
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectStrings(item, `${path}[${index}]`))
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, child]) => collectStrings(child, path === '' ? key : `${path}.${key}`))
  }
  return []
}

describe('assistanceWorksheetSheet', () => {
  test('H1 builds the sheet model with twelve unboxed, non-copyByHand sections and versioned footer', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    expect(sheet.kind).toBe('assistanceWorksheet')
    expect(sheet.title).toBe('Blank assistance worksheet')
    expect(sheet.fictional).toBe(false)
    expect(sheet.pages).toBeNull()
    expect(sheet.footer).toEqual({
      siteUrl: 'site.invalid',
      printDate: '2026-12-02',
      versions: [{ id: 'assistance-worksheet', version: 1 }],
    })
    expect(sheet.sections.map((section) => section.id)).toEqual([
      'about',
      'dates',
      'items',
      'unknowns',
      'help',
      'interview',
      'questions',
      'trip',
      'ways',
      'unresolved',
      'check',
      'sources',
    ])
    for (const section of sheet.sections) {
      expect(section.boxed, section.id).toBe(false)
      expect(section.copyByHand, section.id).toBe(false)
    }
  })

  test('H2 dates section holds one paragraph and three blank date rows with exact labels and hints', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    const dates = sectionOf(sheet, 'dates')
    expect(dates.blocks).toEqual([
      { kind: 'paragraph', text: 'Copy these from the notice. Write not known for a date you do not have.' },
      {
        kind: 'fields',
        heading: null,
        rows: [
          { label: 'Date I report that I filed', hint: 'As I report it', cell: { kind: 'blank' } },
          { label: 'Date on the notice', hint: null, cell: { kind: 'blank' } },
          {
            label: 'Proof due date on the notice',
            hint: "Copied from the notice. This is the agency's date",
            cell: { kind: 'blank' },
          },
        ],
      },
    ])
  })

  test('H3 items and ways tables map strings to text cells and nulls to blank cells', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    const items = sectionOf(sheet, 'items')
    expect(items.blocks).toHaveLength(2)
    expect(items.blocks[0]?.kind).toBe('paragraph')
    expect(items.blocks[1]).toEqual({
      kind: 'table',
      caption: 'Requested items',
      columns: ['Item', 'Have it', 'Handed in', 'Need help', 'Receipt held', 'Agency accepted'],
      rows: Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => ({ kind: 'blank' as const }))),
    })

    const ways = sectionOf(sheet, 'ways')
    expect(ways.blocks).toHaveLength(2)
    expect(ways.blocks[1]).toEqual({
      kind: 'table',
      caption: 'What each way needs',
      columns: ['Way', 'What it needs', 'I can use it'],
      rows: [
        [
          { kind: 'text', text: 'Upload' },
          { kind: 'text', text: 'A usable document file, and any portal access the agency requires' },
          { kind: 'blank' },
        ],
        [
          { kind: 'text', text: 'Fax' },
          { kind: 'text', text: 'A fax machine I can reach, and a check of what it costs' },
          { kind: 'blank' },
        ],
        [
          { kind: 'text', text: 'Mail' },
          {
            kind: 'text',
            text: 'The return envelope the agency supplied, or a confirmed verification address, and postage',
          },
          { kind: 'blank' },
        ],
        [
          { kind: 'text', text: 'Another visit' },
          { kind: 'text', text: 'A way to travel, and an open service' },
          { kind: 'blank' },
        ],
      ],
    })
  })

  test('H4 checklists and write-in line counts match the record', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    const checklistItems = (id: string): string[] => {
      const block = sectionOf(sheet, id).blocks.find((candidate) => candidate.kind === 'checklist')
      return block?.kind === 'checklist' ? block.items : []
    }
    expect(checklistItems('interview')).toEqual([
      'Interview not arranged',
      'Interview requested',
      'Interview scheduled',
    ])
    expect(checklistItems('questions')).toEqual([
      'What other proof do you accept if I cannot get an item on my notice?',
      'How can I get help getting that proof?',
      'If I have no job or no wages, so there is no paystub, which evidence applies to me?',
      'Was my application screened for expedited handling? What was decided?',
      'How can I arrange an interview if I do not have a phone of my own?',
      'How can I receive notices if I do not have a phone of my own?',
    ])
    expect(checklistItems('trip')).toEqual([
      'The exact service I need',
      'The opening hours',
      'Any holiday closures',
      'Copies to bring. I keep my originals',
      'How to follow up without a phone or another trip',
    ])
    expect(checklistItems('unresolved')).toEqual(['Access unresolved: I cannot use any of these ways yet'])

    const writeIns = (id: string) =>
      sectionOf(sheet, id).blocks.flatMap((block) =>
        block.kind === 'writeIn' ? [{ label: block.label, lines: block.lines }] : [],
      )
    expect(writeIns('unknowns')).toEqual([
      { label: 'Dates I do not know, and receipts or items I do not have', lines: 3 },
    ])
    expect(writeIns('help')).toEqual([
      { label: 'What I asked for help with, who I asked, and when', lines: 3 },
      { label: 'The answer I received, and its date', lines: 3 },
    ])
    expect(writeIns('interview')).toEqual([{ label: 'What I was told about the interview, and who told me', lines: 1 }])
    expect(writeIns('questions')).toEqual([{ label: 'What I was told', lines: 3 }])
    expect(writeIns('trip')).toEqual([{ label: 'What I found', lines: 1 }])
    expect(writeIns('unresolved')).toEqual([{ label: 'What stands in the way', lines: 1 }])
  })

  test('H5 check section separates chosen check date from notice proof due date', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    const check = sectionOf(sheet, 'check')
    expect(check.blocks[0]).toEqual({
      kind: 'paragraph',
      text: 'The date below is a date I choose to look again. It is not an agency deadline and it is not the proof due date on the notice.',
    })
    expect(check.blocks[1]).toEqual({
      kind: 'fields',
      heading: null,
      rows: [{ label: 'Date I chose to check again', hint: 'My own date', cell: { kind: 'blank' } }],
    })
    const rowLabelsBySection = sheet.sections.map((section) => ({
      id: section.id,
      labels: section.blocks.flatMap((block) => (block.kind === 'fields' ? block.rows.map((row) => row.label) : [])),
    }))
    expect(
      rowLabelsBySection.filter((entry) => entry.labels.includes('Date I chose to check again')).map((e) => e.id),
    ).toEqual(['check'])
    expect(
      rowLabelsBySection.filter((entry) => entry.labels.includes('Proof due date on the notice')).map((e) => e.id),
    ).toEqual(['dates'])
  })

  test('H6 sources section holds checked line and the one USAGov source from the register', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    const sources = sectionOf(sheet, 'sources')
    expect(sources.heading).toBe('Official sources')
    expect(sources.blocks).toEqual([
      { kind: 'paragraph', text: `Official sources checked ${longDate(checkedDate('assistance-worksheet'))}.` },
      { kind: 'source', label: 'USAGov: state social services agencies', url: directoryUrlFromRegister() },
    ])
  })

  test('H7 stale view prepends the warning paragraph to the first section and changes nothing else', () => {
    const current = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    const staleView = assistanceWorksheet(firstStaleDay('assistance-worksheet'))
    if (staleView === null) throw new Error('expected stale worksheet')
    const stale = assistanceWorksheetSheet(staleView, INPUT)

    expect(stale.sections[0]?.blocks[0]).toEqual({
      kind: 'paragraph',
      text: `This worksheet was last checked on ${longDate(checkedDate('assistance-worksheet'))}. That is more than 30 days ago. Check the official sources below for anything that has changed.`,
    })
    expect(stale.sections[0]?.blocks.slice(1)).toEqual(current.sections[0]?.blocks)
    expect(stale.sections.slice(1)).toEqual(current.sections.slice(1))
    expect({ ...stale, sections: [] }).toEqual({ ...current, sections: [] })
  })

  test('H8 toPlainText is empty, no money or unexpected digits appear, and only one source block exists', () => {
    const sheet = assistanceWorksheetSheet(currentWorksheet(), INPUT)
    expect(toPlainText(sheet)).toBe('')
    const strings = collectStrings(sheet)
    for (const { path, text } of strings) {
      expect(text, path).not.toMatch(/\$\d/)
    }
    const withDigits = strings.filter(({ text }) => /\d/.test(text))
    expect(withDigits).toEqual([
      {
        path: 'sections[11].blocks[0].text',
        text: `Official sources checked ${longDate(checkedDate('assistance-worksheet'))}.`,
      },
      { path: 'footer.printDate', text: '2026-12-02' },
    ])
    const sourceBlocks = sheet.sections.flatMap((section) => section.blocks.filter((block) => block.kind === 'source'))
    expect(sourceBlocks).toEqual([
      { kind: 'source', label: 'USAGov: state social services agencies', url: directoryUrlFromRegister() },
    ])
  })
})
