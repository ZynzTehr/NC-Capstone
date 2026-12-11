import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { REASONS, SCREENS, STATES, TABLE, WREN_SCREENS, WREN_STATES } from '../e2e/support/a11y-table.ts'
import { SCREEN_IDS } from '../src/ui/shell/screen-ids.ts'
import { coverageProblems, parseVisited, wrenCoverageProblems } from './a11y-coverage-checks.ts'

const everyVisited = (): Set<string> =>
  new Set(
    Object.entries(TABLE).flatMap(([screen, row]) =>
      STATES.filter((state) => row[state] === 'v').map((state) => `${screen}/${state}`),
    ),
  )

describe('the table, rows T1 and T2', () => {
  test('T1 SCREENS is the shell ids, about, landing, error-screen, fallback and the three static pages, each with its ten states in order', () => {
    expect(SCREENS).toEqual([
      ...SCREEN_IDS,
      'about',
      'landing',
      'error-screen',
      'fallback',
      'not-found',
      'no-script',
      'load-failed',
    ])
    expect(SCREENS).toHaveLength(27)
    for (const screen of SCREENS) expect(Object.keys(TABLE[screen] ?? {})).toEqual([...STATES])
    expect(Object.keys(TABLE)).toEqual(SCREENS)
  })
  test('T2 every cell is v or a reason, every reason is used, and the sentences are the written ones', () => {
    const letters = new Set<string>()
    for (const row of Object.values(TABLE)) {
      for (const cell of Object.values(row)) {
        expect(cell === 'v' || cell in REASONS).toBe(true)
        letters.add(cell)
      }
    }
    for (const letter of Object.keys(REASONS)) expect(letters.has(letter)).toBe(true)
    expect(REASONS).toEqual({
      a: 'The screen has no field or action that can fail.',
      b: 'The screen shows no money figure.',
      c: 'The screen lists no costs and no unresolved heading.',
      d: "The screen's text does not change with the age of a record or with a withdrawn record.",
      e: 'The after-print line is shown by the sheet preview and by My week sheet only.',
      f: 'The screen has no outside link.',
      g: 'The screen opens only when the session holds a plan and a count, so it has no empty state.',
      h: 'No control opens this state in a browser. It is proved at the package level.',
      j: 'This page has one state, its outside link.',
      k: 'With no work held, the error screen is the state error.',
      m: 'Its ticket is deferred: the screen or the export it needs is not built.',
      n: 'The screen opens only when the session is empty, so it has no fictional state.',
      p: 'The screen shows no unresolved heading. Of the sheets, only My week sheet shows a payment method unresolved.',
      q: 'This static page has one state and holds nothing a person can change.',
    })
  })
})

describe('parseVisited and coverageProblems, rows U1 to U6', () => {
  test('U1 reads one label per non-empty line, trimmed', () => {
    expect(parseVisited('a/b\n\n c/d \n')).toEqual(new Set(['a/b', 'c/d']))
  })
  test('U2 every visited cell and nothing else gives no problem', () => {
    expect(coverageProblems(everyVisited())).toEqual([])
  })
  test('U3 a cell marked visited and not checked is the one problem', () => {
    const visited = everyVisited()
    visited.delete('start/filled')
    expect(coverageProblems(visited)).toEqual(['cell start/filled is marked visited and was not checked'])
  })
  test('U4 a cell marked cannot occur and checked gives its reason', () => {
    const visited = everyVisited().add('week-sheet/empty')
    expect(coverageProblems(visited)).toEqual([
      'cell week-sheet/empty was checked and is marked cannot occur: The screen opens only when the session holds a plan and a count, so it has no empty state.',
    ])
  })
  test('a deferred cell is reported with its reason when it is checked, and is not asked for when it is not', () => {
    expect(coverageProblems(everyVisited())).toEqual([])
    const visited = everyVisited().add('card-guide/empty')
    expect(coverageProblems(visited)).toEqual([
      'cell card-guide/empty was checked and is marked cannot occur: Its ticket is deferred: the screen or the export it needs is not built.',
    ])
  })
  test('U5 a label that names no cell is a problem', () => {
    const visited = everyVisited().add('nowhere/empty')
    expect(coverageProblems(visited)).toEqual(['label nowhere/empty is not a cell'])
  })
  test('U6 a cell whose letter is not a reason has no reason', () => {
    const table = structuredClone(TABLE)
    Reflect.set(table['start'] ?? {}, 'partial', 'z')
    expect(coverageProblems(everyVisited(), table)).toEqual(['cell start/partial has no reason'])
  })
})

const everyWren = (): Set<string> =>
  new Set(WREN_SCREENS.flatMap((screen) => WREN_STATES.map((state) => `${screen}/${state}`)))

describe("Wren's own cells, row AX11 of ticket 58", () => {
  const every = everyWren
  test('AX11 each screen Wren is on, and the About dialog, has the four states, and a full record is clean', () => {
    expect(WREN_SCREENS).toEqual([
      'start',
      'guided',
      'enter',
      'picture',
      'update',
      'record',
      'request',
      'week-sheet',
      'sheet',
      'copy',
      'continue',
      'clear',
      'examples',
      'routes',
      'food',
      'about',
    ])
    expect(WREN_STATES).toEqual(['wren-dock', 'wren-panel', 'wren-answer', 'wren-spotlight'])
    expect(wrenCoverageProblems(every())).toEqual([])
    expect(coverageProblems(new Set([...every(), ...everyVisited()]))).toEqual([])
  })
  test('AX11 a state left unchecked and a label on a screen that has none are problems', () => {
    const visited = every()
    visited.delete('picture/wren-spotlight')
    visited.add('credit/wren-panel')
    expect(wrenCoverageProblems(visited)).toEqual([
      'cell picture/wren-spotlight is a Wren state and was not checked',
      'label credit/wren-panel is not a Wren cell',
    ])
  })
})

describe('the script check, row T4', () => {
  test('T4 resets the record, runs Chromium, verifies, then runs WebKit, with nothing between the steps', () => {
    const scripts: unknown = JSON.parse(readFileSync('package.json', 'utf8')).scripts
    const check = typeof scripts === 'object' && scripts !== null ? Reflect.get(scripts, 'check') : undefined
    expect(check).toContain(
      'node scripts/a11y-coverage.ts reset && playwright test --project=chromium && node scripts/a11y-coverage.ts verify && playwright test --project=webkit',
    )
  })
})
