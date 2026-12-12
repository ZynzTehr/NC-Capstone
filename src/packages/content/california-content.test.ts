// src/packages/content/california-content.test.ts
// Unit suite california-content: rows CA1 to CA19 of ticket 39. Every expected value is a literal from the research or the ticket.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import { californiaIds, californiaRecords, validateRegister } from './index.ts'
import type { CountyRecord, CountyWay, Problem } from './index.ts'
import { californiaRecord } from './records/california.ts'
import { caAlpine } from './records/counties/alpine.ts'
import { caAlameda } from './records/counties/alameda.ts'
import { californiaCounties } from './records/counties/index.ts'
import { checkedDate } from './register-dates.ts'

const GETCALFRESH_ADDRESS = 'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition'
const S16 =
  'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.'

/** The records changed by ticket 32 reads (2026-12-09 and 2026-12-11): each one's version is 2, and the two whose addresses were all 404 are withdrawn. */
const RAISED_ON_1209 = ['ca-placer', 'ca-siskiyou', 'ca-solano', 'ca-ventura', 'ca-yuba', 'ca-lassen', 'ca-monterey']
/** Siskiyou and Yuba: every address a 404 on 2026-12-09. Lassen: never reached on 2026-12-09, withdrawn on the owner's word. */
const WITHDRAWN_ON_1209 = ['ca-siskiyou', 'ca-yuba', 'ca-lassen']

const county = (id: string): CountyRecord => {
  const found = californiaCounties.find((record) => record.id === id)
  if (found === undefined) throw new Error(`no county ${id}`)
  return found
}
type Field = 'phone' | 'mail' | 'fax' | 'inPerson' | 'proofReturn'
const FIELDS: Field[] = ['phone', 'mail', 'fax', 'inPerson', 'proofReturn']
const wayOf = (record: CountyRecord, field: Field): CountyWay => {
  const way = record[field]
  if (way === null) throw new Error(`${record.id} has no ${field}`)
  return way
}
const urlOf = (record: CountyRecord, linkId: string): string => {
  const found = record.links.find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`${record.id} has no link ${linkId}`)
  return found.url
}
const kinds = (list: CountyRecord[]) => validateRegister(list).map((problem) => problem.kind)

/** Every string of a record that a person reads or that labels a link. Skips addresses and ids. */
function texts(value: unknown, key = ''): string[] {
  const skip = ['id', 'url', 'kind', 'primarySource', 'status', 'tier', 'checked', 'owner', 'parent', 'fips', 'page']
  if (skip.includes(key)) return []
  if (typeof value === 'string') return key === 'source' ? [] : [value]
  if (Array.isArray(value)) {
    if ((key === 'link' || key === 'links') && value.every((item) => typeof item === 'string')) return []
    return value.flatMap((item) => texts(item, key))
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([childKey, child]) => texts(child, childKey))
  }
  return []
}
const addressesOf = (record: { links: { url: string }[] }): string[] => record.links.map((link) => link.url)

/** A copy of Alpine with the fields of an entry-only county, as the ticket describes. */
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

const COUNTY_NAMES = [
  'Alameda',
  'Alpine',
  'Amador',
  'Butte',
  'Calaveras',
  'Colusa',
  'Contra Costa',
  'Del Norte',
  'El Dorado',
  'Fresno',
  'Glenn',
  'Humboldt',
  'Imperial',
  'Inyo',
  'Kern',
  'Kings',
  'Lake',
  'Lassen',
  'Los Angeles',
  'Madera',
  'Marin',
  'Mariposa',
  'Mendocino',
  'Merced',
  'Modoc',
  'Mono',
  'Monterey',
  'Napa',
  'Nevada',
  'Orange',
  'Placer',
  'Plumas',
  'Riverside',
  'Sacramento',
  'San Benito',
  'San Bernardino',
  'San Diego',
  'San Francisco',
  'San Joaquin',
  'San Luis Obispo',
  'San Mateo',
  'Santa Barbara',
  'Santa Clara',
  'Santa Cruz',
  'Shasta',
  'Sierra',
  'Siskiyou',
  'Solano',
  'Sonoma',
  'Stanislaus',
  'Sutter',
  'Tehama',
  'Trinity',
  'Tulare',
  'Tuolumne',
  'Ventura',
  'Yolo',
  'Yuba',
]

describe('CA1 the 59 records', () => {
  test('validateRegister finds nothing, and the ids are the 59 in order', () => {
    expect(validateRegister(californiaRecords)).toEqual([])
    expect(californiaRecords).toHaveLength(59)
    expect(new Set(californiaIds).size).toBe(59)
    for (const id of californiaIds) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(californiaIds).toHaveLength(59)
    expect(californiaIds).toEqual(californiaRecords.map((record) => record.id))
    expect(californiaIds[0]).toBe('california')
    expect(californiaIds.at(-1)).toBe('ca-yuba')
    expect(californiaRecord).toBe(californiaRecords[0])
  })
})

const alamedaWay = (field: Field) => wayOf(caAlameda, field)

describe('CA2 one fault planted at a time', () => {
  test('a source, a way link, a page and a primary source that name no link', () => {
    expect(kinds([{ ...caAlameda, phone: { ...alamedaWay('phone'), source: 'nope' } }])).toEqual(['linkMissing'])
    expect(kinds([{ ...caAlameda, inPerson: { ...alamedaWay('inPerson'), links: ['nope'] } }])).toEqual(['linkMissing'])
    expect(kinds([{ ...caAlameda, page: 'nope' }])).toEqual(['linkMissing'])
    expect(kinds([{ ...caAlameda, primarySource: 'nope' }])).toEqual(['primarySourceMissing'])
  })
  test('an http address, an empty agency, a wrong status and an empty read note', () => {
    const first = caAlameda.links[0]
    if (first === undefined) throw new Error('no link')
    const http = { ...first, url: 'http://socialservices.alamedacountyca.gov/' }
    expect(kinds([{ ...caAlameda, links: [http, ...caAlameda.links.slice(1)] }])).toEqual(['badUrl'])
    expect(kinds([{ ...caAlameda, agency: '' }])).toEqual(['emptyText'])
    expect(kinds([{ ...entryOnlyFixture, status: 'currentGuidance' }])).toEqual(['tierStatusMismatch'])
    expect(kinds([{ ...caAlameda, readNote: '' }])).toEqual(['emptyText'])
  })
  test('a maintained county with no page, an entry-only county with no state list, and a way with nothing in it', () => {
    expect(validateRegister([{ ...caAlameda, page: null }])).toEqual([
      { kind: 'linkMissing', id: 'ca-alameda', linkId: 'page' },
    ])
    expect(validateRegister([{ ...caAlpine, tier: 'entryOnly', status: 'directoryEntry', page: null }])).toEqual([
      { kind: 'linkMissing', id: 'ca-alpine', linkId: 'state-county-list' },
    ])
    expect(
      validateRegister([{ ...caAlameda, phone: { lines: [], links: [], source: 'page', caution: null } }]),
    ).toEqual([{ kind: 'emptyText', id: 'ca-alameda' }])
  })
  test('the problems carry the kinds the ticket gives, and a null page is no fault for an entry-only county', () => {
    const problem: Problem[] = validateRegister([{ ...caAlameda, phone: { ...alamedaWay('phone'), source: 'nope' } }])
    expect(problem).toEqual([{ kind: 'linkMissing', id: 'ca-alameda', linkId: 'nope' }])
    expect(validateRegister([entryOnlyFixture])).toEqual([])
  })
})

describe('CA3 to CA6 the statewide record', () => {
  test('CA3 equals the table, with the strings S1 to S11', () => {
    expect(californiaRecord).toEqual({
      kind: 'route',
      id: 'california',
      version: 2,
      owner: 'project owner',
      primarySource: 'state-calfresh',
      links: [
        {
          id: 'state-calfresh',
          label: 'California CalFresh: how to apply',
          url: 'https://calfresh.dss.ca.gov/food/index.html',
        },
        { id: 'benefitscal', label: 'BenefitsCal', url: 'https://benefitscal.com' },
        {
          id: 'cdss-letter',
          label: 'California Department of Social Services: BenefitsCal in all 58 counties, letter of May 14 2024',
          url: 'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
        },
        {
          id: 'cf285',
          label: 'CF 285, Application for CalFresh Benefits',
          url: 'https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf',
        },
        {
          id: 'county-list',
          label: 'California Department of Social Services: contact your county',
          url: 'https://www.cdss.ca.gov/county-offices',
        },
        {
          id: 'office-finder',
          label: 'California CalFresh: office finder',
          url: 'https://calfresh.dss.ca.gov/food/officelocator/',
        },
        {
          id: 'food-banks',
          label: 'California Association of Food Banks: find food',
          url: 'https://www.cafoodbanks.org/find-food/',
        },
        {
          id: 'food-source',
          label: 'California Department of Social Services: CalFresh outreach page',
          url: GETCALFRESH_ADDRESS,
        },
      ],
      checked: checkedDate('california'),
      status: 'currentGuidance',
      applicability: {
        state: 'California',
        county: null,
        facility: null,
        program: 'CalFresh',
        channels: ['online', 'phone', 'mail', 'fax', 'in-person', 'paper-form'],
      },
      tier: 'maintainedGuide',
      withdrawn: false,
      place: 'California',
      program: 'CalFresh',
      chooserLines: [
        "Enter your ZIP code or choose your county. You see the ways to apply that the county's own page states.",
      ],
      intro: ['Enter your ZIP code to see the official ways to apply.'],
      channels: [
        {
          id: 'online',
          kind: 'online',
          label: 'Online',
          lines: ['The state says BenefitsCal is available in all 58 California counties.'],
          action: 'Open BenefitsCal',
          link: 'benefitscal',
        },
        {
          id: 'phone',
          kind: 'phone',
          label: 'By phone',
          lines: ['1-877-847-3663', 'The state lists this line under How to Apply, By Phone.'],
          action: 'Open the state CalFresh page',
          link: 'state-calfresh',
        },
        {
          id: 'mail',
          kind: 'mail',
          label: 'By mail',
          lines: ["Your county's page gives the mailing address. The state gives none that covers every county."],
          action: 'Open the state county list',
          link: 'county-list',
        },
        {
          id: 'fax',
          kind: 'fax',
          label: 'By fax',
          lines: ["Your county's page gives the fax number. The state gives none that covers every county."],
          action: 'Open the state county list',
          link: 'county-list',
        },
        {
          id: 'in-person',
          kind: 'inPerson',
          label: 'In person',
          lines: ["Your county's page says where to go."],
          action: 'Open the state county list',
          link: 'county-list',
        },
        {
          id: 'paper-form',
          kind: 'paperForm',
          label: 'Paper form',
          lines: ['CF 285, Application for CalFresh Benefits, from the state:'],
          action: 'Open form CF 285',
          link: 'cf285',
        },
      ],
      proofReturn: null,
      beforeTrip: [],
      foodNow: {
        heading: 'Food needed before benefits arrive',
        lines: [
          'The California Association of Food Banks lists food banks to reach out to. It is a nonprofit, not a state agency. Food, a visit or acceptance is not promised.',
        ],
        action: 'Open the food bank finder',
        link: 'food-banks',
      },
    })
  })

  test('CA4 the first channel is online and the ids are in order', () => {
    expect(californiaRecord.channels[0]?.id).toBe('online')
    expect(californiaRecord.channels.map((channel) => channel.id)).toEqual([
      'online',
      'phone',
      'mail',
      'fax',
      'in-person',
      'paper-form',
    ])
    expect(validateRegister([californiaRecord]).map((problem) => problem.kind)).not.toContain('firstChannelNotOnline')
  })

  test('CA5 eight addresses, each https with no query and no fragment', () => {
    const wanted: [string, string][] = [
      ['state-calfresh', 'https://calfresh.dss.ca.gov/food/index.html'],
      ['benefitscal', 'https://benefitscal.com'],
      [
        'cdss-letter',
        'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
      ],
      ['cf285', 'https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf'],
      ['county-list', 'https://www.cdss.ca.gov/county-offices'],
      ['office-finder', 'https://calfresh.dss.ca.gov/food/officelocator/'],
      ['food-banks', 'https://www.cafoodbanks.org/find-food/'],
      ['food-source', GETCALFRESH_ADDRESS],
    ]
    expect(californiaRecord.links.map((link) => [link.id, link.url])).toEqual(wanted)
    for (const link of californiaRecord.links) {
      expect(link.url.startsWith('https://')).toBe(true)
      expect(link.url).not.toContain('?')
      expect(link.url).not.toContain('#')
    }
  })

  test('CA6 no record names GetCalFresh, Indiana, Second Harvest or the old San Mateo pages outside San Mateo', () => {
    for (const record of californiaRecords) {
      const text = texts(record).join('\n').toLowerCase()
      for (const word of ['getcalfresh', 'mybenefitscalwin', 'second harvest', 'shfb', 'indiana']) {
        expect(text, `${record.id} ${word}`).not.toContain(word)
      }
      if (record.id !== 'ca-san-mateo') {
        expect(text).not.toContain('smcgov')
        for (const address of addressesOf(record)) expect(address).not.toContain('smcgov')
      }
    }
    const holders = californiaRecords.filter((record) =>
      addressesOf(record).some((address) => address.toLowerCase().includes('getcalfresh')),
    )
    expect(holders.map((record) => record.id)).toEqual(['california'])
    expect(addressesOf(californiaRecord).filter((address) => address.toLowerCase().includes('getcalfresh'))).toEqual([
      GETCALFRESH_ADDRESS,
    ])
    const source = californiaRecord.links.find((link) => link.id === 'food-source')
    expect(source?.label).toBe('California Department of Social Services: CalFresh outreach page')
    expect(source?.url).toBe(GETCALFRESH_ADDRESS)
    const count = californiaRecords.flatMap(addressesOf).filter((address) => address === GETCALFRESH_ADDRESS).length
    expect(count).toBe(1)
  })
})

describe('CA7 to CA10 the 58 county records', () => {
  test('CA7 58 records in name order with the Census codes', () => {
    expect(californiaCounties).toHaveLength(58)
    expect(californiaCounties.map((record) => record.name)).toEqual(COUNTY_NAMES.map((name) => `${name} County`))
    expect(californiaCounties.map((record) => record.fips)).toEqual(
      Array.from({ length: 58 }, (_, index) => `06${String(index * 2 + 1).padStart(3, '0')}`),
    )
    for (const record of californiaCounties) {
      expect(record).toMatchObject({
        kind: 'county',
        parent: 'california',
        program: 'CalFresh',
        owner: 'project owner',
        version: RAISED_ON_1209.includes(record.id) ? 2 : 1,
        withdrawn: WITHDRAWN_ON_1209.includes(record.id),
      })
      expect(record.place).toBe(`${record.name}, California`)
      expect(record.id).toBe(
        `ca-${record.name
          .replace(/ County$/, '')
          .toLowerCase()
          .replaceAll(' ', '-')}`,
      )
      expect(record.applicability).toMatchObject({
        state: 'California',
        county: record.name,
        facility: null,
        program: 'CalFresh',
      })
    }
  })

  test('CA8 Riverside', () => {
    const record = county('ca-riverside')
    expect(record).toMatchObject({
      tier: 'maintainedGuide',
      status: 'currentGuidance',
      page: 'page',
      primarySource: 'page',
      proofReturn: null,
      readNote: null,
      agency: 'Department of Public Social Services',
    })
    expect(urlOf(record, 'page')).toBe('https://rivcodpss.org/calfresh-food-assistance')
    expect(record.links).toHaveLength(2)
    expect(record.phone).toEqual({
      lines: ['1-877-410-8827, to apply by phone'],
      links: [],
      source: 'page',
      caution: null,
    })
    expect(record.mail).toEqual({
      lines: ['Applications can be mailed to your DPSS office location (the page gives no single mailing address).'],
      links: ['offices'],
      source: 'page',
      caution: null,
    })
    expect(record.fax).toEqual({
      lines: ['Each DPSS office has its own fax number.'],
      links: ['offices'],
      source: 'page',
      caution: null,
    })
    expect(record.inPerson).toEqual({
      lines: ['DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.'],
      links: ['offices'],
      source: 'offices',
      caution: null,
    })
    expect(record.applicability.channels).toEqual(['phone', 'mail', 'fax', 'in-person'])
  })

  test('CA9 the other 57 are maintained, with a page that names a link and the page as primary source', () => {
    const others = californiaCounties.filter((record) => record.id !== 'ca-riverside')
    expect(others).toHaveLength(57)
    for (const record of others) {
      expect(record.tier).toBe('maintainedGuide')
      expect(record.status).toBe('currentGuidance')
      expect(record.page).not.toBeNull()
      expect(record.links.map((link) => link.id)).toContain(record.page)
      expect(record.primarySource).toBe(record.page)
    }
  })

  test('CA10 only Lassen carries the read note', () => {
    const noted = californiaCounties.filter((record) => record.readNote !== null)
    expect(noted.map((record) => record.id)).toEqual(['ca-lassen'])
    expect(county('ca-lassen').readNote).toBe(S16)
    for (const id of [
      'ca-amador',
      'ca-butte',
      'ca-fresno',
      'ca-humboldt',
      'ca-madera',
      'ca-marin',
      'ca-mendocino',
      'ca-merced',
      'ca-santa-barbara',
      'ca-santa-clara',
      'ca-shasta',
      'ca-tuolumne',
      'ca-ventura',
      'ca-riverside',
      'ca-el-dorado',
      'ca-glenn',
      'ca-kern',
      'ca-kings',
      'ca-sutter',
      'ca-tehama',
      'ca-tulare',
      'ca-imperial',
    ]) {
      expect(county(id).readNote, id).toBeNull()
      expect(county(id).version, id).toBe(RAISED_ON_1209.includes(id) ? 2 : 1)
    }
  })
})

describe('CA11 every way is tied to its own record', () => {
  test('sources and links name the record, no line holds an address, and every address is held once and used', () => {
    for (const record of californiaCounties) {
      const ids = record.links.map((link) => link.id)
      const urls = record.links.map((link) => link.url)
      expect(new Set(ids).size, record.id).toBe(ids.length)
      expect(new Set(urls).size, record.id).toBe(urls.length)
      const used = new Set<string>(record.page === null ? [] : [record.page])
      for (const field of FIELDS) {
        const way = record[field]
        if (way === null) continue
        expect(ids, `${record.id} ${field} source`).toContain(way.source)
        used.add(way.source)
        for (const linkId of way.links) {
          expect(ids, `${record.id} ${field} link`).toContain(linkId)
          used.add(linkId)
        }
        for (const line of way.lines) expect(line).not.toContain('://')
        if (way.lines.length === 0) expect(way.links.length).toBeGreaterThan(0)
      }
      expect(ids.toSorted(), `${record.id} unused link`).toEqual([...used].toSorted())
    }
  })
})

type Pinned = {
  id: string
  field: Field
  lines: string[]
  links: { id: string; label: string; url: string }[]
  source: string
  caution: string | null
}
const TUOLUMNE = "The county's pages list more than one number. Confirm before you call."
const PINNED: Pinned[] = [
  {
    id: 'ca-san-mateo',
    field: 'phone',
    lines: ['1-800-223-8383, to apply by phone or request a paper application; Monday - Friday 8:00 am - 5:00 pm'],
    links: [],
    source: 'https://www.smcgov.org/hsa/apply-mail-phone-or-fax',
    caution: null,
  },
  {
    id: 'ca-san-mateo',
    field: 'mail',
    lines: ['County of San Mateo Human Services Agency, PO BOX 25030, San Mateo, CA 94402'],
    links: [],
    source: 'https://www.smcgov.org/hsa/apply-mail-phone-or-fax',
    caution: null,
  },
  {
    id: 'ca-san-mateo',
    field: 'fax',
    lines: ['(650) 654-8885'],
    links: [],
    source: 'https://www.smcgov.org/hsa/apply-mail-phone-or-fax',
    caution: null,
  },
  {
    id: 'ca-san-mateo',
    field: 'inPerson',
    lines: [
      'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
    ],
    links: [
      { id: 'offices', label: 'San Mateo County: office list', url: 'https://www.smcgov.org/hsa/office-locations' },
    ],
    source: 'https://www.smcgov.org/hsa/office-locations',
    caution: null,
  },
  {
    id: 'ca-alameda',
    field: 'phone',
    lines: ['(510) 272-3663, to apply by phone or request a mail-in application'],
    links: [],
    source: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
    caution: null,
  },
  {
    id: 'ca-alameda',
    field: 'mail',
    lines: ['P.O. Box 12941, Oakland, CA 94604'],
    links: [],
    source: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
    caution: null,
  },
  {
    id: 'ca-alameda',
    field: 'fax',
    lines: ['(510) 670-5095'],
    links: [],
    source: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
    caution: null,
  },
  {
    id: 'ca-sacramento',
    field: 'fax',
    lines: [
      '(916) 876-8454 or e-fax (916) 854-9225 (CalFresh page). The Application Center page instead lists (916) 854-9225 or (916) 854-9307',
    ],
    links: [],
    source: 'https://ha.saccounty.gov/us/en/benefits/CalFresh.html',
    caution: "The county's two pages list different fax numbers. (916) 854-9225 is on both.",
  },
  {
    id: 'ca-san-benito',
    field: 'fax',
    lines: ['831-636-9754 (CalFresh page). The hours-locations page lists the Public Assistance fax as (831) 637-9754'],
    links: [],
    source: 'https://hhsa.sanbenitocountyca.gov/public-assistance-2/calfresh-2/',
    caution: "The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax.",
  },
  {
    id: 'ca-napa',
    field: 'phone',
    lines: ['707-253-4511, to ask for an application by mail or to apply over the phone'],
    links: [],
    source: 'https://www.napacounty.gov/382/Food-Assistance',
    caution: null,
  },
  {
    id: 'ca-tuolumne',
    field: 'phone',
    lines: ['209-533-5711, to request an application packet by mail (county office phone)'],
    links: [],
    source: 'https://www.tuolumnecounty.ca.gov/608/How-to-Apply-for-Public-Assistance',
    caution: TUOLUMNE,
  },
  {
    id: 'ca-ventura',
    field: 'mail',
    lines: ['County of Ventura Human Services Agency L#5290, 855 Partridge Dr., Ventura, CA 93003-9565'],
    links: [],
    source: 'https://venturacounty.gov/human-services-agency/main-homepage/how-to-apply-for-calfresh/',
    caution: 'Confirm the full address with the county.',
  },
  {
    id: 'ca-san-mateo',
    field: 'proofReturn',
    lines: [
      'Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885',
    ],
    links: [],
    source: 'https://www.smcgov.org/hsa/submit-verifications',
    caution: null,
  },
  {
    id: 'ca-alameda',
    field: 'proofReturn',
    lines: ['Submit verifications through a BenefitsCal.com account'],
    links: [],
    source: 'https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk',
    caution: null,
  },
  {
    id: 'ca-napa',
    field: 'proofReturn',
    lines: [
      'Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online',
    ],
    links: [
      {
        id: 'upload',
        label: 'Napa County: upload documents on BenefitsCal',
        url: 'https://benefitscal.com/ApplyForBenefits/ABADU',
      },
    ],
    source: 'https://www.napacounty.gov/428/Self-Sufficiency-Forms-and-Publications',
    caution: null,
  },
  {
    id: 'ca-butte',
    field: 'fax',
    lines: ['Chico office 530-879-3483; Oroville office 530-538-6918'],
    links: [],
    source: 'https://www.buttecounty.net/396/CalFresh-Food-Stamps',
    caution: 'Other county pages list different fax numbers. Call the county before you fax.',
  },
  {
    id: 'ca-santa-barbara',
    field: 'phone',
    lines: [
      '1 (844) 289-4682, the Benefit Service Center (call center), for ongoing CalFresh and Medi-Cal cases; the county lists it "By telephone only. No applications; ongoing CalFresh & Medi-Cal cases only."',
    ],
    links: [],
    source: 'https://www.countyofsb.org/dss-directory-social-services',
    caution: null,
  },
  {
    id: 'ca-santa-barbara',
    field: 'fax',
    lines: ['(805) 287-3892'],
    links: [],
    source: 'https://www.countyofsb.org/dss-directory-social-services',
    caution: null,
  },
  {
    id: 'ca-riverside',
    field: 'phone',
    lines: ['1-877-410-8827, to apply by phone'],
    links: [],
    source: 'https://rivcodpss.org/calfresh-food-assistance',
    caution: null,
  },
  {
    id: 'ca-riverside',
    field: 'mail',
    lines: ['Applications can be mailed to your DPSS office location (the page gives no single mailing address).'],
    links: [
      {
        id: 'offices',
        label: 'Riverside County: office list',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ],
    source: 'https://rivcodpss.org/calfresh-food-assistance',
    caution: null,
  },
  {
    id: 'ca-riverside',
    field: 'fax',
    lines: ['Each DPSS office has its own fax number.'],
    links: [
      {
        id: 'offices',
        label: 'Riverside County: office list',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ],
    source: 'https://rivcodpss.org/calfresh-food-assistance',
    caution: null,
  },
  {
    id: 'ca-riverside',
    field: 'inPerson',
    lines: ['DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.'],
    links: [
      {
        id: 'offices',
        label: 'Riverside County: office list',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ],
    source:
      'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
    caution: null,
  },
  {
    id: 'ca-amador',
    field: 'mail',
    lines: ['Department of Social Services, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA 95685'],
    links: [],
    source: 'https://www.amadorcounty.gov/services/social-services/',
    caution: 'The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.',
  },
  {
    id: 'ca-amador',
    field: 'inPerson',
    lines: [
      'Social Services office, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA (Monday-Friday 8 a.m.-5 p.m.); drop box outside the Social Services main doors',
    ],
    links: [],
    source: 'https://www.amadorcounty.gov/services/social-services/',
    caution: null,
  },
  {
    id: 'ca-shasta',
    field: 'inPerson',
    lines: [
      'Regional offices (Anderson, Burney, Enterprise (Churn Creek), South Redding (Breslauer Way), Redding (Park Marina Drive)); open 8 a.m. to 4:30 p.m.',
    ],
    links: [
      {
        id: 'offices',
        label: 'Shasta County: office list',
        url: 'https://www.shastacounty.gov/health-human-services/page/contacts-and-locations',
      },
    ],
    source: 'https://www.shastacounty.gov/health-human-services/page/contacts-and-locations',
    caution: null,
  },
  {
    id: 'ca-ventura',
    field: 'proofReturn',
    lines: [
      'BenefitsCal.com (upload documents, except General Relief); the county client portal at HSA.VenturaCounty.gov/submit; fax to 805-658-4530; or drop off at any Community Service Center',
    ],
    links: [],
    source: 'https://venturacounty.gov/human-services-agency/hsa-contact-us/',
    caution: null,
  },
  {
    id: 'ca-sierra',
    field: 'phone',
    lines: [
      "530-993-6720, main office; the county's CalFresh poster says CalFresh applications cannot be completed over the phone",
    ],
    links: [],
    source: 'https://www.sierracounty.ca.gov/306/Public-Assistance',
    caution: null,
  },
  {
    id: 'ca-del-norte',
    field: 'mail',
    lines: [
      'Department of Health and Human Services, 880 Northcrest Drive, Crescent City, CA (ZIP 95531 appears elsewhere on the page)',
    ],
    links: [],
    source: 'https://www.co.del-norte.ca.us/DHHS-PA-CalFresh-1',
    caution: null,
  },
  {
    id: 'ca-kern',
    field: 'proofReturn',
    lines: [
      'Drop boxes near the front entrance of Department offices may be used to leave documents (the page does not say these are verification documents)',
    ],
    links: [],
    source: 'https://www.kcdhs.org/about-dhs/about-us/office-hours-and-locations',
    caution: null,
  },
]

describe('CA12 the pinned values', () => {
  test.each(PINNED.map((pin, index) => ({ ...pin, index })))('$id $field (row $index)', (pin) => {
    const record = county(pin.id)
    const way = wayOf(record, pin.field)
    expect(way.lines).toEqual(pin.lines)
    expect(way.caution).toBe(pin.caution)
    expect(urlOf(record, way.source)).toBe(pin.source)
    expect(
      way.links.map((linkId) => {
        const link = record.links.find((candidate) => candidate.id === linkId)
        return { id: linkId, label: link?.label, url: link?.url }
      }),
    ).toEqual(pin.links)
  })

  test('the link set of Alameda, the primary source, the versions, the dates and the agencies', () => {
    expect(caAlameda.links).toEqual([
      {
        id: 'page',
        label: 'Alameda County: CalFresh page',
        url: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index',
      },
      {
        id: 'source-a',
        label: 'Alameda County: page for phone, mail, fax and in person',
        url: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
      },
      {
        id: 'source-b',
        label: 'Alameda County: page for proof',
        url: 'https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk',
      },
      {
        id: 'offices',
        label: 'Alameda County: office list',
        url: 'https://socialservices.alamedacountyca.gov/contact-us/Our-Offices',
      },
    ])
    expect(caAlameda.primarySource).toBe('page')
    expect(county('ca-riverside').links).toEqual([
      { id: 'page', label: 'Riverside County: CalFresh page', url: 'https://rivcodpss.org/calfresh-food-assistance' },
      {
        id: 'offices',
        label: 'Riverside County: office list',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ])
    const agencies: [string, string][] = [
      ['ca-san-mateo', 'County of San Mateo Human Services Agency'],
      ['ca-alameda', 'Alameda County Social Services Agency'],
      ['ca-sacramento', 'Department of Human Assistance'],
      ['ca-riverside', 'Department of Public Social Services'],
    ]
    for (const [id, agency] of agencies) {
      expect(county(id)).toMatchObject({ agency, version: 1 })
    }
    for (const pin of PINNED) expect(county(pin.id)).toMatchObject({ version: RAISED_ON_1209.includes(pin.id) ? 2 : 1 })
  })
})

const countHeld = (field: Field) => californiaCounties.filter((record) => record[field] !== null).length
const wayJson = (record: CountyRecord, field: Field) => JSON.stringify(wayOf(record, field))

describe('CA13 to CA15 what is held and what is absent', () => {
  test('CA13 the number of records holding each way', () => {
    // Solano lost its mail line on 2026-12-09, because its cited page no longer shows the PO box. Placer kept every way.
    expect(countHeld('phone')).toBe(58)
    expect(countHeld('mail')).toBe(49)
    expect(countHeld('fax')).toBe(57)
    expect(countHeld('inPerson')).toBe(57)
    expect(countHeld('proofReturn')).toBe(29)
    expect(californiaCounties.filter((record) => record.page !== null)).toHaveLength(58)
  })

  test('CA14 the fields the research could not find are null', () => {
    for (const id of [
      'ca-alpine',
      'ca-el-dorado',
      'ca-kings',
      'ca-mendocino',
      'ca-san-bernardino',
      'ca-san-joaquin',
      'ca-santa-barbara',
      'ca-tulare',
    ]) {
      expect(county(id).mail, id).toBeNull()
    }
    expect(county('ca-san-bernardino').fax).toBeNull()
    expect(county('ca-tulare').inPerson).toBeNull()
    expect(californiaCounties.filter((record) => record.proofReturn === null)).toHaveLength(29)
    expect(californiaCounties.filter((record) => record.mail === null)).toHaveLength(9)
  })

  test('CA15 the values the verifier removed are absent', () => {
    const napa = wayJson(county('ca-napa'), 'phone')
    expect(napa).not.toContain('800-464-4514')
    expect(napa).not.toContain('800-464-4214')
    expect(JSON.stringify(county('ca-sonoma')).toLowerCase()).not.toContain('getcalfresh')
    expect(JSON.stringify(county('ca-imperial')).toLowerCase()).not.toContain('mybenefitscalwin')
    const mendocino = wayJson(county('ca-mendocino'), 'inPerson')
    expect(mendocino).not.toContain('Ukiah Career Point')
    expect(mendocino).not.toContain('Willits')
    expect(wayJson(county('ca-ventura'), 'inPerson')).not.toContain('Ste. 100')
    expect(wayJson(county('ca-madera'), 'inPerson')).not.toContain('facilities')
    const butte = county('ca-butte')
    expect(wayJson(butte, 'fax')).not.toContain('530-879-3614')
    expect(JSON.stringify(butte)).not.toContain('530-879-3614')
    const riverside = county('ca-riverside')
    for (const field of ['mail', 'fax', 'inPerson'] as const) {
      for (const word of ['Hobsonway', 'Banning', '(951)', '(760)'])
        expect(wayJson(riverside, field)).not.toContain(word)
    }
  })
})

describe('CA16 the cautions', () => {
  test('exactly the 12, each on its field and word for word', () => {
    const found: [string, Field, string][] = []
    for (const record of californiaCounties) {
      for (const field of FIELDS) {
        const caution = record[field]?.caution ?? null
        if (caution !== null) found.push([record.id, field, caution])
      }
    }
    expect(found).toEqual([
      [
        'ca-amador',
        'mail',
        'The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.',
      ],
      [
        'ca-butte',
        'mail',
        "The county's own pages disagree: one lists these street addresses, others list P.O. Box 1649, Oroville, CA 95965. Ask the county before you mail.",
      ],
      ['ca-butte', 'fax', 'Other county pages list different fax numbers. Call the county before you fax.'],
      [
        'ca-imperial',
        'inPerson',
        'The two El Centro street numbers are as the county prints them. Confirm before you go.',
      ],
      [
        'ca-monterey',
        'inPerson',
        'The county CalFresh page lists Seaside (1281 Broadway Ave., CA 93955), while the Community Benefits page lists Coastal Office in Marina (2620 1st Ave., CA 93933, Limited Services). Check the county page or call before visiting.',
      ],
      ['ca-sacramento', 'fax', "The county's two pages list different fax numbers. (916) 854-9225 is on both."],
      ['ca-san-benito', 'fax', "The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax."],
      ['ca-santa-barbara', 'inPerson', 'The county lists two Santa Maria addresses. Confirm before you go.'],
      [
        'ca-santa-clara',
        'inPerson',
        'One county page gives the Gilroy office as 1879 Tomkins Ct. Confirm before you go.',
      ],
      ['ca-sonoma', 'fax', "The county's contact block lists a different fax, (707) 565-2929. Call to confirm."],
      ['ca-tuolumne', 'phone', TUOLUMNE],
      ['ca-ventura', 'mail', 'Confirm the full address with the county.'],
    ])
  })

  test('the fax values of the four counties whose pages disagree', () => {
    const faxText = (id: string) => wayOf(county(id), 'fax').lines.join(' ')
    expect(faxText('ca-sacramento')).toContain('(916) 854-9225')
    expect(faxText('ca-sacramento')).toContain('(916) 854-9307')
    expect(faxText('ca-san-benito')).toContain('831-636-9754')
    expect(faxText('ca-san-benito')).toContain('(831) 637-9754')
    const number = /\(?\d{3}\)?[ -]\d{3}-\d{4}/g
    expect(faxText('ca-sonoma').match(number)).toEqual(['(707) 565-5252'])
    expect(wayOf(county('ca-sonoma'), 'fax').caution).toContain('(707) 565-2929')
    expect(faxText('ca-butte').match(number)).toEqual(['530-879-3483', '530-538-6918'])
    const butteMail = wayOf(county('ca-butte'), 'mail')
    expect(butteMail.lines.join(' ')).toContain('765 East Avenue')
    expect(butteMail.lines.join(' ')).toContain('78 Table Mountain Blvd.')
    expect(butteMail.caution).toContain('P.O. Box 1649')
  })
})

describe('CA17 the words of every record', () => {
  test('no banned phrase in any record text, and no county text names another county', () => {
    for (const record of californiaRecords) {
      for (const text of texts(record)) expect(findBannedPhrases(text), `${record.id}: ${text}`).toEqual([])
    }
    for (const record of californiaCounties) {
      const text = texts(record).join('\n')
      for (const other of californiaIds) if (other !== record.id) expect(text).not.toContain(other)
    }
  })
})

describe('CA18 the two addresses the check cannot take', () => {
  test('Mariposa is written on https and Napa has no office list', () => {
    const mariposa = county('ca-mariposa')
    expect(mariposa).toMatchObject({ tier: 'maintainedGuide', status: 'currentGuidance', page: 'page' })
    expect(urlOf(mariposa, 'page')).toBe('https://www.mariposacounty.gov/338/CalFresh-Food-Stamps')
    expect(urlOf(mariposa, 'offices')).toBe('https://www.mariposacounty.gov/2597/Locations-and-Services')
    const napa = wayOf(county('ca-napa'), 'inPerson')
    expect(napa.links).toEqual([])
    expect(napa.lines).toEqual([
      'Napa South Campus, 2751 Napa Valley Corporate Drive, Building A, Suite 108; American Canyon, 4381 Broadway, Suite 101; Calistoga, 913 Washington Street',
    ])
  })
  test('no address starts http://, holds ? or holds #, and no text holds did=', () => {
    for (const record of californiaRecords) {
      for (const address of addressesOf(record)) {
        expect(address.startsWith('http://'), address).toBe(false)
        expect(address.startsWith('https://'), address).toBe(true)
        expect(address, address).not.toContain('?')
        expect(address, address).not.toContain('#')
      }
      for (const text of texts(record)) expect(text).not.toContain('did=')
    }
  })
})

type Moved = { id: string; url: string }
const ADDRESS_TABLE: { id: string; field: Field; lines: string[]; moved: Moved[]; source: string }[] = [
  {
    id: 'ca-alameda',
    field: 'inPerson',
    lines: [],
    moved: [{ id: 'offices', url: 'https://socialservices.alamedacountyca.gov/contact-us/Our-Offices' }],
    source: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
  },
  {
    id: 'ca-contra-costa',
    field: 'inPerson',
    lines: ['At any district office location'],
    moved: [{ id: 'offices', url: 'https://ehsd.org/overview/find-an-office/' }],
    source: 'https://ehsd.org/benefit-programs/calfresh/',
  },
  {
    id: 'ca-fresno',
    field: 'inPerson',
    lines: [],
    moved: [
      {
        id: 'offices',
        url: 'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/Locations-and-Services',
      },
    ],
    source: 'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/CalFresh',
  },
  {
    id: 'ca-kern',
    field: 'inPerson',
    lines: [
      'Department address on the page: 100 E. California Ave Bakersfield, CA 93307',
      'Offices open Monday through Friday, 7:30 a.m. - 4:00 p.m.',
    ],
    moved: [{ id: 'offices', url: 'https://www.kcdhs.org/about-dhs/about-us/office-hours-and-locations' }],
    source: 'https://www.kcdhs.org/services/apply-for-benefits/calfresh',
  },
  {
    id: 'ca-los-angeles',
    field: 'inPerson',
    lines: [],
    moved: [{ id: 'offices', url: 'https://dpss.lacounty.gov/en/resources/offices.html' }],
    source: 'https://dpss.lacounty.gov/en/food/calfresh.html',
  },
  {
    id: 'ca-mariposa',
    field: 'inPerson',
    lines: ['5362 Lemee Lane, Mariposa, CA 95338; 5026 Broadway, Coulterville, CA 95311'],
    moved: [{ id: 'offices', url: 'https://www.mariposacounty.gov/2597/Locations-and-Services' }],
    source: 'https://www.mariposacounty.gov/338/CalFresh-Food-Stamps',
  },
  {
    id: 'ca-napa',
    field: 'inPerson',
    lines: [
      'Napa South Campus, 2751 Napa Valley Corporate Drive, Building A, Suite 108; American Canyon, 4381 Broadway, Suite 101; Calistoga, 913 Washington Street',
    ],
    moved: [],
    source: 'https://www.napacounty.gov/428/Self-Sufficiency-Forms-and-Publications',
  },
  {
    id: 'ca-napa',
    field: 'proofReturn',
    lines: [
      'Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online',
    ],
    moved: [{ id: 'upload', url: 'https://benefitscal.com/ApplyForBenefits/ABADU' }],
    source: 'https://www.napacounty.gov/428/Self-Sufficiency-Forms-and-Publications',
  },
  {
    id: 'ca-nevada',
    field: 'inPerson',
    lines: ['Nevada City office: 950 Maidu Avenue Suite 120, Nevada City, CA 95959'],
    moved: [{ id: 'offices', url: 'https://www.nevadacountyca.gov/903/Public-Assistance-Offices' }],
    source: 'https://www.nevadacountyca.gov/892/CalFresh---Food-Assistance',
  },
  {
    id: 'ca-orange',
    field: 'inPerson',
    lines: ['Find your Regional Center by city or zip code'],
    moved: [
      { id: 'regions', url: 'https://ssaregionlocator.ocssa.net/' },
      { id: 'offices', url: 'https://ssa.ocgov.com/about-us/office-locations/office-location-list' },
    ],
    source: 'https://ssa.ocgov.com/cash-calfresh/how-apply/how-apply-calfresh-food-stamps',
  },
  {
    id: 'ca-orange',
    field: 'proofReturn',
    lines: ['Upload through BenefitsCal; no BenefitsCal account needed to upload documents'],
    moved: [{ id: 'upload', url: 'https://benefitscal.com/' }],
    source: 'https://ssa.ocgov.com/about-us/our-agency-services/contact-us/upload-your-documents',
  },
  {
    id: 'ca-riverside',
    field: 'mail',
    lines: ['Applications can be mailed to your DPSS office location (the page gives no single mailing address).'],
    moved: [
      {
        id: 'offices',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ],
    source: 'https://rivcodpss.org/calfresh-food-assistance',
  },
  {
    id: 'ca-riverside',
    field: 'fax',
    lines: ['Each DPSS office has its own fax number.'],
    moved: [
      {
        id: 'offices',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ],
    source: 'https://rivcodpss.org/calfresh-food-assistance',
  },
  {
    id: 'ca-riverside',
    field: 'inPerson',
    lines: ['DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.'],
    moved: [
      {
        id: 'offices',
        url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
      },
    ],
    source:
      'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
  },
  {
    id: 'ca-sacramento',
    field: 'inPerson',
    lines: [
      'Locations: 5747 Watt Ave., North Highlands; 2450 Florin Road, Sacramento; 3960 Research Dr., Sacramento; 2700 Fulton Ave., Sacramento; 210 N. Lincoln Way, Galt',
    ],
    moved: [{ id: 'offices', url: 'https://ha.saccounty.gov/us/en/contact-us.html' }],
    source: 'https://ha.saccounty.gov/us/en/contact-us.html',
  },
  {
    id: 'ca-san-bernardino',
    field: 'inPerson',
    lines: [],
    moved: [{ id: 'offices', url: 'https://wp.sbcounty.gov/tad/find-an-office/' }],
    source: 'https://wp.sbcounty.gov/tad/programs/calfresh/',
  },
  {
    id: 'ca-san-diego',
    field: 'inPerson',
    lines: [],
    moved: [
      {
        id: 'offices',
        url: 'https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/family_resource_centers.html',
      },
    ],
    source:
      'https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/submitting-your-calfresh-application.html',
  },
  {
    id: 'ca-san-francisco',
    field: 'inPerson',
    lines: [
      'Service Centers: 1460 Mission Street, 1440 Harrison Street, 3120 Mission Street, 170 Otis Street; 2 Gough Street for older adults and people with disabilities; also the Mobile Benefits Center',
    ],
    moved: [{ id: 'offices', url: 'https://www.sfhsa.org/contact-us/locations' }],
    source: 'https://www.sfhsa.org/services/food/calfresh/apply-calfresh',
  },
  {
    id: 'ca-san-luis-obispo',
    field: 'inPerson',
    lines: [],
    moved: [{ id: 'offices', url: 'https://www.slocounty.ca.gov/departments/social-services/our-locations' }],
    source: 'https://www.slocounty.ca.gov/departments/social-services/calfresh/services/calfresh-food-assistance',
  },
  {
    id: 'ca-san-mateo',
    field: 'inPerson',
    lines: [
      'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
    ],
    moved: [{ id: 'offices', url: 'https://www.smcgov.org/hsa/office-locations' }],
    source: 'https://www.smcgov.org/hsa/office-locations',
  },
  {
    id: 'ca-santa-barbara',
    field: 'inPerson',
    lines: [
      'Visit the office nearest you.',
      'Santa Barbara 234 Camino del Remedio; Lompoc 1100 W Laurel Ave; Santa Maria has two addresses in the county listing, 1444 S Broadway and 2125 S. Centerpointe Pkwy., so confirm with the county',
    ],
    moved: [{ id: 'offices', url: 'https://www.countyofsb.org/dss-directory-social-services' }],
    source: 'https://www.countyofsb.org/dss-contact-us',
  },
  {
    id: 'ca-santa-clara',
    field: 'inPerson',
    lines: [
      'Benefits Assistance Center, 1867 Senter Road, San Jose, CA 95112; other offices (North County: 1330 W. Middlefield Road, Mountain View; South County: 379 Tomkins Court, Gilroy)',
    ],
    moved: [{ id: 'page', url: 'https://ssa.santaclaracounty.gov/apply-public-benefits' }],
    source: 'https://ssa.santaclaracounty.gov/apply-public-benefits',
  },
  {
    id: 'ca-shasta',
    field: 'inPerson',
    lines: [
      'Regional offices (Anderson, Burney, Enterprise (Churn Creek), South Redding (Breslauer Way), Redding (Park Marina Drive)); open 8 a.m. to 4:30 p.m.',
    ],
    moved: [{ id: 'offices', url: 'https://www.shastacounty.gov/health-human-services/page/contacts-and-locations' }],
    source: 'https://www.shastacounty.gov/health-human-services/page/contacts-and-locations',
  },
  {
    id: 'ca-solano',
    field: 'inPerson',
    lines: [
      'Fairfield: 275 Beck Ave., Fairfield, CA 94533; Vallejo: 365 Tuolumne St., Vallejo CA 94590; Vacaville: 1119 E. Monte Vista Ave., Vacaville, CA 95688; Monday - Friday 8:00 AM to 5:00 PM.',
    ],
    moved: [
      {
        id: 'offices',
        url: 'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/office-hours-locations',
      },
    ],
    source: 'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/calfresh',
  },
  {
    id: 'ca-sonoma',
    field: 'inPerson',
    lines: [
      'Economic Assistance, 2550 Paulin Drive, Santa Rosa; Human Services South County Center, 5350 Old Redwood Highway, Suite 100, Petaluma.',
    ],
    moved: [
      { id: 'offices', url: 'https://sonomacounty.gov/health-and-human-services/human-services/call-us-or-visit-us' },
    ],
    source:
      'https://sonomacounty.gov/health-and-human-services/human-services/health-food/calfresh-ebt-food-benefits/apply-for-calfresh-ebt',
  },
  {
    id: 'ca-ventura',
    field: 'inPerson',
    lines: ['Community Service Centers (for example Ventura: 4651 Telephone Road)'],
    moved: [{ id: 'offices', url: 'https://www.venturacounty.gov/human-services-agency/locations-ways-to-apply/' }],
    source: 'https://www.venturacounty.gov/human-services-agency/locations-ways-to-apply/',
  },
]

describe('CA19 the 26 values that held an address', () => {
  test('the table holds 26 values', () => {
    expect(ADDRESS_TABLE).toHaveLength(26)
  })
  test.each(ADDRESS_TABLE.map((row, index) => ({ ...row, index: index + 1 })))('row $index $id $field', (row) => {
    const record = county(row.id)
    const way = wayOf(record, row.field)
    expect(way.lines).toEqual(row.lines)
    expect(way.links).toEqual(row.moved.map((moved) => moved.id))
    for (const moved of row.moved) expect(urlOf(record, moved.id)).toBe(moved.url)
    expect(urlOf(record, way.source)).toBe(row.source)
    for (const line of way.lines) expect(line).not.toContain('://')
  })
})

describe('CA20 what the reads of 2026-12-09 changed (ticket 32)', () => {
  test('the state page no longer lists the phone languages or the 711 line, so the phone channel quotes neither', () => {
    const phone = californiaRecord.channels.find((channel) => channel.id === 'phone')
    expect(phone?.lines).toEqual(['1-877-847-3663', 'The state lists this line under How to Apply, By Phone.'])
    expect(JSON.stringify(californiaRecord)).not.toMatch(/Cantonese|Vietnamese|Korean|Russian|711/)
  })

  test('Solano has no mail line, because its cited page shows no PO box', () => {
    const solano = county('ca-solano')
    expect(solano.mail).toBeNull()
    expect(JSON.stringify(solano)).not.toMatch(/12000|PO Box/)
    expect(solano.applicability.channels).toEqual(['phone', 'fax', 'in-person', 'proof-return'])
  })

  test('Placer keeps every way, and its first address is the page the old one now lands on', () => {
    const placer = county('ca-placer')
    expect(placer.links.map((link) => link.id)).toEqual(['page', 'source-a'])
    expect(urlOf(placer, 'source-a')).toBe('https://www.placer.ca.gov/2096/Human-Services')
    expect(placer.phone?.source).toBe('source-a')
    expect(placer.mail?.source).toBe('source-a')
    expect(placer.inPerson?.source).toBe('source-a')
    expect(placer.proofReturn?.source).toBe('source-a')
    expect(placer.applicability.channels).toEqual(['phone', 'mail', 'fax', 'in-person', 'proof-return'])
    expect(JSON.stringify(placer)).not.toContain('5209')
  })

  test('Ventura names the page its how-to-apply address now lands on', () => {
    expect(urlOf(county('ca-ventura'), 'page')).toBe(
      'https://venturacounty.gov/human-services-agency/main-homepage/how-to-apply-for-calfresh/',
    )
  })

  test('Siskiyou and Yuba are withdrawn, at version 2 and dated 2026-12-09', () => {
    for (const id of ['ca-siskiyou', 'ca-yuba']) {
      expect(county(id), id).toMatchObject({ withdrawn: true, version: 2, checked: '2026-12-09' })
    }
  })

  test('Monterey is at version 2 on 2026-12-11 with Marina proof-return and the Seaside/Marina office caution', () => {
    const monterey = county('ca-monterey')
    expect(monterey).toMatchObject({ version: 2, checked: '2026-12-11', withdrawn: false })
    expect(monterey.inPerson?.caution).toBe(
      'The county CalFresh page lists Seaside (1281 Broadway Ave., CA 93955), while the Community Benefits page lists Coastal Office in Marina (2620 1st Ave., CA 93933, Limited Services). Check the county page or call before visiting.',
    )
    expect(monterey.proofReturn?.lines).toEqual([
      'Online at www.DSSupload.com or www.BenefitsCal.com; at office or drop box (King City, Marina, Salinas); by mail to 1488 Schilling Place, Salinas, CA 93901; by fax Salinas 831-784-5691, Marina 831-899-8097, King City 831-385-7450',
    ])
  })
})
