// scripts/fallback-notice.test.ts
// Rows C14 and B16: the older-browser notice in index.html, held to the register and to the banned phrases.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
import { longDate, register } from '../src/packages/content/index.ts'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const start = html.indexOf('class="fallback"')
const open = html.indexOf('>', start) + 1
const notice = html.slice(open, html.indexOf('</div>', open))
const text = notice
  .replace(/<[^>]*>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
const record = register.find((candidate) => candidate.id === 'somewhere-else')

describe('the older-browser notice', () => {
  test('C14 holds the register addresses, the link attributes, the date and one h1', () => {
    expect(start).toBeGreaterThan(-1)
    expect(record).toBeDefined()
    const anchors = [...notice.matchAll(/<a\s([^>]*)>/g)].map((match) => match[1] ?? '')
    expect(anchors).toHaveLength(2)
    const hrefs = anchors.map((attrs) => /href="([^"]*)"/.exec(attrs)?.[1])
    expect(hrefs).toEqual((record !== undefined && 'links' in record ? record.links : []).map((link) => link.url))
    for (const attrs of anchors) {
      expect(attrs).toContain('target="_blank"')
      expect(attrs).toContain('rel="noopener noreferrer"')
      expect(attrs).toContain('referrerpolicy="no-referrer"')
    }
    expect(text).toContain(`Official sources checked ${longDate(record?.checked ?? '')}.`)
    const headings = [...notice.matchAll(/<h1[^>]*>([^<]*)<\/h1>/g)]
    expect(headings).toHaveLength(1)
    expect(headings[0]?.[1]).toBe('%APP_NAME%')
    expect(html).not.toMatch(/\sstyle\s*=/i)
    expect(html).not.toMatch(/<script(?![^>]*\ssrc=)/i)
  })

  test('B16 the text of the notice holds no banned phrase', () => {
    expect(text.length).toBeGreaterThan(100)
    expect(findBannedPhrases(text)).toEqual([])
  })
})
