// Unit suite footer-text: the footer line and the room kept for it on every printed page.
import { describe, expect, test } from 'vite-plus/test'
import { footerRoom, footerText } from './footer-text'

const base = { siteUrl: 'site.invalid', printDate: '2026-12-02' }

describe('footerText', () => {
  test('no versions gives the address, the date and the fixed line', () => {
    expect(footerText({ ...base, versions: [] })).toBe(
      'site.invalid · Print date: 2026-12-02 · Self-prepared and user-reported',
    )
  })
  test('versions are written as id, v and the number', () => {
    expect(
      footerText({
        ...base,
        versions: [
          { id: 'a', version: 2 },
          { id: 'b', version: 10 },
        ],
      }),
    ).toBe('site.invalid · Print date: 2026-12-02 · Versions: a v2, b v10 · Self-prepared and user-reported')
  })
})

const withVersions = (count: number) =>
  footerRoom({
    ...base,
    versions: Array.from({ length: count }, (_, index) => ({ id: `record${index}`, version: index })),
  })

describe('footerRoom', () => {
  test('a short footer keeps the small room', () => {
    expect(withVersions(0)).toBe('three')
  })
  test('a footer with a 300-character versions list gets more room', () => {
    expect(withVersions(22)).toBe('five')
  })
  test('a very long list gets the most room', () => {
    expect(withVersions(80)).toBe('eight')
  })
})
