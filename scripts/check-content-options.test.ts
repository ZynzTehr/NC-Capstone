// scripts/check-content-options.test.ts
// Rows RC11 and RC12 (adapted to the 15-record register and 90-day freshness window per ADR 0005).
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vite-plus/test'
import { register, type Register } from '../src/content/index.ts'
import { addDays, checkedDate, lastCurrentDay } from '../src/content/register-dates.ts'
import { dueLine, dueRows, parseArgs, runCheckContent } from './check-content-options.ts'

const base = register.find((record) => record.id === 'california')
if (base === undefined) throw new Error('the statewide record is missing')
const routeRecords = register.filter((record) => record.kind === 'route')
/** Two route records at one date written here and none withdrawn, for tie and CLI option tests. */
const atOneDate: Register = routeRecords.map((record) => ({ ...record, checked: '2026-12-03', withdrawn: false }))
/** The day on which the record has that many days left. */
const todayFor = (id: string, daysLeft: number) => addDays(lastCurrentDay(id), -daysLeft)
const lineFor = (id: string, daysLeft: number, due: boolean) =>
  `${id}  ${checkedDate(id)}  ${lastCurrentDay(id)}  ${daysLeft} days left${due ? '  DUE' : ''}`

describe('RC11 dueRows and dueLine', () => {
  const cases = [
    { daysLeft: 10, due: false },
    { daysLeft: 9, due: true },
    { daysLeft: 0, due: true },
    { daysLeft: -1, due: true },
  ]

  for (const { daysLeft, due } of cases) {
    test(`RC11 shipped register with ${daysLeft} days left`, () => {
      expect(register).toHaveLength(15)
      for (const { id } of register) {
        const rows = dueRows(register, todayFor(id, daysLeft))
        expect(rows).toHaveLength(register.length)
        expect(new Set(rows.map((row) => row.id)).size).toBe(register.length)
        const row = rows.find((candidate) => candidate.id === id)
        expect(row, id).toMatchObject({
          checked: checkedDate(id),
          lastCurrent: lastCurrentDay(id),
          daysLeft,
          due,
        })
        expect(row === undefined ? '' : dueLine(row), id).toBe(lineFor(id, daysLeft, due))
      }
    })

    test(`RC11 every record is marked only by its own days left with ${daysLeft} days left`, () => {
      for (const row of dueRows(register, todayFor('california', daysLeft))) expect(row.due).toBe(row.daysLeft <= 9)
    })

    test(`RC11 fewest days left first with ${daysLeft} days left`, () => {
      const left = dueRows(register, todayFor('california', daysLeft)).map((row) => row.daysLeft)
      expect(left).toEqual(left.toSorted((a, b) => a - b))
    })
  }

  test('RC11 a tie keeps register order', () => {
    const ids = dueRows(atOneDate, '2027-02-22').map((row) => row.id)
    expect(ids).toEqual(routeRecords.map((record) => record.id))
  })

  test('RC11 a two-record register', () => {
    const two: Register = [
      { ...base, id: 'first', checked: '2026-12-03' },
      { ...base, id: 'second', checked: '2026-12-20' },
    ]
    const rows = dueRows(two, '2027-02-22')
    expect(rows.map((row) => row.daysLeft)).toEqual([9, 26])
    expect(rows.map((row) => row.lastCurrent)).toEqual(['2027-03-03', '2027-03-20'])
    expect(rows.map((row) => row.due)).toEqual([true, false])
  })

  test('RC11 a child process lists one line for each record and exits 0', () => {
    const today = addDays(lastCurrentDay('california'), -9)
    const run = spawnSync('node', ['scripts/check-content.ts', '--due', `--today=${today}`], { encoding: 'utf8' })
    const output = `${run.stdout}${run.stderr}`
    expect(output).not.toMatch(/ERR_/)
    expect(run.status).toBe(0)
    const lines = run.stdout.split('\n').filter((line) => line !== '')
    expect(lines).toHaveLength(register.length)
    expect(lines).toContain(lineFor('california', 9, true))
  })
})

describe('RC12 runCheckContent', () => {
  test('RC12 --today before day 91 passes on the last current day and the day before', () => {
    expect(runCheckContent(['--today=2027-02-22'], atOneDate, '2026-12-01')).toEqual({
      code: 0,
      out: ['check-content: the register is current on 2027-02-22'],
      err: [],
    })
    expect(runCheckContent(['--today=2027-03-03'], atOneDate, '2026-12-01')).toEqual({
      code: 0,
      out: ['check-content: the register is current on 2027-03-03'],
      err: [],
    })
  })

  test('RC12 --today on day 91 fails with stale lines', () => {
    const result = runCheckContent(['--today=2027-03-04'], atOneDate, '2026-12-01')
    expect(result.code).toBe(1)
    expect(result.out).toEqual([])
    expect(result.err).toHaveLength(atOneDate.length)
    result.err.forEach((line, index) => {
      const id = atOneDate[index]?.id ?? ''
      expect(line).toBe(
        `check-content: ${id} ${JSON.stringify({ kind: 'stale', id, checked: '2026-12-03', daysOld: 91 })}`,
      )
    })
    expect(result.err[0]?.startsWith('check-content: california ')).toBe(true)
  })

  test('RC12 with no --today the local date is read', () => {
    expect(runCheckContent([], atOneDate, '2027-02-22')).toEqual({
      code: 0,
      out: ['check-content: the register is current on 2027-02-22'],
      err: [],
    })
    const late = runCheckContent([], atOneDate, '2027-03-04')
    expect(late.code).toBe(1)
    expect(late.err).toHaveLength(atOneDate.length)
  })

  test('RC12 a date that is not a date gives code 2', () => {
    expect(runCheckContent(['--today=2026-02-30'], atOneDate, '2026-12-24')).toEqual({
      code: 2,
      out: [],
      err: ['check-content: not a date 2026-02-30'],
    })
  })

  test('RC12 an unknown option gives code 2', () => {
    expect(runCheckContent(['--nope'], atOneDate, '2026-12-24')).toEqual({
      code: 2,
      out: [],
      err: ['check-content: unknown option --nope'],
    })
  })

  test('RC12 --due lists every row with code 0 whatever the dates', () => {
    const result = runCheckContent(['--due', '--today=2027-03-04'], atOneDate, '2026-12-01')
    expect(result.code).toBe(0)
    expect(result.err).toEqual([])
    expect(result.out).toHaveLength(atOneDate.length)
    expect(result.out[1]).toBe('somewhere-else  2026-12-03  2027-03-03  -1 days left  DUE')
  })

  test('RC12 --due uses the local date when --today is absent', () => {
    const result = runCheckContent(['--due'], atOneDate, '2027-02-21')
    expect(result.out[1]).toBe('somewhere-else  2026-12-03  2027-03-03  10 days left')
  })

  test('RC12 parseArgs', () => {
    expect(parseArgs([])).toEqual({ due: false, today: null })
    expect(parseArgs(['--due'])).toEqual({ due: true, today: null })
    expect(parseArgs(['--due', '--today=2026-12-24'])).toEqual({ due: true, today: '2026-12-24' })
    expect(parseArgs(['--today=2026-13-01'])).toEqual({ error: 'check-content: not a date 2026-13-01' })
    expect(parseArgs(['--due', '--x'])).toEqual({ error: 'check-content: unknown option --x' })
  })
})
