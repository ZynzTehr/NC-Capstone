// Unit suite county-card: rows SH1 to SH6 and SH9 of ticket 40. Every expected value is a literal from the tickets or the research.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import {
  countyView,
  longDate,
  register,
  route,
  type CountyRecord,
  type CountyView,
  type RouteView,
} from '../content/index'
import { caAlpine } from '../content/records/counties/alpine'
import { checkedDate, firstStaleDay } from '../content/register-dates.ts'
import { withdrawnNotice } from '../content/strings'
import { countyCardSheet } from './county-card'
import { foodChecklistSheet } from './food-checklist'
import { toPlainText } from './to-plain-text'
import type { Block, SheetModel } from './types'

const input = { siteUrl: 'site.invalid', printDate: '2026-12-03' }
const TODAY = '2026-12-03'

const S5 = '1-877-847-3663'
const S6 = 'The state lists this line under How to Apply, By Phone.'
const S3 = 'The state says BenefitsCal is available in all 58 California counties.'
const S10 = 'CF 285, Application for CalFresh Benefits, from the state:'
const S11 =
  'The California Association of Food Banks lists food banks to reach out to. It is a nonprofit, not a state agency. Food, a visit or acceptance is not promised.'
const S14 = "This county's own phone, mail, fax and office details are not in our checked list."
const S15 = "This county's page does not say how to send proof. Ask the county how it takes proof."
const S16 =
  'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.'
/** The address of a link of a record, read from the register. Rule B38 of scripts/source-bans.ts bans an address written
 *  out under src/ outside the content package, so these rows cannot hold literals. The same addresses are written as
 *  literals in scripts/county-card-addresses.test.ts. */
function address(recordId: string, linkId: string): string {
  const found = register
    .flatMap((record) => ('links' in record && record.id === recordId ? record.links : []))
    .find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`no link ${linkId} in ${recordId}`)
  return found.url
}
const COUNTY_LIST = address('california', 'county-list')
const BENEFITSCAL = address('california', 'benefitscal')
const CF285 = address('california', 'cf285')
const FOOD_FINDER = address('california', 'food-banks')
const RIVERSIDE_OFFICES = address('ca-riverside', 'offices')

const entryOnlyFixture: CountyRecord = {
  ...caAlpine,
  id: 'ca-fixture-entry-only',
  tier: 'entryOnly',
  status: 'directoryEntry',
  page: null,
  phone: null,
  mail: null,
  fax: null,
  inPerson: null,
  proofReturn: null,
  readNote: null,
  applicability: { ...caAlpine.applicability, channels: [] },
  links: [
    {
      id: 'state-county-list',
      label: 'California Department of Social Services: contact your county',
      url: COUNTY_LIST,
    },
  ],
  primarySource: 'state-county-list',
}

function stateView(day: string = TODAY): RouteView {
  const result = route('california', day)
  if (result === null) throw new Error('no california view')
  return result
}
function sheetFor(id: string, day: string = TODAY): SheetModel {
  const county = countyView(id, day)
  if (county === null) throw new Error(`no county ${id}`)
  return countyCardSheet(county, stateView(day), { ...input, printDate: day })
}
function fixtureSheet(): SheetModel {
  const county = countyView('ca-fixture-entry-only', TODAY, [entryOnlyFixture])
  if (county === null) throw new Error('no fixture view')
  return countyCardSheet(county, stateView(), input)
}
/** The title, then the text of a copy whose sections are all copied by hand. */
function read(sheet: SheetModel): string {
  const copy = { ...sheet, sections: sheet.sections.map((section) => ({ ...section, copyByHand: true })) }
  return `${sheet.title}\n${toPlainText(copy)}`
}
const ids = (sheet: SheetModel) => sheet.sections.map((section) => section.id)
const section = (sheet: SheetModel, id: string) => {
  const found = sheet.sections.find((candidate) => candidate.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}
const textOf = (blocks: Block[]) => JSON.stringify(blocks)
const timesIn = (text: string, part: string) => text.split(part).length - 1

function expectInOrder(text: string, parts: string[]): void {
  let from = 0
  for (const part of parts) {
    const at = text.indexOf(part, from)
    expect(at, `"${part}" should follow the earlier parts`).toBeGreaterThanOrEqual(0)
    from = at + part.length
  }
}

describe('countyCardSheet', () => {
  test('SH1 the San Mateo card', () => {
    const sheet = sheetFor('ca-san-mateo')
    expect(sheet.kind).toBe('routeCard')
    expect(sheet.title).toBe('Food assistance route: San Mateo County, California · CalFresh')
    expect(ids(sheet)).toEqual(['status', 'ways', 'proof', 'foodNow', 'sources', 'notes'])
    expect(toPlainText(sheet)).toBe('')
    expect(sheet.fictional).toBe(false)
    expect(sheet.pages).toBeNull()
    for (const each of sheet.sections) expect([each.boxed, each.copyByHand]).toEqual([false, false])
    const text = read(sheet)
    expectInOrder(text, [
      'Food assistance route: San Mateo County, California · CalFresh',
      'Checked steps for applying',
      `Official sources checked ${longDate(checkedDate('ca-san-mateo'))}.`,
      'County of San Mateo Human Services Agency',
      'Ways to apply',
      'Online',
      S3,
      BENEFITSCAL,
      'Phone',
      '1-800-223-8383, to apply by phone or request a paper application; Monday - Friday 8:00 am - 5:00 pm',
      'Mail',
      'County of San Mateo Human Services Agency, PO BOX 25030, San Mateo, CA 94402',
      'Fax',
      '(650) 654-8885',
      'In person',
      'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
      'Paper form',
      S10,
      CF285,
      'California CalFresh line',
      S5,
      S6,
      "For other ways, check the county's CalFresh page:",
      'If the county asks for proof',
      'Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885',
      'Food needed before benefits arrive',
      S11,
      FOOD_FINDER,
      'Official sources',
      'My notes',
      'The way I chose:',
      'What I did, and when:',
      'This card is not an official form. Submitted does not mean accepted. The agency decides eligibility and timing.',
    ])
    expect(sheet.footer).toEqual({
      ...input,
      versions: [
        { id: 'ca-san-mateo', version: 1 },
        { id: 'california', version: 2 },
      ],
    })
  })

  test('SH2 the San Mateo card writes out its addresses and holds no ZIP, Second Harvest or shfb', () => {
    const text = read(sheetFor('ca-san-mateo'))
    for (const wanted of [
      address('ca-san-mateo', 'page'),
      address('ca-san-mateo', 'source-a'),
      address('ca-san-mateo', 'source-b'),
      address('ca-san-mateo', 'offices'),
      BENEFITSCAL,
      CF285,
      FOOD_FINDER,
    ]) {
      expect(text).toContain(wanted)
    }
    expect(text).not.toMatch(/\bZIP\b/i)
    expect(text).not.toContain('94401')
    expect(text).not.toContain('Second Harvest')
    expect(text).not.toContain('shfb')
  })

  test('SH3 the Sacramento fax row holds both numbers and the caution, in words', () => {
    const ways = textOf(section(sheetFor('ca-sacramento'), 'ways').blocks)
    expect(ways).toContain('(916) 854-9225')
    expect(ways).toContain('(916) 854-9307')
    expect(ways).toContain("The county's two pages list different fax numbers. (916) 854-9225 is on both.")
  })

  test('SH4 the entry-only fixture, and Riverside', () => {
    const fixture = fixtureSheet()
    const ways = textOf(section(fixture, 'ways').blocks)
    for (const label of ['Phone', 'Mail', 'Fax', 'In person']) expect(ways).not.toContain(`"heading":"${label}"`)
    expect(ways).toContain(S14)
    expect(ways).toContain(COUNTY_LIST)
    expect(textOf(section(fixture, 'proof').blocks)).toContain(S15)
    expect(timesIn(textOf(section(fixture, 'sources').blocks), COUNTY_LIST)).toBe(1)

    const riverside = sheetFor('ca-riverside')
    expect(riverside.title).toBe('Food assistance route: Riverside County, California · CalFresh')
    const rows = textOf(section(riverside, 'ways').blocks)
    for (const line of [
      '1-877-410-8827, to apply by phone',
      'Applications can be mailed to your DPSS office location (the page gives no single mailing address).',
      'Each DPSS office has its own fax number.',
      'DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.',
    ]) {
      expect(rows).toContain(line)
    }
    expect(timesIn(rows, RIVERSIDE_OFFICES)).toBe(1)
    expect(rows).not.toContain(S14)
    expect(textOf(section(riverside, 'status').blocks)).not.toContain(S16)
    expect(riverside.footer.versions).toEqual([
      { id: 'ca-riverside', version: 1 },
      { id: 'california', version: 2 },
    ])
  })

  test('SH5 no card carries the read note now that Lassen is withdrawn (the owner, 2026-12-09); Lassen carries the notice', () => {
    expect(textOf(section(sheetFor('ca-lassen'), 'status').blocks)).not.toContain(S16)
    expect(textOf(section(sheetFor('ca-lassen'), 'status').blocks)).toContain(withdrawnNotice)
    expect(textOf(section(sheetFor('ca-ventura'), 'status').blocks)).not.toContain(S16)
  })

  test('SH6 a stale county and a withdrawn county keep the status, the warning or notice, the sources and the notes', () => {
    const stale = sheetFor('ca-alameda', firstStaleDay('ca-alameda'))
    expect(ids(stale)).toEqual(['status', 'sources', 'notes'])
    const staleText = read(stale)
    expect(staleText).toContain(
      `The steps for this place were last checked on ${longDate(checkedDate('ca-alameda'))}. That is more than 30 days ago, so they are not shown here. Use the official sources below.`,
    )
    expect(staleText).toContain('Official sources')
    for (const absent of ['Ways to apply', 'If the county asks for proof', 'Phone', 'Fax']) {
      expect(staleText).not.toContain(absent)
    }

    const record = countyView('ca-alameda', TODAY)
    expect(record).not.toBeNull()
    const closed: CountyView = {
      view: 'withdrawn',
      head: record === null ? stateView().head : record.head,
      notice: 'This route is closed to new use on this site. The official sources are listed below.',
      sourceIndex: record === null ? [] : record.sourceIndex,
    }
    const withdrawn = countyCardSheet(closed, stateView(), input)
    expect(ids(withdrawn)).toEqual(['status', 'sources', 'notes'])
    expect(read(withdrawn)).toContain(
      'This route is closed to new use on this site. The official sources are listed below.',
    )
    expect(read(withdrawn)).not.toContain('Ways to apply')
  })

  test('a current county with a stale statewide record prints its own ways and the state warning, with no food section', () => {
    const county = countyView('ca-alameda', TODAY)
    const state = stateView(firstStaleDay('california'))
    if (county === null) throw new Error('no county')
    const sheet = countyCardSheet(county, state, input)
    expect(ids(sheet)).toEqual(['status', 'ways', 'proof', 'sources', 'notes'])
    const text = read(sheet)
    expect(text).toContain(`The steps for this place were last checked on ${longDate(checkedDate('california'))}.`)
    expect(text).not.toContain('Online')
    expect(text).not.toContain('Paper form')
    expect(text).not.toContain('California CalFresh line')
    expect(text).not.toContain('Food needed before benefits arrive')
  })

  test('SH9 no sheet of SH1 to SH7 holds a banned phrase', () => {
    const checklist = foodChecklistSheet(stateView(), input)
    if (checklist === null) throw new Error('expected the checklist')
    const sheets = [
      sheetFor('ca-san-mateo'),
      sheetFor('ca-sacramento'),
      sheetFor('ca-riverside'),
      sheetFor('ca-lassen'),
      sheetFor('ca-ventura'),
      sheetFor('ca-alameda', firstStaleDay('ca-alameda')),
      fixtureSheet(),
      checklist,
    ]
    for (const sheet of sheets) {
      expect(findBannedPhrases(JSON.stringify(sheet.sections)), sheet.title).toEqual([])
      expect(findBannedPhrases(sheet.title)).toEqual([])
    }
  })
})
