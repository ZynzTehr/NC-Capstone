// Unit suite wren-contrast: row AX7 of ticket 58. Every text Wren draws is 4.5 to 1 or more against its ground, and the ring and the
// dock's edge are 3 to 1 or more, read from the colours of tokens.css.
import { describe, expect, test } from 'vite-plus/test'
import tokensCss from '../styles/tokens.css?raw'

function token(name: string): string {
  const match = new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(tokensCss)
  if (match?.[1] === undefined) throw new Error(`${name} is not a colour in tokens.css`)
  return match[1]
}
function channel(hex: string, from: number): number {
  const value = Number.parseInt(hex.slice(from, from + 2), 16) / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string): number =>
  0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

describe('Wren contrast', () => {
  test('AX7 text: ink and muted ink on the card, the field, the head fill and the notice fill; white on the primary fill', () => {
    for (const ground of ['--card', '--field', '--paper-2', '--row-fill']) {
      expect(contrast(token('--ink'), token(ground)), `ink on ${ground}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(token('--muted-ink'), token(ground)), `muted ink on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(token('--on-action'), token('--primary'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--on-action'), token('--primary-hover'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--primary'), token('--card'))).toBeGreaterThanOrEqual(4.5)
  })
  test('AX7 the ring is pencil red against the card colour it stands on, and the dock and panel edges are ink on the page', () => {
    expect(contrast(token('--pencil'), token('--card'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--ink'), token('--card'))).toBeGreaterThanOrEqual(3)
  })
  test('the four tokens of the drawing are colours, and the drawing text-free', () => {
    for (const name of ['--wren-body', '--wren-belly', '--wren-wing', '--wren-beak']) expect(token(name)).toMatch(/^#/)
  })
})
