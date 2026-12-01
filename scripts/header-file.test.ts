// scripts/header-file.test.ts
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { readHeaderFile } from './header-file.ts'
import { CONTENT_SECURITY_POLICY, REFERRER_POLICY } from './policy.ts'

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
          ],
        },
      ],
    })
  })
  test('H2 readHeaderFile returns the two entries', () => {
    expect(readHeaderFile(text)).toEqual([
      { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
      { key: 'Referrer-Policy', value: REFERRER_POLICY },
    ])
  })
  test('H3 an unsupported shape throws', () => {
    expect(() => readHeaderFile(JSON.stringify({ headers: [entry(), entry()] }))).toThrow()
    expect(() => readHeaderFile(JSON.stringify({ headers: [entry({ source: '/assets/(.*)' })] }))).toThrow()
    expect(() => readHeaderFile(JSON.stringify({ headers: [entry()], redirects: [] }))).toThrow()
    expect(() => readHeaderFile('not json')).toThrow()
  })
})
