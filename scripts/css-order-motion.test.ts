// Unit suite css-order-motion: rows CM1 to CM4 (ticket 55). Read from every stylesheet under src/.
// CM1: motion is declared only inside `@media (prefers-reduced-motion: no-preference)`, so a person who asked for less
// motion gets none. CM2: nothing on screen is placed out of page order by CSS: no `order`, no reversed flex direction,
// no dense grid packing and no `display: contents`. Layouts place by grid-column and grid-row on wrappers instead.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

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
const NO_PREFERENCE = /^@media\b.*prefers-reduced-motion:\s*no-preference/

/** A declaration that moves something on screen, outside the no-preference query. */
export function motionOutsideNoPreference(text: string): string[] {
  return declarations(text)
    .filter(({ property, value }) =>
      MOTION.test(property) ? value !== 'none' : property === 'scroll-behavior' && value === 'smooth',
    )
    .filter(({ atRules }) => !atRules.some((rule) => NO_PREFERENCE.test(rule)))
    .map(({ selector, property, value }) => `${selector} ${property}: ${value}`)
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

describe('order and motion in the stylesheets', () => {
  test('the stylesheets are found', () => {
    expect(stylesheets().length).toBeGreaterThan(10)
  })
  test('CM1 every transition and animation is inside a prefers-reduced-motion: no-preference query', () => {
    const found = stylesheets().flatMap((file) =>
      motionOutsideNoPreference(readFileSync(file, 'utf8')).map((entry) => `${file}: ${entry}`),
    )
    expect(found).toEqual([])
  })
  test('CM2 no stylesheet moves content out of page order, apart from the five known lines', () => {
    const found = stylesheets().flatMap((file) =>
      reordering(readFileSync(file, 'utf8')).map((entry) => `${file}: ${entry}`),
    )
    expect(found).toEqual(KNOWN_REORDERING)
  })
  test('CM3 the motion check finds motion outside the query and passes it inside', () => {
    expect(motionOutsideNoPreference('.a { transition: transform 0.15s; }')).toEqual(['.a transition: transform 0.15s'])
    expect(motionOutsideNoPreference('@media (prefers-reduced-motion: reduce) { .a { animation: x 1s } }')).toEqual([
      '.a animation: x 1s',
    ])
    expect(motionOutsideNoPreference('html { scroll-behavior: smooth }')).toEqual(['html scroll-behavior: smooth'])
    expect(
      motionOutsideNoPreference(
        '@media (hover: hover) and (prefers-reduced-motion: no-preference) { .a:hover { transition: box-shadow 0.15s; } }',
      ),
    ).toEqual([])
    expect(motionOutsideNoPreference('.a { transition: none }')).toEqual([])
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
