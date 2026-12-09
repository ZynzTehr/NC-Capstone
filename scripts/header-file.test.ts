// scripts/header-file.test.ts
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { readHeaderFile } from './header-file.ts'
import { CONTENT_SECURITY_POLICY, PERMISSIONS_POLICY, REFERRER_POLICY } from './policy.ts'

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
          ],
        },
      ],
    })
  })
  test('H2 readHeaderFile returns the three entries', () => {
    expect(readHeaderFile(text)).toEqual([
      { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
      { key: 'Referrer-Policy', value: REFERRER_POLICY },
      { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
    ])
  })
  test('H3 an unsupported shape throws', () => {
    expect(() => readHeaderFile(JSON.stringify({ headers: [entry(), entry()] }))).toThrow()
    expect(() => readHeaderFile(JSON.stringify({ headers: [entry({ source: '/assets/(.*)' })] }))).toThrow()
    expect(() => readHeaderFile(JSON.stringify({ headers: [entry()], redirects: [] }))).toThrow()
    expect(() => readHeaderFile('not json')).toThrow()
  })
  test('LX9 the policy ends with the three same-origin directives and holds no data:, blob: or host', () => {
    const fromFile = readHeaderFile(text).find((header) => header.key === 'Content-Security-Policy')?.value ?? ''
    expect(fromFile).toBe(CONTENT_SECURITY_POLICY)
    expect(CONTENT_SECURITY_POLICY.endsWith("img-src 'self'; media-src 'self'; font-src 'self'")).toBe(true)
    for (const policy of [fromFile, CONTENT_SECURITY_POLICY]) {
      expect(policy).not.toMatch(/data:|blob:|https?:|\/\/|\*/)
    }
    // Nothing else changed: each other directive is as it was before ticket 59.
    expect(CONTENT_SECURITY_POLICY.split('; ').slice(0, 7)).toEqual([
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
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
})
