// scripts/static-pages.test.ts
// Rows SP1 to SP10 of ticket 61, stage 3e (the owner's answers of 2026-12-08, ticket 35): the pages a person meets when the app does
// not start. The not-found page (404.html, built to out/404.html), the note for a browser with scripts off and the note for a load that
// did not finish (both in index.html, inside the app's root), and the two stylesheets that draw them. They are read as text, so they
// live in scripts/. No inline style, no inline script, no request beyond the site's own origin.
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
import { WrenAvatar } from '../src/ui/wren/wren-avatar.tsx'
import { cssProblems, firstLoadAssets, inlineProblems } from './export-checks.ts'
import { DEMONSTRATION_LINE, NOT_FOUND_HEADING } from './policy.ts'
import { name } from '../app.config.ts'

const notFound = readFileSync('404.html', 'utf8')
const index = readFileSync('index.html', 'utf8')
const notFoundCss = readFileSync('public/not-found.css', 'utf8')
const bootCss = readFileSync('public/boot.css', 'utf8')
const tokens = readFileSync('src/ui/styles/tokens.css', 'utf8')
const frame = readFileSync('src/ui/shell/frame.tsx', 'utf8')

const NOT_FOUND_TEXT =
  'The address may have a typo, or the page has moved. Nothing you typed into this site was sent anywhere.'
const NO_SCRIPT_TEXT =
  "This site needs JavaScript to work. Turn it on in your browser's settings, then reload. Nothing you type here leaves your device."
const LOAD_TEXT = "This page didn't load all the way. Check your connection, then try again."

/** The text of a piece of markup, tags dropped and spaces collapsed. */
function textOf(html: string): string {
  return html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

/** The markup between the opening tag that holds `marker` and its closing tag of the same name. */
function blockOf(html: string, marker: string, tag: string): string {
  const at = html.indexOf(marker)
  if (at < 0) return ''
  const open = html.lastIndexOf(`<${tag}`, at)
  const close = html.indexOf(`</${tag}>`, at)
  return open < 0 || close < 0 ? '' : html.slice(open, close + tag.length + 3)
}

/** Every custom property a stylesheet's :root block declares, as name to value with the spaces collapsed. */
function customProperties(css: string): Map<string, string> {
  const found = new Map<string, string>()
  for (const match of css.replaceAll(/\/\*[^]*?\*\//g, '').matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    found.set(match[1] ?? '', (match[2] ?? '').replaceAll(/\s+/g, ' ').trim())
  }
  return found
}

function hexOf(css: string, token: string): string {
  const value = customProperties(css).get(token)
  if (value === undefined || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${token} is not a colour`)
  return value
}
/** A reader of the colour tokens one stylesheet declares. */
function colourOf(css: string): (token: string) => string {
  return (token) => hexOf(css, token)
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

/** The shapes of a drawing: each element's name and its attributes but the class, in order. */
function geometry(markup: string): string[] {
  return [...markup.matchAll(/<(circle|ellipse|path|g|rect)\b([^>]*?)\/?>/g)].map((match) => {
    const attrs = [...(match[2] ?? '').matchAll(/([a-zA-Z][\w-]*)="([^"]*)"/g)]
      .filter((attr) => !['class', 'className'].includes(attr[1] ?? ''))
      .map((attr) => `${attr[1]}=${attr[2]}`)
    return `${match[1]} ${attrs.join(' ')}`
  })
}

describe('the not-found page (404.html)', () => {
  test('SP1 the title, the heading, the words, the link and the demonstration line are the ones the owner chose', () => {
    expect(notFound).toContain('<title>Page not found</title>')
    expect(NOT_FOUND_HEADING).toBe("This page isn't here")
    expect(blockOf(notFound, '<h1', 'h1')).toContain(`>${NOT_FOUND_HEADING}</h1>`)
    expect(textOf(notFound)).toContain(NOT_FOUND_TEXT)
    const link = /<a\s([^>]*)>\s*Go to the start\s*<\/a>/.exec(notFound)
    expect(link?.[1]).toContain('href="/"')
    expect(link?.[1]).toMatch(/class="[^"]*\bprimary\b/)
    expect(notFound).toContain(`<p>${DEMONSTRATION_LINE.replace('D', 'd')}</p>`)
    expect(notFound).toMatch(/<meta name="robots" content="noindex"/)
    expect(notFound).toMatch(/<html lang="en" translate="no">/)
    expect(notFound.match(/<h1[\s>]/g)).toHaveLength(1)
  })

  test("SP2 the site's name is the build's placeholder and never typed here, the logo and Wren are drawings hidden from assistive technology", () => {
    expect(notFound).toContain('%APP_NAME%')
    expect(notFound.toLowerCase()).not.toContain(name.toLowerCase())
    const drawings = [...notFound.matchAll(/<svg\s([^>]*)>/g)].map((match) => match[1] ?? '')
    expect(drawings).toHaveLength(2)
    for (const attrs of drawings) {
      expect(attrs).toContain('aria-hidden="true"')
      expect(attrs).toContain('focusable="false"')
    }
  })

  test('SP3 it draws with a stylesheet of the same origin and holds no inline style, script, handler or outside address', () => {
    expect(notFound).toContain('<link rel="stylesheet" href="/not-found.css"')
    expect(inlineProblems('404.html', notFound)).toEqual([])
    expect(notFound).not.toMatch(/https?:\/\//)
    expect(cssProblems('not-found.css', notFoundCss)).toEqual([])
  })

  test("SP4 the logo is the top bar's mark and Wren is the avatar's drawing in the unsure pose, shape for shape", () => {
    for (const piece of [
      'x="5" y="3" width="22" height="26" rx="3"',
      'd="M10 11h12M10 16h12M10 21h7"',
      'd="M20 24c3-1 5-4 5-7"',
    ]) {
      expect(frame, piece).toContain(piece)
      expect(notFound, piece).toContain(piece)
    }
    const drawn = renderToStaticMarkup(createElement(WrenAvatar, { pose: 'unsure' }))
    const copy = /<svg\s[^>]*data-pose="unsure"[^>]*>[^]*?<\/svg>/.exec(notFound)?.[0] ?? ''
    expect(copy.length).toBeGreaterThan(200)
    expect(geometry(copy)).toEqual(geometry(drawn))
  })

  test('SP5 every colour of the page is a custom property that equals the token of the same name', () => {
    const own = customProperties(notFoundCss)
    expect(own.size).toBeGreaterThan(10)
    const theirs = customProperties(tokens)
    for (const [token, value] of own) expect(value, token).toBe(theirs.get(token))
    // The only raw colours are the declarations of the custom properties themselves.
    const outside = notFoundCss.replaceAll(/\/\*[^]*?\*\//g, '').replaceAll(/--[a-z0-9-]+\s*:[^;]+;/g, '')
    expect(outside).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/)
    for (const used of notFoundCss.matchAll(/var\((--[a-z0-9-]+)\)/g))
      expect(own.has(used[1] ?? ''), used[1]).toBe(true)
  })

  test('SP6 contrast: text is 4.5 to 1 on its ground, the button edge and the focus ring are 3 to 1 on the page', () => {
    const c = colourOf(notFoundCss)
    for (const ground of ['--paper', '--card']) {
      expect(contrast(c('--ink'), c(ground)), `ink on ${ground}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c('--muted-ink'), c(ground)), `muted ink on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(c('--on-action'), c('--primary'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('--on-action'), c('--primary-hover'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('--primary'), c('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(c('--focus'), c('--paper'))).toBeGreaterThanOrEqual(3)
  })

  test('SP7 nothing on the page moves', () => {
    expect(notFoundCss).not.toMatch(/\b(animation|transition|@keyframes)\b/)
  })

  test("SP15 the heading is capped by the window's share as the app's is, the title row wraps so Wren sits above it before a word breaks, and the bar is laid out as the app's", () => {
    const rules = notFoundCss.replaceAll(/\/\*[^]*?\*\//g, '')
    expect(rules).toMatch(/h1\s*\{[^}]*font-size:\s*max\([^;]*min\(var\(--text-h1\),\s*10\.7vw\)\)/)
    expect(rules).toMatch(/\.title\s*\{[^}]*flex-wrap:\s*wrap/)
    expect(rules).toMatch(/h1\s*\{[^}]*flex:\s*1 1 11rem/)
    expect(rules).toMatch(/\.top \.bar\s*\{[^}]*display:\s*flex/)
    expect(rules).toMatch(/\.top \.bar\s*\{[^}]*align-items:\s*center/)
  })
})

describe('the notes in index.html for a page that did not start', () => {
  const root = index.slice(index.indexOf('<div id="root">'), index.indexOf('<script type="module"'))
  const scriptsOff = blockOf(index, NO_SCRIPT_TEXT, 'noscript')
  const loadFailed = blockOf(index, 'class="load-failed"', 'div')

  test('SP8 scripts off: the words of the owner, in a noscript element inside the root, with no heading', () => {
    expect(root).toContain('<noscript>')
    expect(scriptsOff).not.toBe('')
    expect(textOf(scriptsOff)).toBe(NO_SCRIPT_TEXT)
    expect(scriptsOff).not.toMatch(/<h[1-6][\s>]|<a[\s>]|<button/)
  })

  test('SP9 a load that did not finish: static markup in the root, a link to the current page, no heading, no live region', () => {
    expect(loadFailed).not.toBe('')
    expect(root).toContain(loadFailed)
    expect(textOf(loadFailed)).toBe(`${LOAD_TEXT} Try again`)
    const link = /<a\s([^>]*)>\s*Try again\s*<\/a>/.exec(loadFailed)
    expect(link?.[1]).toContain('href="/"')
    expect(link?.[1]).toMatch(/class="[^"]*\bprimary\b/)
    expect(loadFailed).not.toMatch(/<h[1-6][\s>]|role=|aria-live|<script|<noscript/)
    // The older-browser notice is still the one block that holds the two official links (C14).
    expect(index).toContain('class="fallback"')
  })

  test("SP10 the stylesheet is the site's own, listed in the head, and nothing inline is added", () => {
    expect(index).toContain('<link rel="stylesheet" href="/boot.css"')
    expect(firstLoadAssets(index.replace('/src/main.tsx', '/assets/main.js'))).toContain('/boot.css')
    expect(inlineProblems('index.html', index)).toEqual([])
    expect(cssProblems('boot.css', bootCss)).toEqual([])
  })

  test('SP11 the load note shows nothing and takes no room at first, and is shown after about 8 seconds by a CSS animation with no script; scripts off hide it', () => {
    const rules = bootCss.replaceAll(/\/\*[^]*?\*\//g, '')
    expect(rules).toMatch(/\.load-failed\s*\{[^}]*visibility:\s*hidden/)
    expect(rules).toMatch(/\.load-failed\s*\{[^}]*max-height:\s*0/)
    expect(rules).toMatch(/animation-delay:\s*8s/)
    expect(rules).toMatch(/animation-fill-mode:\s*forwards/)
    // The reveal runs with scripts on or off in a browser that has the range syntax, including one that does not know the scripting feature (Safari 16.4 to 16.7):
    // it is not inside a scripting query, and only the query for scripts off takes the note away.
    expect(rules).not.toMatch(/@media\s*\(scripting:\s*enabled\)/)
    expect(rules).toMatch(/@media\s*\(scripting:\s*none\)\s*\{\s*\.load-failed\s*\{\s*display:\s*none/)
    expect(rules).toMatch(
      /@media\s*\(width\s*>=\s*0px\)\s*\{\s*\.load-failed\s*\{[^}]*animation-name:\s*load-failed-show/,
    )
    // The reveal changes visibility and the room the note takes, and moves nothing: no fade, no repeat.
    const keyframes = [...rules.matchAll(/@keyframes\s+([a-z-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
    expect(keyframes).toHaveLength(1)
    expect(keyframes[0]?.[2]).toMatch(/visibility:\s*visible/)
    expect(keyframes[0]?.[2]).not.toMatch(/transform|opacity|translate|scale|rotate/)
    expect(rules).not.toMatch(/infinite|animation-iteration-count:\s*(?!1\b)/)
    expect(rules).not.toMatch(/\btransition\b/)
  })

  test('SP16 the reveal is gated on the range syntax of media queries, so a browser older than the build can run (Safari before 16.4) never shows the dropped-connection advice', () => {
    const rules = bootCss.replaceAll(/\/\*[^]*?\*\//g, '')
    // The base rule only hides; no animation is declared outside the gate except nothing at all.
    const base = /(^|\})\s*\.load-failed\s*\{([^}]*)\}/.exec(rules)?.[2] ?? ''
    expect(base).toMatch(/visibility:\s*hidden/)
    expect(base).not.toMatch(/animation/)
    // The keyframes and the delay are reachable only inside the gate.
    const gate = /@media\s*\(width\s*>=\s*0px\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/.exec(rules)?.[1] ?? ''
    expect(gate).toMatch(/animation-delay:\s*8s/)
    expect(gate).toMatch(/animation-name:\s*load-failed-show/)
    expect(rules.replace(gate, '')).not.toMatch(/animation-(name|delay|duration)/)
  })

  test('SP14 the load note comes before the older-browser notice, so a person on a dropped connection reads it first', () => {
    expect(root.indexOf('class="load-failed"')).toBeGreaterThan(-1)
    expect(root.indexOf('class="load-failed"')).toBeLessThan(root.indexOf('class="fallback"'))
  })

  test('SP12 the colours of boot.css are tokens with the same value, and its text and button keep their contrast', () => {
    const own = customProperties(bootCss)
    const theirs = customProperties(tokens)
    expect(own.size).toBeGreaterThan(6)
    for (const [token, value] of own) expect(value, token).toBe(theirs.get(token))
    const outside = bootCss.replaceAll(/\/\*[^]*?\*\//g, '').replaceAll(/--[a-z0-9-]+\s*:[^;]+;/g, '')
    expect(outside).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/)
    for (const used of bootCss.matchAll(/var\((--[a-z0-9-]+)\)/g)) expect(own.has(used[1] ?? ''), used[1]).toBe(true)
    const c = colourOf(bootCss)
    expect(contrast(c('--ink'), c('--card'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('--on-action'), c('--primary'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('--primary'), c('--paper'))).toBeGreaterThanOrEqual(3)
    expect(contrast(c('--focus'), c('--paper'))).toBeGreaterThanOrEqual(3)
  })

  test('SP13 every new sentence passes the banned phrases', () => {
    for (const line of [NOT_FOUND_HEADING, NOT_FOUND_TEXT, 'Go to the start', NO_SCRIPT_TEXT, LOAD_TEXT, 'Try again']) {
      expect(findBannedPhrases(line), line).toEqual([])
    }
  })
})
