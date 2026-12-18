// src/content/register-dates.test.ts
// Unit suite register-dates: rows D1 to D9 (90-day freshness window per ADR 0005). This file writes dates on purpose.
import { describe, expect, test } from 'vite-plus/test'
import { daysFrom, hardshipTemplate, register, route } from './index.ts'
import type { Register } from './index.ts'
import { californiaRecord } from './records/california.ts'
import { addDays, checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

const twoRecords: Register = [
  { ...californiaRecord, id: 'first', checked: '2026-12-09' },
  { ...californiaRecord, id: 'second', checked: '2026-12-10' },
]

describe('addDays', () => {
  test('D1 ninety days and ninety one days after 2026-12-09', () => {
    expect(addDays('2026-12-09', 90)).toBe('2027-03-09')
    expect(addDays('2026-12-09', 91)).toBe('2027-03-10')
  })

  test('D2 the dates Part A removes from the tests', () => {
    expect(addDays('2026-11-25', 90)).toBe('2027-02-23')
    expect(addDays('2026-11-25', 91)).toBe('2027-02-24')
  })

  test('D3 a year end, a leap day and a negative number of days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-09', -5)).toBe('2026-12-04')
  })

  test('D4 a value that is not a real date throws', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow('not a date: 2026-02-30')
    expect(() => addDays('nope', 1)).toThrow('not a date: nope')
  })
})

describe('checkedDate', () => {
  test('D5 the checked field of the shipped record', () => {
    for (const id of ['california', 'somewhere-else', 'hardship-request']) {
      const record = register.find((candidate) => candidate.id === id)
      expect(record, id).toBeDefined()
      expect(checkedDate(id)).toBe(record?.checked)
    }
  })

  test('D6 an id that no record has throws', () => {
    expect(() => checkedDate('no-such-record')).toThrow('no record named no-such-record')
  })
})

describe('lastCurrentDay and firstStaleDay', () => {
  test('D7 a two-record register', () => {
    expect(lastCurrentDay('first', twoRecords)).toBe('2027-03-09')
    expect(firstStaleDay('first', twoRecords)).toBe('2027-03-10')
    expect(lastCurrentDay('second', twoRecords)).toBe('2027-03-10')
    expect(firstStaleDay('second', twoRecords)).toBe('2027-03-11')
  })

  test('D8 every shipped record is 90 days old on its last current day and 91 on its first stale day', () => {
    expect(register.length).toBeGreaterThan(0)
    for (const record of register) {
      expect(daysFrom(record.checked, lastCurrentDay(record.id)), record.id).toBe(90)
      expect(daysFrom(record.checked, firstStaleDay(record.id)), record.id).toBe(91)
    }
  })

  test('D9 the views change on the day the helper names', () => {
    expect(route('california', lastCurrentDay('california'))).toMatchObject({ view: 'maintained' })
    expect(route('california', firstStaleDay('california'))).toMatchObject({ view: 'staleFallback' })
    expect(route('somewhere-else', lastCurrentDay('somewhere-else'))).toMatchObject({
      view: 'entryOnly',
      warning: null,
    })
    const elsewhere = route('somewhere-else', firstStaleDay('somewhere-else'))
    expect(elsewhere).toMatchObject({ view: 'entryOnly' })
    expect(elsewhere !== null && 'warning' in elsewhere ? elsewhere.warning : null).not.toBeNull()
    expect(hardshipTemplate(lastCurrentDay('hardship-request'))).toMatchObject({ view: 'ready', warning: null })
    const stale = hardshipTemplate(firstStaleDay('hardship-request'))
    expect(stale).toMatchObject({ view: 'ready' })
    expect(stale !== null && 'warning' in stale ? stale.warning : null).not.toBeNull()
  })
})
