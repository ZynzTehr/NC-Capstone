// Unit suite colour-use: rows C1 and C2. Every stylesheet under src/ except tokens.css takes its colours from tokens.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

const RAW_COLOUR = [
  /#[0-9a-fA-F]{3,8}\b/g,
  /\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/g,
  // A colour keyword, but not a word inside a custom property name such as --green.
  /(?<!-)\b(black|white|red|green|blue|gray|grey|yellow|orange|purple)\b(?!-)/g,
]

function stylesheets(): string[] {
  return readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.css') && !path.endsWith('tokens.css'))
    .map((path) => `src/${path}`)
    .toSorted()
}

/** Every raw colour in a file as '<file>: <text>', ignoring asset paths inside url(...). */
function rawColours(file: string): string[] {
  const text = readFileSync(file, 'utf8').replaceAll(/url\([^)]*\)/g, 'url()')
  return RAW_COLOUR.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => `${file}: ${match[0]}`))
}

/** Black and white in the print rules. */
function isAllowed(entry: string): boolean {
  return (
    (entry.startsWith('src/design/styles/print.css') ||
      entry.startsWith('src/features/sheets-print/sheet-view.module.css')) &&
    /: #(000|fff)$/.test(entry)
  )
}

/** Each innermost rule of a stylesheet as its selector and its body. */
function rules(text: string): { selector: string; body: string }[] {
  return [...text.replaceAll(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: (match[1] ?? '').trim(),
    body: match[2] ?? '',
  }))
}

/** A selector that draws a control: a field, a button, an option, a month button or a calendar day. */
const CONTROL =
  /\b(input|select|textarea|button|summary)\b|\.(option|back|next|input|select|monthButton|primary|choice|plain|cell|stripButton|choose)\b/

describe('colour use', () => {
  test('the stylesheets are found', () => {
    expect(stylesheets().length).toBeGreaterThan(10)
  })
  test('C1 the only raw colours are black and white in the print rules', () => {
    const found = stylesheets().flatMap(rawColours)
    expect(found.filter((entry) => !isAllowed(entry))).toEqual([])
    const base = readFileSync('src/design/styles/base.css', 'utf8')
    expect(base).not.toMatch(/rgb\(/)
  })
  test('C1b a colour word inside a custom property name is not taken for a raw colour, and a bare one is', () => {
    const [, , words] = RAW_COLOUR
    expect('border: 3px solid var(--green);'.match(words ?? /$^/)).toBeNull()
    expect('color: green;'.match(words ?? /$^/)).toEqual(['green'])
  })
  test('C2 the light Rule colour is decoration only: a border of a card, a panel or a line, never a fill, a text colour, an outline or the edge of a control', () => {
    const problems = stylesheets().flatMap((file) =>
      rules(readFileSync(file, 'utf8')).flatMap(({ selector, body }) =>
        body
          .split(';')
          .map((declaration) => declaration.trim())
          .filter((declaration) => declaration.includes('var(--rule)'))
          .filter(
            (declaration) =>
              !/^border(-(top|bottom|left|right))?(-color)?:/.test(declaration) || CONTROL.test(selector),
          )
          .map((declaration) => `${file}: ${selector} { ${declaration} }`),
      ),
    )
    expect(problems).toEqual([])
  })
})
