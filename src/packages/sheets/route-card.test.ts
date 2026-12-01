// Unit suite route-card: rows K1 to K7 of ticket 08. It writes no address: each one comes from the register.
import { describe, expect, test } from 'vite-plus/test'
import { register, route } from '../content/index'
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
const input = { siteUrl: 'site.invalid', printDate: '2026-12-02' }

function address(linkId: string): string {
  const found = register.flatMap((record) => record.links).find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`no link ${linkId}`)
  return found.url
}

const view = (id: string, day = '2026-12-02') => {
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
  test('K1 the San Mateo card', () => {
    const sheet = routeCardSheet(view('san-mateo'), input)
    expect(sheet.kind).toBe('routeCard')
    expect(ids(sheet)).toEqual(['status', 'ways', 'proof', 'beforeTrip', 'foodNow', 'sources', 'notes'])
    expect(toPlainText(sheet)).toBe('')
    expect(sheet.fictional).toBe(false)
    expect(sheet.pages).toBeNull()
    for (const section of sheet.sections) expect([section.boxed, section.copyByHand]).toEqual([false, false])
    const text = read(sheet)
    expectInOrder(text, [
      'Food assistance route: San Mateo County, California · CalFresh',
      'Reviewed application navigation',
      'Official sources checked November 25 2026.',
      'Ways to apply',
      'Online',
      'By mail',
      'By phone',
      'By fax',
      'In person',
      'If the county asks for proof',
      'Before a trip',
      'Food needed before benefits arrive',
      'Official sources',
      'My notes',
      'The way I chose:',
      'What I did, and when:',
      'This card is not an official form. Submitted does not mean accepted. The agency decides eligibility and timing.',
    ])
    expect(text).toContain(address('sm-apply'))
    expect(sheet.footer).toEqual({ ...input, versions: [{ id: 'san-mateo', version: 1 }] })
  })

  test('K2 the San Mateo card writes out all four addresses', () => {
    const text = read(routeCardSheet(view('san-mateo'), input))
    for (const id of ['sm-apply', 'sm-verify', 'sm-offices', 'second-harvest']) expect(text).toContain(address(id))
  })

  test('K3 the Indiana card has no proof block', () => {
    const sheet = routeCardSheet(view('indiana'), input)
    expect(ids(sheet)).toEqual(['status', 'ways', 'beforeTrip', 'foodNow', 'sources', 'notes'])
    expect(toPlainText(sheet)).toBe('')
    const text = read(sheet)
    for (const label of ['Online', 'Printable application', 'A local DFR office']) expect(text).toContain(label)
    for (const id of ['in-snap', 'in-forms']) expect(text).toContain(address(id))
    for (const absent of ['If the county asks for proof', 'envelope', 'fax'])
      expect(text.toLowerCase()).not.toContain(absent.toLowerCase())
    expect(sheet.footer.versions).toEqual([{ id: 'indiana', version: 1 }])
  })

  test('K4 the Somewhere else card', () => {
    const sheet = routeCardSheet(view('somewhere-else'), input)
    expect(sheet.title).toBe('Food assistance route: Somewhere else')
    expect(ids(sheet)).toEqual(['status', 'ways', 'foodNow', 'sources', 'notes'])
    const text = read(sheet)
    expect(text).toContain('Official starting point only')
    expect(text).toContain("Find my state's agency")
    for (const id of ['state-directory', 'emergency-food']) expect(text).toContain(address(id))
    expect(text).not.toContain('Before a trip')
  })

  test('K5 a stale San Mateo card keeps only the status, sources and notes', () => {
    const stale = view('san-mateo', '2026-12-26')
    const sheet = routeCardSheet(stale, input)
    expect(ids(sheet)).toEqual(['status', 'sources', 'notes'])
    const text = read(sheet)
    expect(text).toContain('Food assistance route: San Mateo County, California · CalFresh')
    expect('warning' in stale ? stale.warning : '').toContain('last checked on November 25 2026')
    expect(text).toContain('The steps for this place were last checked on November 25 2026.')
    expect(text).toContain('Official sources')
    for (const id of ['sm-apply', 'sm-verify', 'sm-offices', 'second-harvest']) expect(text).toContain(address(id))
    for (const absent of ['Ways to apply', 'Online', 'By mail', 'By phone', 'By fax', 'In person'])
      expect(text).not.toContain(absent)
  })
})

describe('foodChecklistSheet', () => {
  test('K6 the checklist for San Mateo and for Indiana', () => {
    const first = foodChecklistSheet(view('san-mateo'), input)
    const second = foodChecklistSheet(view('indiana'), input)
    if (first === null || second === null) throw new Error('expected sheets')
    for (const [sheet, place] of [
      [first, 'San Mateo County, California'],
      [second, 'Indiana'],
    ] as const) {
      expect(sheet.kind).toBe('foodNowChecklist')
      expect(ids(sheet)).toEqual(['place'])
      expect(toPlainText(sheet)).toBe('')
      expect(sheet.fictional).toBe(false)
      expectInOrder(read(sheet), [
        'Before I go for food: checklist',
        place,
        'Official sources checked November 25 2026.',
        'Check each of these before you travel. Write what you find.',
        '[ ] The location, and how I will get there',
        '[ ] The days and hours it is open, and any holiday closures',
        '[ ] Who can use it, and how to get in',
        '[ ] What I need to bring or show, if anything',
        'What I found',
        'Public food services are separate from this site. No stock, appointment, delivery or acceptance is guaranteed.',
      ])
    }
    expect(read(first)).toContain(address('second-harvest'))
    expect(read(second)).toContain(address('emergency-food'))
    expect(read(second)).not.toContain('Second Harvest')
    expect(second.footer.versions).toEqual([{ id: 'indiana', version: 1 }])
  })

  test('K6 the checklist for Somewhere else', () => {
    const sheet = foodChecklistSheet(view('somewhere-else'), input)
    if (sheet === null) throw new Error('expected a sheet')
    expect(ids(sheet)).toEqual(['place'])
    expectInOrder(read(sheet), [
      'Before I go for food: checklist',
      'Somewhere else',
      'Official sources checked November 25 2026.',
      address('emergency-food'),
      ...CHECK_ROWS.map((row) => `[ ] ${row}`),
      'What I found',
    ])
    expect(sheet.footer.versions).toEqual([{ id: 'somewhere-else', version: 1 }])
  })

  test('K7 a stale or withdrawn view has no checklist', () => {
    expect(foodChecklistSheet(view('san-mateo', '2026-12-26'), input)).toBeNull()
    const record = register.find((candidate) => candidate.id === 'san-mateo')
    if (record === undefined) throw new Error('missing record')
    const closed = route('san-mateo', '2026-12-02', [{ ...record, withdrawn: true }])
    if (closed === null) throw new Error('expected a view')
    expect(foodChecklistSheet(closed, input)).toBeNull()
  })
})
