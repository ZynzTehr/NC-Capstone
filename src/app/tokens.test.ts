// src/app/tokens.test.ts
// Unit suite design-tokens: verifies WCAG contrast across the unified Build-3 palette in tokens.css,
// print overrides in print.css, button sizing, error styling, and motion timings.
import { describe, expect, test } from 'vite-plus/test'
import controlsCss from '../design/primitives/controls.module.css?raw'
import fieldErrorCss from '../design/primitives/field-error.module.css?raw'
import sheetViewCss from '../features/sheets-print/sheet-view.module.css?raw'
import baseCss from '../design/styles/base.css?raw'
import printCss from '../design/styles/print.css?raw'
import tokensCss from '../design/styles/tokens.css?raw'

function token(name: string): string {
  const match = new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(tokensCss)
  if (match?.[1] === undefined) throw new Error(`${name} is not a colour in tokens.css`)
  return match[1]
}

function translucent(name: string): { rgb: [number, number, number]; alpha: number } {
  const line = new RegExp(`${name}:([^;]*);`).exec(tokensCss)?.[1] ?? ''
  const match = /rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/.exec(line)
  if (match === null) throw new Error(`${name} holds no translucent colour`)
  return { rgb: [Number(match[1]), Number(match[2]), Number(match[3])], alpha: Number(match[4]) }
}

function over(top: { rgb: [number, number, number]; alpha: number }, under: string): string {
  return `#${top.rgb
    .map((value, index) => {
      const below = Number.parseInt(under.slice(1 + index * 2, 3 + index * 2), 16)
      return Math.round(top.alpha * value + (1 - top.alpha) * below)
        .toString(16)
        .padStart(2, '0')
    })
    .join('')}`
}

function time(name: string): number {
  const match = new RegExp(`${name}:\\s*(\\d+)ms\\s*;`).exec(tokensCss)
  if (match?.[1] === undefined) throw new Error(`${name} is not a time in milliseconds in tokens.css`)
  return Number(match[1])
}

function channel(hex: string, from: number): number {
  const value = Number.parseInt(hex.slice(from, from + 2), 16) / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}
function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
}
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

const SURFACES = [
  '--paper',
  '--paper-pure',
  '--paper-field',
  '--paper-2',
  '--white',
  '--hatch-fill',
  '--error-fill',
  '--green-bg',
  '--gold-note',
  '--sheet-fill',
] as const

const NATIVE_EDGE = '#767676'

describe('text at 4.5 to 1 or more', () => {
  test('T1 and T2 ink and muted ink on paper', () => {
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--muted-ink'), token('--paper'))).toBeGreaterThanOrEqual(4.5)
  })
  test('T3 white on primary, primary-hover, green, and pencil', () => {
    for (const fill of ['--primary', '--primary-hover', '--green', '--pencil']) {
      expect(contrast(token('--white'), token(fill)), fill).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('T5 ink and muted ink on every surface', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--ink'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
      expect(contrast(token('--muted-ink'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('T11 links and text buttons in the primary colour on every surface and over hover tint', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--primary'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
    const hover = over(translucent('--hover-tint'), token('--paper'))
    expect(contrast(token('--primary'), hover)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('marks, hatches, and sheet desk contrast', () => {
  test('T9 a figure on a short day reads on the hatch fill and on a hatch line', () => {
    const line = over(translucent('--hatch'), token('--hatch-fill'))
    expect(contrast(token('--ink'), token('--hatch-fill'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--ink'), line)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--ink'), token('--paper-pure'))).toBeGreaterThanOrEqual(3)
  })
  test('CK9 and CP24 green accents read on paper, cards, and hatched fills', () => {
    for (const surface of ['--paper-pure', '--paper', '--hatch-fill']) {
      expect(contrast(token('--green'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('T26 the desk under the sheet preview is a darker paper, and the sheet paper on it is white', () => {
    expect(token('--sheet-fill')).toBe('#ffffff')
    expect(contrast(token('--desk'), token('--paper'))).toBeLessThan(1.5)
    expect(contrast(token('--ink'), token('--desk'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--focus'), token('--desk'))).toBeGreaterThanOrEqual(3)
    expect(tokensCss).toMatch(/--shadow-sheet: [^;]*;/)
  })
  test('T26b the shade at the edge of a wide sheet scroller uses control-edge and sheet-fill', () => {
    expect(contrast(token('--control-edge'), token('--sheet-fill'))).toBeGreaterThanOrEqual(3)
    expect(sheetViewCss).toMatch(/linear-gradient\(to right, var\(--control-edge\), transparent\)/)
    expect(sheetViewCss).toMatch(/linear-gradient\(to left, var\(--control-edge\), transparent\)/)
    expect(sheetViewCss).not.toContain('color-mix')
    const shade = /@media screen \{\s*\.scroller \{[^}]*\}/.exec(sheetViewCss)?.[0] ?? ''
    expect(shade).toContain('var(--sheet-fill)')
    expect(shade).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
  })
  test('T15 pencil red and pencil-dark keep high contrast on paper and deficit backgrounds', () => {
    for (const surface of ['--paper-pure', '--paper', '--hatch-fill', '--error-fill']) {
      expect(contrast(token('--pencil'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(token('--pencil-dark'), token('--g-late-bg'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('control edges, errors, and focus ring at 3 to 1 or more', () => {
  test('T4, T6, T10, T16, T17 control and rule contrast', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--ink'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    for (const surface of ['--paper', '--paper-pure', '--paper-2']) {
      expect(contrast(token('--primary'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    for (const surface of ['--paper', '--paper-pure', '--paper-2', '--white']) {
      expect(contrast(token('--control-edge'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(token('--rule'), token('--paper-pure'))).toBeLessThan(3)
    expect(contrast(token('--rule'), token('--paper'))).toBeLessThan(3)
  })
  test('T18 and T19 focus ring and native control edges', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--focus'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    expect(baseCss).toMatch(/:focus-visible\s*{\s*outline: var\(--focus-outer\) solid var\(--focus\);/)
    expect(baseCss).toContain('box-shadow: 0 0 0 var(--focus-inner) var(--white);')
    for (const surface of ['--paper', '--paper-pure', '--white', '--paper-2', '--error-fill']) {
      expect(contrast(NATIVE_EDGE, token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    expect(baseCss).toContain('accent-color: var(--primary);')
  })
  test('FE4 field-error stylesheet uses pencil border on error-fill with white ring and no raw colours', () => {
    expect(fieldErrorCss).toMatch(/div\.invalid\s*{[^}]*border: var\(--edge-field\) solid var\(--pencil\)/)
    expect(fieldErrorCss).toMatch(/div\.invalid\s*{[^}]*background: var\(--error-fill\)/)
    expect(fieldErrorCss).toMatch(/\.summary:not\(:empty\)\s*{[^}]*border: var\(--edge-field\) solid var\(--pencil\)/)
    expect(fieldErrorCss).toMatch(/\.summary:not\(:empty\)\s*{[^}]*background: var\(--error-fill\)/)
    expect(fieldErrorCss).toContain('border-color: var(--pencil)')
    expect(fieldErrorCss).toContain('outline: var(--focus-inner) solid var(--white)')
    expect(fieldErrorCss).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
    expect(fieldErrorCss).not.toContain('border-left')
  })
})

describe('unified tokens, print overrides, and motion timings', () => {
  test('T20 base.css uses var(--serif) for headings and neither tokens.css nor base.css embeds @font-face or url()', () => {
    expect(tokensCss).toContain("--serif: 'Newsreader', Georgia, serif;")
    expect(baseCss).toMatch(/h1,\s*h2,\s*h3\s*{\s*font-family: var\(--serif\);/)
    for (const text of [tokensCss, baseCss]) expect(text).not.toMatch(/@font-face|url\(/)
  })
  test('T21 and T22 print.css resets surfaces, accents, shadows, and paper typography', () => {
    const print = /@media print\s*{\s*[^]*?:root\s*{([^}]*)}/.exec(printCss)?.[1] ?? ''
    for (const line of [
      '--serif: var(--font);',
      '--hatch-fill: #fff;',
      '--paper: #fff;',
      '--paper-pure: #fff;',
      '--paper-2: #fff;',
      '--primary: #000;',
      '--green: #000;',
      '--pencil: #000;',
      '--shadow-button: none;',
      '--shadow-card: none;',
      '--shadow-dialog: none;',
      '--desk: #fff;',
      '--sheet-fill: #fff;',
      '--shadow-sheet: none;',
      '--text-body: 1.125rem;',
      '--line-body: 1.6;',
      '--text-h1: 1.75rem;',
      '--text-h2: 1.25rem;',
      '--text-h3: 1.17em;',
      '--radius: 0.375rem;',
    ]) {
      expect(print).toContain(line)
    }
  })
  test('T23 and T25 wrap width and shared primary/choice button geometry', () => {
    expect(tokensCss).toContain('--wrap: 75rem;')
    for (const name of ['primary', 'choice']) {
      const body = new RegExp(`\\.${name}\\s*{([^}]*)}`).exec(controlsCss)?.[1] ?? ''
      expect(body, name).toContain('justify-content: center;')
      expect(body, name).toContain('text-align: center;')
      expect(body, name).toContain('min-height: 3rem;')
      expect(body, name).toContain('width: fit-content;')
      expect(body, name).toContain('max-width: 100%;')
      expect(body, name).toContain('padding: 0.625rem 1.375rem;')
    }
    expect(controlsCss).not.toMatch(/@media[^{]*width/)
  })
  test('T8 no motion rules in tokens.css or base.css', () => {
    for (const text of [tokensCss, baseCss]) {
      for (const word of ['transition', 'animation', '@keyframes', 'scroll-behavior']) expect(text).not.toContain(word)
    }
  })
  test('T26 and T28 motion tokens stay fast and under 500ms', () => {
    expect(time('--motion-fast')).toBe(120)
    expect(time('--motion-slow')).toBe(400)
    const times = [
      '--motion-screen',
      '--motion-lead',
      '--motion-control',
      '--motion-halo',
      '--motion-press',
      '--motion-dialog',
      '--motion-gap',
      '--motion-into',
    ].map(time)
    expect(times).toEqual([220, 280, 160, 200, 90, 200, 60, 340])
    expect(Math.max(...times)).toBeLessThan(500)
    expect(tokensCss).toMatch(/--motion-ease:\s*cubic-bezier\(0\.22, 1, 0\.36, 1\);/)
    expect(tokensCss).toMatch(/--halo:\s*color-mix\(in srgb, var\(--focus\) 13%, transparent\);/)
  })
})
