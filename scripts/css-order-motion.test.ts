// Unit suite css-order-motion: static CSS guards for motion gates (MX1), DOM reading order (CM2),
// no infinite animations (MO4), and no motion in print.css (MO7). Light/Still/reduced-motion
// behavior is verified end-to-end in e2e/10-motion-and-reduced-motion.spec.ts.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import printCss from '../src/design/styles/print.css?raw'

type Declaration = { property: string; value: string; selector: string; atRules: string[] }

function stylesheets(): string[] {
  return readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.css'))
    .map((path) => `src/${path}`)
    .toSorted()
}

export function declarations(text: string): Declaration[] {
  const found: Declaration[] = []
  const stack: string[] = []
  let buffer = ''
  const take = (): void => {
    const part = buffer.trim()
    buffer = ''
    const colon = part.indexOf(':')
    if (part === '' || part.startsWith('@') || colon < 0) return
    const selector = stack.findLast((prelude) => !prelude.startsWith('@')) ?? ''
    found.push({
      property: part.slice(0, colon).trim().toLowerCase(),
      value: part
        .slice(colon + 1)
        .trim()
        .toLowerCase(),
      selector,
      atRules: stack.filter((prelude) => prelude.startsWith('@')),
    })
  }
  for (const char of text.replaceAll(/\/\*[^]*?\*\//g, '')) {
    if (char === '{') {
      stack.push(buffer.trim().replaceAll(/\s+/g, ' '))
      buffer = ''
    } else if (char === '}') {
      take()
      stack.pop()
    } else if (char === ';') take()
    else buffer += char
  }
  return found
}

const MOTION = /^(transition|animation)(-[a-z-]+)?$/
const GATE_MEDIA = /^@media\s+screen\s+and\b.*\(prefers-reduced-motion:\s*no-preference\)/
const GATE_SELECTOR = /^:root\[data-motion=['"](full|light)['"]\]/

function splitTop(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const char of text) {
    if ('(['.includes(char)) depth += 1
    if (')]'.includes(char)) depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    } else current += char
  }
  parts.push(current.trim())
  return parts
}

function isMotion({ property, value }: Declaration): boolean {
  return MOTION.test(property) ? value !== 'none' : property === 'scroll-behavior' && value === 'smooth'
}

export function motionOutsideGates(text: string): string[] {
  return declarations(text)
    .filter(isMotion)
    .flatMap(({ selector, property, value, atRules }) => {
      const line = `${selector} ${property}: ${value}`
      if (!atRules.some((rule) => GATE_MEDIA.test(rule))) return [`${line} (no screen and no-preference query)`]
      if (!splitTop(selector).every((part) => GATE_SELECTOR.test(part))) return [`${line} (no data-motion selector)`]
      return []
    })
}

export function reordering(text: string): string[] {
  return declarations(text)
    .filter(
      ({ property, value }) =>
        property === 'order' ||
        (['flex-direction', 'flex-flow'].includes(property) && value.includes('reverse')) ||
        (['grid-auto-flow', 'grid'].includes(property) && value.includes('dense')) ||
        (property === 'display' && value === 'contents'),
    )
    .map(({ selector, property, value }) => `${selector} ${property}: ${value}`)
}

const endless = ({ property, value }: { property: string; value: string }): boolean =>
  (property === 'animation-iteration-count' && value.includes('infinite')) ||
  (property === 'animation' && /\binfinite\b/.test(value))

describe('order and motion in the stylesheets', () => {
  test('the stylesheets are found', () => {
    expect(stylesheets().length).toBeGreaterThan(10)
  })
  test('MX1 every transition and animation is under the screen and no-preference query and a data-motion selector', () => {
    const found = stylesheets().flatMap((file) =>
      motionOutsideGates(readFileSync(file, 'utf8')).map((entry) => `${file}: ${entry}`),
    )
    expect(found).toEqual([])
  })
  test('CM2 no stylesheet moves content out of page order', () => {
    const found = stylesheets().flatMap((file) =>
      reordering(readFileSync(file, 'utf8')).map((entry) => `${file}: ${entry}`),
    )
    expect(found).toEqual([])
  })
  test('MX1 planted: ungated motion fails', () => {
    const gated =
      "@media screen and (prefers-reduced-motion: no-preference) { :root[data-motion='full'] .a { transition: transform 0.15s; } }"
    expect(motionOutsideGates(gated)).toEqual([])
    expect(motionOutsideGates('.a { transition: transform 0.15s; }')).toHaveLength(1)
    expect(
      motionOutsideGates('@media screen and (prefers-reduced-motion: no-preference) { .a { animation: x 1s } }'),
    ).toHaveLength(1)
    expect(motionOutsideGates('html { scroll-behavior: smooth }')).toHaveLength(1)
    expect(motionOutsideGates('.a { transition: none }')).toEqual([])
  })
  test('CM4 the order check finds each way of moving content', () => {
    expect(
      reordering(
        '.a { order: 2 } @media screen and (min-width: 64em) { .b { flex-direction: row-reverse; } .c { flex-flow: column-reverse wrap } .d { grid-auto-flow: row dense } .e { display: contents } }',
      ),
    ).toHaveLength(5)
    expect(reordering('.a { display: grid; grid-column: 2; grid-row: 1 / span 2 }')).toEqual([])
  })
  test('MO4 no stylesheet repeats an animation without end, and planted forms fail', () => {
    const found = stylesheets().flatMap((file) =>
      declarations(readFileSync(file, 'utf8'))
        .filter(endless)
        .map(({ selector, property, value }) => `${file}: ${selector} ${property}: ${value}`),
    )
    expect(found).toEqual([])
    expect(
      declarations('.a { animation: spin 1s infinite; } .b { animation-iteration-count: infinite; }').filter(endless),
    ).toHaveLength(2)
  })
  test('MO7 print.css has no transition, animation or keyframes', () => {
    expect(printCss).not.toMatch(/\b(transition|animation)\b|@keyframes/)
  })
})
