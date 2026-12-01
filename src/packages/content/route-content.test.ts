// src/packages/content/route-content.test.ts
// Unit suite route-content: rows C1 to C13, C15 and C16, with rows R1 to R11 of ticket 08 in place of C2, C3, C4 and parts of C13.
import { describe, expect, test } from 'vite-plus/test'
import * as content from './index.ts'
import { checkContent, daysFrom, isContentDate, longDate, register, route, routes, validateRegister } from './index.ts'
import type { Channel, RouteRecord } from './index.ts'

const ADDRESS_DIRECTORY = 'https://www.usa.gov/state-social-services'
const ADDRESS_FOOD = 'https://www.usa.gov/emergency-food-assistance'
const SM_APPLY = 'https://www.smcgov.org/hsa/apply-calfresh'
const SM_VERIFY = 'https://www.smcgov.org/hsa/submit-verifications'
const SM_OFFICES = 'https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices'
const SECOND_HARVEST = 'https://www.shfb.org/get-food/'
const IN_SNAP = 'https://www.in.gov/fssa/dfr/snap-food-assistance/'
const IN_FORMS = 'https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms'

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
const kinds = (list: RouteRecord[]) => validateRegister(list).map((problem) => problem.kind)

describe('the shipped register', () => {
  test('C1 validateRegister finds nothing', () => {
    expect(validateRegister()).toEqual([])
  })

  test('R1 the register holds three records, in order', () => {
    expect(validateRegister()).toEqual([])
    expect(register.map((record) => record.id)).toEqual(['san-mateo', 'indiana', 'somewhere-else'])
    for (const record of register) {
      expect(record).toMatchObject({
        version: 1,
        checked: '2026-11-25',
        withdrawn: false,
        owner: 'project owner',
        tier: record.id === 'somewhere-else' ? 'entryOnly' : 'maintainedGuide',
        status: record.id === 'somewhere-else' ? 'directoryEntry' : 'currentGuidance',
      })
    }
    expect(register.map((record) => record.primarySource)).toEqual(['sm-apply', 'in-snap', 'state-directory'])
  })

  test('R2 holds exactly the eight addresses', () => {
    const addresses = register.flatMap((record) => record.links.map((link) => link.url))
    expect(addresses.toSorted()).toEqual(
      [
        SM_APPLY,
        SM_VERIFY,
        SM_OFFICES,
        SECOND_HARVEST,
        IN_SNAP,
        IN_FORMS,
        ADDRESS_FOOD,
        ADDRESS_DIRECTORY,
        ADDRESS_FOOD,
      ].toSorted(),
    )
    expect(new Set(addresses).size).toBe(8)
  })

  test('R8 and C15 no text string of any record holds a digit', () => {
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
    collect(register, '')
    expect(texts.length).toBeGreaterThan(5)
    for (const text of texts) expect(text).not.toMatch(/\d/)
  })
})

describe('routes and route', () => {
  test('R3 routes lists three choices', () => {
    const list = routes('2026-12-02')
    expect(list.map((choice) => choice.id)).toEqual(['san-mateo', 'indiana', 'somewhere-else'])
    expect(list[0]).toMatchObject({
      place: 'San Mateo County, California',
      program: 'CalFresh',
      tierHeading: 'Reviewed application navigation',
    })
    expect(list[1]).toMatchObject({ place: 'Indiana', program: 'SNAP', tierHeading: 'Reviewed application navigation' })
    expect(list[2]).toEqual({
      id: 'somewhere-else',
      place: 'Somewhere else',
      program: null,
      tierHeading: 'Official starting point only',
      lines: [
        'Open the USAGov state agency directory. Local steps are not reviewed here.',
        'This choice also covers every other California county.',
      ],
    })
  })

  test('R4 route gives the San Mateo view', () => {
    const result = route('san-mateo', '2026-12-02')
    if (result === null || !('channels' in result) || !('proofReturn' in result)) throw new Error('expected maintained')
    expect(result).toMatchObject({ view: 'maintained' })
    expect(result.channels.map((channel) => channel.id)).toEqual(['online', 'mail', 'phone', 'fax', 'in-person'])
    for (const channel of result.channels) expect(channel.link.url).toBe(SM_APPLY)
    expect(result.proofReturn?.heading).toBe('If the county asks for proof')
    expect(result.proofReturn?.lines).toHaveLength(7)
    expect(result.proofReturn?.links.map((link) => link.url)).toEqual([SM_VERIFY, SM_OFFICES])
    expect(result.beforeTrip).toHaveLength(3)
    expect(result.foodNow.link.url).toBe(SECOND_HARVEST)
    expect(result.sourceIndex).toHaveLength(4)
    expect(result.sourceIndex[0]?.id).toBe('sm-apply')
    expect(result.head.checkedLine).toBe('Official sources checked November 25 2026.')
  })

  test('R5 route gives the Indiana view', () => {
    const result = route('indiana', '2026-12-02')
    if (result === null || !('channels' in result)) throw new Error('expected channels')
    expect(result).toMatchObject({ view: 'maintained' })
    expect(result.channels.map((channel) => channel.id)).toEqual(['online', 'paper-form', 'in-person'])
    expect(result.channels.map((channel) => channel.link.url)).toEqual([IN_SNAP, IN_FORMS, IN_SNAP])
    expect(result.foodNow.link.url).toBe(ADDRESS_FOOD)
    expect(result.sourceIndex).toHaveLength(3)
    expect(result.sourceIndex[0]?.id).toBe('in-snap')
  })

  test('R6 Indiana carries no proof-return detail', () => {
    const record = register.find((candidate) => candidate.id === 'indiana')
    expect(record?.proofReturn).toBeNull()
    const view = route('indiana', '2026-12-02')
    expect(view !== null && 'proofReturn' in view ? view.proofReturn : null).toBeNull()
    const text = JSON.stringify({ ...record, links: undefined }).toLowerCase()
    for (const word of ['envelope', 'fax', 'upload', 'verification address', 'postage', 'regional office']) {
      expect(text).not.toContain(word)
    }
  })

  test('R7 no county inherits San Mateo, and San Mateo holds nothing of Indiana', () => {
    for (const id of ['indiana', 'somewhere-else']) {
      for (const word of ['san mateo', 'smcgov', 'calfresh', 'benefitscal', 'second harvest', 'shfb']) {
        expect(recordText(id)).not.toContain(word)
      }
    }
    for (const word of ['in.gov', 'indiana']) expect(recordText('san-mateo')).not.toContain(word)
  })

  test('R9 San Mateo is current on day 30 and a fallback on day 31', () => {
    expect(route('san-mateo', '2026-12-25')).toMatchObject({ view: 'maintained' })
    const stale = route('san-mateo', '2026-12-26')
    expect(stale).toMatchObject({
      view: 'staleFallback',
      warning:
        'The steps for this place were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
    })
    expect(stale !== null && 'sourceIndex' in stale ? stale.sourceIndex : []).toHaveLength(4)
    for (const key of ['channels', 'proofReturn', 'beforeTrip', 'foodNow']) expect(stale).not.toHaveProperty(key)
  })

  test('C5 route gives the entry-only view', () => {
    const result = route('somewhere-else', '2026-12-02')
    expect(result).toMatchObject({ view: 'entryOnly', warning: null })
    if (result === null || !('channels' in result)) throw new Error('expected channels')
    expect(result.head.checkedLine).toBe('Official sources checked November 25 2026.')
    expect(result.channels).toHaveLength(1)
    expect(result.channels[0]?.id).toBe('directory')
    expect(result.channels[0]?.link.url).toBe(ADDRESS_DIRECTORY)
    expect(result.foodNow.link.url).toBe(ADDRESS_FOOD)
    expect(result.sourceIndex.map((link) => link.id)).toEqual(['state-directory', 'emergency-food'])
  })

  test('C6 day 30 is current and day 31 warns but keeps the text', () => {
    expect(route('somewhere-else', '2026-12-25')).toMatchObject({ view: 'entryOnly', warning: null })
    const stale = route('somewhere-else', '2026-12-26')
    expect(stale).toMatchObject({
      view: 'entryOnly',
      warning:
        'These links were last checked on November 25 2026. That is more than 30 days ago. The official pages may have changed.',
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
  test('R10 and C13 report a stale record, never a withdrawn one, and a date after today', () => {
    expect(checkContent('2026-12-25')).toEqual([])
    const ids = ['san-mateo', 'indiana', 'somewhere-else']
    expect(checkContent('2026-12-26')).toEqual(
      ids.map((id) => ({ kind: 'stale', id, checked: '2026-11-25', daysOld: 31 })),
    )
    expect(checkContent('2026-12-26', [planted({ withdrawn: true })])).toEqual([])
    expect(checkContent('2026-11-20')).toEqual(ids.map((id) => ({ kind: 'checkedAfterToday', id })))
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
