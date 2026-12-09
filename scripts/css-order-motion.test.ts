// Unit suite css-order-motion: rows MX1 and MX2 (ticket 62, which rewrote ticket 55's CM1) and CM2 to CM4 (ticket 55). Read
// from every stylesheet under src/.
// MX1: motion is declared only under two gates. The media query `@media screen and (prefers-reduced-motion: no-preference)`
// keeps a page whose script has not run, and a device that has just turned on "reduce", still; and a selector that starts
// with `:root[data-motion='full']` or `:root[data-motion='light']` ties the motion to the level the person's setting
// chose. MX2: Light holds only opacity and colour changes of 150 milliseconds or less, with no delay, and its keyframes are
// the `-fade` ones or the value flash. CM2: nothing on screen is placed out of page order by CSS: no `order`, no reversed
// flex direction, no dense grid packing and no `display: contents`. Layouts place by grid-column and grid-row on
// wrappers instead.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import printCss from '../src/ui/styles/print.css?raw'
import tokensCss from '../src/ui/styles/tokens.css?raw'
import calendarCss from '../src/ui/screens/money/calendar.module.css?raw'

type Declaration = { property: string; value: string; selector: string; atRules: string[] }

function stylesheets(): string[] {
  return readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.css'))
    .map((path) => `src/${path}`)
    .toSorted()
}

/** Every declaration of a stylesheet with its selector and the at-rules around it, outermost first. */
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
const LIGHT_SELECTOR = /\[data-motion=['"]light['"]\]/

/** A comma outside brackets and parentheses separates two selectors or two values. */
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

/** True for a declaration that moves something on screen. */
function isMotion({ property, value }: Declaration): boolean {
  return MOTION.test(property) ? value !== 'none' : property === 'scroll-behavior' && value === 'smooth'
}

/** A declaration that moves something on screen and is not under both gates: the media query and the level selector. */
export function motionOutsideGates(text: string): string[] {
  return declarations(text)
    .filter(isMotion)
    .flatMap((declaration) => {
      const { selector, property, value, atRules } = declaration
      const line = `${selector} ${property}: ${value}`
      if (!atRules.some((rule) => GATE_MEDIA.test(rule))) return [`${line} (no screen and no-preference query)`]
      if (!splitTop(selector).every((part) => GATE_SELECTOR.test(part))) return [`${line} (no data-motion selector)`]
      return []
    })
}

/** Only these change in Light: opacity and colour. */
const LIGHT_PROPERTIES = new Set([
  'opacity',
  'color',
  'background-color',
  'border-color',
  'outline-color',
  'text-decoration-color',
  'fill',
  'stroke',
])
const KEYFRAME_WORDS = new Set([
  'ease',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'linear',
  'step-start',
  'step-end',
  'normal',
  'reverse',
  'alternate',
  'alternate-reverse',
  'none',
  'forwards',
  'backwards',
  'both',
  'infinite',
  'running',
  'paused',
])
/** The flash of a changed value (opacity only, 150 milliseconds) is the one Light keyframe that is not a `-fade`. */
const FLASH_KEYFRAMES = new Set(['flash-odd', 'flash-even'])
const LIGHT_LIMIT_MS = 150

/** The times of one value in milliseconds, in order: the duration, then the delay. A token of `var(--motion-x)` is read from
 *  the tokens. */
function times(value: string, tokens: string): number[] {
  const resolved = value.replaceAll(/var\((--[a-z-]+)\)/g, (whole, name: string) => {
    const found = new RegExp(`${name}:\\s*([^;]+);`).exec(tokens)?.[1]
    return found === undefined ? whole : found.trim()
  })
  return [...resolved.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)].map(
    (match) => Number(match[1]) * (match[2] === 's' ? 1000 : 1),
  )
}

/** Whether the rule with this selector names a property of its own for the property given. */
function names(all: ReturnType<typeof declarations>, selector: string, property: string): boolean {
  return all.some((entry) => entry.selector === selector && entry.property === property && entry.value !== 'none')
}

/** What breaks Light: a rule under `[data-motion='light']` that sets anything but opacity and colour, a duration over 150
 *  milliseconds, any delay, or a keyframe that is not a `-fade` or the flash, or that moves more than opacity and colour. */
export function lightProblems(text: string, tokens: string): string[] {
  const all = declarations(text)
  const problems: string[] = []
  const named = new Set<string>()
  for (const declaration of all.filter(({ selector }) => LIGHT_SELECTOR.test(selector))) {
    const { property, value, selector } = declaration
    const where = `${selector} ${property}: ${value}`
    if (!MOTION.test(property)) {
      if (!LIGHT_PROPERTIES.has(property)) problems.push(`${where} (Light changes opacity and colour only)`)
      continue
    }
    if (value === 'none') continue
    if (property.endsWith('delay')) {
      if (times(value, tokens).some((ms) => ms !== 0)) problems.push(`${where} (no delay in Light)`)
      continue
    }
    for (const item of splitTop(value)) {
      const [duration = 0, delay = 0] = times(item, tokens)
      if (property.endsWith('duration')) {
        if (times(item, tokens).some((ms) => ms > LIGHT_LIMIT_MS)) problems.push(`${where} (over 150 ms)`)
        if (property === 'transition-duration' && !names(all, selector, 'transition-property'))
          problems.push(`${where} (a transition with no property named is a transition of all)`)
        continue
      }
      if (duration > LIGHT_LIMIT_MS) problems.push(`${where} (over 150 ms)`)
      if (delay !== 0) problems.push(`${where} (no delay in Light)`)
      const words = item
        .replaceAll(/var\(--[a-z-]+\)/g, ' ')
        .split(/\s+/)
        .filter((word) => /^[a-z][a-z-]*$/.test(word) && !KEYFRAME_WORDS.has(word))
      if (property.startsWith('transition')) {
        if (property === 'transition' && words.length === 0 && times(item, tokens).length > 0)
          problems.push(`${where} (a transition with no property named is a transition of all)`)
        if (property === 'transition' || property === 'transition-property') {
          for (const word of property === 'transition' ? words.slice(0, 1) : words) {
            if (!LIGHT_PROPERTIES.has(word)) problems.push(`${where} (transition of ${word})`)
          }
        }
      } else if (property === 'animation' || property === 'animation-name') {
        for (const word of words) named.add(word)
      }
    }
  }
  for (const name of named) {
    const frames = all.filter(({ atRules }) => atRules.includes(`@keyframes ${name}`))
    if (frames.length === 0) problems.push(`@keyframes ${name} (Light names a keyframe this file does not hold)`)
    if (!name.endsWith('-fade') && !FLASH_KEYFRAMES.has(name))
      problems.push(`@keyframes ${name} (not a -fade or the flash)`)
    for (const frame of frames) {
      if (!LIGHT_PROPERTIES.has(frame.property))
        problems.push(`@keyframes ${name} ${frame.property} (opacity and colour only)`)
    }
  }
  return problems
}

/** A declaration that can place content away from its page order. */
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

/** Five lines built before this rule. The option row's label box sits inside one button, so nothing in it can change
 *  the order of stops. The guided start's header (ticket 48) moves the progress bar, hidden from assistive technology,
 *  and a count that is not a control; its plan row's box holds a field and a tick that keep their page order. They are
 *  listed here so a new one fails. */
const KNOWN_REORDERING = [
  'src/ui/parts/option-row.module.css: .main display: contents',
  'src/ui/screens/guided/guided.module.css: .bar order: 3',
  'src/ui/screens/guided/guided.module.css: .planEnd display: contents',
  'src/ui/screens/guided/guided.module.css: .bar order: 2',
  'src/ui/screens/guided/guided.module.css: .count order: 3',
]

const light = (rule: string, rest = ''): string =>
  `@media screen and (prefers-reduced-motion: no-preference) { :root[data-motion='light'] ${rule} } ${rest}`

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
  test('MX2 Light holds only opacity and colour changes of 150 milliseconds or less, and only -fade or flash keyframes', () => {
    const found = stylesheets().flatMap((file) =>
      lightProblems(readFileSync(file, 'utf8'), tokensCss).map((entry) => `${file}: ${entry}`),
    )
    expect(found).toEqual([])
  })
  test('CM2 no stylesheet moves content out of page order, apart from the five known lines', () => {
    const found = stylesheets().flatMap((file) =>
      reordering(readFileSync(file, 'utf8')).map((entry) => `${file}: ${entry}`),
    )
    expect(found).toEqual(KNOWN_REORDERING)
  })
  test('MX1 planted: motion with no query, with the query and no attribute, and with the attribute and no query each fail', () => {
    const gated =
      "@media screen and (prefers-reduced-motion: no-preference) { :root[data-motion='full'] .a { transition: transform 0.15s; } }"
    expect(motionOutsideGates(gated)).toEqual([])
    expect(motionOutsideGates('.a { transition: transform 0.15s; }')).toEqual([
      '.a transition: transform 0.15s (no screen and no-preference query)',
    ])
    expect(
      motionOutsideGates('@media screen and (prefers-reduced-motion: no-preference) { .a { animation: x 1s } }'),
    ).toEqual(['.a animation: x 1s (no data-motion selector)'])
    expect(
      motionOutsideGates(
        "@media (prefers-reduced-motion: no-preference) { :root[data-motion='full'] .a { animation: x 1s } }",
      ),
    ).toEqual([":root[data-motion='full'] .a animation: x 1s (no screen and no-preference query)"])
    expect(
      motionOutsideGates(
        "@media screen and (prefers-reduced-motion: reduce) { :root[data-motion='full'] .a { animation: x 1s } }",
      ),
    ).toEqual([":root[data-motion='full'] .a animation: x 1s (no screen and no-preference query)"])
    expect(motionOutsideGates("@media screen { :root[data-motion='full'] .a { animation: x 1s } }")).toHaveLength(1)
    expect(
      motionOutsideGates(
        "@media screen and (prefers-reduced-motion: no-preference) { :root[data-motion='full'] .a, .b { animation: x 1s } }",
      ),
    ).toEqual([":root[data-motion='full'] .a, .b animation: x 1s (no data-motion selector)"])
    expect(motionOutsideGates('html { scroll-behavior: smooth }')).toHaveLength(1)
    expect(motionOutsideGates('.a { transition: none }')).toEqual([])
    expect(
      motionOutsideGates(
        "@media screen and (hover: hover) and (prefers-reduced-motion: no-preference) { :root[data-motion='full'] .a:hover { transition: box-shadow 0.15s; } }",
      ),
    ).toEqual([])
  })
  test('MX2 planted: transform, a long duration, a delay and a keyframe that is not a fade each fail in Light', () => {
    const fade = '@keyframes grid-fade { from { opacity: 0 } to { opacity: 1 } }'
    expect(lightProblems(light('.a { animation: grid-fade 150ms ease-out both; }', fade), tokensCss)).toEqual([])
    expect(
      lightProblems(light('.a { animation: grid-fade var(--motion-fast) ease-out both; }', fade), tokensCss),
    ).toEqual([])
    expect(lightProblems(light('.a { transition: opacity 0.15s, color 100ms; }'), tokensCss)).toEqual([])
    expect(lightProblems(light('.a { transform: none; }'), tokensCss)).toHaveLength(1)
    expect(lightProblems(light('.a { transition: transform 0.1s; }'), tokensCss)).toHaveLength(1)
    expect(lightProblems(light('.a { transition: opacity 0.2s; }'), tokensCss)).toHaveLength(1)
    // A duration with no property named is a transition of all, and all includes transform.
    expect(lightProblems(light('.a { transition: 0.15s; }'), tokensCss)).toHaveLength(1)
    expect(lightProblems(light('.a { transition: ease 0.1s; }'), tokensCss)).toHaveLength(1)
    expect(lightProblems(light('.a { transition-duration: 0.1s; }'), tokensCss)).toHaveLength(1)
    expect(lightProblems(light('.a { transition-property: opacity; transition-duration: 0.1s; }'), tokensCss)).toEqual(
      [],
    )
    expect(
      lightProblems(light('.a { animation: grid-fade 0.15s ease-out 0.05s both; }', fade), tokensCss),
    ).toHaveLength(1)
    expect(lightProblems(light('.a { animation-delay: 20ms; }'), tokensCss)).toHaveLength(1)
    expect(lightProblems(light('.a { animation: grid-fade 400ms both; }', fade), tokensCss)).toHaveLength(1)
    expect(
      lightProblems(light('.a { animation: slide 150ms both; }', '@keyframes slide { to { opacity: 1 } }'), tokensCss),
    ).toHaveLength(1)
    for (const property of ['transform', 'clip-path', 'stroke-dashoffset', 'width', 'height', 'grid-template-rows']) {
      const moving = `@keyframes grid-fade { from { ${property}: none } to { opacity: 1 } }`
      expect(lightProblems(light('.a { animation: grid-fade 150ms both; }', moving), tokensCss), property).toHaveLength(
        1,
      )
    }
    expect(
      lightProblems(
        light(
          '.a { animation: flash-odd 0.15s ease-out; }',
          '@keyframes flash-odd { from { opacity: 0.4 } to { opacity: 1 } }',
        ),
        tokensCss,
      ),
    ).toEqual([])
    expect(
      lightProblems(
        "@media screen { :root[data-motion='full'] .a { transform: none; transition: transform 1s } }",
        tokensCss,
      ),
    ).toEqual([])
  })
  test('CM4 the order check finds each way of moving content', () => {
    expect(
      reordering(
        '.a { order: 2 } @media screen and (min-width: 64em) { .b { flex-direction: row-reverse; } .c { flex-flow: column-reverse wrap } .d { grid-auto-flow: row dense } .e { display: contents } }',
      ),
    ).toEqual([
      '.a order: 2',
      '.b flex-direction: row-reverse',
      '.c flex-flow: column-reverse wrap',
      '.d grid-auto-flow: row dense',
      '.e display: contents',
    ])
    expect(reordering('.a { display: grid; grid-column: 2; grid-row: 1 / span 2 }')).toEqual([])
  })
})

// Ticket 61, stage 3c (the owner's pick U5 B): the first short day's ring is drawn when its day has faded in and is on screen.
// Rows BD5-U5i and MO4 to MO7 (a). MO1 is these suites as they stand; MO5 (b) is arithmetic on the tokens.
const RING_GATES = '@media screen and (prefers-reduced-motion: no-preference)'
const timeOf = (name: string): number =>
  times(`x ${new RegExp(`${name}:\\s*([^;]+);`).exec(tokensCss)?.[1] ?? ''}`, tokensCss)[0] ?? Number.NaN

describe('the ring of the first short day (ticket 61, stage 3c)', () => {
  const rules = declarations(calendarCss).filter(({ selector }) => selector.includes('.ringPath'))
  test('BD5-U5i the ring is held only under [data-ring-watch] and drawn only under [data-ring-seen], inside both gates', () => {
    expect(rules.length).toBeGreaterThan(0)
    for (const rule of rules.filter((entry) => isMotion(entry) || entry.property.startsWith('stroke-dash'))) {
      const where = `${rule.selector} ${rule.property}`
      if (!rule.selector.includes('[data-ring-')) continue
      expect(
        rule.atRules.some((at) => at.startsWith(RING_GATES)),
        `${where}: the media query`,
      ).toBe(true)
      expect(rule.selector.startsWith(":root[data-motion='full']"), `${where}: the level`).toBe(true)
    }
    const animated = rules.filter(isMotion)
    expect(animated.length).toBeGreaterThan(0)
    for (const rule of animated) {
      expect(rule.selector, `${rule.selector} ${rule.property}: only a ring that was seen is drawn`).toContain(
        '[data-ring-seen]',
      )
    }
    const hidden = rules.filter((rule) => rule.property === 'stroke-dashoffset' && rule.value === '1')
    expect(hidden.length).toBeGreaterThan(0)
    for (const rule of hidden) {
      expect(rule.selector, `${rule.selector}: only a ring that is watched is held undrawn`).toContain(
        '[data-ring-watch]',
      )
      expect(rule.atRules.some((at) => at.startsWith(RING_GATES))).toBe(true)
    }
    expect(motionOutsideGates(calendarCss)).toEqual([])
  })
  test('BD5-U5i the drawing takes the signature duration and waits as long as its day still has to fade in', () => {
    const shorthand = rules.find((rule) => rule.property === 'animation')
    expect(shorthand?.value).toContain('ring-draw var(--motion-signature)')
    expect(shorthand?.value).toContain('var(--ring-wait, 0ms)')
  })
  test("MO5 (a) the ring uses the duration tokens, and the signature token fits its category and is the ring's 330 ms", () => {
    for (const rule of rules.filter(isMotion)) {
      const literal = rule.value.replaceAll(/var\([^)]*\)/g, '').match(/(?<![\w.-])\d*\.?\d+m?s\b/g)
      expect(literal, `${rule.selector} ${rule.property}: ${rule.value}`).toBeNull()
    }
    expect(timeOf('--motion-signature')).toBe(330)
    expect(timeOf('--motion-signature')).toBeLessThanOrEqual(900)
    expect(timeOf('--motion-fast')).toBeLessThanOrEqual(200)
    expect(timeOf('--motion-base')).toBeLessThanOrEqual(200)
    expect(timeOf('--motion-slow')).toBeLessThanOrEqual(400)
  })
  test('MO5 (b) for any day of a 31-day grid the ring, started the moment its day has faded in, is done within 900 ms', () => {
    const inkMs = 150
    const stepMs = 14
    for (let index = 0; index <= 30; index += 1) {
      expect(index * stepMs + inkMs + timeOf('--motion-signature')).toBeLessThanOrEqual(900)
    }
  })
  test('MO6 the ring animates only its stroke offset', () => {
    const frames = declarations(calendarCss).filter(({ atRules }) => atRules.includes('@keyframes ring-draw'))
    expect(frames.length).toBeGreaterThan(0)
    expect([...new Set(frames.map(({ property }) => property))]).toEqual(['stroke-dashoffset'])
  })
})

/** The one test for an animation that never ends: the longhand count or the shorthand, so the real check and its planted proof share it. */
const endless = ({ property, value }: { property: string; value: string }): boolean =>
  (property === 'animation-iteration-count' && value.includes('infinite')) ||
  (property === 'animation' && /\binfinite\b/.test(value))

describe('what no motion may do (ticket 61, rows MO4 and MO7 (a))', () => {
  test('MO4 no stylesheet repeats an animation without end', () => {
    const found = stylesheets().flatMap((file) =>
      declarations(readFileSync(file, 'utf8'))
        .filter(endless)
        .map(({ selector, property, value }) => `${file}: ${selector} ${property}: ${value}`),
    )
    expect(found).toEqual([])
  })
  test('MO4 planted: both forms of an endless animation are found', () => {
    const planted = declarations('.a { animation: spin 1s infinite; } .b { animation-iteration-count: infinite; }')
    expect(planted.filter(endless)).toHaveLength(2)
    expect(
      declarations('.c { animation: spin 1s 3; } .d { animation-iteration-count: 2; }').filter(endless),
    ).toHaveLength(0)
  })
  test('MO7 (a) print.css has no transition, animation or keyframes', () => {
    expect(printCss).not.toMatch(/\b(transition|animation)\b|@keyframes/)
  })
})
