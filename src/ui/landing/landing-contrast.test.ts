// src/ui/landing/landing-contrast.test.ts
// Unit suite landing-contrast: rows LC1 to LC4 (ticket 59). The dark-scene tokens of tokens.css each have a contrast row: pale
// text on every dark plate colour and on the lightest the plates put behind a line of text, and the focus ring on the dark.
import { describe, expect, test } from 'vite-plus/test'
import gateCss from '../shell/landing-gate.module.css?raw'
import tokensCss from '../styles/tokens.css?raw'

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

const PLATES = [
  '--scene-night',
  '--scene-wall-top',
  '--scene-wall',
  '--scene-pavement',
  '--scene-warm-wall',
  '--scene-warm-dark',
] as const

/** The declarations of the rule that opens with `selector {` in the gate's stylesheet. */
function block(selector: string): string {
  const start = gateCss.indexOf(`${selector} {`)
  expect(start, selector).toBeGreaterThanOrEqual(0)
  return gateCss.slice(start, gateCss.indexOf('}', start))
}

describe('the dark scenes of the opening page', () => {
  test('LC1 pale text on every dark plate colour is 4.5 to 1 or more', () => {
    for (const plate of PLATES) expect(contrast(token('--paper'), token(plate)), plate).toBeGreaterThanOrEqual(4.5)
  })
  test('LC2 pale text on the warm glow at its strongest, over the warm wall and over the dark of act 3, is 4.5 to 1 or more', () => {
    const glow = translucent('--scene-glow-warm')
    for (const under of ['--scene-warm-wall', '--scene-warm-dark', '--scene-night']) {
      expect(contrast(token('--paper'), over(glow, token(under))), under).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('LC3 pale text on the cold glow at its strongest, over the wall, is 4.5 to 1 or more', () => {
    const glow = translucent('--scene-glow')
    for (const under of ['--scene-wall', '--scene-wall-top', '--scene-pavement']) {
      expect(contrast(token('--paper'), over(glow, token(under))), under).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('LC4 the focus ring on a dark plate: its white inner line is 3 to 1 or more against the plate, and its blue against the white line', () => {
    for (const plate of PLATES) expect(contrast(token('--field'), token(plate)), plate).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--focus'), token('--field'))).toBeGreaterThanOrEqual(3)
    // The buttons are over the cream app too, once the window has grown to the whole screen.
    expect(contrast(token('--focus'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
  test('LC5 the buttons on a dark plate: ink on its cream fill, and white on the primary fill of "Open the app"', () => {
    expect(contrast(token('--ink'), token('--card'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--ink'), token('--paper-2'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--on-action'), token('--primary'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--on-action'), token('--primary-hover'))).toBeGreaterThanOrEqual(4.5)
  })
  // This is the ray token alone, at its own alpha, over each wall. It does not model the glows or the screen blend of the light
  // layer drawn over the words, which lighten the walls more. Those are read from the rendered pixels by row LB18, whose Full run is stage C's.
  test('LC7 pale text under the ray token alone, over each wall of a plate, is 4.5 to 1 or more', () => {
    const ray = translucent('--scene-ray')
    for (const under of ['--scene-warm-wall', '--scene-wall', '--scene-night']) {
      expect(contrast(token('--paper'), over(ray, token(under))), under).toBeGreaterThanOrEqual(4.5)
    }
  })
  // The owner's pictures (stage C) put anything from near black to near white behind a line. The scrim under every line is a
  // dark layer, and the line is pale: against the lightest pixel there can be, which is pure white, the scrim still holds 4.5 to 1.
  test('LC8 pale text on the scrim of a line over a picture, over the lightest pixel there can be, is 4.5 to 1 or more', () => {
    const scrim = translucent('--scene-scrim-photo')
    expect(contrast(token('--paper'), over(scrim, '#ffffff'))).toBeGreaterThanOrEqual(4.5)
    // Poster type needs 3 to 1 and the small lines 4.5 to 1, so the small lines are the ones the row holds to.
    expect(scrim.alpha).toBeGreaterThanOrEqual(0.7)
  })
  test('LC6 the gate draws what LC4 and LC5 measure: a white line in front of the buttons shadow, and a pale edge on "Open the app"', () => {
    expect(block('.pill:focus-visible')).toMatch(/0 0 0 var\(--focus-inner\) var\(--field\)/)
    expect(block('.skipOpen')).toMatch(/border-color:\s*var\(--field\)/)
    // The navy fill is under 3 to 1 on the dark plates, so the pale edge is what clears the bar on every plate.
    for (const plate of PLATES) expect(contrast(token('--field'), token(plate)), plate).toBeGreaterThanOrEqual(3)
  })
})
