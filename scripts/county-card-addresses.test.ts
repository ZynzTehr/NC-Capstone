// scripts/county-card-addresses.test.ts
// Rows SH1, SH2, SH4 and SH7 of ticket 40, the addresses as literals. Rule B38 of scripts/source-bans.ts bans an address
// literal under src/ outside the content package, so src/packages/sheets/county-card.test.ts reads them from the register.
// This file is outside src/, so it holds the literals the ticket lists, and they are not read from the code under test.
import { describe, expect, test } from 'vite-plus/test'
import { countyView, route, type CountyRecord } from '../src/packages/content/index.ts'
import { caAlpine } from '../src/packages/content/records/counties/alpine.ts'
import { countyCardSheet, foodChecklistSheet, toPlainText, type SheetModel } from '../src/packages/sheets/index.ts'

const input = { siteUrl: 'site.invalid', printDate: '2026-12-03' }
const COUNTY_LIST = 'https://www.cdss.ca.gov/county-offices'
const FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

function read(sheet: SheetModel): string {
  const copy = { ...sheet, sections: sheet.sections.map((section) => ({ ...section, copyByHand: true })) }
  return `${sheet.title}\n${toPlainText(copy)}`
}
function sheetFor(id: string): SheetModel {
  const county = countyView(id, '2026-12-03')
  const state = route('california', '2026-12-03')
  if (county === null || state === null) throw new Error(`no view for ${id}`)
  return countyCardSheet(county, state, input)
}
const timesIn = (text: string, part: string) => text.split(part).length - 1

describe('the addresses on the sheets', () => {
  test('SH1 and SH2 the San Mateo card writes out its seven addresses and none of the removed ones', () => {
    const text = read(sheetFor('ca-san-mateo'))
    for (const address of [
      'https://www.smcgov.org/hsa/apply-calfresh',
      'https://www.smcgov.org/hsa/apply-mail-phone-or-fax',
      'https://www.smcgov.org/hsa/submit-verifications',
      'https://www.smcgov.org/hsa/office-locations',
      'https://benefitscal.com',
      'https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf',
      FOOD_FINDER,
    ]) {
      expect(text).toContain(address)
    }
    expect(text).not.toContain('shfb')
  })

  test('SH4 the state county list is written once in the sources of the entry-only fixture, and Riverside writes its office list', () => {
    const fixture: CountyRecord = {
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
    const county = countyView('ca-fixture-entry-only', '2026-12-03', [fixture])
    const state = route('california', '2026-12-03')
    if (county === null || state === null) throw new Error('no view')
    const sheet = countyCardSheet(county, state, input)
    const sources = sheet.sections.find((section) => section.id === 'sources')
    expect(timesIn(JSON.stringify(sources?.blocks), COUNTY_LIST)).toBe(1)
    expect(read(sheetFor('ca-riverside'))).toContain(
      'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
    )
  })

  test('SH7 the checklist for California holds the food finder address', () => {
    const state = route('california', '2026-12-03')
    if (state === null) throw new Error('no california view')
    const sheet = foodChecklistSheet(state, input)
    if (sheet === null) throw new Error('expected the checklist')
    expect(read(sheet)).toContain(FOOD_FINDER)
  })
})
