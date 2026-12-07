// Unit suite credit-route: rows PR1 to PR4 and PR6 of ticket 57, stage 4 (the printed route with its blank log). The words are
// literal copies of the ticket's Strings table (P1 to P13). The browser rows PR5 and PR7 are in e2e/credit.spec.ts and the
// two sheet specs that stay as they were.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases.ts'
import { creditReader, creditRoute, register } from '../content/index'
import type { CreditReaderView, CreditRouteView, Register } from '../content/index'
import { creditReadsConfirmed } from '../content/records/credit-gate.ts'
import { creditRouteSheet } from './credit-route'
import { toPlainText } from './to-plain-text'
import type { Block, SheetModel } from './types'

const input = { siteUrl: 'site.invalid', printDate: '2026-12-07' }
const TODAY = '2026-12-07'
const ROUTE_IDS = ['credit-report', 'credit-debt', 'credit-support', 'credit-identity', 'credit-protect'] as const
const withdrawnByGate = (id: string): boolean =>
  !creditReadsConfirmed && (id === 'credit-debt' || id === 'credit-support')

const P1 = 'My credit and identity route'
const P2 = 'My steps'
const P3 = 'Official places'
const P4 = 'Who I contacted'
const P5 = ['Date', 'Who I spoke to', 'What they said', 'Date on their notice']
const P6 = 'Write dates exactly as they appear on a letter. This sheet works out nothing.'
const P7 = 'Do not write account numbers or your Social Security number on this sheet.'
const P8 =
  'Self-prepared. Nothing is saved. A line you do not know is a question, not a finding. This sheet decides nothing about what is yours.'
const P9 = 'The parts of a report'
const P11 = 'Lines I am unsure of'
const P12 = ['Which report', 'The line, in my words', 'Mine, not sure or ask', 'Date I looked']
const P13 = 'Notes by hand'
const PARTS = ['Your details', 'Accounts', 'Collections', 'Public records', 'Who looked']

function viewOf(id: string, today = TODAY, from: Register = register): Extract<CreditRouteView, { view: 'ready' }> {
  const view = creditRoute(id, today, from)
  if (view === null || !('steps' in view)) throw new Error(`${id} is not ready`)
  return view
}
function sheetOf(id: string, today = TODAY, from: Register = register): SheetModel {
  const view = creditRoute(id, today, from)
  if (view === null) throw new Error(id)
  const sheet = creditRouteSheet(view, creditReader(today, from), input)
  if (sheet === null) throw new Error(`${id} has no sheet`)
  return sheet
}
const section = (sheet: SheetModel, id: string) => sheet.sections.find((entry) => entry.id === id)
const tableOf = (sheet: SheetModel, id: string): Extract<Block, { kind: 'table' }> => {
  const found = section(sheet, id)?.blocks.find((block) => block.kind === 'table')
  if (found === undefined || found.kind !== 'table') throw new Error(`no table in ${id}`)
  return found
}
/** Every line of text the sheet prints, copied by hand or not. */
function everything(sheet: SheetModel): string {
  const all = { ...sheet, sections: sheet.sections.map((entry) => ({ ...entry, copyByHand: true })) }
  return `${sheet.title}\n${toPlainText(all)}`
}

describe('PR1 the printed route, for each route that is ready', () => {
  for (const id of ROUTE_IDS.filter((route) => !withdrawnByGate(route))) {
    test(`${id}: steps as numbered lines, official places with addresses, the log with 8 blank rows, and the footer`, () => {
      const view = viewOf(id)
      const sheet = sheetOf(id)
      expect(sheet.kind).toBe('creditRoute')
      expect(sheet.title).toBe(P1)
      expect(sheet.fictional).toBe(false)
      expect(sheet.pages).toBeNull()
      const steps = section(sheet, 'steps')
      expect(steps?.heading).toBe(P2)
      expect(steps?.blocks).toEqual(
        view.steps.map((step, index) => ({ kind: 'paragraph', text: `${index + 1}. ${step.heading}` })),
      )
      const places = section(sheet, 'places')
      expect(places?.heading).toBe(P3)
      expect(places?.blocks).toEqual(
        view.sourceIndex.map((link) => ({ kind: 'source', label: link.label, url: link.url })),
      )
      for (const link of view.sourceIndex) {
        expect(link.url.startsWith('https')).toBe(true)
        expect(link.url).not.toMatch(/[?#]/)
      }
      const log = section(sheet, 'log')
      expect(log?.heading).toBe(P4)
      expect(log?.blocks[0]).toEqual({ kind: 'paragraph', text: P7 })
      const table = tableOf(sheet, 'log')
      expect(table.columns).toEqual(P5)
      expect(table.rows).toHaveLength(8)
      for (const row of table.rows) expect(row).toEqual(P5.map(() => ({ kind: 'blank' })))
      const texts = (log?.blocks ?? []).flatMap((block) => (block.kind === 'paragraph' ? [block.text] : []))
      expect(texts).toEqual([P7, P6, P8])
      expect(log?.blocks).toContainEqual({ kind: 'writeIn', label: P13, lines: 2 })
      expect(sheet.footer.siteUrl).toBe(input.siteUrl)
      expect(sheet.footer.printDate).toBe(input.printDate)
      expect(sheet.footer.versions[0]).toEqual({ id, version: view.head.version })
    })
  }
  test('only the report route carries the parts of a report and the table of lines', () => {
    for (const id of ROUTE_IDS.filter((route) => route !== 'credit-report' && !withdrawnByGate(route))) {
      expect(sheetOf(id).sections.map((entry) => entry.id)).toEqual(['steps', 'places', 'log'])
    }
  })
})

describe('PR2 the report route also has the parts of a report and a table for lines I am unsure of', () => {
  const sheet = sheetOf('credit-report')
  test('five checklist items: the part, then what to look for, and no sample line', () => {
    expect(sheet.sections.map((entry) => entry.id)).toEqual(['steps', 'places', 'parts', 'unsure', 'log'])
    const parts = section(sheet, 'parts')
    expect(parts?.heading).toBe(P9)
    const list = parts?.blocks.find((block) => block.kind === 'checklist')
    if (list === undefined || list.kind !== 'checklist') throw new Error('no checklist')
    expect(list.items).toHaveLength(5)
    list.items.forEach((item, index) => expect(item.startsWith(`${PARTS[index]}: `)).toBe(true))
    expect(list.items[0]).toBe(
      'Your details: A name you have never used. An address where you never lived. An old or wrong address can be plain out-of-date information. It is a question, not a finding.',
    )
    expect(list.items[2]).toBe(
      'Collections: Who the collector says the debt is for. The date it was first reported. The amount listed. Copy it as written.',
    )
  })
  test('the table of P12 has 6 blank rows', () => {
    expect(section(sheet, 'unsure')?.heading).toBe(P11)
    const table = tableOf(sheet, 'unsure')
    expect(table.columns).toEqual(P12)
    expect(table.rows).toHaveLength(6)
    for (const row of table.rows) expect(row).toEqual(P12.map(() => ({ kind: 'blank' })))
  })
  test('the footer lists the route and the reader, each with its id and version', () => {
    expect(sheet.footer.versions).toEqual([
      { id: 'credit-report', version: 1 },
      { id: 'credit-reader', version: 1 },
    ])
  })
  test('a stale reader leaves the parts and the table of its words off, and the rest stands', () => {
    const staleReader = register.map((record) =>
      record.id === 'credit-reader' ? { ...record, checked: '2026-11-01' } : record,
    )
    const reader: CreditReaderView | null = creditReader(TODAY, staleReader)
    const view = creditRoute('credit-report', TODAY, register)
    if (view === null || reader === null) throw new Error('no view')
    const plain = creditRouteSheet(view, reader, input)
    expect(plain?.sections.map((entry) => entry.id)).toEqual(['steps', 'places', 'unsure', 'log'])
    expect(plain?.footer.versions).toEqual([{ id: 'credit-report', version: 1 }])
  })
})

describe('PR3 a route that is stale or withdrawn has no sheet', () => {
  test('stale on day 31, and withdrawn', () => {
    const stale = creditRoute('credit-report', '2027-01-06')
    expect(stale !== null && 'warning' in stale).toBe(true)
    if (stale !== null) expect(creditRouteSheet(stale, creditReader('2027-01-06'), input)).toBeNull()
    const closed = register.map((record) => (record.id === 'credit-report' ? { ...record, withdrawn: true } : record))
    const withdrawn = creditRoute('credit-report', TODAY, closed)
    expect(withdrawn !== null && 'notice' in withdrawn).toBe(true)
    if (withdrawn !== null) expect(creditRouteSheet(withdrawn, creditReader(TODAY, closed), input)).toBeNull()
  })
  test("the owner's gate: a route the register withdraws has no sheet, and the report sheet never carries a held line", () => {
    for (const id of ['credit-debt', 'credit-support'] as const) {
      const view = creditRoute(id, TODAY)
      if (view === null) throw new Error(id)
      expect(creditRouteSheet(view, creditReader(TODAY), input) === null).toBe(withdrawnByGate(id))
    }
    const text = everything(sheetOf('credit-report'))
    if (!creditReadsConfirmed) {
      expect(text).not.toMatch(/overdue child support|time limit|statute of limitations/i)
    }
  })
})

describe("PR4 every sheet's text is clean", () => {
  for (const id of ROUTE_IDS.filter((route) => !withdrawnByGate(route))) {
    test(`${id}: passes the banned phrases and holds no sample line, no dollar sign and no name`, () => {
      const text = everything(sheetOf(id))
      const lines = text.split('\n')
      for (const line of lines) expect(findBannedPhrases(line), line).toEqual([])
      expect(text).not.toContain('$')
      expect(text).not.toMatch(/Dana|Sample|Example|Placeholder|FICTIONAL/)
      for (const sampleLine of creditSampleLines()) expect(text).not.toContain(sampleLine)
    })
  }
})

function creditSampleLines(): string[] {
  const reader = creditReader(TODAY)
  if (reader === null || !('sample' in reader)) return []
  return reader.sample.parts.flatMap((part) => part.lines)
}

describe('PR6 the plain text holds every step and place, and no markup', () => {
  for (const id of ROUTE_IDS.filter((route) => !withdrawnByGate(route))) {
    test(id, () => {
      const view = viewOf(id)
      const sheet = sheetOf(id)
      const text = toPlainText(sheet)
      view.steps.forEach((step, index) => expect(text).toContain(`${index + 1}. ${step.heading}`))
      for (const link of view.sourceIndex) expect(text).toContain(`${link.label}: ${link.url}`)
      expect(text).not.toMatch(/[<>]/)
      // The blank log is paper, not text to copy.
      expect(text).not.toContain(P5[0] + ' | ')
    })
  }
})
