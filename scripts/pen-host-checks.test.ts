// scripts/pen-host-checks.test.ts
// Rows U1 to U12 of ticket 37: pure unit checks for every host verifier function.
import { describe, expect, test } from 'vite-plus/test'
import type { Fetched } from './deployed-checks.ts'
import {
  commonProblems,
  corsProblems,
  deploymentProblems,
  documentCacheProblems,
  hstsProblems,
  httpRedirectProblems,
  listingProblems,
  oddPathProblems,
  policyHeaderProblems,
  sensitivePathProblems,
  tlsProblems,
  vercelJsonProblems,
} from './pen-host-checks.ts'
import {
  CONTENT_SECURITY_POLICY,
  DEMONSTRATION_LINE,
  GLOBAL_SECURITY_HEADERS,
  PAGE_CACHE_CONTROL,
  REFERRER_POLICY,
} from './policy.ts'

const ORIGIN = 'https://site.example'
const SECURITY_HEADERS: Record<string, string> = Object.fromEntries(
  GLOBAL_SECURITY_HEADERS.map(({ key, value }) => [key.toLowerCase(), value]),
)

function res(over: Partial<Fetched> = {}): Fetched {
  return {
    url: `${ORIGIN}/`,
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': PAGE_CACHE_CONTROL, ...SECURITY_HEADERS },
    body: '<!doctype html><html><body>ok</body></html>',
    ...over,
  }
}

describe('pen-host-checks (ticket 37, rows U1 to U12)', () => {
  test('U1 commonProblems passes clean response and flags cookie, x-powered-by, server digit, and ACAC', () => {
    expect(commonProblems(res({ headers: { ...SECURITY_HEADERS, server: 'Vercel' } }))).toEqual([])
    expect(commonProblems(res({ headers: { 'set-cookie': 'a=1' } })).length).toBeGreaterThan(0)
    expect(commonProblems(res({ headers: { 'x-powered-by': 'Express' } })).length).toBeGreaterThan(0)
    expect(commonProblems(res({ headers: { server: 'nginx/1.25.0' } })).length).toBeGreaterThan(0)
    expect(commonProblems(res({ headers: { 'access-control-allow-credentials': 'true' } })).length).toBeGreaterThan(0)
  })

  test('U2 policyHeaderProblems requires exact CSP and referrer-policy on 200/404 HTML and spares non-HTML', () => {
    expect(policyHeaderProblems(res())).toEqual([])
    expect(policyHeaderProblems(res({ status: 404 }))).toEqual([])
    expect(policyHeaderProblems(res({ status: 405, headers: { 'content-type': 'text/plain' } }))).toEqual([])
    expect(
      policyHeaderProblems(res({ headers: { 'content-type': 'text/html', 'referrer-policy': REFERRER_POLICY } }))
        .length,
    ).toBeGreaterThan(0)
    expect(
      policyHeaderProblems(
        res({ headers: { 'content-type': 'text/html', 'content-security-policy': CONTENT_SECURITY_POLICY } }),
      ).length,
    ).toBeGreaterThan(0)
  })

  test('U3 oddPathProblems passes safe 404 and flags 500, off-origin redirect or reflected script', () => {
    expect(oddPathProblems('/%00', res({ status: 404 }), ORIGIN)).toEqual([])
    expect(oddPathProblems('/%00', res({ status: 500 }), ORIGIN).length).toBeGreaterThan(0)
    expect(
      oddPathProblems('//other.example/', res({ status: 308, headers: { location: 'https://other.example/' } }), ORIGIN)
        .length,
    ).toBeGreaterThan(0)
    expect(
      oddPathProblems(
        '/<script>window.__pwn=1</script>',
        res({ status: 404, body: '<script>window.__pwn=1</script>' }),
        ORIGIN,
      ).length,
    ).toBeGreaterThan(0)
  })

  test('U4 sensitivePathProblems passes 404 or 403 and flags 200 or sensitive content markers', () => {
    expect(sensitivePathProblems('/.env', res({ status: 404, body: 'not found' }))).toEqual([])
    expect(sensitivePathProblems('/assets/a.js.map', res({ status: 403, body: '' }))).toEqual([])
    expect(sensitivePathProblems('/.env', res({ status: 200, body: 'empty' })).length).toBeGreaterThan(0)
    expect(
      sensitivePathProblems('/.git/config', res({ status: 404, body: '[core]\n  bare = false' })).length,
    ).toBeGreaterThan(0)
    expect(
      sensitivePathProblems('/assets/a.js.map', res({ status: 404, body: '//# sourceMappingURL=a.js.map' })).length,
    ).toBeGreaterThan(0)
  })

  test('U5 vercelJsonProblems accepts 404 or byte-trimmed committed JSON and flags anything else', () => {
    const committed = '{"headers":[]}\n'
    expect(vercelJsonProblems(res({ status: 404, body: '' }), committed)).toEqual([])
    expect(vercelJsonProblems(res({ status: 200, body: ' {"headers":[]} ' }), committed)).toEqual([])
    expect(vercelJsonProblems(res({ status: 200, body: '{"headers":[1]}' }), committed).length).toBeGreaterThan(0)
    expect(vercelJsonProblems(res({ status: 500, body: '' }), committed).length).toBeGreaterThan(0)
  })

  test('U6 listingProblems accepts 404 or same-origin redirect and flags 200 listing or off-origin redirect', () => {
    expect(listingProblems(res({ status: 404, body: 'not found' }), ORIGIN, ['index-abc.js'])).toEqual([])
    expect(
      listingProblems(res({ status: 301, headers: { location: `${ORIGIN}/assets/` } }), ORIGIN, ['index-abc.js']),
    ).toEqual([])
    expect(
      listingProblems(res({ status: 200, body: 'Index of /assets' }), ORIGIN, ['index-abc.js']).length,
    ).toBeGreaterThan(0)
    expect(
      listingProblems(res({ status: 200, body: 'index-abc.js' }), ORIGIN, ['index-abc.js']).length,
    ).toBeGreaterThan(0)
    expect(
      listingProblems(res({ status: 302, headers: { location: 'https://other.example/' } }), ORIGIN, ['index-abc.js'])
        .length,
    ).toBeGreaterThan(0)
  })

  test('U7 corsProblems accepts absent or wildcard ACAO and flags reflected attacker origin or credentials', () => {
    expect(corsProblems(res({ headers: {} }))).toEqual([])
    expect(corsProblems(res({ headers: { 'access-control-allow-origin': '*' } }))).toEqual([])
    expect(
      corsProblems(res({ headers: { 'access-control-allow-origin': 'https://attacker.example' } })).length,
    ).toBeGreaterThan(0)
    expect(corsProblems(res({ headers: { 'access-control-allow-credentials': 'true' } })).length).toBeGreaterThan(0)
  })

  test('U8 documentCacheProblems requires revalidating/no-store cache-control without immutable or positive s-maxage', () => {
    expect(documentCacheProblems(res({ headers: { 'cache-control': 'no-store' } }))).toEqual([])
    expect(documentCacheProblems(res({ headers: { 'cache-control': 'public, max-age=0, must-revalidate' } }))).toEqual(
      [],
    )
    expect(
      documentCacheProblems(res({ headers: { 'cache-control': 'public, max-age=31536000, immutable' } })).length,
    ).toBeGreaterThan(0)
    expect(
      documentCacheProblems(res({ headers: { 'cache-control': 'public, max-age=0, s-maxage=60' } })).length,
    ).toBeGreaterThan(0)
    expect(documentCacheProblems(res({ headers: {} })).length).toBeGreaterThan(0)
  })

  test('U9 httpRedirectProblems requires 301/302/307/308 redirecting to https origin', () => {
    expect(httpRedirectProblems(res({ status: 308, headers: { location: `${ORIGIN}/` } }), ORIGIN)).toEqual([])
    expect(httpRedirectProblems(res({ status: 200, headers: {} }), ORIGIN).length).toBeGreaterThan(0)
    expect(
      httpRedirectProblems(res({ status: 308, headers: { location: 'https://other.example/' } }), ORIGIN).length,
    ).toBeGreaterThan(0)
    expect(
      httpRedirectProblems(res({ status: 308, headers: { location: `${ORIGIN}.evil.example/` } }), ORIGIN).length,
    ).toBeGreaterThan(0)
  })

  test('U10 hstsProblems requires strict-transport-security with max-age >= 31536000', () => {
    expect(
      hstsProblems(res({ headers: { 'strict-transport-security': 'max-age=63072000; includeSubDomains; preload' } })),
    ).toEqual([])
    expect(hstsProblems(res({ headers: {} })).length).toBeGreaterThan(0)
    expect(hstsProblems(res({ headers: { 'strict-transport-security': 'max-age=3600' } })).length).toBeGreaterThan(0)
  })

  test('U11 tlsProblems checks protocol, authorization, 7+ days validity, and host/wildcard SAN match', () => {
    const now = Date.UTC(2026, 11, 11)
    const good = {
      protocol: 'TLSv1.3',
      authorized: true,
      validToMs: now + 30 * 86_400_000,
      names: ['*.site.example', 'site.example'],
    }
    expect(tlsProblems(good, 'site.example', now)).toEqual([])
    expect(tlsProblems({ ...good, protocol: 'TLSv1.1' }, 'site.example', now).length).toBeGreaterThan(0)
    expect(tlsProblems({ ...good, authorized: false }, 'site.example', now).length).toBeGreaterThan(0)
    expect(tlsProblems({ ...good, validToMs: now + 6 * 86_400_000 }, 'site.example', now).length).toBeGreaterThan(0)
    expect(tlsProblems({ ...good, names: ['other.example'] }, 'site.example', now).length).toBeGreaterThan(0)
  })

  test('U12 deploymentProblems requires auth/401/403/vercel redirect and no app content', () => {
    expect(deploymentProblems(res({ status: 401, body: 'Authentication Required' }))).toEqual([])
    expect(
      deploymentProblems(res({ status: 307, headers: { location: 'https://vercel.com/login?next=...' }, body: '' })),
    ).toEqual([])
    expect(deploymentProblems(res({ status: 200, body: DEMONSTRATION_LINE })).length).toBeGreaterThan(0)
    expect(
      deploymentProblems(res({ status: 401, body: '<meta name="build-commit" content="abc">' })).length,
    ).toBeGreaterThan(0)
  })
})
