// scripts/removed-places.test.ts
// Row RG8 of ticket 40: the places the owner removed on 2026-12-03 are in no file under src, e2e or scripts.
// The file skips itself, because it holds the strings it searches for.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

const OWN_FILE = 'scripts/removed-places.test.ts'

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(`${dir}/${entry.name}`)
      : /zz-planted[-.]|[-.]planted\./.test(entry.name)
        ? []
        : [`${dir}/${entry.name}`],
  )
}

/** The id of the removed county route, the removed symbol and file names, the removed addresses and the old test constants. */
const CODE_FORMS: [string, RegExp][] = [
  ["the id 'san-mateo' with no ca- before it", /(?<!ca-)(['"`])san-mateo\1/],
  ['sanMateo as a whole word', /\bsanMateo\b/],
  ['records/san-mateo', /records\/san-mateo/],
  ['records/indiana', /records\/indiana/],
  ['second-harvest', /second-harvest/],
  ['shfb.org', /shfb\.org/],
  ['in.gov', /\bin\.gov\b/],
  ['an SM_ or IN_ constant of the old tests', /\b(SM|IN)_[A-Z]/],
  ["indiana as an id or a symbol, in the form 'indiana' as a record id", /\bid:\s*(['"`])indiana\1/],
]

/** The words of the removed places. A test that asserts their absence has to name them, so these files may. */
const WORD_FORMS: [string, RegExp][] = [
  ['Indiana', /Indiana|indiana/],
  ['Second Harvest', /Second Harvest|second harvest/],
  ['shfb', /shfb/],
]
const ASSERTS_ABSENCE = new Set([
  'src/content/california-content.test.ts',
  'src/content/route-content.test.ts',
  'src/content/worksheet-content.test.ts',
  'src/sheets/county-card.test.ts',
  'src/sheets/route-card.test.ts',
  'scripts/county-card-addresses.test.ts',
  'e2e/04-food-assistance.spec.ts',
])

function matches(text: string): string[] {
  return [...CODE_FORMS, ...WORD_FORMS].filter(([, pattern]) => pattern.test(text)).map(([name]) => name)
}

function files(): string[] {
  return ['src', 'e2e', 'scripts']
    .flatMap(walk)
    .filter((path) => path !== OWN_FILE && /\.(ts|tsx|css|json|html)$/.test(path))
}

describe('removed places', () => {
  test('RG8 no file names San Mateo as a route, Indiana, Second Harvest or their addresses', () => {
    const hits: string[] = []
    const paths = files()
    expect(paths.length).toBeGreaterThan(100)
    for (const path of paths) {
      const lines = readFileSync(path, 'utf8').split('\n')
      lines.forEach((line, index) => {
        for (const [name, pattern] of CODE_FORMS) if (pattern.test(line)) hits.push(`${path}:${index + 1} ${name}`)
        if (ASSERTS_ABSENCE.has(path)) return
        for (const [name, pattern] of WORD_FORMS) if (pattern.test(line)) hits.push(`${path}:${index + 1} ${name}`)
      })
    }
    expect(hits).toEqual([])
  })

  test('RG8 the search finds what it is meant to find', () => {
    expect(matches("const a = 'san-mateo'")).toHaveLength(1)
    expect(matches("const a = 'ca-san-mateo'")).toEqual([])
    expect(matches('import { sanMateo } from "./x"')).toHaveLength(1)
    expect(matches('import { caSanMateo } from "./x"')).toEqual([])
    expect(matches("import x from './records/indiana.ts'")).not.toEqual([])
    expect(matches('https://www.shfb.org/get-food/')).not.toEqual([])
    expect(matches('const SM_APPLY = 1')).not.toEqual([])
    expect(matches('const MESSAGE_START_IN_USE = 1')).toEqual([])
    expect(matches('Second Harvest runs a locator')).not.toEqual([])
  })
})
