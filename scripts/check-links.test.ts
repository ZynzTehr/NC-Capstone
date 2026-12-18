// scripts/check-links.test.ts
import { describe, expect, test } from 'vite-plus/test'
import { classifyStatus, collectRegisterUrls, formatSummary, probeUrl } from './check-links.ts'

describe('check-links', () => {
  test('collects unique HTTPS URLs from shippedRegister sorted deterministically', () => {
    const targets = collectRegisterUrls()
    expect(targets.length).toBeGreaterThan(10)
    const urls = targets.map((t) => t.url)
    expect(urls).toEqual([...new Set(urls)].toSorted((a, b) => a.localeCompare(b)))
    for (const target of targets) {
      expect(target.url.startsWith('https://')).toBe(true)
      expect(target.recordIds.length).toBeGreaterThan(0)
    }
  })

  test('classifies 2xx/3xx and bot-protected 403/429 as ok, and 404/500 as broken', () => {
    expect(classifyStatus(200).ok).toBe(true)
    expect(classifyStatus(301).ok).toBe(true)
    expect(classifyStatus(403).ok).toBe(true)
    expect(classifyStatus(429).ok).toBe(true)
    expect(classifyStatus(404).ok).toBe(false)
    expect(classifyStatus(500).ok).toBe(false)
  })

  test('falls back from HEAD 405 to GET and reports network errors cleanly', async () => {
    const methods: string[] = []
    const okResult = await probeUrl(
      { url: 'https://benefitscal.com', recordIds: ['california'] },
      async (_url: string | URL | Request, init?: RequestInit) => {
        const method = init?.method ?? 'GET'
        methods.push(method)
        return new Response(null, { status: method === 'HEAD' ? 405 : 200 })
      },
    )
    expect(methods).toEqual(['HEAD', 'GET'])
    expect(okResult.ok).toBe(true)
    expect(okResult.status).toBe(200)

    const failResult = await probeUrl({ url: 'https://broken.invalid', recordIds: ['california'] }, async () => {
      throw new Error('ECONNREFUSED')
    })
    expect(failResult.ok).toBe(false)
    expect(failResult.status).toBeNull()
    expect(failResult.note).toContain('ECONNREFUSED')

    const summary = formatSummary([okResult, failResult])
    expect(summary.ok).toBe(false)
    expect(summary.lines[0]).toContain('OK  ')
    expect(summary.lines[1]).toContain('FAIL')
  })
})
