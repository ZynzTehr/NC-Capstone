// Unit suite route-card: rows SH7 and SH8 of ticket 40, which replace K1 to K7 of ticket 08. The ids K1 to K8 are retired and not reused.
// It writes no address but the ones a row names: the rest come from the register.
import { describe, expect, test } from 'vite-plus/test'
import { longDate, register, route } from '../content/index'
import { checkedDate, firstStaleDay } from '../content/register-dates.ts'
import { foodChecklistSheet } from './food-checklist'
import { routeCardSheet } from './route-card'
import { toPlainText } from './to-plain-text'
import type { SheetModel } from './types'

const CHECK_ROWS = [
  'The location, and how I will get there',
  'The days and hours it is open, and any holiday closures',
  'Who can use it, and how to get in',
  'What I need to bring or show, if anything',
]
const input = { siteUrl: 'site.invalid', printDate: '2026-12-03' }

function address(linkId: string): string {
  const found = register.flatMap((record) => ('links' in record ? record.links : [])).find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`no link ${linkId}`)
  return found.url
}

const view = (id: string, day = '2026-12-03') => {
  const result = route(id, day)
  if (result === null) throw new Error(`no route ${id}`)
  return result
}

/** The title, then the text of a copy whose sections are all copied by hand. */
function read(sheet: SheetModel): string {
  const copy = { ...sheet, sections: sheet.sections.map((section) => ({ ...section, copyByHand: true })) }
  return `${sheet.title}\n${toPlainText(copy)}`
}
const ids = (sheet: SheetModel) => sheet.sections.map((section) => section.id)

function expectInOrder(text: string, parts: string[]): void {
  let from = 0
  for (const part of parts) {
    const at = text.indexOf(part, from)
    expect(at, `"${part}" should follow the earlier parts`).toBeGreaterThanOrEqual(0)
    from = at + part.length
  }
}

describe('routeCardSheet', () => {
  test('SH8 the Somewhere else card, with version 2 in the footer', () => {
    const sheet = routeCardSheet(view('somewhere-else'), input)
    expect(sheet.kind).toBe('routeCard')
    expect(sheet.title).toBe('Food assistance route: Somewhere else')
    expect(ids(sheet)).toEqual(['status', 'ways', 'foodNow', 'sources', 'notes'])
    expect(toPlainText(sheet)).toBe('')
    const text = read(sheet)
    expect(text).toContain('Official starting point only')
    expect(text).toContain("Find my state's agency")
    for (const id of ['state-directory', 'emergency-food']) expect(text).toContain(address(id))
    expect(text).not.toContain('Before a trip')
    expect(sheet.footer).toEqual({ ...input, versions: [{ id: 'somewhere-else', version: 2 }] })
  })
})

describe('foodChecklistSheet', () => {
  test('SH7 the checklist for California', () => {
    const sheet = foodChecklistSheet(view('california'), input)
    if (sheet === null) throw new Error('expected a sheet')
    expect(sheet.kind).toBe('foodNowChecklist')
    expect(sheet.title).toBe('Before I go for food: checklist')
    expect(ids(sheet)).toEqual(['place'])
    expect(toPlainText(sheet)).toBe('')
    expect(sheet.fictional).toBe(false)
    expect(sheet.sections[0]?.heading).toBe('California')
    expectInOrder(read(sheet), [
      'Before I go for food: checklist',
      'California',
      `Official sources checked ${longDate(checkedDate('california'))}.`,
      address('food-banks'),
      'Check each of these before you travel. Write what you find.',
      ...CHECK_ROWS.map((row) => `[ ] ${row}`),
      'What I found',
      'Public food services are separate from this site. No stock, appointment, delivery or acceptance is guaranteed.',
    ])
    expect(read(sheet)).not.toContain('Second Harvest')
    expect(sheet.footer.versions).toEqual([{ id: 'california', version: 1 }])
  })

  test('SH7 the checklist for Somewhere else', () => {
    const sheet = foodChecklistSheet(view('somewhere-else'), input)
    if (sheet === null) throw new Error('expected a sheet')
    expect(ids(sheet)).toEqual(['place'])
    expectInOrder(read(sheet), [
      'Before I go for food: checklist',
      'Somewhere else',
      `Official sources checked ${longDate(checkedDate('somewhere-else'))}.`,
      address('emergency-food'),
      ...CHECK_ROWS.map((row) => `[ ] ${row}`),
      'What I found',
    ])
    expect(sheet.footer.versions).toEqual([{ id: 'somewhere-else', version: 2 }])
  })

  test('SH7 a stale or withdrawn California view has no checklist', () => {
    expect(foodChecklistSheet(view('california', firstStaleDay('california')), input)).toBeNull()
    const record = register.find((candidate) => candidate.id === 'california')
    if (record === undefined || record.kind !== 'route') throw new Error('missing record')
    const closed = route('california', '2026-12-03', [{ ...record, withdrawn: true }])
    if (closed === null) throw new Error('expected a view')
    expect(foodChecklistSheet(closed, input)).toBeNull()
  })
})
