// scripts/layout.test.ts
// Unit suite layout: rows TW1 to TW4. Tailwind is for layout scaffolding only (ADR 0003): no reset, no theme of its own,
// em breakpoints, and no colour, type or shadow written into a class name.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

const layout = readFileSync('src/ui/styles/layout.css', 'utf8')

function sources(): string[] {
  return readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
    .map((path) => `src/${path}`)
    .toSorted()
}

/** Every className string in a file, from className="…" and className={'…'} or {`…`}. */
function classNames(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(/className=(?:"([^"]*)"|\{\s*'([^']*)'\s*\}|\{\s*`([^`]*)`\s*\})/g)) {
    found.push(match[1] ?? match[2] ?? match[3] ?? '')
  }
  return found
}

/** A utility that draws a look rather than a layout: colour, type, border, shadow, radius, opacity or a filter. */
const LOOK =
  /^(?:[a-z0-9]+:)*-?(?:bg|text|font|leading|tracking|border|rounded|shadow|ring|outline|opacity|fill|stroke|accent|caret|decoration|underline|from|via|to|blur|brightness|contrast|filter|backdrop)(?:-|$)/

/** An arbitrary value that holds a colour or an image, such as `w-[#fff]` or `[background:url(…)]`. */
const COLOUR_VALUE =
  /\[[^\]]*(?:#|rgb|hsl|hwb|oklch|oklab|lab\(|lch\(|color|url\(|var\(--(?:ink|action|rule|field|paper))/i

/** Text alignment and wrapping are layout, not look. */
const LAYOUT_TEXT = /^(?:[a-z0-9]+:)*text-(?:left|center|right|start|end|justify|wrap|nowrap|balance|pretty)$/

describe('Tailwind for layout only', () => {
  test('TW1 the layout stylesheet imports no reset and drops the default theme', () => {
    expect(layout).not.toMatch(/preflight/)
    expect(layout).not.toMatch(/@import\s+['"]tailwindcss['"]/)
    expect(layout).toMatch(/--\*:\s*initial;/)
  })

  test('TW2 every breakpoint is in em', () => {
    const breakpoints = [...layout.matchAll(/--breakpoint-[a-z0-9]+:\s*([^;]+);/g)].map((match) => match[1])
    expect(breakpoints.length).toBeGreaterThan(0)
    for (const value of breakpoints) expect(value).toMatch(/^\d+(?:\.\d+)?em$/)
  })

  test('TW3 only src is scanned for class names, and not its tests', () => {
    expect(layout).toMatch(/source\(none\)/)
    expect([...layout.matchAll(/@source\s+'([^']+)'/g)].map((match) => match[1])).toEqual(['../..'])
    expect([...layout.matchAll(/@source\s+not\s+'([^']+)'/g)].map((match) => match[1])).toEqual([
      '../../**/*.test.ts',
      '../../**/*.test.tsx',
    ])
  })

  test('TW4 no class name carries a colour, a type style, a border or a shadow, even as an arbitrary value', () => {
    const problems = sources().flatMap((file) =>
      classNames(readFileSync(file, 'utf8'))
        .flatMap((list) => list.split(/\s+/).filter(Boolean))
        .filter((name) => (LOOK.test(name) && !LAYOUT_TEXT.test(name)) || COLOUR_VALUE.test(name))
        .map((name) => `${file}: ${name}`),
    )
    expect(problems).toEqual([])
  })
})
