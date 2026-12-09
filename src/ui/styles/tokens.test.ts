// src/ui/styles/tokens.test.ts
// Unit suite design-tokens. Ticket 55 gave the app the redesign mockup's colours: these rows prove every text and control
// edge the new styles draw against the colour next to it, at 4.5 to 1 for text and 3 to 1 for a control edge and the focus
// ring. Row names T1 to T10, CK9, QA1 to QA7 and FE1 to FE4 are kept from tickets 30, 42, 43, 44 and 48.
import { describe, expect, test } from 'vite-plus/test'
import guidedCss from '../screens/guided/guided.module.css?raw'
import fieldErrorCss from '../parts/field-error.module.css?raw'
import optionCss from '../parts/option-row.module.css?raw'
import sheetViewCss from '../parts/sheet-view.module.css?raw'
import controlsCss from '../parts/controls.module.css?raw'
import assetsCardCss from '../screens/enter/assets-card.module.css?raw'
import calendarCss from '../screens/money/calendar.module.css?raw'
import dayPanelCss from '../screens/money/day-panel.module.css?raw'
import moneyCss from '../screens/money/money.module.css?raw'
import trayCss from '../screens/money/tray.module.css?raw'
import baseCss from './base.css?raw'
import printCss from './print.css?raw'
import tokensCss from './tokens.css?raw'

function token(name: string): string {
  const match = new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(tokensCss)
  if (match?.[1] === undefined) throw new Error(`${name} is not a colour in tokens.css`)
  return match[1]
}

/** The rgb() colour and alpha inside a token such as `--hatch: repeating-linear-gradient(…, rgb(120 50 30 / 0.17) …)`. */
function translucent(name: string): { rgb: [number, number, number]; alpha: number } {
  const line = new RegExp(`${name}:([^;]*);`).exec(tokensCss)?.[1] ?? ''
  const match = /rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/.exec(line)
  if (match === null) throw new Error(`${name} holds no translucent colour`)
  return { rgb: [Number(match[1]), Number(match[2]), Number(match[3])], alpha: Number(match[4]) }
}

/** A translucent colour laid over a solid one, as the browser paints it. */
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

/** A token that is a whole number of milliseconds. */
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
const cut = (value: number) => Math.floor(value * 10) / 10

/** Every surface text or a control sits on: the page, the hover and error fill, a card, a field, a short day, the tinted
 *  head and foot of a card, and the white paper of the sheet preview. */
const SURFACES = [
  '--paper',
  '--paper-2',
  '--card',
  '--field',
  '--cell-fill',
  '--hatch-fill',
  '--error-fill',
  '--card-tint',
  '--row-fill',
  '--add-fill',
  '--sheet-fill',
] as const
/** The native edge of a radio or a tick in Chromium and WebKit. */
const NATIVE_EDGE = '#767676'

describe('text at 4.5 to 1 or more', () => {
  test('T1 ink on paper', () => {
    const ratio = contrast(token('--ink'), token('--paper'))
    expect(ratio).toBeGreaterThanOrEqual(4.5)
    expect(cut(ratio)).toBe(13.5)
  })
  test('T2 muted ink on paper', () => {
    const ratio = contrast(token('--muted-ink'), token('--paper'))
    expect(ratio).toBeGreaterThanOrEqual(4.5)
    expect(cut(ratio)).toBe(6.9)
  })
  test('T3 white on the primary button, on its hover and on the green of an answered option', () => {
    expect(cut(contrast(token('--on-action'), token('--primary')))).toBe(10.9)
    for (const fill of ['--primary', '--primary-hover', '--green']) {
      expect(contrast(token('--on-action'), token(fill)), fill).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('T5 ink and muted ink on every surface', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--ink'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
      expect(contrast(token('--muted-ink'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('T11 links and text buttons in the primary colour on every surface and on the hover tint of a secondary button', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--primary'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
    const hover = over(translucent('--ghost-hover'), token('--paper'))
    expect(contrast(token('--primary'), hover)).toBeGreaterThanOrEqual(4.5)
  })
  test('T12 the faint ink of a day outside the plan is darkened from the mockup until it reads at 4.5 to 1', () => {
    expect(contrast('#8b8470', token('--paper'))).toBeLessThan(4.5)
    expect(token('--faint')).not.toBe('#8b8470')
    expect(contrast(token('--faint'), token('--paper'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--faint'), token('--card'))).toBeGreaterThanOrEqual(4.5)
  })
  test('T13 the header bar: ink and muted ink on its translucent fill over the page', () => {
    const bar = over(translucent('--header-fill'), token('--paper'))
    expect(contrast(token('--ink'), bar)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--muted-ink'), bar)).toBeGreaterThanOrEqual(4.5)
  })
  test('T14 the page texture is too faint to change the contrast of ink or muted ink on the page', () => {
    const dot = over(translucent('--texture'), token('--paper'))
    expect(contrast(token('--ink'), dot)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--muted-ink'), dot)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--primary'), dot)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the calendar marks of tickets 42 and 43', () => {
  test('T9 a figure on a short day reads on the hatch fill and on a hatch line, and the heavy borders are Ink', () => {
    const line = over(translucent('--hatch'), token('--hatch-fill'))
    expect(contrast(token('--ink'), token('--hatch-fill'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--ink'), line)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--ink'), token('--card'))).toBeGreaterThanOrEqual(3)
  })
  test('CK9 the back-on-track ring is green, at least 3 to 1 against a day, the page and a short day', () => {
    for (const surface of ['--card', '--paper', '--hatch-fill']) {
      expect(contrast(token('--green'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
  })
  test('CP24 (ticket 64) the green of the bar and the words With pay, Pay counted and +$ is at least 4.5 to 1 as text on a day, the page, the card tint and a short day', () => {
    for (const surface of ['--card', '--paper', '--card-tint', '--hatch-fill']) {
      expect(contrast(token('--green'), token(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
  })
  test('CP24b (ticket 64) With pay on a short day is Ink, because the green is under 4.5 to 1 on the hatch line', () => {
    const line = over(translucent('--hatch'), token('--hatch-fill'))
    expect(contrast(token('--green'), line)).toBeLessThan(4.5)
    expect(contrast(token('--ink'), line)).toBeGreaterThanOrEqual(4.5)
    expect(/\.short \.withPay \{\s*color: var\(--ink\);/.test(calendarCss)).toBe(true)
  })
  test('T26 the desk under the sheet preview is a darker paper that holds no text, and the paper on it is white', () => {
    expect(token('--sheet-fill')).toBe('#ffffff')
    expect(contrast(token('--desk'), token('--paper'))).toBeLessThan(1.5)
    expect(contrast(token('--ink'), token('--desk'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('--focus'), token('--desk'))).toBeGreaterThanOrEqual(3)
    expect(tokensCss).toMatch(/--shadow-sheet: [^;]*;/)
  })
  test('T26b the shade at the edge of a wide part of the sheet preview is the control edge, 3 to 1 or more against the paper, and no colour is mixed in the stylesheet', () => {
    expect(contrast(token('--control-edge'), token('--sheet-fill'))).toBeGreaterThanOrEqual(3)
    expect(sheetViewCss).toMatch(/linear-gradient\(to right, var\(--control-edge\), transparent\)/)
    expect(sheetViewCss).toMatch(/linear-gradient\(to left, var\(--control-edge\), transparent\)/)
    expect(sheetViewCss).not.toContain('color-mix')
    const shade = /@media screen \{\s*\.scroller \{[^}]*\}/.exec(sheetViewCss)?.[0] ?? ''
    expect(shade).toContain('var(--sheet-fill)')
    expect(shade).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
  })
  test('T15 the pencil ring of a later stage is at least 3 to 1 against a day, the page and a short day', () => {
    for (const surface of ['--card', '--paper', '--hatch-fill']) {
      expect(contrast(token('--pencil'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('control edges and the focus ring at 3 to 1 or more', () => {
  test('T4 and T6 a field edge is Ink, against the page, a card, a field and the error tint', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--ink'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
  })
  test('T10 the edge of the primary and the secondary button against the page and a card', () => {
    for (const surface of ['--paper', '--card', '--paper-2']) {
      expect(contrast(token('--primary'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
  })
  test('T16 the control edge of an option, Back, a month button or a day, against the page, a card and the hover fill', () => {
    for (const surface of ['--paper', '--card', '--paper-2', '--field']) {
      expect(contrast(token('--control-edge'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
  })
  test('T17 the light Rule colour falls short of 3 to 1, so it is never the edge of a control', () => {
    expect(contrast(token('--rule'), token('--card'))).toBeLessThan(3)
    expect(contrast(token('--rule'), token('--paper'))).toBeLessThan(3)
  })
  test('T18 the focus ring against every surface, and against the white line inside it', () => {
    for (const surface of SURFACES) {
      expect(contrast(token('--focus'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    expect(baseCss).toMatch(/:focus-visible\s*{\s*outline: var\(--focus-outer\) solid var\(--focus\);/)
    expect(baseCss).toContain('box-shadow: 0 0 0 var(--focus-inner) var(--field);')
  })
  test('T19 a radio or a tick: its native edge against the page, a card and the pressed fill of a pill or a segment, and its fill in the primary colour', () => {
    for (const surface of ['--paper', '--card', '--field', '--paper-2']) {
      expect(contrast(NATIVE_EDGE, token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    expect(baseCss).toContain('accent-color: var(--primary);')
  })
})

describe('the guided start option buttons of ticket 44', () => {
  test('QA1 ink on Paper 2, the hover and pressed fill, is at least 4.5 to 1', () => {
    expect(contrast(token('--ink'), token('--paper-2'))).toBeGreaterThanOrEqual(4.5)
    expect(cut(contrast(token('--ink'), token('--paper-2')))).toBe(12.2)
  })
  test('QA2 white on green, the answered option, is at least 4.5 to 1', () => {
    expect(contrast(token('--on-action'), token('--green'))).toBeGreaterThanOrEqual(4.5)
  })
  test('QA3 green against the page and a card is at least 3 to 1', () => {
    expect(contrast(token('--green'), token('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--green'), token('--card'))).toBeGreaterThanOrEqual(3)
  })
  test('QA4 the Ink border of an open option against a card and the page is at least 3 to 1', () => {
    expect(contrast(token('--ink'), token('--card'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--ink'), token('--paper'))).toBeGreaterThanOrEqual(3)
  })
  test('QA5 the control edge of a plain option against a card is at least 3 to 1', () => {
    expect(contrast(token('--control-edge'), token('--card'))).toBeGreaterThanOrEqual(3)
  })
  test('QA6 the stylesheet draws the pairs of QA1 to QA5 from these tokens and no other colour', () => {
    expect(optionCss).toMatch(/\.option:hover\s*{\s*background: var\(--paper-2\)/)
    expect(optionCss).toMatch(/\.option:active\s*{\s*background: var\(--paper-2\)/)
    expect(optionCss).toContain('background: var(--green)')
    expect(optionCss).toContain('color: var(--on-action)')
    expect(optionCss).toContain('border: 3px solid var(--ink)')
    expect(optionCss).toContain('border: var(--edge-card) solid var(--control-edge)')
    expect(optionCss).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
  })
  test('QA7 muted ink, the colour of the plan hint, on a card is at least 4.5 to 1', () => {
    expect(contrast(token('--muted-ink'), token('--card'))).toBeGreaterThanOrEqual(4.5)
    expect(guidedCss).toMatch(/\.planHint\s*{[^}]*color: var\(--muted-ink\)/)
  })
})

describe('a field in error, ticket 48, in the look of ticket 55', () => {
  test('FE1 the pencil edge against the error tint, a card, the page and a field is at least 3 to 1, and Ink text on the tint is at least 4.5 to 1', () => {
    for (const surface of ['--error-fill', '--card', '--paper', '--field']) {
      expect(contrast(token('--pencil'), token(surface)), surface).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(token('--ink'), token('--error-fill'))).toBeGreaterThanOrEqual(4.5)
  })
  test('FE2 a link or a text button in the block reads on the tint', () => {
    expect(contrast(token('--primary'), token('--error-fill'))).toBeGreaterThanOrEqual(4.5)
  })
  test('FE3 the native edge of a radio or a tick (#767676) against the tint and against the Field ring is at least 3 to 1', () => {
    expect(contrast(NATIVE_EDGE, token('--error-fill'))).toBeGreaterThanOrEqual(3)
    expect(contrast(NATIVE_EDGE, token('--field'))).toBeGreaterThanOrEqual(3)
  })
  test('FE4 the stylesheet draws the block and the summary with a pencil edge on the error tint, a box edge in pencil and the ring in Field, and no other colour', () => {
    expect(fieldErrorCss).toMatch(/div\.invalid\s*{[^}]*border: var\(--edge-field\) solid var\(--pencil\)/)
    expect(fieldErrorCss).toMatch(/div\.invalid\s*{[^}]*background: var\(--error-fill\)/)
    expect(fieldErrorCss).toMatch(/\.summary:not\(:empty\)\s*{[^}]*border: var\(--edge-field\) solid var\(--pencil\)/)
    expect(fieldErrorCss).toMatch(/\.summary:not\(:empty\)\s*{[^}]*background: var\(--error-fill\)/)
    expect(fieldErrorCss).toContain('border-color: var(--pencil)')
    expect(fieldErrorCss).toContain('outline: var(--focus-inner) solid var(--field)')
    expect(fieldErrorCss).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/)
    expect(fieldErrorCss).not.toContain('border-left')
  })
})

describe('the fills of an open cost on Enter (ticket 56)', () => {
  test('T40 ink, muted ink and the primary colour read on the open row and on the dashed box, and the pill edge and the focus ring stand out', () => {
    for (const fill of ['--row-fill', '--add-fill']) {
      expect(contrast(token('--ink'), token(fill)), fill).toBeGreaterThanOrEqual(4.5)
      expect(contrast(token('--muted-ink'), token(fill)), fill).toBeGreaterThanOrEqual(4.5)
      expect(contrast(token('--primary'), token(fill)), fill).toBeGreaterThanOrEqual(4.5)
      expect(contrast(token('--control-edge'), token(fill)), fill).toBeGreaterThanOrEqual(3)
      expect(contrast(token('--focus'), token(fill)), fill).toBeGreaterThanOrEqual(3)
    }
  })
  test('T41 the words of a ticked pill and of a chosen segment, in the card colour, read on the Ink fill', () => {
    expect(contrast(token('--card'), token('--ink'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the tokens as written', () => {
  test('T7 the colours equal the values of ticket 55, with the faint ink and the control edge chosen for contrast', () => {
    const expected: [string, string][] = [
      ['--paper', '#F4EFE4'],
      ['--paper-2', '#EBE4D2'],
      ['--card', '#FFFDF7'],
      ['--field', '#FFFFFF'],
      ['--ink', '#1B2433'],
      ['--muted-ink', '#485164'],
      ['--faint', '#6F6957'],
      ['--rule', '#CDC4AE'],
      ['--control-edge', '#807966'],
      ['--primary', '#243B6B'],
      ['--primary-hover', '#1B2F58'],
      ['--on-action', '#FFFFFF'],
      ['--green', '#1F6B4A'],
      ['--pencil', '#B3361B'],
      ['--focus', '#1D4ED8'],
      ['--hatch-fill', '#FBF3EC'],
      ['--error-fill', '#FFF1EC'],
      ['--desk', '#D9D3C2'],
      ['--sheet-fill', '#FFFFFF'],
      ['--card-tint', '#F9F3E3'],
      ['--row-fill', '#FBF6E6'],
      ['--add-fill', '#FFFAF0'],
    ]
    // The project formatter writes hex digits in lowercase, so the case is not compared.
    expect(expected.map(([name]) => [name, token(name).toUpperCase()])).toEqual(expected)
  })
  test('T20 headings and figures use the serif stack, made of system fonts only', () => {
    expect(tokensCss).toContain(
      "--serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif;",
    )
    expect(baseCss).toMatch(/h1,\s*h2,\s*h3\s*{\s*font-family: var\(--serif\);/)
    for (const text of [tokensCss, baseCss]) expect(text).not.toMatch(/@font-face|url\(/)
  })
  test('T21 on paper the serif, the texture, the tinted hatch, the shadows and the accent colours give way to black on white', () => {
    const print = /@media print\s*{\s*[^]*?:root\s*{([^}]*)}/.exec(printCss)?.[1] ?? ''
    for (const line of [
      '--serif: var(--font);',
      '--texture: none;',
      '--hatch-fill: #fff;',
      '--card: #fff;',
      '--paper-2: #fff;',
      '--primary: #000;',
      '--green: #000;',
      '--pencil: #000;',
      '--shadow-button: none;',
      '--shadow-card: none;',
      '--shadow-dialog: none;',
      '--desk: #fff;',
      '--sheet-fill: #fff;',
      '--card-tint: #fff;',
      '--row-fill: #fff;',
      '--add-fill: #fff;',
      '--shadow-sheet: none;',
    ]) {
      expect(print).toContain(line)
    }
  })
  test('T22 on paper the type keeps its size, line height and letter spacing from before ticket 55', () => {
    const print = /@media print\s*{\s*[^]*?:root\s*{([^}]*)}/.exec(printCss)?.[1] ?? ''
    for (const line of [
      '--text-body: 1.125rem;',
      '--line-body: 1.6;',
      '--text-h1: 1.75rem;',
      '--text-h2: 1.25rem;',
      '--text-h3: 1.17em;',
      '--radius: 0.375rem;',
    ]) {
      expect(print).toContain(line)
    }
    const media = printCss.slice(printCss.indexOf('@media print'))
    expect(media).toMatch(/h1,\s*h2,\s*h3\s*{[^}]*letter-spacing: normal;/)
    expect(media).toMatch(/\bh1\s*{[^}]*line-height: 1\.25;/)
    expect(media).toMatch(/\bh2\s*{[^}]*line-height: 1\.3;/)
    expect(media).toMatch(/\bh3\s*{[^}]*line-height: inherit;/)
  })
  test("T23 the wide frame is 75rem, the mockup's 1200 pixel wrap, with the 2rem gutter inside it", () => {
    expect(tokensCss).toContain('--wrap: 75rem;')
  })
  test('T24 section headings take the serif heading of base.css, not a small upper-case label in the sans', () => {
    const rules: [string, string, string][] = [
      ['money.module.css', moneyCss, 'sectionHeading'],
      ['tray.module.css', trayCss, 'heading'],
      ['day-panel.module.css', dayPanelCss, 'subHeading'],
      ['assets-card.module.css', assetsCardCss, 'heading'],
    ]
    // Ticket 56, row E25: Enter's side card heading is 22 pixels, as the mockup draws it, so it is a size and not a token.
    const sized = new Set(['assets-card.module.css'])
    for (const [file, css, name] of rules) {
      const body = new RegExp(`\\.${name}\\s*{([^}]*)}`).exec(css)?.[1]
      expect(body, file).toBeDefined()
      for (const banned of ['text-transform', 'letter-spacing', 'font-family', 'color:']) {
        expect(body, `${file} .${name}`).not.toContain(banned)
      }
      expect(body, `${file} .${name}`).toMatch(
        sized.has(file) ? /font-size: 1\.375rem/ : /font-size: var\(--text-h[23]\)/,
      )
    }
  })
  test('T25 the primary and the secondary button centre their label, are 3rem tall and size to it at every width, with the mockup padding of 10 by 22 pixels', () => {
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
  test('the raw texts are read and not empty', () => {
    expect(tokensCss).toContain('--paper')
    expect(baseCss).toContain('box-sizing')
  })
  test('T8 no motion in tokens.css or base.css', () => {
    for (const text of [tokensCss, baseCss]) {
      for (const word of ['transition', 'animation', '@keyframes', 'scroll-behavior']) expect(text).not.toContain(word)
    }
  })
  test('T26 the three motion tokens are times in milliseconds, in order, and Light keeps to the fast one (ticket 62)', () => {
    expect([time('--motion-fast'), time('--motion-base'), time('--motion-slow')]).toEqual([120, 180, 400])
    expect(time('--motion-fast')).toBeLessThanOrEqual(150)
  })
  test('T27 the signature token is the ring of the first short day: 330 ms, under the 900 ms limit (ticket 61, stage 3c)', () => {
    expect(time('--motion-signature')).toBe(330)
  })
  test('T28 the shared language of the Polished direction: the times are in milliseconds, one curve for what arrives, and the halo is the focus colour (ticket 62, stage 3)', () => {
    const times = [
      '--motion-screen',
      '--motion-lead',
      '--motion-step',
      '--motion-grow',
      '--motion-control',
      '--motion-halo',
      '--motion-press',
      '--motion-dialog',
      '--motion-frame',
      '--motion-foot',
      '--motion-gap',
      '--motion-into',
    ].map(time)
    expect(times).toEqual([220, 280, 240, 220, 160, 200, 90, 200, 260, 320, 60, 340])
    // Nothing a person waits on is longer than half a second, and a door's growth is the 300 to 400 ms the owner asked for.
    expect(Math.max(...times)).toBeLessThan(500)
    expect(time('--motion-into')).toBeGreaterThanOrEqual(300)
    expect(time('--motion-into')).toBeLessThanOrEqual(400)
    expect(tokensCss).toMatch(/--motion-ease:\s*cubic-bezier\(0\.22, 1, 0\.36, 1\);/)
    // The travel is small: a rise of 8 pixels, a step's 16 and a dialog's 6.
    expect(tokensCss).toMatch(/--motion-rise:\s*8px;/)
    expect(tokensCss).toMatch(/--motion-travel:\s*16px;/)
    expect(tokensCss).toMatch(/--motion-dialog-rise:\s*6px;/)
  })
  test('T29 the halo round a field is the focus colour at 13 percent, not a colour of its own; the ring beside it is as it was', () => {
    expect(tokensCss).toMatch(/--halo:\s*color-mix\(in srgb, var\(--focus\) 13%, transparent\);/)
    // The halo is decoration beside the outline, never in place of it: the ring's own colour keeps 3 to 1 against a field and the page.
    expect(contrast(token('--focus'), token('--field'))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('--focus'), token('--paper'))).toBeGreaterThanOrEqual(3)
    expect(baseCss).toMatch(/:focus-visible\s*\{[^}]*outline:\s*var\(--focus-outer\) solid var\(--focus\)/)
  })
})
