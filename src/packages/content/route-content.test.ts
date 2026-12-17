// src/packages/content/route-content.test.ts
// Unit suite route-content: rows C1 to C13 and C16 of ticket 07, and rows RG1 to RG11 of ticket 40, which replace R1 to R10 of ticket 08.
import { describe, expect, test } from 'vite-plus/test'
import * as content from './index.ts'
import {
  californiaRecords,
  checkContent,
  countyView,
  daysFrom,
  isContentDate,
  longDate,
  register,
  route,
  routes,
  validateRegister,
} from './index.ts'
import type { Channel, CountyRecord, Register, RouteRecord } from './index.ts'
import { addDays, checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

const ADDRESS_DIRECTORY = 'https://www.usa.gov/state-social-services'
const ADDRESS_FOOD = 'https://www.usa.gov/emergency-food-assistance'
const CALIFORNIA_FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const online: Channel = {
  id: 'online',
  kind: 'online',
  label: 'Apply online',
  lines: ['The official site takes the application.'],
  action: 'Open the official site',
  link: 'main',
}
const testPlace: RouteRecord = {
  kind: 'route',
  id: 'test-place',
  version: 1,
  owner: 'tester',
  primarySource: 'main',
  links: [{ id: 'main', label: 'The official page', url: 'https://example.test/page' }],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: { state: null, county: null, facility: null, program: null, channels: ['online'] },
  tier: 'maintainedGuide',
  withdrawn: false,
  place: 'Test place',
  program: null,
  chooserLines: ['A line.'],
  intro: ['An intro line.'],
  channels: [online],
  proofReturn: null,
  beforeTrip: [],
  foodNow: { heading: 'Food now', lines: ['A line.'], action: 'Open it', link: 'main' },
}
const testRegister = [testPlace]
const planted = (change: Partial<RouteRecord>): RouteRecord => ({ ...testPlace, ...change })
const recordText = (id: string) => JSON.stringify(register.find((record) => record.id === id)).toLowerCase()
const kinds = (list: Register) => validateRegister(list).map((problem) => problem.kind)
const sortedChecked = register.map((record) => record.checked).toSorted()
const earliestChecked = sortedChecked[0] ?? ''
const latestChecked = sortedChecked.at(-1) ?? ''
/** The warning of a maintained guide that is stale, written for the record with that id. */
const staleSteps = (id: string) =>
  `The steps for this place were last checked on ${longDate(checkedDate(id))}. That is more than 30 days ago, so they are not shown here. Use the official sources below.`

const COUNTY_IDS = [
  'ca-alameda',
  'ca-alpine',
  'ca-amador',
  'ca-butte',
  'ca-calaveras',
  'ca-colusa',
  'ca-contra-costa',
  'ca-del-norte',
  'ca-el-dorado',
  'ca-fresno',
  'ca-glenn',
  'ca-humboldt',
  'ca-imperial',
  'ca-inyo',
  'ca-kern',
  'ca-kings',
  'ca-lake',
  'ca-lassen',
  'ca-los-angeles',
  'ca-madera',
  'ca-marin',
  'ca-mariposa',
  'ca-mendocino',
  'ca-merced',
  'ca-modoc',
  'ca-mono',
  'ca-monterey',
  'ca-napa',
  'ca-nevada',
  'ca-orange',
  'ca-placer',
  'ca-plumas',
  'ca-riverside',
  'ca-sacramento',
  'ca-san-benito',
  'ca-san-bernardino',
  'ca-san-diego',
  'ca-san-francisco',
  'ca-san-joaquin',
  'ca-san-luis-obispo',
  'ca-san-mateo',
  'ca-santa-barbara',
  'ca-santa-clara',
  'ca-santa-cruz',
  'ca-shasta',
  'ca-sierra',
  'ca-siskiyou',
  'ca-solano',
  'ca-sonoma',
  'ca-stanislaus',
  'ca-sutter',
  'ca-tehama',
  'ca-trinity',
  'ca-tulare',
  'ca-tuolumne',
  'ca-ventura',
  'ca-yolo',
  'ca-yuba',
]
/** The ids of the six credit records of ticket 57, appended after the CalFresh limits. */
const CREDIT_IDS = [
  'credit-report',
  'credit-debt',
  'credit-support',
  'credit-identity',
  'credit-protect',
  'credit-reader',
]
const ADDRESSES_LIMITS = [
  'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACINs/2026/I-40_26.pdf',
  'https://cdss.ca.gov/Portals/9/CalFreshOutreach/CalFreshEligibilityBasics_InteractiveSlideDeck.pdf',
]
const ADDRESSES_HARDSHIP = [
  'https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/',
  'https://www.consumerfinance.gov/consumer-tools/debt-collection/',
]
const ADDRESSES_CARD_GUIDE = [
  'https://juicefin.com/agreements/',
  'https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_open-checking-savings_tool_2018-11.pdf',
  'https://joinbankon.org/accounts/',
  'https://juicefin.com/wp-content/uploads/2025/12/JPY8-11122025-002.pdf',
  'https://releasepay.com/',
]
const ADDRESSES_HUMAN_HELP = [
  'https://www.211.org/',
  'https://www.lawhelp.org/',
  'https://www.lawhelpca.org/',
  'https://www.nfcc.org/',
]
const CHOOSER_LINE_ONE = 'Open the USAGov state agency directory. Local steps are not reviewed here.'
const CHOOSER_LINE_TWO = 'This choice is for places outside California.'

const textOf = (record: CountyRecord) => JSON.stringify(record)
const countyRecords = (): CountyRecord[] =>
  register.filter((record): record is CountyRecord => record.kind === 'county')
/** Phone-shaped numbers, as ten digits, found in one text. */
const numbersIn = (text: string): string[] =>
  [...text.matchAll(/(?:1[-. ])?\(?(\d{3})\)?[-. ](\d{3})[-.](\d{4})/g)].map(
    (found) => `${found[1]}${found[2]}${found[3]}`,
  )
const waysOf = (record: CountyRecord, names: ('phone' | 'mail' | 'fax')[]): string[] =>
  names.flatMap((name) => record[name]?.lines ?? [])

describe('the shipped register', () => {
  test('RG1 the ids, in order', () => {
    const ids = register.map((record) => record.id)
    expect(COUNTY_IDS).toHaveLength(58)
    expect(ids).toEqual([
      'california',
      ...COUNTY_IDS,
      'somewhere-else',
      'calfresh-limits',
      ...CREDIT_IDS,
      'hardship-request',
      'card-guide',
      'jpy8',
      'release-pay',
      'assistance-worksheet',
      'human-help',
    ])
    expect(ids).toHaveLength(73)
    for (const record of register) {
      const entryOnly =
        record.id === 'somewhere-else' ||
        record.id === 'hardship-request' ||
        record.id === 'assistance-worksheet' ||
        record.id === 'human-help'
      expect(record.tier, record.id).toBe(entryOnly ? 'entryOnly' : 'maintainedGuide')
      expect(record.status, record.id).toBe(entryOnly ? 'directoryEntry' : 'currentGuidance')
    }
    expect(californiaRecords).toHaveLength(59)
    const sources = register.flatMap((record) => ('primarySource' in record ? [record.primarySource] : []))
    expect(sources).toEqual([
      ...californiaRecords.map((record) => ('primarySource' in record ? record.primarySource : '')),
      'state-directory',
      'acin-i-40-26',
      'cfpb-free-reports',
      'cfpb-time-limit',
      'ca-child-support',
      'ftc-report-identity-theft',
      'ftc-freezes-alerts',
      'cfpb-credit-report',
      'cfpb-payment-difficulty',
      'agreements',
      'jpy8-agreement',
      'release-pay-site',
      'state-directory',
      'united-way-211',
    ])
  })

  test('C1 and RG7 validateRegister and checkContent find nothing on the shipped register', () => {
    expect(validateRegister()).toEqual([])
    expect(checkContent(latestChecked)).toEqual([])
  })

  test('RG9 the addresses of the records that are not California and not a county', () => {
    const addresses = register.flatMap((record) =>
      'links' in record &&
      record.kind !== 'county' &&
      record.kind !== 'creditRoute' &&
      record.kind !== 'creditReader' &&
      record.id !== 'california'
        ? record.links.map((link) => link.url)
        : [],
    )
    expect(addresses.toSorted()).toEqual(
      [
        ADDRESS_FOOD,
        ADDRESS_DIRECTORY,
        ...ADDRESSES_LIMITS,
        ...ADDRESSES_HARDSHIP,
        ...ADDRESSES_CARD_GUIDE,
        ADDRESS_DIRECTORY,
        ...ADDRESSES_HUMAN_HELP,
      ].toSorted(),
    )
    expect(new Set(addresses).size).toBe(15)
    expect(validateRegister(register)).toEqual([])
  })

  test('RG10 no text string of a record that is not California and not a county holds a digit', () => {
    const texts: string[] = []
    const skip = [
      'id',
      'version',
      'checked',
      'url',
      'link',
      'links',
      'primarySource',
      'owner',
      'kind',
      'status',
      'tier',
    ]
    const collect = (value: unknown, key: string): void => {
      if (skip.includes(key) && !Array.isArray(value) && typeof value !== 'object') return
      if (typeof value === 'string') {
        if (!skip.includes(key)) texts.push(value)
      } else if (Array.isArray(value)) {
        for (const item of value) collect(item, key)
      } else if (typeof value === 'object' && value !== null) {
        for (const [childKey, child] of Object.entries(value)) collect(child, childKey)
      }
    }
    // The CalFresh limits record names an official notice by its number, so it is read by its own tests. The credit records hold
    // the sample's years and amounts and the CFPB's days, and are read by credit-content.test.ts (CC4, CC10).
    collect(
      register.filter(
        (record) =>
          record.kind !== 'county' &&
          record.kind !== 'calfreshLimits' &&
          record.kind !== 'creditRoute' &&
          record.kind !== 'creditReader' &&
          record.id !== 'california',
      ),
      '',
    )
    expect(texts.length).toBeGreaterThan(5)
    for (const text of texts) expect(text.replaceAll(/jpy8|211/gi, ''), text).not.toMatch(/\d/)
  })

  test('RG6 no county repeats the phone, mail or fax value of another, except the state line', () => {
    const STATE_LINE = '8778473663'
    const counties = countyRecords()
    expect(counties).toHaveLength(58)
    for (const first of counties) {
      const own = waysOf(first, ['phone', 'mail', 'fax'])
      const ownNumbers = new Set(own.flatMap(numbersIn))
      const ownFax = new Set(waysOf(first, ['fax']).flatMap(numbersIn))
      for (const second of counties) {
        if (second.id === first.id) continue
        const other = textOf(second)
        const otherNumbers = new Set(numbersIn(other))
        for (const number of ownNumbers) {
          if (!otherNumbers.has(number)) continue
          const allowed =
            number === STATE_LINE &&
            ['ca-modoc', 'ca-san-luis-obispo'].includes(first.id) &&
            ['ca-modoc', 'ca-san-luis-obispo'].includes(second.id)
          expect(allowed, `${first.id} and ${second.id} share ${number}`).toBe(true)
        }
        for (const number of ownFax)
          expect(otherNumbers.has(number), `${first.id} fax ${number} in ${second.id}`).toBe(false)
        for (const line of waysOf(first, ['mail'])) {
          expect(other.includes(JSON.stringify(line).slice(1, -1)), `${first.id} mail line is in ${second.id}`).toBe(
            false,
          )
        }
      }
    }
    const holders = counties
      .filter((record) => numbersIn(textOf(record)).includes(STATE_LINE))
      .map((record) => record.id)
    expect(holders).toEqual(['ca-modoc', 'ca-san-luis-obispo'])
  })
})

describe('routes and route', () => {
  test('RG2 routes lists two choices', () => {
    const list = routes('2026-12-03')
    expect(list.map((choice) => choice.id)).toEqual(['california', 'somewhere-else'])
    expect(list[0]).toEqual({
      id: 'california',
      place: 'California',
      program: 'CalFresh',
      tierHeading: 'Checked steps for applying',
      lines: [
        "Enter your ZIP code or choose your county. You see the ways to apply that the county's own page states.",
      ],
    })
    expect(list[1]).toEqual({
      id: 'somewhere-else',
      place: 'Somewhere else',
      program: null,
      tierHeading: 'Official starting point only',
      lines: [CHOOSER_LINE_ONE, CHOOSER_LINE_TWO],
    })
  })

  test('RG3 route gives the California view', () => {
    const result = route('california', '2026-12-03')
    if (result === null || !('channels' in result)) throw new Error('expected channels')
    expect(result).toMatchObject({ view: 'maintained' })
    expect(result.head.place).toBe('California')
    expect(result.channels[0]?.id).toBe('online')
    expect(result.foodNow.link.url).toBe(CALIFORNIA_FOOD_FINDER)
    expect(result.sourceIndex[0]?.id).toBe('state-calfresh')
  })

  test('RG4 route gives the Somewhere else view, version 2', () => {
    const result = route('somewhere-else', '2026-12-03')
    if (result === null || !('channels' in result)) throw new Error('expected channels')
    expect(result).toMatchObject({ view: 'entryOnly' })
    expect(result.head.version).toBe(2)
    expect(result.intro).toEqual([
      "This site has no reviewed local steps for your place. It does not borrow another county's or another state's instructions.",
      'The official USAGov directory lists the social services agency for each state. Start there to find where food assistance is handled where you live.',
    ])
    expect(result.channels.map((channel) => channel.id)).toEqual(['directory'])
    expect(result.channels[0]?.link.url).toBe(ADDRESS_DIRECTORY)
    expect(routes('2026-12-03')[1]?.lines[1]).toBe(CHOOSER_LINE_TWO)
  })

  test('RG5 Somewhere else holds nothing of California, and the word California once', () => {
    const text = recordText('somewhere-else')
    for (const word of ['calfresh', 'benefitscal', 'san mateo', 'indiana', 'second harvest']) {
      expect(text).not.toContain(word)
    }
    expect(text.match(/california/g)).toHaveLength(1)
    expect(text).toContain(CHOOSER_LINE_TWO.toLowerCase())
  })

  test('U7 California and a county are current on day 30 and a fallback on day 31', () => {
    expect(route('california', lastCurrentDay('california'))).toMatchObject({ view: 'maintained' })
    expect(countyView('ca-alameda', lastCurrentDay('ca-alameda'))).toMatchObject({ view: 'county' })
    expect(route('california', firstStaleDay('california'))).toMatchObject({
      view: 'staleFallback',
      warning: staleSteps('california'),
    })
    expect(countyView('ca-alameda', firstStaleDay('ca-alameda'))).toMatchObject({
      view: 'staleFallback',
      warning: staleSteps('ca-alameda'),
    })
  })

  test('C5 route gives the entry-only view', () => {
    const result = route('somewhere-else', '2026-12-02')
    expect(result).toMatchObject({ view: 'entryOnly', warning: null })
    if (result === null || !('channels' in result)) throw new Error('expected channels')
    expect(result.head.checkedLine).toBe(`Official sources checked ${longDate(checkedDate('somewhere-else'))}.`)
    expect(result.channels).toHaveLength(1)
    expect(result.channels[0]?.id).toBe('directory')
    expect(result.channels[0]?.link.url).toBe(ADDRESS_DIRECTORY)
    expect(result.foodNow.link.url).toBe(ADDRESS_FOOD)
    expect(result.sourceIndex.map((link) => link.id)).toEqual(['state-directory', 'emergency-food'])
  })

  test('C6 day 30 is current and day 31 warns but keeps the text', () => {
    expect(route('somewhere-else', lastCurrentDay('somewhere-else'))).toMatchObject({
      view: 'entryOnly',
      warning: null,
    })
    const stale = route('somewhere-else', firstStaleDay('somewhere-else'))
    expect(stale).toMatchObject({
      view: 'entryOnly',
      warning: `These links were last checked on ${longDate(checkedDate('somewhere-else'))}. That is more than 30 days ago. The official pages may have changed.`,
    })
    if (stale === null || !('channels' in stale)) throw new Error('expected channels')
    expect(stale.intro).toHaveLength(2)
    expect(stale.channels).toHaveLength(1)
  })

  test('C7 an unknown id gives null', () => {
    expect(route('nope', '2026-12-02')).toBeNull()
  })

  test('C8 a maintained guide is current on day 30 and a fallback on day 31', () => {
    expect(route('test-place', '2026-12-25', testRegister)).toMatchObject({ view: 'maintained' })
    const current = route('test-place', '2026-12-25', testRegister)
    expect(current !== null && 'channels' in current ? current.channels : []).toHaveLength(1)
    const stale = route('test-place', '2026-12-26', testRegister)
    expect(stale).toMatchObject({
      view: 'staleFallback',
      warning:
        'The steps for this place were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
    })
    expect(stale).toHaveProperty('sourceIndex')
    for (const key of ['channels', 'intro', 'foodNow']) expect(stale).not.toHaveProperty(key)
  })

  test('C9 a withdrawn route is left out and wins over stale', () => {
    const withdrawn = [planted({ withdrawn: true })]
    expect(routes('2026-12-02', withdrawn)).toEqual([])
    for (const today of ['2026-12-02', '2026-12-26']) {
      expect(route('test-place', today, withdrawn)).toMatchObject({
        view: 'withdrawn',
        notice: 'This route is closed to new use on this site. The official sources are listed below.',
      })
      expect(route('test-place', today, withdrawn)).toHaveProperty('sourceIndex')
    }
  })

  test('C10 a date before the checked date is current', () => {
    expect(route('somewhere-else', '2026-11-20')).toMatchObject({ view: 'entryOnly', warning: null })
  })

  test('the source index puts the primary source first', () => {
    const second = planted({
      primarySource: 'other',
      links: [
        { id: 'main', label: 'Main', url: 'https://example.test/a' },
        { id: 'other', label: 'Other', url: 'https://example.test/b' },
      ],
    })
    const result = route('test-place', '2026-12-02', [second])
    expect(result !== null && 'sourceIndex' in result ? result.sourceIndex.map((link) => link.id) : []).toEqual([
      'other',
      'main',
    ])
  })
})

describe('dates', () => {
  test('C11 daysFrom, longDate and isContentDate', () => {
    expect(daysFrom('2026-11-25', '2026-12-25')).toBe(30)
    expect(daysFrom('2026-11-25', '2026-12-26')).toBe(31)
    expect(daysFrom('2026-12-25', '2027-01-24')).toBe(30)
    expect(longDate('2026-11-25')).toBe('November 25 2026')
    expect(longDate('2027-01-05')).toBe('January 5 2027')
    expect(isContentDate('2026-02-30')).toBe(false)
  })
})

describe('validateRegister', () => {
  test('C12 one fault planted at a time gives one problem of the right kind', () => {
    expect(kinds([testPlace, testPlace])).toEqual(['duplicateId'])
    expect(kinds([planted({ id: 'San_Mateo' })])).toEqual(['badId'])
    expect(kinds([planted({ version: 0 })])).toEqual(['badVersion'])
    expect(kinds([planted({ version: 1.5 })])).toEqual(['badVersion'])
    expect(kinds([planted({ owner: '   ' })])).toEqual(['ownerEmpty'])
    expect(kinds([planted({ checked: '2026-02-30' })])).toEqual(['badCheckedDate'])
    for (const url of ['http://example.test/a', 'https://example.test/a?q=1', 'https://example.test/a#top']) {
      expect(kinds([planted({ links: [{ id: 'main', label: 'Main', url }] })])).toEqual(['badUrl'])
    }
    const twin = { id: 'main', label: 'Main', url: 'https://example.test/a' }
    expect(kinds([planted({ links: [twin, twin] })])).toEqual(['duplicateLinkId'])
    expect(kinds([planted({ primarySource: 'nope' })])).toEqual(['primarySourceMissing'])
    expect(kinds([planted({ channels: [{ ...online, link: 'nope' }] })])).toEqual(['linkMissing'])
    expect(kinds([planted({ tier: 'entryOnly' })])).toEqual(['tierStatusMismatch'])
    expect(kinds([planted({ channels: [{ ...online, kind: 'mail' }] })])).toEqual(['firstChannelNotOnline'])
    expect(kinds([planted({ intro: ['  '] })])).toEqual(['emptyText'])
  })

  test('badUrl on an address with a user name and on one that does not parse', () => {
    for (const url of ['https://user@example.test/a', 'https://user:secret@example.test/a', 'https://']) {
      expect(kinds([planted({ links: [{ id: 'main', label: 'Main', url }] })])).toEqual(['badUrl'])
    }
  })

  test('a route with no channel is empty text', () => {
    expect(kinds([planted({ channels: [] })])).toContain('emptyText')
  })
})

describe('checkContent', () => {
  test('RG11 report a stale record, never a withdrawn one, and a date after today', () => {
    for (const record of register) {
      const { id } = record
      const staleOf = (today: string) =>
        checkContent(today).filter((problem) => problem.kind === 'stale' && problem.id === id)
      expect(staleOf(lastCurrentDay(id)), id).toEqual([])
      expect(staleOf(firstStaleDay(id)), id).toEqual(
        record.withdrawn ? [] : [{ kind: 'stale', id, checked: checkedDate(id), daysOld: 31 }],
      )
    }
    expect(checkContent(latestChecked)).toEqual([])
    expect(checkContent(addDays(earliestChecked, -5))).toEqual(
      register.map((record) => ({ kind: 'checkedAfterToday', id: record.id })),
    )
    expect(checkContent('2026-12-26', [planted({ withdrawn: true })])).toEqual([])
  })
})

describe('the exports', () => {
  test('C16 include the functions and constants and not bannedPhrases', () => {
    const names = Object.keys(content)
    for (const wanted of ['routes', 'route', 'register', 'validateRegister', 'checkContent', 'daysFrom', 'longDate']) {
      expect(names).toContain(wanted)
    }
    for (const wanted of ['checkedLine', 'handoffLines', 'linkNotWorking', 'chooseAnotherPlace']) {
      expect(names).toContain(wanted)
    }
    expect(names).not.toContain('bannedPhrases')
    expect(names).not.toContain('findBannedPhrases')
  })
})
