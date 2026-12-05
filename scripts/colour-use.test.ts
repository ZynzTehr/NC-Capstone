// Unit suite colour-use: rows C1 and C2. Every stylesheet under src/ except tokens.css takes its colours from tokens.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

const RAW_COLOUR = [
  /#[0-9a-fA-F]{3,8}\b/g,
  /\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/g,
  /\b(black|white|red|green|blue|gray|grey|yellow|orange|purple)\b(?!-)/g,
]

function stylesheets(): string[] {
  return readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.css') && !path.endsWith('tokens.css'))
    .map((path) => `src/${path}`)
    .toSorted()
}

/** Every raw colour in a file as '<file>: <text>'. */
function rawColours(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  return RAW_COLOUR.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => `${file}: ${match[0]}`))
}

/** Black and white in the print rules, and the one dialog backdrop. */
function isAllowed(entry: string): boolean {
  return (
    ((entry.startsWith('src/ui/styles/print.css') || entry.startsWith('src/ui/parts/sheet-view.module.css')) &&
      /: #(000|fff)$/.test(entry)) ||
    entry === 'src/ui/styles/base.css: rgb('
  )
}

describe('colour use', () => {
  test('the stylesheets are found', () => {
    expect(stylesheets().length).toBeGreaterThan(10)
  })
  test('C1 the only raw colours are black and white in the print rules and the one dialog backdrop', () => {
    const found = stylesheets().flatMap(rawColours)
    expect(found.filter((entry) => !isAllowed(entry))).toEqual([])
    const base = readFileSync('src/ui/styles/base.css', 'utf8')
    expect(base.match(/rgb\([^)]*\)/g)).toEqual(['rgb(25 36 31 / 0.6)'])
  })
  test('C2 the light Rule colour is only a line above or below a row, the hover and pressed fill of a guided option or Back, and the tint of a field in error', () => {
    const problems = stylesheets().flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, index) => ({ line, at: `${file}:${index + 1}` }))
        .filter(({ line }) => line.includes('var(--rule)') && !/border-(top|bottom)/.test(line))
        // DESIGN.md, Colour: on the guided start, hover and pressed use Rule as a fill, on an option and on Back; a field in
        // error has a Rule tint (ticket 48). Only these three stylesheets draw it.
        .filter(
          ({ line, at }) =>
            !(
              [
                'src/ui/parts/option-row.module.css:',
                'src/ui/screens/guided/guided.module.css:',
                'src/ui/parts/field-error.module.css:',
              ].some((sheet) => at.startsWith(sheet)) && /^\s*background: var\(--rule\);$/.test(line)
            ),
        )
        .map(({ line, at }) => `${at}: ${line.trim()}`),
    )
    expect(problems).toEqual([])
  })
})
