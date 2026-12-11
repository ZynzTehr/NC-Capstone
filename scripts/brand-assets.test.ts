// scripts/brand-assets.test.ts
// Rows BA1 to BA7 of ticket 61 (the owner's rename and brand assets of 2026-12-09): the site's name, the favicons and touch icon, the
// share card and its tags, and the lockup that the top bar and 404.html both draw. Read as files and as server-rendered markup, so
// the suite lives in scripts/ (a test under src/ may not import node:fs). The built pages are read in e2e/brand.spec.ts.
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'
import { name, siteUrl } from '../app.config.ts'
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
import { BrandLockup, BrandMark } from '../src/ui/parts/brand-mark.tsx'
import { iconLinkProblems, SHARE_LINE, shareTagProblems } from './deployed-checks.ts'
import { inlineProblems } from './export-checks.ts'

const index = readFileSync('index.html', 'utf8')
const notFound = readFileSync('404.html', 'utf8')

/** The width and height that a PNG file declares in its header, or null when it is not a PNG. */
function pngSize(path: string): { width: number; height: number } | null {
  const bytes = readFileSync(path)
  if (bytes.toString('latin1', 1, 4) !== 'PNG') return null
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

/** The shapes of a drawing, in order: each element's name and its attributes but the class. */
function geometry(markup: string): string[] {
  return [...markup.matchAll(/<(circle|path|g)\b([^>]*?)\/?>/g)].map((match) => {
    const attrs = [...(match[2] ?? '').matchAll(/([a-zA-Z][\w-]*)="([^"]*)"/g)]
      .filter((attr) => !['class', 'className'].includes(attr[1] ?? ''))
      .map((attr) => `${attr[1]}=${attr[2]}`)
    return `${match[1]} ${attrs.join(' ')}`
  })
}

describe('the name and the brand files', () => {
  test('BA1 the name is not the working name it replaced, and it is written in app.config.ts alone (the name check holds the rest)', () => {
    expect(name).not.toBe(['Paper', 'Trail'].join(' '))
    expect(name.trim().length).toBeGreaterThanOrEqual(3)
    expect(index).toContain('<title>%APP_NAME%</title>')
    expect(index.toLowerCase()).not.toContain(name.toLowerCase())
  })

  test('BA2 the icon files are the sizes their links promise, and the vector icon is a plain drawing', () => {
    expect(pngSize('public/favicon-32.png')).toEqual({ width: 32, height: 32 })
    expect(pngSize('public/favicon-16.png')).toEqual({ width: 16, height: 16 })
    expect(pngSize('public/apple-touch-icon.png')).toEqual({ width: 180, height: 180 })
    expect(pngSize('public/share-card.png')).toEqual({ width: 1200, height: 630 })
    const svg = readFileSync('public/favicon.svg', 'utf8')
    expect(svg).toMatch(/^<svg [^>]*viewBox="-4 -4 72 72"/)
    expect(svg).not.toMatch(/<script|<style|style=|\son[a-z]+=|href=|<text|<image|data:/i)
    expect(inlineProblems('favicon.svg', svg)).toEqual([])
  })

  test('BA3 both documents link the four icons, each to a root file', () => {
    expect(iconLinkProblems(index)).toEqual([])
    expect(iconLinkProblems(notFound)).toEqual([])
  })

  test('BA4 index.html carries the share tags: the name, the line, the card at siteUrl, website and the large summary card', () => {
    const built = index.replaceAll('%APP_NAME%', name).replaceAll('%SITE_URL%', siteUrl)
    expect(shareTagProblems(built, siteUrl, name, SHARE_LINE)).toEqual([])
    expect(SHARE_LINE).toBe(
      'From your first day home, start planning: your money, the first short day, and one next step toward a steadier life.',
    )
    expect(findBannedPhrases(SHARE_LINE)).toEqual([])
    expect(siteUrl).toMatch(/^https:\/\/[a-z0-9.-]+$/)
    // The tags that are not in the list the owner chose are not added.
    expect(index.match(/<meta\s+(?:property|name)="(?:og|twitter):[^"]+"/g)).toHaveLength(5)
  })

  test('BA5 404.html draws the lockup the top bar draws, shape for shape, with the name as text and the drawing hidden', () => {
    const drawn = renderToStaticMarkup(createElement(BrandLockup, { name }))
    const own = /<svg\s[^>]*viewBox="0 0 443 64"[^>]*>[^]*?<\/svg>/.exec(notFound)?.[0] ?? ''
    expect(own.length).toBeGreaterThan(1000)
    expect(geometry(own)).toEqual(geometry(drawn))
    expect(drawn).toContain('aria-hidden="true"')
    expect(drawn.replaceAll(/<svg[^]*?<\/svg>/g, '')).toContain(`>${name}<`)
    expect(notFound).toContain('<span class="brand-name">%APP_NAME%</span>')
    expect(drawn).not.toMatch(/style=/)
  })

  test('BA6 the mark alone, which the opening page draws beside the name, is the lockup’s mark shape for shape', () => {
    const mark = renderToStaticMarkup(createElement(BrandMark, {}))
    const lockup = renderToStaticMarkup(createElement(BrandLockup, { name }))
    expect(geometry(mark)).toEqual(geometry(lockup).slice(0, 3))
    expect(mark).toContain('aria-hidden="true"')
    expect(mark).toContain('focusable="false"')
  })

  test('BA7 the lockup has the eleven letters of the wordmark, the first "o" is lit, and no letter is a text element', () => {
    const lockup = renderToStaticMarkup(createElement(BrandLockup, { name }))
    expect(lockup).not.toMatch(/<text|<tspan|font-family/)
    const shapes = geometry(lockup).filter((shape) => shape.startsWith('path d=M') && !shape.includes('stroke-width'))
    // Eleven letters and the slit of light.
    expect(shapes).toHaveLength(name.length + 1)
    expect(name).toHaveLength(11)
  })
})
