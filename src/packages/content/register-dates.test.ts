// src/packages/content/register-dates.test.ts
// Unit suite register-dates: rows D1 to D9 of ticket 32. This file writes dates on purpose.
import { describe, expect, test } from 'vite-plus/test'
import { countyView, daysFrom, hardshipTemplate, register, route } from './index.ts'
import type { Register } from './index.ts'
import { californiaRecord } from './records/california.ts'
import { addDays, checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

const twoRecords: Register = [
  { ...californiaRecord, id: 'first', checked: '2026-12-09' },
  { ...californiaRecord, id: 'second', checked: '2026-12-10' },
]

describe('addDays', () => {
  test('D1 thirty days and thirty one days after 2026-12-09', () => {
    expect(addDays('2026-12-09', 30)).toBe('2027-01-08')
    expect(addDays('2026-12-09', 31)).toBe('2027-01-09')
  })

  test('D2 the dates Part A removes from the tests', () => {
    expect(addDays('2026-11-25', 30)).toBe('2026-12-25')
    expect(addDays('2026-11-25', 31)).toBe('2026-12-26')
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
    for (const id of ['california', 'ca-alameda', 'hardship-request']) {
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
    expect(lastCurrentDay('first', twoRecords)).toBe('2027-01-08')
    expect(firstStaleDay('first', twoRecords)).toBe('2027-01-09')
    expect(lastCurrentDay('second', twoRecords)).toBe('2027-01-09')
    expect(firstStaleDay('second', twoRecords)).toBe('2027-01-10')
  })

  test('D8 every shipped record is 30 days old on its last current day and 31 on its first stale day', () => {
    expect(register.length).toBeGreaterThan(0)
    for (const record of register) {
      expect(daysFrom(record.checked, lastCurrentDay(record.id)), record.id).toBe(30)
      expect(daysFrom(record.checked, firstStaleDay(record.id)), record.id).toBe(31)
    }
  })

  test('D9 the views change on the day the helper names', () => {
    expect(route('california', lastCurrentDay('california'))).toMatchObject({ view: 'maintained' })
    expect(route('california', firstStaleDay('california'))).toMatchObject({ view: 'staleFallback' })
    expect(countyView('ca-alameda', lastCurrentDay('ca-alameda'))).toMatchObject({ view: 'county' })
    expect(countyView('ca-alameda', firstStaleDay('ca-alameda'))).toMatchObject({ view: 'staleFallback' })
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
