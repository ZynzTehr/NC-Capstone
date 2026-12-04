// src/packages/content/timing-template.test.ts
// Unit suite timing-template: rows C1 to C3, C5 to C7 and C10 of ticket 17.
// C10 repeats ticket 39's check of `isStale` on the four dates the row names.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import * as content from './index.ts'
import { isStale, longDate, register, timingRequestWords, timingTemplate, validateRegister } from './index.ts'
import type { Register, TimingTemplateRecord } from './index.ts'
import { timingTemplateRecord } from './records/timing-template.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

// The same walk as the banned-phrase test: arrays and objects, skipping the keys that hold no wording.
const SKIPPED_KEYS = ['id', 'url', 'primarySource', 'kind', 'status', 'tier', 'checked', 'owner', 'view']
function collectStrings(value: unknown, key = ''): string[] {
  if (typeof value === 'function' || SKIPPED_KEYS.includes(key)) return []
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap((item) => collectStrings(item, key))
  if (typeof value === 'object' && value !== null)
    return Object.entries(value).flatMap(([childKey, child]) => collectStrings(child, childKey))
  return []
}

const planted = (change: Partial<TimingTemplateRecord>): TimingTemplateRecord => ({
  ...timingTemplateRecord,
  ...change,
})
const kinds = (list: Register) => validateRegister(list).map((problem) => problem.kind)

const STALE_WARNING = `The suggested words on this page were last checked on ${longDate(checkedDate('timing-request'))}. That is more than 30 days ago. Read them again before you use them.`
const CHECKED_LINE = `Suggested words written by the site owner. Last checked ${longDate(checkedDate('timing-request'))}.`
const STATEMENT =
  'Written by the site owner. No official page covers a request to a family member, a friend or someone a person lives with, so these words have no official source.'

describe('the timing template', () => {
  test('C1 a fresh view is ready with four roles in order', () => {
    const view = timingTemplate('2026-12-02')
    expect(view).not.toBeNull()
    if (view === null || !('roles' in view)) throw new Error('not a ready view')
    expect(view.warning).toBeNull()
    expect(view.roles).toEqual([
      { id: 'family', label: 'A family member' },
      { id: 'household', label: 'Someone I live with' },
      { id: 'friend', label: 'A friend' },
      { id: 'other', label: 'Someone else' },
    ])
  })

  test('C2 the banned-phrase walk reaches the record and the words and finds none', () => {
    const strings = collectStrings(content)
    expect(register.some((record) => record.id === 'timing-request')).toBe(true)
    for (const wanted of [
      'Someone I live with',
      timingRequestWords.intro,
      timingRequestWords.zeroIfAgreed,
      content.timingRejectionWords.timingCostDaily,
      STATEMENT,
    ]) {
      expect(strings).toContain(wanted)
    }
    for (const text of strings) expect(findBannedPhrases(text)).toEqual([])
  })

  test('C3 the placeholders, the digits, the lines, the lengths and the zero lines', () => {
    const { split, move } = timingTemplateRecord.wording
    const found = new Set([...(split + move).matchAll(/\{[a-z]+\}/g)].map((match) => match[0]))
    expect([...found].toSorted()).toEqual(['{first}', '{later}', '{original}', '{rest}', '{total}'])
    for (const text of [split, move]) {
      expect(text).not.toMatch(/\d/)
      expect(text).not.toContain('\n')
      expect(text.length).toBeLessThan(600)
    }
    for (const text of [timingRequestWords.zeroIfAgreed, timingRequestWords.zeroInEffect]) {
      for (const word of ['safe', 'covered', 'fine', 'savings']) expect(text.toLowerCase()).not.toContain(word)
    }
  })

  test('C5 the record, value for value, with no link and no primary source', () => {
    const record = timingTemplateRecord
    expect(record.kind).toBe('timingTemplate')
    expect(record.id).toBe('timing-request')
    expect(record.version).toBe(1)
    expect(record.owner).toBe('project owner')
    expect(record.checked).toBe(checkedDate('timing-request'))
    expect(record.status).toBe('directoryEntry')
    expect(record.tier).toBe('entryOnly')
    expect(record.withdrawn).toBe(false)
    expect(record.source).toEqual({ kind: 'authored', statement: STATEMENT })
    expect('links' in record).toBe(false)
    expect('primarySource' in record).toBe(false)
    expect(record.source.statement).toContain('Written by the site owner')
    expect(record.source.statement).not.toContain('https')
  })

  test('C6 the shipped register is clean and each planted fault gives its own problem', () => {
    expect(validateRegister()).toEqual([])
    expect(kinds([planted({ roles: [{ id: 'family', label: '  ' }] })])).toEqual(['emptyText'])
    expect(kinds([planted({ roles: [] })])).toEqual(['emptyText'])
    expect(kinds([planted({ wording: { ...timingTemplateRecord.wording, split: ' ' } })])).toEqual(['emptyText'])
    expect(kinds([planted({ source: { kind: 'authored', statement: '' } })])).toEqual(['emptyText'])
    expect(kinds([planted({ tier: 'maintainedGuide' })])).toEqual(['tierStatusMismatch'])
    expect(kinds([planted({ id: 'Timing_Request' })])).toEqual(['badId'])
    expect(kinds([timingTemplateRecord, timingTemplateRecord])).toEqual(['duplicateId'])
    const all = kinds([planted({ roles: [] }), planted({ id: 'other-one', tier: 'maintainedGuide' })])
    for (const problem of ['primarySourceMissing', 'badUrl', 'linkMissing', 'duplicateLinkId']) {
      expect(all).not.toContain(problem)
    }
  })

  test('C7 the stale warning from the 31st day, the withdrawn view and the empty register', () => {
    const fresh = timingTemplate(lastCurrentDay('timing-request'))
    const stale = timingTemplate(firstStaleDay('timing-request'))
    if (fresh === null || stale === null || !('roles' in fresh) || !('roles' in stale)) throw new Error('not ready')
    expect(fresh.warning).toBeNull()
    expect(stale.warning).toBe(STALE_WARNING)
    expect(stale.roles).toEqual(fresh.roles)
    expect(stale.wording).toEqual(fresh.wording)
    for (const view of [fresh, stale]) {
      expect(view.head.checkedLine).toBe(CHECKED_LINE)
      expect(view.sourceNote).toBe(STATEMENT)
    }
    const withdrawn = [planted({ withdrawn: true })]
    for (const today of [lastCurrentDay('timing-request'), firstStaleDay('timing-request')]) {
      const view = timingTemplate(today, withdrawn)
      if (view === null || !('notice' in view)) throw new Error('not a withdrawn view')
      expect(view.notice).toBe('This request wording is closed to new use on this site.')
      expect('roles' in view).toBe(false)
    }
    expect(timingTemplate('2026-12-02', [])).toBeNull()
  })

  test('C10 isStale on the four dates', () => {
    expect(isStale('2026-11-25', '2026-12-25')).toBe(false)
    expect(isStale('2026-11-25', '2026-12-26')).toBe(true)
    expect(isStale('2026-02-30', '2026-12-02')).toBe(true)
    expect(isStale('2026-11-25', '2026-11-20')).toBe(false)
  })
})
