// src/packages/content/california-zips.test.ts
// Unit suite california-zips: rows ZP1 to ZP12 of ticket 39. Every expected value is a literal from the ticket.
import { describe, expect, test } from 'vite-plus/test'
import { californiaZipTable } from './california-zips.ts'
import { californiaRecords, lookupZip, zipTableSource } from './index.ts'

const zips = californiaZipTable.zips
const SOURCE =
  'US Census Bureau, 2020 ZCTA to County Relationship File (tab20_zcta520_county20_natl.txt), filtered to California (state FIPS 06). ZCTAs approximate USPS ZIP codes; PO-box-only ZIPs are absent. Areas with codes outside 90001 to 96162 and county entries with a land share of 0.0 are left out.'

describe('the table', () => {
  test('ZP1 1802 ZIP areas', () => {
    expect(Object.keys(zips)).toHaveLength(1802)
  })

  test('ZP2 each ZIP lies in one to four counties', () => {
    const counts = Object.values(zips).map((counties) => counties.length)
    for (const count of counts) {
      expect(count).toBeGreaterThanOrEqual(1)
      expect(count).toBeLessThanOrEqual(4)
    }
    expect(counts.filter((count) => count === 1)).toHaveLength(1637)
    expect(counts.filter((count) => count === 2)).toHaveLength(148)
    expect(counts.filter((count) => count === 3)).toHaveLength(16)
    expect(counts.filter((count) => count === 4)).toHaveLength(1)
    expect(counts.filter((count) => count > 1)).toHaveLength(165)
    expect(zips['93252']).toHaveLength(4)
  })

  test('ZP3 the county ids are the 58 county records and no other', () => {
    const used = new Set(Object.values(zips).flat())
    const wanted = californiaRecords.filter((record) => record.kind === 'county').map((record) => record.id)
    expect(wanted).toHaveLength(58)
    expect([...used].toSorted()).toEqual(wanted.toSorted())
  })

  test('ZP4 every key is five ASCII digits from 90001 to 96161', () => {
    const keys = Object.keys(zips).toSorted()
    for (const key of keys) {
      expect(key).toMatch(/^[0-9]{5}$/)
      expect(Number(key)).toBeGreaterThanOrEqual(90001)
      expect(Number(key)).toBeLessThanOrEqual(96162)
    }
    expect(keys[0]).toBe('90001')
    expect(keys.at(-1)).toBe('96161')
  })

  test('ZP5 the source line, the link, the version, the owner and the date', () => {
    expect(californiaZipTable.source).toBe(SOURCE)
    expect(californiaZipTable.link.url.startsWith('https://')).toBe(true)
    expect(californiaZipTable.link.url).toBe(
      'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt',
    )
    expect(californiaZipTable.version).toBe(1)
    expect(californiaZipTable.owner).toBe('project owner')
    expect(californiaZipTable.checked).toBe('2026-12-03')
  })

  test('ZP12 the sliver entries are left out, and no ZIP lists a county twice', () => {
    expect(zips['92320']).toEqual(['ca-riverside'])
    expect(zips['95304']).toEqual(['ca-san-joaquin'])
    expect(zips['95678']).toEqual(['ca-placer'])
    for (const [zip, counties] of Object.entries(zips)) expect(new Set(counties).size, zip).toBe(counties.length)
  })
})

describe('lookupZip', () => {
  test('ZP6 one county', () => {
    expect(lookupZip('94401')).toEqual({ kind: 'one', zip: '94401', county: 'ca-san-mateo' })
    expect(lookupZip('94010')).toEqual({ kind: 'one', zip: '94010', county: 'ca-san-mateo' })
  })

  test('ZP7 several, the larger land share first', () => {
    expect(lookupZip('96161')).toEqual({ kind: 'several', zip: '96161', counties: ['ca-nevada', 'ca-placer'] })
    expect(lookupZip('93252')).toEqual({
      kind: 'several',
      zip: '93252',
      counties: ['ca-ventura', 'ca-kern', 'ca-santa-barbara', 'ca-san-luis-obispo'],
    })
  })

  test('ZP8 three and two counties', () => {
    expect(lookupZip('93210')).toEqual({
      kind: 'several',
      zip: '93210',
      counties: ['ca-fresno', 'ca-monterey', 'ca-san-benito'],
    })
    expect(lookupZip('90265')).toEqual({ kind: 'several', zip: '90265', counties: ['ca-los-angeles', 'ca-ventura'] })
  })

  test('ZP9 five digits that are not in the table are unknown', () => {
    for (const zip of [
      '90000',
      '10001',
      '00000',
      '94101',
      '94119',
      '89010',
      '89019',
      '89060',
      '89061',
      '89439',
      '97635',
    ]) {
      expect(lookupZip(zip)).toEqual({ kind: 'unknown', zip })
    }
    expect(Object.hasOwn(zips, '94101')).toBe(false)
    expect(Object.hasOwn(zips, '94119')).toBe(false)
  })

  test('ZP10 anything but exactly five ASCII digits is incomplete, and nothing is trimmed', () => {
    for (const text of ['', '9440', '944011', 'abcde', ' 94401', '94401 ', '9440a', '９４４０１', '94401\n']) {
      expect(lookupZip(text)).toEqual({ kind: 'incomplete' })
    }
  })

  test('the lookup returns a copy, so a caller cannot change the table', () => {
    const found = lookupZip('96161')
    if (found.kind !== 'several') throw new Error('expected several')
    found.counties.push('ca-alpine')
    expect(lookupZip('96161')).toEqual({ kind: 'several', zip: '96161', counties: ['ca-nevada', 'ca-placer'] })
  })
})

describe('zipTableSource', () => {
  test('ZP11 the id, the version, the date, the source and the link', () => {
    expect(zipTableSource.id).toBe('california-zip-table')
    expect(zipTableSource.version).toBe(1)
    expect(zipTableSource.checked).toBe('2026-12-03')
    expect(zipTableSource.source).toBe(californiaZipTable.source)
    expect(zipTableSource.link).toEqual(californiaZipTable.link)
    expect(zipTableSource.link.url.startsWith('https://')).toBe(true)
    expect(zipTableSource.link.url).not.toContain('?')
  })
})
