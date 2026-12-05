// src/ui/styles/tokens.test.ts
// Unit suite design-tokens: rows T1 to T10. Row T10 is row T9 of ticket 30, renamed because ticket 42 already has a T9.
import { describe, expect, test } from 'vite-plus/test'
import guidedCss from '../screens/guided/guided.module.css?raw'
import fieldErrorCss from '../parts/field-error.module.css?raw'
import optionCss from '../parts/option-row.module.css?raw'
import baseCss from './base.css?raw'
import tokensCss from './tokens.css?raw'

function token(name: string): string {
  const match = new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(tokensCss)
  if (match?.[1] === undefined) throw new Error(`${name} is not a colour in tokens.css`)
  return match[1]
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
const cut = (value: number) => Math.floor(value * 10) / 10

describe('contrast of the colour pairs', () => {
  test('T1 ink on paper', () => {
    const ratio = contrast(token('--ink'), token('--paper'))
    expect(ratio).toBeGreaterThanOrEqual(4.5)
    expect(cut(ratio)).toBe(14.5)
  })
  test('T2 muted ink on paper', () => {
    const ratio = contrast(token('--muted-ink'), token('--paper'))
    expect(ratio).toBeGreaterThanOrEqual(4.5)
    expect(cut(ratio)).toBe(5.8)
  })
  test('T3 on-action on action', () => {
    const ratio = contrast(token('--on-action'), token('--action'))
    expect(ratio).toBeGreaterThanOrEqual(4.5)
    expect(cut(ratio)).toBe(7.4)
  })
  test('T4 field border on paper', () => {
    const ratio = contrast(token('--field-border'), token('--paper'))
    expect(ratio).toBeGreaterThanOrEqual(3)
    expect(cut(ratio)).toBe(4)
  })
  test('T5 ink and muted ink on field', () => {
    expect(contrast(token('--ink'), token('--field'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--muted-ink'), token('--field'))).toBeGreaterThanOrEqual(4.5)
  })
  test('T6 field border on field', () => {
    expect(contrast(token('--field-border'), token('--field'))).toBeGreaterThanOrEqual(3)
  })
})

describe('the calendar marks of ticket 42', () => {
  test('T9 a figure sits on a Field chip over the hatch, and the heavy borders are Ink on Paper', () => {
    expect(contrast(token('--ink'), token('--field'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
})

describe('the edge of the primary button, ticket 30', () => {
  test('T10 action on paper is at least 3 to 1', () => {
    expect(contrast(token('--action'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
})

describe('the back-on-track ring of ticket 43', () => {
  test('CK9 the ring is Action on Field and on Paper, at least 3 to 1 against each', () => {
    expect(contrast(token('--action'), token('--field'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--action'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
})

describe('the guided start option buttons of ticket 44', () => {
  test('QA1 ink on rule, the hover and pressed fill, is at least 4.5 to 1', () => {
    expect(contrast(token('--ink'), token('--rule'))).toBeGreaterThanOrEqual(4.5)
    expect(cut(contrast(token('--ink'), token('--rule')))).toBe(10.4)
  })
  test('QA2 on-action on action, the answered option, is at least 4.5 to 1', () => {
    expect(contrast(token('--on-action'), token('--action'))).toBeGreaterThanOrEqual(4.5)
  })
  test('QA3 action against paper and against field is at least 3 to 1', () => {
    expect(contrast(token('--action'), token('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--action'), token('--field'))).toBeGreaterThanOrEqual(3)
  })
  test('QA4 the Ink border of an open option against paper is at least 3 to 1', () => {
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
  test('QA5 the field border of a plain option against paper is at least 3 to 1', () => {
    expect(cut(contrast(token('--field-border'), token('--paper')))).toBe(4)
    expect(contrast(token('--field-border'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
  test('QA6 the stylesheet draws the pairs of QA1 to QA5 from these tokens and no other colour', () => {
    expect(optionCss).toMatch(/\.option:hover\s*{\s*background: var\(--rule\)/)
    expect(optionCss).toMatch(/\.option:active\s*{\s*background: var\(--rule\)/)
    expect(optionCss).toContain('background: var(--action)')
    expect(optionCss).toContain('color: var(--on-action)')
    expect(optionCss).toContain('border: 3px solid var(--ink)')
    expect(optionCss).toContain('border: var(--edge) solid var(--field-border)')
    expect(optionCss).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
  })
  test('QA7 muted ink, the colour of the plan hint, on paper is at least 4.5 to 1', () => {
    expect(contrast(token('--muted-ink'), token('--paper'))).toBeGreaterThanOrEqual(4.5)
    expect(guidedCss).toMatch(/\.planHint\s*{[^}]*color: var\(--muted-ink\)/)
  })
})

describe('a field in error, ticket 48', () => {
  test('FE1 the Ink bar and the Ink edge of a box against the Rule tint are at least 3 to 1, and Ink text is at least 4.5 to 1', () => {
    expect(contrast(token('--ink'), token('--rule'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--ink'), token('--rule'))).toBeGreaterThanOrEqual(4.5)
  })
  test('FE2 the Field border against the Rule tint falls short of 3 to 1, which is why a box in the block takes an Ink edge', () => {
    expect(contrast(token('--field-border'), token('--rule'))).toBeLessThan(3)
  })
  test('FE3 the native edge of a radio or a tick (#767676) against the tint falls short of 3 to 1, and against the Field ring it is at least 3 to 1', () => {
    expect(contrast('#767676', token('--rule'))).toBeLessThan(3)
    expect(contrast('#767676', token('--field'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--field-border'), token('--field'))).toBeGreaterThanOrEqual(3)
  })
  test('FE4 the stylesheet draws the bar and the box edge in Ink, the tint in Rule and the ring in Field, and no other colour', () => {
    expect(fieldErrorCss).toContain('border-left: 0.25rem solid var(--ink)')
    expect(fieldErrorCss).toContain('background: var(--rule)')
    expect(fieldErrorCss).toContain('border-color: var(--ink)')
    expect(fieldErrorCss).toContain('outline: var(--focus-inner) solid var(--field)')
    expect(fieldErrorCss).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
  })
})

describe('the tokens as written', () => {
  test('T7 the eight colours equal the values in DESIGN.md', () => {
    const expected: [string, string][] = [
      ['--paper', '#F3F5F1'],
      ['--field', '#FFFFFF'],
      ['--ink', '#19241F'],
      ['--muted-ink', '#53635A'],
      ['--action', '#315E48'],
      ['--on-action', '#FFFFFF'],
      ['--rule', '#CBD3CC'],
      ['--field-border', '#6F7B73'],
    ]
    // The project formatter writes hex digits in lowercase, so the case is not compared.
    expect(expected.map(([name]) => [name, token(name).toUpperCase()])).toEqual(expected)
  })
  test('the raw texts are read and not empty', () => {
    expect(tokensCss).toContain('--paper')
    expect(baseCss).toContain('box-sizing')
  })
  test('T8 no motion in tokens.css or base.css', () => {
    for (const text of [tokensCss, baseCss]) {
      for (const word of ['transition', 'animation', '@keyframes', 'scroll-behavior']) expect(text).not.toContain(word)
    }
  })
})
