// src/packages/content/county-view.test.ts
// Unit suite county-view: rows CV1 to CV12 of ticket 39. Every expected value is a literal from the ticket or the research.
import { describe, expect, test } from 'vite-plus/test'
import { californiaRecords, checkContent, countyChoices, countyView, longDate } from './index.ts'
import type { CountyRecord, CountyView } from './index.ts'
import { caAlpine } from './records/counties/alpine.ts'
import { caAlameda } from './records/counties/alameda.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

const S12 = "For other ways, check the county's CalFresh page:"
const S13 = "For other ways, find your county's office on the state's county list:"
const S14 = "This county's own phone, mail, fax and office details are not in our checked list."
const S15 = "This county's page does not say how to send proof. Ask the county how it takes proof."
const S16 =
  'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.'
const staleSteps = (id: string) =>
  `The steps for this place were last checked on ${longDate(checkedDate(id))}. That is more than 30 days ago, so they are not shown here. Use the official sources below.`
const WITHDRAWN = 'This route is closed to new use on this site. The official sources are listed below.'
const TODAY = '2026-12-03'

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
      url: 'https://www.cdss.ca.gov/county-offices',
    },
  ],
  primarySource: 'state-county-list',
}

type CountyShown = Extract<CountyView, { rows: unknown }>
function shown(id: string, today: string = TODAY): CountyShown {
  const result = countyView(id, today)
  if (result === null || !('rows' in result)) throw new Error(`expected the county view of ${id}`)
  return result
}
const rowOf = (view: CountyShown, id: string) => {
  const found = view.rows.find((row) => row.id === id)
  if (found === undefined) throw new Error(`no ${id} row`)
  return found
}

describe('countyView', () => {
  test('CV1 Alameda', () => {
    const result = shown('ca-alameda')
    expect(result).toMatchObject({
      view: 'county',
      agency: 'Alameda County Social Services Agency',
      readNote: null,
      warning: null,
      noDetailsLine: null,
    })
    expect(result.head).toMatchObject({
      place: 'Alameda County, California',
      program: 'CalFresh',
      tier: 'maintainedGuide',
      checkedLine: `Official sources checked ${longDate(checkedDate('ca-alameda'))}.`,
    })
    expect(result.rows.map((row) => row.id)).toEqual(['phone', 'mail', 'fax', 'in-person'])
    expect(result.rows.map((row) => row.label)).toEqual(['Phone', 'Mail', 'Fax', 'In person'])
    expect(result.more).toEqual({
      text: S12,
      link: {
        id: 'page',
        label: 'Alameda County: CalFresh page',
        url: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index',
      },
    })
  })

  test('CV2 Alpine has no mail row and no proof', () => {
    const result = shown('ca-alpine')
    expect(result.rows.map((row) => row.id)).toEqual(['phone', 'fax', 'in-person'])
    expect(result.proof).toEqual({ kind: 'none', line: S15 })
  })

  test('CV3 San Mateo, Alameda and Napa', () => {
    const sanMateoView = shown('ca-san-mateo')
    expect(sanMateoView.rows[3]?.links.map((link) => link.label)).toEqual(['San Mateo County: office list'])
    expect(sanMateoView.rows[3]?.lines).toEqual([
      'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
    ])
    expect(sanMateoView.proof).toEqual({
      kind: 'options',
      lines: [
        'Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885',
      ],
      links: [],
      caution: null,
    })
    expect(shown('ca-alameda').proof).toMatchObject({
      kind: 'options',
      lines: ['Submit verifications through a BenefitsCal.com account'],
    })
    const napa = shown('ca-napa').proof
    if (napa.kind !== 'options') throw new Error('expected options')
    expect(napa.lines).toEqual([
      'Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online',
    ])
    expect(napa.links).toEqual([
      {
        id: 'upload',
        label: 'Napa County: upload documents on BenefitsCal',
        url: 'https://benefitscal.com/ApplyForBenefits/ABADU',
      },
    ])
  })

  test('CV4 Sacramento fax holds both numbers and the caution', () => {
    const fax = rowOf(shown('ca-sacramento'), 'fax')
    expect(fax.lines).toEqual([
      '(916) 876-8454 or e-fax (916) 854-9225 (CalFresh page). The Application Center page instead lists (916) 854-9225 or (916) 854-9307',
    ])
    expect(fax.caution).toBe("The county's two pages list different fax numbers. (916) 854-9225 is on both.")
  })

  test('CV5 Riverside', () => {
    const result = shown('ca-riverside')
    expect(result).toMatchObject({
      agency: 'Department of Public Social Services',
      noDetailsLine: null,
      proof: { kind: 'none', line: S15 },
      readNote: null,
      warning: null,
    })
    expect(result.head).toMatchObject({ place: 'Riverside County, California', tier: 'maintainedGuide' })
    expect(result.rows.map((row) => row.id)).toEqual(['phone', 'mail', 'fax', 'in-person'])
    expect(rowOf(result, 'phone').lines).toEqual(['1-877-410-8827, to apply by phone'])
    expect(rowOf(result, 'mail').lines).toEqual([
      'Applications can be mailed to your DPSS office location (the page gives no single mailing address).',
    ])
    expect(rowOf(result, 'fax').lines).toEqual(['Each DPSS office has its own fax number.'])
    expect(rowOf(result, 'in-person').lines).toEqual([
      'DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.',
    ])
    for (const id of ['mail', 'fax', 'in-person']) {
      expect(rowOf(result, id).links.map((link) => link.label)).toEqual(['Riverside County: office list'])
    }
    expect(result.more).toEqual({
      text: S12,
      link: {
        id: 'page',
        label: 'Riverside County: CalFresh page',
        url: 'https://rivcodpss.org/calfresh-food-assistance',
      },
    })
  })

  test('CV6 the read note shows on no county view now that Lassen is withdrawn, and two cautions show on their rows', () => {
    // Lassen is withdrawn (the owner, 2026-12-09): it has no county view of rows, so its read note is not shown anywhere.
    expect(countyView('ca-lassen', TODAY)).not.toHaveProperty('rows')
    for (const id of ['ca-ventura', 'ca-madera', 'ca-riverside', 'ca-alameda'])
      expect(shown(id).readNote, id).toBeNull()
    expect(rowOf(shown('ca-ventura'), 'mail').caution).toBe('Confirm the full address with the county.')
    expect(rowOf(shown('ca-amador'), 'mail').caution).toBe(
      'The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.',
    )
  })

  test('CV7 current on day 30 and a fallback on day 31', () => {
    expect(countyView('ca-alameda', lastCurrentDay('ca-alameda'))).toMatchObject({ view: 'county' })
    const stale = countyView('ca-alameda', firstStaleDay('ca-alameda'))
    expect(stale).toMatchObject({ view: 'staleFallback', warning: staleSteps('ca-alameda') })
    if (stale === null || !('sourceIndex' in stale)) throw new Error('expected a source index')
    expect(stale.sourceIndex.map((link) => link.id)).toEqual(['page', 'source-a', 'source-b', 'offices'])
    expect(stale.sourceIndex[0]?.url).toBe(
      'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index',
    )
    for (const key of ['rows', 'proof', 'more', 'agency', 'readNote']) expect(stale).not.toHaveProperty(key)
  })

  test('CV8 an entry-only county keeps its text and adds the warning when stale', () => {
    const fixture = [entryOnlyFixture]
    const fresh = countyView('ca-fixture-entry-only', TODAY, fixture)
    expect(fresh).toMatchObject({
      view: 'county',
      rows: [],
      noDetailsLine: S14,
      warning: null,
      proof: { kind: 'none', line: S15 },
    })
    expect(fresh).toMatchObject({ head: { tier: 'entryOnly' } })
    expect(fresh).toMatchObject({
      more: {
        text: S13,
        link: {
          id: 'state-county-list',
          label: 'California Department of Social Services: contact your county',
          url: 'https://www.cdss.ca.gov/county-offices',
        },
      },
    })
    expect(countyView('ca-fixture-entry-only', firstStaleDay('ca-fixture-entry-only', fixture), fixture)).toMatchObject(
      {
        view: 'county',
        rows: [],
        noDetailsLine: S14,
        warning: `These links were last checked on ${longDate(checkedDate('ca-fixture-entry-only', fixture))}. That is more than 30 days ago. The official pages may have changed.`,
      },
    )
  })

  test('CV9 a withdrawn county shows its notice on every day', () => {
    const withdrawn = [{ ...caAlameda, withdrawn: true }]
    for (const today of [TODAY, lastCurrentDay('ca-alameda'), firstStaleDay('ca-alameda')]) {
      const result = countyView('ca-alameda', today, withdrawn)
      expect(result).toMatchObject({ view: 'withdrawn', notice: WITHDRAWN })
      expect(result).toHaveProperty('sourceIndex')
      expect(result).not.toHaveProperty('warning')
    }
  })

  test('CV10 an id that is not a county record gives null', () => {
    expect(countyView('somewhere-else', TODAY)).toBeNull()
    expect(countyView('nope', TODAY)).toBeNull()
    expect(countyView('california', TODAY)).toBeNull()
  })
})

describe('checkContent', () => {
  test('CV11 current on day 0 and day 30, 59 stale on day 31, none when withdrawn, 59 dated ahead', () => {
    expect(californiaRecords).toHaveLength(59)
    const withdrawn = californiaRecords.map((record) => ({ ...record, withdrawn: true }))
    for (const { id } of californiaRecords) {
      const problemsOf = (today: string, from = californiaRecords) =>
        checkContent(today, from).filter((p) => p.id === id)
      expect(problemsOf(checkedDate(id)), id).toEqual([])
      expect(problemsOf(lastCurrentDay(id)), id).toEqual([])
      // A withdrawn record (Siskiyou and Yuba since 2026-12-09) is never reported stale.
      const stale =
        californiaRecords.find((record) => record.id === id)?.withdrawn === true
          ? []
          : [{ kind: 'stale', id, checked: checkedDate(id), daysOld: 31 }]
      expect(problemsOf(firstStaleDay(id)), id).toEqual(stale)
      expect(problemsOf(firstStaleDay(id), withdrawn), id).toEqual([])
    }
    const early = checkContent('2026-12-02', californiaRecords)
    expect(early).toHaveLength(59)
    for (const problem of early) expect(problem.kind).toBe('checkedAfterToday')
  })
})

describe('countyChoices', () => {
  test('CV12 58 counties in name order, and a withdrawn county stays', () => {
    const choices = countyChoices()
    expect(choices).toHaveLength(58)
    expect(choices[0]).toEqual({ id: 'ca-alameda', name: 'Alameda County' })
    expect(choices.at(-1)).toEqual({ id: 'ca-yuba', name: 'Yuba County' })
    const ids = choices.map((choice) => choice.id)
    expect(ids.indexOf('ca-san-diego')).toBeLessThan(ids.indexOf('ca-san-francisco'))
    expect(ids.indexOf('ca-san-benito')).toBeLessThan(ids.indexOf('ca-san-bernardino'))
    const some = californiaRecords.map((record) =>
      record.id === 'ca-alpine' ? { ...record, withdrawn: true } : record,
    )
    expect(countyChoices(some)).toHaveLength(58)
    expect(countyChoices(some).map((choice) => choice.id)).toContain('ca-alpine')
  })
})
