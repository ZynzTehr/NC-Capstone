// scripts/deploy-preflight.test.ts
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vite-plus/test'
import { refusals, type Preflight } from './deploy-preflight.ts'
import { BRAND_FILES } from './export-checks.ts'
import { outHash } from './out-hash.ts'
import { DEMONSTRATION_LINE, EXPECTED_HEADER_RULES } from './policy.ts'

const HEAD = 'abc1234'
const HTML = `<html translate="no"><head><meta name="robots" content="noindex" /><meta name="build-commit" content="${HEAD}"></head><body><p>${DEMONSTRATION_LINE}</p></body></html>`
const NOT_FOUND = '<html><head><meta name="robots" content="noindex" /></head><body>x</body></html>'
const HEADER_FILE = JSON.stringify({ headers: EXPECTED_HEADER_RULES })
const good = (): Preflight => ({
  porcelain: '',
  head: HEAD,
  siteUrl: 'https://real-site.example',
  vercelProject: 'a-project',
  documentHtml: HTML,
  notFoundHtml: NOT_FOUND,
  headerFileText: HEADER_FILE,
  outFiles: ['out/index.html', ...Object.keys(BRAND_FILES)],
  stamp: { commit: HEAD, dirty: false, outHash: 'h1' },
  outHash: 'h1',
})
const refused = (change: Partial<Preflight>) => refusals({ ...good(), ...change })

describe('refusals', () => {
  test('P1 a deploy that meets every rule', () => expect(refusals(good())).toEqual([]))
  test('P2 a dirty tree', () => expect(refused({ porcelain: ' M src/main.tsx' })).toHaveLength(1))
  test('P2b an ignored file the build would copy', () => {
    expect(refused({ porcelain: '!! public/zz-planted.html' })).toHaveLength(1)
  })
  test('P3 a placeholder or a path', () => {
    expect(refused({ siteUrl: 'https://site.invalid' })).not.toEqual([])
    expect(refused({ siteUrl: 'https://example.org/path' })).not.toEqual([])
  })
  test('P3b the brand files at the root: all five present passes, and a missing one is named', () => {
    expect(refused({ outFiles: Object.keys(BRAND_FILES) })).toEqual([])
    const without = Object.keys(BRAND_FILES).filter((path) => path !== 'out/share-card.png')
    expect(refused({ outFiles: without })).toEqual(['out/share-card.png: a brand file that the export lacks'])
  })
  test('P4 no project name', () => expect(refused({ vercelProject: '' })).not.toEqual([]))
  test('P5 the document commit', () => {
    expect(refused({ documentHtml: HTML.replace(HEAD, 'fff9999') })).not.toEqual([])
    expect(refused({ documentHtml: HTML.replace(HEAD, `${HEAD}-dirty`) })).not.toEqual([])
    expect(refused({ documentHtml: null })).not.toEqual([])
  })
  test('P6 the header file', () => {
    expect(
      refused({ headerFileText: HEADER_FILE.replace("frame-ancestors 'none'", "frame-ancestors 'self'") }),
    ).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('Referrer-Policy', 'X-Other') })).not.toEqual([])
    expect(refused({ headerFileText: null })).not.toEqual([])
  })
  test('P6b the Permissions-Policy is missing, loosened or names another origin', () => {
    expect(refused({ headerFileText: HEADER_FILE.replace('Permissions-Policy', 'X-Other') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('camera=(self)', 'camera=*') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('microphone=()', 'microphone=(self)') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('geolocation=(), ', '') })).not.toEqual([])
  })
  test('P6c PS-04 hardening headers, cache rules and extra/duplicate headers are enforced', () => {
    expect(refused({ headerFileText: HEADER_FILE.replace('nosniff', 'sniff') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('DENY', 'SAMEORIGIN') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('require-corp', 'unsafe-none') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('noindex', 'index') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('no-store', 'public') })).not.toEqual([])
    expect(refused({ headerFileText: HEADER_FILE.replace('immutable', 'no-cache') })).not.toEqual([])
    const extraHeader = {
      headers: EXPECTED_HEADER_RULES.map((rule, index) =>
        index === 0 ? { ...rule, headers: [...rule.headers, { key: 'X-Extra', value: '1' }] } : rule,
      ),
    }
    expect(refused({ headerFileText: JSON.stringify(extraHeader) })).not.toEqual([])
  })
  test('P7 the document lacks the line or the tag', () => {
    expect(refused({ documentHtml: HTML.replace(DEMONSTRATION_LINE, '') })).not.toEqual([])
    expect(refused({ documentHtml: HTML.replace('<meta name="robots" content="noindex" />', '') })).not.toEqual([])
  })
  test('P8 no 404 page', () => expect(refused({ notFoundHtml: null })).not.toEqual([]))
  test('P9 the stamp', () => {
    const stamps: Preflight['stamp'][] = [
      null,
      { commit: 'fff9999', dirty: false, outHash: 'h1' },
      { commit: HEAD, dirty: true, outHash: 'h1' },
      { commit: HEAD, dirty: false, outHash: 'h2' },
    ]
    for (const stamp of stamps) {
      const reasons = refused({ stamp })
      expect(reasons).not.toEqual([])
      expect(reasons.join(' ')).toContain('pnpm check')
    }
  })
  test('P10 outHash follows file bytes and ignores a top-level .vercel folder', () => {
    const dir = mkdtempSync(join(tmpdir(), 'out-hash-'))
    try {
      mkdirSync(join(dir, 'assets'))
      writeFileSync(join(dir, 'index.html'), 'one')
      writeFileSync(join(dir, 'assets', 'a.js'), 'two')
      const before = outHash(dir)
      writeFileSync(join(dir, 'assets', 'a.js'), 'twp')
      const changed = outHash(dir)
      expect(changed).not.toBe(before)
      mkdirSync(join(dir, '.vercel'))
      writeFileSync(join(dir, '.vercel', 'project.json'), '{}')
      expect(outHash(dir)).toBe(changed)
      copyFileSync(join(dir, 'index.html'), join(dir, 'copy.html'))
      expect(outHash(dir)).not.toBe(changed)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
