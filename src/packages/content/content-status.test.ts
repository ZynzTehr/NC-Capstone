// src/packages/content/content-status.test.ts
// Unit suite content-status: rows S1, S2, E1 to E5 (with E2b), M1, M2, W1 to W7 (with W3b, W4b), H1 to H5, N1, C1, C2 of ticket 29.
import { describe, expect, test } from 'vite-plus/test'
import {
  assistanceWorksheet,
  calfreshLimitsView,
  cardGuide,
  checkContent,
  countyView,
  creditReader,
  creditRoute,
  hardshipTemplate,
  isStale,
  longDate,
  register,
  route,
  routes,
  timingTemplate,
  validateRegister,
} from './index.ts'
import type { CardExampleRecord, ContentDate, ContentRecord, CountyRecord, Register, RouteRecord } from './index.ts'
import { caAlpine } from './records/counties/alpine.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'
import { shippedRegister } from './shipped-register.ts'
import { WITHDRAWN_IDS, withdrawnRegister } from './test-registers/withdrawn.ts'

const LATEST_CHECKED =
  register
    .map((record) => record.checked)
    .toSorted()
    .at(-1) ?? '2026-12-09'
const ALL_STALE_DAY =
  shippedRegister
    .map((record) => firstStaleDay(record.id))
    .toSorted()
    .at(-1) ?? '2027-01-09'

const STALE_MAINT =
  'The steps for this place were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.'
const STALE_ENTRY =
  'These links were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
const WITHDRAWN_NOTICE = 'This route is closed to new use on this site. The official sources are listed below.'
const STALE_GUIDE =
  'The questions on this page were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
const STALE_EXAMPLE =
  'The terms in this example were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official source below.'
const EXAMPLE_HISTORICAL =
  'This example is an older lead and is not confirmed as current. Its terms are not shown here. Use the official source below.'
const EXAMPLE_UNKNOWN =
  'This site does not know the current terms for this example. They are not shown here. Use the official source below.'
const EXAMPLE_CONFLICT =
  'The sources for this example disagree. Its terms are not shown here until that is cleared up. Use the official source below.'
const GUIDE_WITHDRAWN_NOTICE = 'This guide is closed to new use on this site. The official sources are listed below.'
const STALE_HARDSHIP =
  'These links and questions were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
const WITHDRAWN_HARDSHIP_NOTICE =
  'This request wording is closed to new use on this site. The official sources are listed below.'
const STALE_WORKSHEET =
  'This worksheet was last checked on {date}. That is more than 30 days ago. Check the official sources below for anything that has changed.'
const STALE_TIMING =
  'The suggested words on this page were last checked on {date}. That is more than 30 days ago. Read them again before you use them.'
const WITHDRAWN_TIMING_NOTICE = 'This request wording is closed to new use on this site.'

const warnFor = (template: string, id: string): string => template.replaceAll('{date}', longDate(checkedDate(id)))
const W_ENTRY_ELSEWHERE = warnFor(STALE_ENTRY, 'somewhere-else')
const W_GUIDE = warnFor(STALE_GUIDE, 'card-guide')
const W_EXAMPLE_JPY8 = warnFor(STALE_EXAMPLE, 'jpy8')
const W_EXAMPLE_RP = warnFor(STALE_EXAMPLE, 'release-pay')
const W_HARDSHIP = warnFor(STALE_HARDSHIP, 'hardship-request')
const W_SHEET = warnFor(STALE_WORKSHEET, 'assistance-worksheet')
const W_TIMING = warnFor(STALE_TIMING, 'timing-request')

const SHIPPED_IDS: readonly string[] = [
  'assistance-worksheet',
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
  'calfresh-limits',
  'california',
  'card-guide',
  'credit-debt',
  'credit-identity',
  'credit-protect',
  'credit-reader',
  'credit-report',
  'credit-support',
  'hardship-request',
  'jpy8',
  'release-pay',
  'somewhere-else',
  'timing-request',
]

const entryOnlyFixture: CountyRecord = {
  ...caAlpine,
  id: 'ca-fixture-entry-only',
  checked: '2026-12-03',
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

function replaceRecord(
  id: string,
  change: (record: ContentRecord) => ContentRecord,
  from: Register = shippedRegister,
): Register {
  return from.map((record) => (record.id === id ? change(record) : record))
}

function countyRecord(id: string): CountyRecord {
  const found = shippedRegister.find((record): record is CountyRecord => record.kind === 'county' && record.id === id)
  if (found === undefined) throw new Error(`missing county ${id}`)
  return found
}

function routeRecord(id: string): RouteRecord {
  const found = shippedRegister.find((record): record is RouteRecord => record.kind === 'route' && record.id === id)
  if (found === undefined) throw new Error(`missing route ${id}`)
  return found
}

function exampleRecord(id: string): CardExampleRecord {
  const found = shippedRegister.find(
    (record): record is CardExampleRecord => record.kind === 'cardExample' && record.id === id,
  )
  if (found === undefined) throw new Error(`missing cardExample ${id}`)
  return found
}

function viewOfRecord(id: string, today: ContentDate): unknown {
  const found = shippedRegister.find((record) => record.id === id)
  if (found === undefined) throw new Error(`unknown record id ${id}`)
  switch (found.kind) {
    case 'route':
      return route(id, today)
    case 'county':
      return countyView(id, today)
    case 'timingTemplate':
      return timingTemplate(today)
    case 'calfreshLimits':
      return calfreshLimitsView(today)
    case 'creditRoute':
      return creditRoute(id, today)
    case 'creditReader':
      return creditReader(today)
    case 'hardshipTemplate':
      return hardshipTemplate(today)
    case 'cardGuide':
      return cardGuide(today)
    case 'cardExample': {
      const guide = cardGuide(today)
      if (guide === null || !('examples' in guide)) return null
      return guide.examples.find((example) => example.head.id === id) ?? null
    }
    case 'worksheet':
      return assistanceWorksheet(today)
    default:
      throw new Error(`unhandled kind for ${id}`)
  }
}

describe('one freshness rule: rows S1 and S2', () => {
  test('S1 day 30 is current and day 31 is stale across month ends, year ends and leap years', () => {
    const cases: [ContentDate, ContentDate, boolean][] = [
      ['2026-11-25', '2026-12-25', false],
      ['2026-11-25', '2026-12-26', true],
      ['2026-12-25', '2027-01-24', false],
      ['2026-12-25', '2027-01-25', true],
      ['2028-01-30', '2028-02-29', false],
      ['2028-01-30', '2028-03-01', true],
      ['2027-01-30', '2027-03-01', false],
      ['2027-01-30', '2027-03-02', true],
    ]
    for (const [checked, today, expected] of cases) {
      expect(isStale(checked, today), `${checked} -> ${today}`).toBe(expected)
    }
  })

  test('S2 unreadable date is stale and today before checked is current', () => {
    expect(isStale('2026-02-30', '2026-12-02')).toBe(true)
    expect(isStale('2026-11-25', 'nope')).toBe(true)
    expect(isStale('2026-11-25', '2026-11-20')).toBe(false)
  })
})

describe('day 30 vs day 31 across record kinds: rows E1, E2, E2b, M1 and M2', () => {
  test('E1 day 30 is current across every record kind', () => {
    expect(route('california', lastCurrentDay('california'))).toMatchObject({ view: 'maintained' })
    expect(route('somewhere-else', lastCurrentDay('somewhere-else'))).toMatchObject({
      view: 'entryOnly',
      warning: null,
    })
    expect(countyView('ca-san-mateo', lastCurrentDay('ca-san-mateo'))).toMatchObject({ view: 'county', warning: null })
    expect(countyView('ca-fixture-entry-only', '2027-01-02', [entryOnlyFixture])).toMatchObject({
      view: 'county',
      rows: [],
      warning: null,
    })
    expect(assistanceWorksheet(lastCurrentDay('assistance-worksheet'))).toMatchObject({ warning: null })
    expect(timingTemplate(lastCurrentDay('timing-request'))).toMatchObject({ view: 'ready', warning: null })
    expect(hardshipTemplate(lastCurrentDay('hardship-request'))).toMatchObject({ view: 'ready', warning: null })
    const guide = cardGuide(lastCurrentDay('card-guide'))
    expect(guide).toMatchObject({ view: 'guide', warning: null })
    if (guide === null || !('examples' in guide)) throw new Error('expected guide')
    expect(guide.examples).toHaveLength(2)
    for (const example of guide.examples) expect(example).toMatchObject({ view: 'detail' })
  })

  test('E2 day 31 warns for each record kind and keeps text while newer records stay current', () => {
    const day30Sheet = assistanceWorksheet(lastCurrentDay('assistance-worksheet'))
    const day30Timing = timingTemplate(lastCurrentDay('timing-request'))
    const day30Hardship = hardshipTemplate(lastCurrentDay('hardship-request'))
    const day30Guide = cardGuide(lastCurrentDay('card-guide'))
    if (
      day30Sheet === null ||
      day30Timing === null ||
      !('roles' in day30Timing) ||
      day30Hardship === null ||
      !('reasons' in day30Hardship) ||
      day30Guide === null ||
      !('asks' in day30Guide)
    ) {
      throw new Error('expected day 30 views')
    }

    expect(route('california', lastCurrentDay('california'))).toMatchObject({ view: 'maintained' })
    expect(countyView('ca-san-mateo', lastCurrentDay('ca-san-mateo'))).toMatchObject({ view: 'county' })

    const elsewhere30 = route('somewhere-else', lastCurrentDay('somewhere-else'))
    const elsewhere31 = route('somewhere-else', firstStaleDay('somewhere-else'))
    expect(elsewhere30).toMatchObject({ view: 'entryOnly', warning: null })
    expect(elsewhere31).toMatchObject({ view: 'entryOnly', warning: W_ENTRY_ELSEWHERE })
    if (elsewhere30 === null || !('channels' in elsewhere30) || elsewhere31 === null || !('channels' in elsewhere31)) {
      throw new Error('expected entryOnly channels')
    }
    expect(elsewhere31.intro).toHaveLength(2)
    expect(elsewhere31.intro).toEqual(elsewhere30.intro)
    expect(elsewhere31.channels).toHaveLength(1)
    expect(elsewhere31.channels).toEqual(elsewhere30.channels)

    const sheet31 = assistanceWorksheet(firstStaleDay('assistance-worksheet'))
    expect(sheet31).toMatchObject({ warning: W_SHEET })
    expect(sheet31?.sections).toEqual(day30Sheet.sections)

    const timing31 = timingTemplate(firstStaleDay('timing-request'))
    expect(timing31).toMatchObject({
      view: 'ready',
      warning: W_TIMING,
      head: day30Timing.head,
      roles: day30Timing.roles,
      wording: day30Timing.wording,
      sourceNote: day30Timing.sourceNote,
    })

    const hardship31 = hardshipTemplate(firstStaleDay('hardship-request'))
    expect(hardship31).toMatchObject({
      view: 'ready',
      warning: W_HARDSHIP,
      head: day30Hardship.head,
      title: day30Hardship.title,
      intro: day30Hardship.intro,
      defaultWording: day30Hardship.defaultWording,
      reasons: day30Hardship.reasons,
      questions: day30Hardship.questions,
      otherBill: day30Hardship.otherBill,
      help: day30Hardship.help,
      cardLink: day30Hardship.cardLink,
      helpLinks: day30Hardship.helpLinks,
      sourceIndex: day30Hardship.sourceIndex,
    })

    const guide31 = cardGuide(firstStaleDay('card-guide'))
    expect(guide31).toMatchObject({ view: 'guide', warning: W_GUIDE })
    if (guide31 === null || !('asks' in guide31)) throw new Error('expected stale guide')
    expect(guide31.asks).toEqual(day30Guide.asks)
    expect(guide31.examples[0]).toMatchObject({ view: 'staleFallback', warning: W_EXAMPLE_JPY8 })
    expect(guide31.examples[1]).toMatchObject({ view: 'staleFallback', warning: W_EXAMPLE_RP })
    for (const example of guide31.examples) {
      expect(example).not.toHaveProperty('provisions')
      expect(example).not.toHaveProperty('questions')
    }
  })

  test('E2b California, San Mateo and entry-only county fixture switch cleanly on day 30 vs day 31', () => {
    expect(route('california', lastCurrentDay('california'))).toMatchObject({ view: 'maintained' })
    expect(countyView('ca-san-mateo', lastCurrentDay('ca-san-mateo'))).toMatchObject({ view: 'county' })
    expect(countyView('ca-fixture-entry-only', '2027-01-02', [entryOnlyFixture])).toMatchObject({
      view: 'county',
      rows: [],
      warning: null,
    })

    const staleCal = route('california', firstStaleDay('california'))
    expect(staleCal).toMatchObject({
      view: 'staleFallback',
      warning: warnFor(STALE_MAINT, 'california'),
    })
    if (staleCal === null || !('sourceIndex' in staleCal)) throw new Error('expected stale california')
    expect(staleCal.sourceIndex).toHaveLength(8)
    expect(staleCal.sourceIndex[0]?.id).toBe('state-calfresh')
    for (const key of ['channels', 'intro', 'proofReturn', 'beforeTrip', 'foodNow']) {
      expect(staleCal).not.toHaveProperty(key)
    }

    const staleMateo = countyView('ca-san-mateo', firstStaleDay('ca-san-mateo'))
    expect(staleMateo).toMatchObject({
      view: 'staleFallback',
      warning: warnFor(STALE_MAINT, 'ca-san-mateo'),
    })
    if (staleMateo === null || !('sourceIndex' in staleMateo)) throw new Error('expected stale san mateo')
    expect(staleMateo.sourceIndex[0]?.id).toBe('page')
    for (const key of ['rows', 'proof', 'more', 'agency', 'readNote']) {
      expect(staleMateo).not.toHaveProperty(key)
    }

    expect(countyView('ca-fixture-entry-only', '2027-01-03', [entryOnlyFixture])).toMatchObject({
      view: 'county',
      rows: [],
      warning: STALE_ENTRY.replaceAll('{date}', 'December 3 2026'),
    })
  })

  test('M1 every shipped record id is pinned and switches from current on day 30 to stale on day 31', () => {
    expect(SHIPPED_IDS).toHaveLength(73)
    expect(shippedRegister.map((record) => record.id).toSorted()).toEqual(SHIPPED_IDS)
    for (const record of shippedRegister) {
      const current = viewOfRecord(record.id, lastCurrentDay(record.id))
      const stale = viewOfRecord(record.id, firstStaleDay(record.id))
      if (record.withdrawn) {
        expect(current, `${record.id} day 30`).toMatchObject({ view: 'withdrawn', notice: WITHDRAWN_NOTICE })
        expect(stale, `${record.id} day 31`).toMatchObject({ view: 'withdrawn', notice: WITHDRAWN_NOTICE })
        continue
      }
      switch (record.kind) {
        case 'route':
          if (record.tier === 'maintainedGuide') {
            expect(current, `${record.id} day 30`).toMatchObject({ view: 'maintained' })
            expect(stale, `${record.id} day 31`).toMatchObject({
              view: 'staleFallback',
              warning: warnFor(STALE_MAINT, record.id),
            })
          } else {
            expect(current, `${record.id} day 30`).toMatchObject({ view: 'entryOnly', warning: null })
            expect(stale, `${record.id} day 31`).toMatchObject({
              view: 'entryOnly',
              warning: warnFor(STALE_ENTRY, record.id),
            })
          }
          break
        case 'county':
          expect(current, `${record.id} day 30`).toMatchObject({ view: 'county', warning: null })
          expect(stale, `${record.id} day 31`).toMatchObject({
            view: 'staleFallback',
            warning: warnFor(STALE_MAINT, record.id),
          })
          break
        case 'timingTemplate':
          expect(current, `${record.id} day 30`).toMatchObject({ view: 'ready', warning: null })
          expect(stale, `${record.id} day 31`).toMatchObject({
            view: 'ready',
            warning: warnFor(STALE_TIMING, record.id),
          })
          break
        case 'calfreshLimits':
          expect(current, `${record.id} day 30`).toMatchObject({ kind: 'current' })
          expect(stale, `${record.id} day 31`).toMatchObject({ kind: 'stale' })
          break
        case 'creditRoute':
        case 'creditReader':
          expect(current, `${record.id} day 30`).toMatchObject({ view: 'ready' })
          expect(stale, `${record.id} day 31`).toMatchObject({ view: 'staleFallback' })
          break
        case 'hardshipTemplate':
          expect(current, `${record.id} day 30`).toMatchObject({ view: 'ready', warning: null })
          expect(stale, `${record.id} day 31`).toMatchObject({
            view: 'ready',
            warning: warnFor(STALE_HARDSHIP, record.id),
          })
          break
        case 'cardGuide':
          expect(current, `${record.id} day 30`).toMatchObject({ view: 'guide', warning: null })
          expect(stale, `${record.id} day 31`).toMatchObject({
            view: 'guide',
            warning: warnFor(STALE_GUIDE, record.id),
          })
          break
        case 'cardExample':
          expect(current, `${record.id} day 30`).toMatchObject({ view: 'detail' })
          expect(stale, `${record.id} day 31`).toMatchObject({
            view: 'staleFallback',
            warning: warnFor(STALE_EXAMPLE, record.id),
          })
          break
        case 'worksheet':
          expect(current, `${record.id} day 30`).toMatchObject({ warning: null })
          expect(stale, `${record.id} day 31`).toMatchObject({ warning: warnFor(STALE_WORKSHEET, record.id) })
          break
        default: {
          const exhaustive: never = record
          throw new Error(`unhandled kind ${String(exhaustive)}`)
        }
      }
    }
    expect(() => viewOfRecord('not-in-register', LATEST_CHECKED)).toThrow()
  })

  test('M2 stale routes remain offered on the chooser and counties are not chooser entries', () => {
    for (const today of [firstStaleDay('california'), ALL_STALE_DAY]) {
      expect(routes(today).map((choice) => choice.id)).toEqual(['california', 'somewhere-else'])
    }
  })
})

describe('withdrawn records: rows E3, W1 to W7, W3b and W4b', () => {
  test('W1 withdrawnRegister is valid and flips only WITHDRAWN_IDS while register equals shippedRegister', () => {
    expect(validateRegister(withdrawnRegister)).toEqual([])
    expect(register).toBe(shippedRegister)
    const ids = new Set(shippedRegister.map((record) => record.id))
    for (const id of WITHDRAWN_IDS) expect(ids.has(id), id).toBe(true)
    expect(WITHDRAWN_IDS).toEqual(['california', 'assistance-worksheet', 'card-guide', 'hardship-request'])
    for (const [index, record] of withdrawnRegister.entries()) {
      const shipped = shippedRegister[index]
      if (shipped === undefined) throw new Error('length mismatch')
      const inList = (WITHDRAWN_IDS as readonly string[]).includes(record.id)
      expect(record.withdrawn, record.id).toBe(inList ? true : shipped.withdrawn)
      expect({ ...record, withdrawn: shipped.withdrawn }).toEqual(shipped)
    }
  })

  test('W2 withdrawn California is omitted from routes whether current or stale', () => {
    expect(routes('2026-12-03', withdrawnRegister).map((choice) => choice.id)).toEqual(['somewhere-else'])
    expect(routes(ALL_STALE_DAY, withdrawnRegister).map((choice) => choice.id)).toEqual(['somewhere-else'])
  })

  test('W3 withdrawn California returns withdrawn view with notice and 8 sources at every date', () => {
    for (const today of ['2026-12-03', lastCurrentDay('california'), firstStaleDay('california')]) {
      const res = route('california', today, withdrawnRegister)
      expect(res).toMatchObject({ view: 'withdrawn', notice: WITHDRAWN_NOTICE })
      if (res === null || !('notice' in res)) throw new Error('expected withdrawn')
      expect(res.head.status).toBe('currentGuidance')
      expect(res.sourceIndex).toHaveLength(8)
      expect(res.sourceIndex[0]?.id).toBe('state-calfresh')
      for (const key of ['channels', 'intro', 'proofReturn', 'beforeTrip', 'foodNow', 'warning']) {
        expect(res).not.toHaveProperty(key)
      }
    }
  })

  test('W3b Alameda stays active in withdrawnRegister, and a withdrawn county returns withdrawn over stale', () => {
    expect(countyView('ca-alameda', '2026-12-03', withdrawnRegister)).toMatchObject({ view: 'county' })
    expect(countyView('ca-alameda', lastCurrentDay('ca-alameda'), withdrawnRegister)).toMatchObject({ view: 'county' })
    expect(countyView('ca-alameda', firstStaleDay('ca-alameda'), withdrawnRegister)).toMatchObject({
      view: 'staleFallback',
    })

    const alameda = countyRecord('ca-alameda')
    const withdrawnCounty = countyView('ca-alameda', firstStaleDay('ca-alameda'), [{ ...alameda, withdrawn: true }])
    expect(withdrawnCounty).toMatchObject({ view: 'withdrawn', notice: WITHDRAWN_NOTICE })
    if (withdrawnCounty === null || !('notice' in withdrawnCounty)) throw new Error('expected withdrawn county')
    expect(withdrawnCounty.sourceIndex[0]?.id).toBe('page')
    expect(withdrawnCounty).not.toHaveProperty('warning')
  })

  test('W4 withdrawn worksheet, hardship and card guide win over stale while timing-request stays ready', () => {
    for (const today of ['2026-12-02', ALL_STALE_DAY]) {
      expect(assistanceWorksheet(today, withdrawnRegister)).toBeNull()

      const hardship = hardshipTemplate(today, withdrawnRegister)
      expect(hardship).toMatchObject({ view: 'withdrawn', notice: WITHDRAWN_HARDSHIP_NOTICE })
      if (hardship === null || !('notice' in hardship)) throw new Error('expected withdrawn hardship')
      expect(hardship.sourceIndex[0]?.id).toBe('cfpb-payment-difficulty')
      expect(hardship).not.toHaveProperty('warning')

      const guide = cardGuide(today, withdrawnRegister)
      expect(guide).toMatchObject({ view: 'withdrawn', notice: GUIDE_WITHDRAWN_NOTICE })
      if (guide === null || !('notice' in guide)) throw new Error('expected withdrawn guide')
      expect(guide.sourceIndex).toHaveLength(3)
      expect(guide).not.toHaveProperty('examples')
      expect(guide).not.toHaveProperty('warning')
    }
    expect(timingTemplate(lastCurrentDay('timing-request'), withdrawnRegister)).toMatchObject({
      view: 'ready',
      warning: null,
    })
    expect(timingTemplate(firstStaleDay('timing-request'), withdrawnRegister)).toMatchObject({
      view: 'ready',
      warning: W_TIMING,
    })
  })

  test('W4b planted withdrawn timing-request wins over stale and keeps authored checked line and sourceNote', () => {
    expect(timingTemplate(lastCurrentDay('timing-request'), shippedRegister)).toMatchObject({
      view: 'ready',
      warning: null,
    })
    const planted = replaceRecord('timing-request', (record) => ({ ...record, withdrawn: true }))
    for (const today of ['2026-12-02', firstStaleDay('timing-request')]) {
      const res = timingTemplate(today, planted)
      expect(res).toMatchObject({
        view: 'withdrawn',
        notice: WITHDRAWN_TIMING_NOTICE,
        head: {
          checkedLine: `Suggested words written by the site owner. Last checked ${longDate(checkedDate('timing-request'))}.`,
        },
        sourceNote:
          'Written by the site owner. No official page covers a request to a family member, a friend or someone a person lives with, so these words have no official source.',
      })
      for (const key of ['roles', 'wording', 'sourceIndex', 'warning']) {
        expect(res).not.toHaveProperty(key)
      }
    }
  })

  test('W5 withdrawn card example is omitted from cardGuide examples', () => {
    const planted = replaceRecord('jpy8', (record) => ({ ...record, withdrawn: true }))
    const guide = cardGuide('2026-12-02', planted)
    if (guide === null || !('examples' in guide)) throw new Error('expected guide')
    expect(guide.examples.map((example) => example.head.id)).toEqual(['release-pay'])
  })

  test('W6 unwithdrawn records remain untouched in withdrawnRegister', () => {
    expect(route('somewhere-else', '2026-12-03', withdrawnRegister)).toMatchObject({
      view: 'entryOnly',
      warning: null,
    })
    expect(countyView('ca-alameda', '2026-12-03', withdrawnRegister)).toMatchObject({ view: 'county' })
    const guideOpen = replaceRecord('card-guide', (record) => ({ ...record, withdrawn: false }), withdrawnRegister)
    const guide = cardGuide('2026-12-03', guideOpen)
    if (guide === null || !('examples' in guide)) throw new Error('expected guide')
    expect(guide.examples.map((example) => example.head.id)).toEqual(['jpy8', 'release-pay'])
    for (const example of guide.examples) expect(example).toMatchObject({ view: 'detail' })
  })

  test('W7 checkContent omits withdrawn records from stale problems', () => {
    const staleWithdrawn = checkContent(ALL_STALE_DAY, withdrawnRegister)
    const withdrawnIds = new Set<string>(WITHDRAWN_IDS)
    for (const id of WITHDRAWN_IDS) {
      expect(
        staleWithdrawn.some((problem) => problem.id === id),
        id,
      ).toBe(false)
    }
    expect(staleWithdrawn).toHaveLength(
      shippedRegister.filter((record) => !record.withdrawn && !withdrawnIds.has(record.id)).length,
    )
    expect(staleWithdrawn.every((problem) => problem.kind === 'stale')).toBe(true)

    const staleTimingDay = firstStaleDay('timing-request')
    expect(checkContent(staleTimingDay).filter((problem) => problem.id === 'timing-request')).toEqual([
      { kind: 'stale', id: 'timing-request', checked: checkedDate('timing-request'), daysOld: 31 },
    ])
    expect(checkContent(LATEST_CHECKED)).toEqual([])

    const allStale = checkContent(ALL_STALE_DAY)
    expect(allStale).toHaveLength(shippedRegister.filter((record) => !record.withdrawn).length)
    expect(allStale.every((problem) => problem.kind === 'stale')).toBe(true)

    const allWithdrawn = shippedRegister.map((record) => ({ ...record, withdrawn: true }))
    expect(checkContent(ALL_STALE_DAY, allWithdrawn)).toEqual([])
  })
})

describe('historical, unknown and conflict statuses: rows E4 and H1 to H5', () => {
  test('H1 historicalLead example shows notice, questions and source, never provisions', () => {
    const planted = replaceRecord('jpy8', (record) => ({ ...record, status: 'historicalLead' }))
    const guide = cardGuide('2026-12-02', planted)
    if (guide === null || !('examples' in guide)) throw new Error('expected guide')
    const jpy8 = guide.examples[0]
    expect(jpy8).toMatchObject({
      view: 'questionsOnly',
      notice: EXAMPLE_HISTORICAL,
      source: { id: 'jpy8-agreement' },
    })
    if (jpy8 === undefined || !('questions' in jpy8)) throw new Error('expected questionsOnly')
    expect(jpy8.questions).toHaveLength(5)
    expect(jpy8.questions[0]).toBe('Is this the agreement that came with my card?')
    expect(JSON.stringify(jpy8)).not.toContain('The issuer fee is zero dollars.')
    expect(jpy8).not.toHaveProperty('provisions')
  })

  test('H2 unknown example shows unknown notice, questions and source, never provisions', () => {
    const planted = replaceRecord('jpy8', (record) => ({ ...record, status: 'unknown' }))
    const guide = cardGuide('2026-12-02', planted)
    if (guide === null || !('examples' in guide)) throw new Error('expected guide')
    const jpy8 = guide.examples[0]
    expect(jpy8).toMatchObject({
      view: 'questionsOnly',
      notice: EXAMPLE_UNKNOWN,
      source: { id: 'jpy8-agreement' },
    })
    if (jpy8 === undefined || !('questions' in jpy8)) throw new Error('expected questionsOnly')
    expect(jpy8.questions).toHaveLength(5)
    expect(jpy8.questions[0]).toBe('Is this the agreement that came with my card?')
    expect(JSON.stringify(jpy8)).not.toContain('The issuer fee is zero dollars.')
    expect(jpy8).not.toHaveProperty('provisions')
  })

  test('H3 conflict example shows conflict notice for both jpy8 and release-pay', () => {
    const planted = replaceRecord(
      'release-pay',
      (record) => ({ ...record, status: 'conflict' }),
      replaceRecord('jpy8', (record) => ({ ...record, status: 'conflict' })),
    )
    const guide = cardGuide('2026-12-02', planted)
    if (guide === null || !('examples' in guide)) throw new Error('expected guide')
    expect(guide.examples[0]).toMatchObject({ view: 'questionsOnly', notice: EXAMPLE_CONFLICT })
    const rp = guide.examples[1]
    expect(rp).toMatchObject({
      view: 'questionsOnly',
      notice: EXAMPLE_CONFLICT,
      source: { id: 'release-pay-site' },
    })
    if (rp === undefined || !('questions' in rp)) throw new Error('expected questionsOnly')
    expect(rp.questions).toHaveLength(4)
    expect(rp).not.toHaveProperty('provisions')
  })

  test('H4 stale wins over conflict, and withdrawn omits the example', () => {
    const conflict = replaceRecord('jpy8', (record) => ({ ...record, status: 'conflict' }))
    const stale = cardGuide(firstStaleDay('jpy8'), conflict)
    if (stale === null || !('examples' in stale)) throw new Error('expected guide')
    expect(stale.examples[0]).toMatchObject({ view: 'staleFallback', warning: W_EXAMPLE_JPY8 })
    expect(stale.examples[0]).not.toHaveProperty('questions')
    expect(stale.examples[0]).not.toHaveProperty('provisions')

    const conflictWithdrawn = replaceRecord('jpy8', (record) => ({
      ...record,
      status: 'conflict',
      withdrawn: true,
    }))
    const omitted = cardGuide('2026-12-02', conflictWithdrawn)
    if (omitted === null || !('examples' in omitted)) throw new Error('expected guide')
    expect(omitted.examples.map((example) => example.head.id)).toEqual(['release-pay'])
  })

  test('H5 invalid route or example status is rejected by both validateRegister and checkContent', () => {
    for (const status of ['historicalLead', 'unknown', 'conflict'] as const) {
      const planted = replaceRecord('california', (record) => ({ ...record, status }))
      expect(validateRegister(planted), status).toEqual([{ kind: 'tierStatusMismatch', id: 'california' }])
      expect(checkContent(LATEST_CHECKED, planted), status).toEqual([{ kind: 'tierStatusMismatch', id: 'california' }])
    }
    const badExample = replaceRecord('jpy8', (record) => ({ ...record, status: 'directoryEntry' }))
    expect(validateRegister(badExample)).toEqual([{ kind: 'exampleStatus', id: 'jpy8' }])
    expect(checkContent(LATEST_CHECKED, badExample)).toEqual([{ kind: 'exampleStatus', id: 'jpy8' }])
  })
})

describe('no place/brand selection and unreadable dates: rows E5, N1, C1 and C2', () => {
  test('N1 extra matching state or programName records do not alter cardGuide, and cardGuide takes date only', () => {
    const extraRoute: RouteRecord = { ...routeRecord('california'), id: 'california-copy' }
    const extraExample: CardExampleRecord = { ...exampleRecord('jpy8'), id: 'jpy8-copy' }
    expect(cardGuide('2026-12-02', [...shippedRegister, extraRoute, extraExample])).toEqual(cardGuide('2026-12-02'))
    expect(cardGuide.length).toBe(1)
  })

  test('C1 and C2 unreadable checked date reports badCheckedDate once with no stale or checkedAfterToday', () => {
    const planted = replaceRecord('california', (record) => ({ ...record, checked: '2026-02-30' }))
    expect(checkContent(LATEST_CHECKED, planted)).toEqual([{ kind: 'badCheckedDate', id: 'california' }])
  })
})
