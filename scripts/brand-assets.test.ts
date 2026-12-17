// scripts/brand-assets.test.ts
// Rows BA1 to BA4: the site's name, favicons, touch icon, share card, and social share tags.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { name, siteUrl } from '../app.config.ts'
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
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
    expect(SHARE_LINE).toBe('Budget helper tool.')
    expect(findBannedPhrases(SHARE_LINE)).toEqual([])
    expect(siteUrl).toMatch(/^https:\/\/[a-z0-9.-]+$/)
    expect(index.match(/<meta\s+(?:property|name)="(?:og|twitter):[^"]+"/g)).toHaveLength(5)
  })
})
