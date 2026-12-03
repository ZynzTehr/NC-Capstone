// scripts/check-content-options.test.ts
// Rows RC11 and RC12 of ticket 41. The expected values are the ticket's own literals.
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vite-plus/test'
import { californiaRecords, register, type Register } from '../src/packages/content/index.ts'
import { dueLine, dueRows, parseArgs, runCheckContent } from './check-content-options.ts'

const base = californiaRecords.find((record) => record.id === 'california')
if (base === undefined) throw new Error('the statewide record is missing')
const CALIFORNIA_IDS = new Set(californiaRecords.map((record) => record.id))
const californiaOnly = (rows: ReturnType<typeof dueRows>) => rows.filter((row) => CALIFORNIA_IDS.has(row.id))

describe('RC11 dueRows and dueLine', () => {
  const cases = [
    { today: '2026-12-23', daysLeft: 10, due: false, line: 'ca-alameda  2026-12-03  2027-01-02  10 days left' },
    { today: '2026-12-24', daysLeft: 9, due: true, line: 'ca-alameda  2026-12-03  2027-01-02  9 days left  DUE' },
    { today: '2027-01-02', daysLeft: 0, due: true, line: 'ca-alameda  2026-12-03  2027-01-02  0 days left  DUE' },
    { today: '2027-01-03', daysLeft: -1, due: true, line: 'ca-alameda  2026-12-03  2027-01-02  -1 days left  DUE' },
  ]

  for (const { today, daysLeft, due, line } of cases) {
    test(`RC11 shipped register on ${today}`, () => {
      const rows = dueRows(register, today)
      expect(rows).toHaveLength(register.length)
      expect(new Set(rows.map((row) => row.id)).size).toBe(register.length)
      const california = californiaOnly(rows)
      expect(california).toHaveLength(59)
      for (const row of california) {
        expect(row.checked).toBe('2026-12-03')
        expect(row.lastCurrent).toBe('2027-01-02')
        expect(row.daysLeft).toBe(daysLeft)
        expect(row.due).toBe(due)
      }
      expect(california[0]?.id).toBe('california')
      expect(california[1]?.id).toBe('ca-alameda')
      const alameda = rows.find((row) => row.id === 'ca-alameda')
      expect(alameda === undefined ? '' : dueLine(alameda)).toBe(line)
    })

    test(`RC11 every record is marked only by its own days left on ${today}`, () => {
      for (const row of dueRows(register, today)) expect(row.due).toBe(row.daysLeft <= 9)
    })

    test(`RC11 fewest days left first on ${today}`, () => {
      const left = dueRows(register, today).map((row) => row.daysLeft)
      expect(left).toEqual(left.toSorted((a, b) => a - b))
    })
  }

  test('RC11 a tie keeps register order', () => {
    const ids = californiaOnly(dueRows(register, '2026-12-24')).map((row) => row.id)
    expect(ids).toEqual(californiaRecords.map((record) => record.id))
  })

  test('RC11 a two-record register', () => {
    const two: Register = [
      { ...base, id: 'first', checked: '2026-12-03' },
      { ...base, id: 'second', checked: '2026-12-20' },
    ]
    const rows = dueRows(two, '2026-12-24')
    expect(rows.map((row) => row.daysLeft)).toEqual([9, 26])
    expect(rows.map((row) => row.lastCurrent)).toEqual(['2027-01-02', '2027-01-19'])
    expect(rows.map((row) => row.due)).toEqual([true, false])
  })

  test('RC11 a child process lists one line for each record and exits 0', () => {
    const run = spawnSync('node', ['scripts/check-content.ts', '--due', '--today=2026-12-24'], { encoding: 'utf8' })
    const output = `${run.stdout}${run.stderr}`
    expect(output).not.toMatch(/ERR_/)
    expect(run.status).toBe(0)
    const lines = run.stdout.split('\n').filter((line) => line !== '')
    expect(lines).toHaveLength(register.length)
    expect(lines).toContain('ca-alameda  2026-12-03  2027-01-02  9 days left  DUE')
  })
})

describe('RC12 runCheckContent', () => {
  test('RC12 --today before day 31 passes on the last current day and the day before', () => {
    expect(runCheckContent(['--today=2026-12-24'], californiaRecords, '2026-12-01')).toEqual({
      code: 0,
      out: ['check-content: the register is current on 2026-12-24'],
      err: [],
    })
    expect(runCheckContent(['--today=2027-01-02'], californiaRecords, '2026-12-01')).toEqual({
      code: 0,
      out: ['check-content: the register is current on 2027-01-02'],
      err: [],
    })
  })

  test('RC12 --today on day 31 fails with 59 stale lines', () => {
    const result = runCheckContent(['--today=2027-01-03'], californiaRecords, '2026-12-01')
    expect(result.code).toBe(1)
    expect(result.out).toEqual([])
    expect(result.err).toHaveLength(59)
    result.err.forEach((line, index) => {
      const id = californiaRecords[index]?.id ?? ''
      expect(line).toBe(
        `check-content: ${id} ${JSON.stringify({ kind: 'stale', id, checked: '2026-12-03', daysOld: 31 })}`,
      )
    })
    expect(result.err[0]?.startsWith('check-content: california ')).toBe(true)
  })

  test('RC12 with no --today the local date is read', () => {
    expect(runCheckContent([], californiaRecords, '2026-12-24')).toEqual({
      code: 0,
      out: ['check-content: the register is current on 2026-12-24'],
      err: [],
    })
    const late = runCheckContent([], californiaRecords, '2027-01-03')
    expect(late.code).toBe(1)
    expect(late.err).toHaveLength(59)
  })

  test('RC12 a date that is not a date gives code 2', () => {
    expect(runCheckContent(['--today=2026-02-30'], californiaRecords, '2026-12-24')).toEqual({
      code: 2,
      out: [],
      err: ['check-content: not a date 2026-02-30'],
    })
  })

  test('RC12 an unknown option gives code 2', () => {
    expect(runCheckContent(['--nope'], californiaRecords, '2026-12-24')).toEqual({
      code: 2,
      out: [],
      err: ['check-content: unknown option --nope'],
    })
  })

  test('RC12 --due lists every row with code 0 whatever the dates', () => {
    const result = runCheckContent(['--due', '--today=2027-01-03'], californiaRecords, '2026-12-01')
    expect(result.code).toBe(0)
    expect(result.err).toEqual([])
    expect(result.out).toHaveLength(59)
    expect(result.out[1]).toBe('ca-alameda  2026-12-03  2027-01-02  -1 days left  DUE')
  })

  test('RC12 --due uses the local date when --today is absent', () => {
    const result = runCheckContent(['--due'], californiaRecords, '2026-12-23')
    expect(result.out[1]).toBe('ca-alameda  2026-12-03  2027-01-02  10 days left')
  })

  test('RC12 parseArgs', () => {
    expect(parseArgs([])).toEqual({ due: false, today: null })
    expect(parseArgs(['--due'])).toEqual({ due: true, today: null })
    expect(parseArgs(['--due', '--today=2026-12-24'])).toEqual({ due: true, today: '2026-12-24' })
    expect(parseArgs(['--today=2026-13-01'])).toEqual({ error: 'check-content: not a date 2026-13-01' })
    expect(parseArgs(['--due', '--x'])).toEqual({ error: 'check-content: unknown option --x' })
  })
})
