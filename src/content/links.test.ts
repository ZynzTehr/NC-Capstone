// src/content/links.test.ts
// Unit suite links: rows CV13 and CV14 (90-day freshness window and statewide California links per ADR 0005).
import { describe, expect, test } from 'vite-plus/test'
import { californiaRecord } from './records/california.ts'
import { somewhereElse } from './records/somewhere-else.ts'
import { isStale, linkOf, longDate, route, sourceIndexOf } from './index.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

describe('isStale', () => {
  test('CV13 day 90 is current, day 91 is stale, a date that is not real is stale, a date ahead is current', () => {
    expect(isStale('2026-11-25', '2027-02-23')).toBe(false)
    expect(isStale('2026-11-25', '2027-02-24')).toBe(true)
    expect(isStale('2026-02-30', '2026-12-02')).toBe(true)
    expect(isStale('2026-11-25', '2026-11-20')).toBe(false)
  })

  test('CV13 route reads the shared check', () => {
    expect(route('somewhere-else', lastCurrentDay('somewhere-else'))).toMatchObject({
      view: 'entryOnly',
      warning: null,
    })
    expect(route('somewhere-else', firstStaleDay('somewhere-else'))).toMatchObject({
      view: 'entryOnly',
      warning: `These links were last checked on ${longDate(checkedDate('somewhere-else'))}. That is more than 90 days ago. The official pages may have changed.`,
    })
  })
})

describe('linkOf and sourceIndexOf', () => {
  test('CV14 linkOf finds a link and throws for one that is not there', () => {
    expect(linkOf(californiaRecord, 'state-calfresh')).toEqual({
      id: 'state-calfresh',
      label: 'California CalFresh: how to apply',
      url: 'https://calfresh.dss.ca.gov/food/index.html',
    })
    expect(() => linkOf(californiaRecord, 'nope')).toThrow('california: link nope is not in the record')
  })

  test('CV14 sourceIndexOf holds every link once, the primary source first and the rest in written order', () => {
    expect(sourceIndexOf(californiaRecord).map((link) => link.id)).toEqual([
      'state-calfresh',
      'benefitscal',
      'getcalfresh',
      'cdss-letter',
      'cf285',
      'county-list',
      'office-finder',
      'food-banks',
      'food-source',
    ])
    expect(sourceIndexOf(somewhereElse).map((link) => link.id)).toEqual(['state-directory', 'emergency-food'])
    const swapped = { ...somewhereElse, primarySource: 'emergency-food' }
    expect(sourceIndexOf(swapped).map((link) => link.id)).toEqual(['emergency-food', 'state-directory'])
  })
})
