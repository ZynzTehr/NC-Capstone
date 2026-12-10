// scripts/header-file.test.ts
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { headersForPath, readHeaderFile, readHeaderRules } from './header-file.ts'
import {
  ASSET_CACHE_CONTROL,
  CONTENT_SECURITY_POLICY,
  CONTENT_TYPE_OPTIONS,
  CROSS_ORIGIN_EMBEDDER_POLICY,
  CROSS_ORIGIN_OPENER_POLICY,
  CROSS_ORIGIN_RESOURCE_POLICY,
  EXPECTED_HEADER_RULES,
  FRAME_OPTIONS,
  GLOBAL_SECURITY_HEADERS,
  PAGE_CACHE_CONTROL,
  PERMISSIONS_POLICY,
  REFERRER_POLICY,
  ROBOTS_TAG,
} from './policy.ts'

const text = readFileSync('public/vercel.json', 'utf8')
const entry = (extra: object = {}) => ({
  source: '/(.*)',
  headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
  ...extra,
})

describe('the header file', () => {
  test('H1 deep-equals the fixed object', () => {
    expect(JSON.parse(text)).toEqual({
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
            { key: 'Referrer-Policy', value: REFERRER_POLICY },
            { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
            { key: 'X-Content-Type-Options', value: CONTENT_TYPE_OPTIONS },
            { key: 'X-Frame-Options', value: FRAME_OPTIONS },
            { key: 'Cross-Origin-Opener-Policy', value: CROSS_ORIGIN_OPENER_POLICY },
            { key: 'Cross-Origin-Embedder-Policy', value: CROSS_ORIGIN_EMBEDDER_POLICY },
            { key: 'Cross-Origin-Resource-Policy', value: CROSS_ORIGIN_RESOURCE_POLICY },
            { key: 'X-Robots-Tag', value: ROBOTS_TAG },
          ],
        },
        {
          source: '/',
          headers: [{ key: 'Cache-Control', value: PAGE_CACHE_CONTROL }],
        },
        {
          source: '/index.html',
          headers: [{ key: 'Cache-Control', value: PAGE_CACHE_CONTROL }],
        },
        {
          source: '/404.html',
          headers: [{ key: 'Cache-Control', value: PAGE_CACHE_CONTROL }],
        },
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: ASSET_CACHE_CONTROL }],
        },
      ],
    })
    expect(readHeaderRules(text)).toEqual(EXPECTED_HEADER_RULES)
  })
  test('H2 readHeaderFile returns the nine global security headers', () => {
    expect(readHeaderFile(text)).toEqual(GLOBAL_SECURITY_HEADERS)
  })
  test('H2b headersForPath merges global headers with per-path Cache-Control rules', () => {
    const rules = readHeaderRules(text)
    expect(headersForPath(rules, '/')['Cache-Control']).toBe('no-store')
    expect(headersForPath(rules, '/index.html')['Cache-Control']).toBe('no-store')
    expect(headersForPath(rules, '/404.html')['Cache-Control']).toBe('no-store')
    expect(headersForPath(rules, '/assets/index-abc.js')['Cache-Control']).toBe('public, max-age=31536000, immutable')
    expect(headersForPath(rules, '/landing/door-open-1080.mp4')['Cache-Control']).toBeUndefined()
    expect(headersForPath(rules, '/landing/door-open-1080.mp4')['X-Content-Type-Options']).toBe('nosniff')
  })
  test('H3 an unsupported shape throws', () => {
    expect(() => readHeaderRules(JSON.stringify({ headers: [entry(), entry()] }))).toThrow()
    expect(() => readHeaderRules(JSON.stringify({ headers: [entry({ source: '/other/(.*)' })] }))).toThrow()
    expect(() => readHeaderRules(JSON.stringify({ headers: [entry({ source: '/assets/(.*)' })] }))).toThrow()
    expect(() =>
      readHeaderRules(
        JSON.stringify({
          headers: [
            {
              source: '/(.*)',
              headers: [
                { key: 'Referrer-Policy', value: 'no-referrer' },
                { key: 'referrer-policy', value: 'origin' },
              ],
            },
          ],
        }),
      ),
    ).toThrow()
    expect(() => readHeaderRules(JSON.stringify({ headers: [entry()], redirects: [] }))).toThrow()
    expect(() => readHeaderRules('not json')).toThrow()
  })
  test('LX9 and PS-04 the policy allows same-origin media/img/font, blocks workers and objects, and holds no data:, blob:, host or upgrade-insecure-requests', () => {
    const fromFile = readHeaderFile(text).find((header) => header.key === 'Content-Security-Policy')?.value ?? ''
    expect(fromFile).toBe(CONTENT_SECURITY_POLICY)
    expect(
      CONTENT_SECURITY_POLICY.endsWith(
        "img-src 'self'; media-src 'self'; font-src 'self'; worker-src 'none'; object-src 'none'",
      ),
    ).toBe(true)
    for (const policy of [fromFile, CONTENT_SECURITY_POLICY]) {
      expect(policy).not.toMatch(/data:|blob:|https?:|\/\/|\*|upgrade-insecure-requests/)
    }
    expect(CONTENT_SECURITY_POLICY.split('; ')).toEqual([
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "img-src 'self'",
      "media-src 'self'",
      "font-src 'self'",
      "worker-src 'none'",
      "object-src 'none'",
    ])
  })
  test('PP1 the Permissions-Policy allows the camera for the site itself only and switches off every other powerful feature the site does not use (the owner, 2026-12-09)', () => {
    const fromFile = readHeaderFile(text).find((header) => header.key === 'Permissions-Policy')?.value ?? ''
    expect(fromFile).toBe(PERMISSIONS_POLICY)
    const off = [
      'microphone',
      'geolocation',
      'payment',
      'usb',
      'serial',
      'bluetooth',
      'hid',
      'midi',
      'display-capture',
      'screen-wake-lock',
      'xr-spatial-tracking',
      'publickey-credentials-get',
      'idle-detection',
      'local-fonts',
    ]
    expect(PERMISSIONS_POLICY.split(', ')).toEqual(['camera=(self)', ...off.map((feature) => `${feature}=()`)])
    // The camera is for the site itself: no wildcard, no host, no other origin, in any directive.
    expect(PERMISSIONS_POLICY).not.toMatch(/\*|https?:|\/\//)
    expect(PERMISSIONS_POLICY.match(/=\(self\)/g)).toHaveLength(1)
  })
  test('PP2 the camera is the only feature that is not switched off', () => {
    for (const part of PERMISSIONS_POLICY.split(', ')) {
      expect(part === 'camera=(self)' || /^[a-z-]+=\(\)$/.test(part), part).toBe(true)
    }
  })
  test('PS-07 root vercel.json auto-deploys main only, checks content and export, removes out/vercel.json, and mirrors public/vercel.json headers', () => {
    const root: unknown = JSON.parse(readFileSync('vercel.json', 'utf8'))
    const pub: unknown = JSON.parse(text)
    expect(root).toEqual({
      framework: null,
      installCommand: 'pnpm install --frozen-lockfile',
      buildCommand:
        'node --input-type=module -e \'import { treeState } from "./scripts/tree-state.ts"; const s = treeState(); if (s !== "") { console.error("dirty tree:", s); process.exit(1) }\' && node scripts/check-content.ts && pnpm run build && node scripts/check-export.ts && rm -f out/vercel.json',
      outputDirectory: 'out',
      ignoreCommand: '[ -n "$VERCEL_GIT_COMMIT_REF" ] && [ "$VERCEL_GIT_COMMIT_REF" != "main" ]',
      git: { deploymentEnabled: { main: true, 'second-build': false } },
      headers: Reflect.get(Object(pub), 'headers'),
    })
  })
})
