// scripts/deployed-checks.test.ts
import { describe, expect, test } from 'vite-plus/test'
import {
  assetProblems,
  brandFileServedProblems,
  documentProblems,
  type Fetched,
  iconLinkProblems,
  notFoundProblems,
  SHARE_LINE,
  shareTagProblems,
} from './deployed-checks.ts'
import {
  ASSET_CACHE_CONTROL,
  CONTENT_SECURITY_POLICY,
  CONTENT_TYPE_OPTIONS,
  CROSS_ORIGIN_EMBEDDER_POLICY,
  CROSS_ORIGIN_OPENER_POLICY,
  CROSS_ORIGIN_RESOURCE_POLICY,
  DEMONSTRATION_LINE,
  FRAME_OPTIONS,
  PAGE_CACHE_CONTROL,
  PERMISSIONS_POLICY,
  REFERRER_POLICY,
  ROBOTS_TAG,
} from './policy.ts'

const COMMIT = 'abc1234'
const HEADERS = {
  'content-security-policy': CONTENT_SECURITY_POLICY,
  'referrer-policy': REFERRER_POLICY,
  'permissions-policy': PERMISSIONS_POLICY,
  'x-content-type-options': CONTENT_TYPE_OPTIONS,
  'x-frame-options': FRAME_OPTIONS,
  'cross-origin-opener-policy': CROSS_ORIGIN_OPENER_POLICY,
  'cross-origin-embedder-policy': CROSS_ORIGIN_EMBEDDER_POLICY,
  'cross-origin-resource-policy': CROSS_ORIGIN_RESOURCE_POLICY,
  'x-robots-tag': ROBOTS_TAG,
}
const BODY = `<!doctype html><html lang="en" translate="no"><head><meta name="robots" content="noindex" /><meta name="build-commit" content="${COMMIT}"></head><body><p>${DEMONSTRATION_LINE}</p></body></html>`
const doc = (change: Partial<Fetched> = {}): Fetched => ({
  url: 'https://x.example/',
  status: 200,
  headers: { ...HEADERS, 'content-type': 'text/html; charset=utf-8', 'cache-control': PAGE_CACHE_CONTROL },
  body: BODY,
  ...change,
})
const without = (headers: Record<string, string>, key: string) =>
  Object.fromEntries(Object.entries(headers).filter(([name]) => name !== key))
const NOT_FOUND_BODY =
  '<html><head><meta name="robots" content="noindex" /></head><body><h1>This page isn\'t here</h1></body></html>'
const missing = (change: Partial<Fetched> = {}): Fetched => ({
  url: 'https://x.example/nope',
  status: 404,
  headers: { ...HEADERS },
  body: NOT_FOUND_BODY,
  ...change,
})

const bad = (change: Partial<Fetched>) => documentProblems(doc(change), COMMIT)

describe('documentProblems', () => {
  test('D1 a clean document', () => expect(bad({})).toEqual([]))
  test('D2 a login wall status', () => expect(bad({ status: 401 })).not.toEqual([]))
  test('D3 no policy header', () => {
    expect(bad({ headers: without(doc().headers, 'content-security-policy') })).not.toEqual([])
  })
  test('D4 unsafe-inline in script-src', () => {
    const policy = CONTENT_SECURITY_POLICY.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
    expect(bad({ headers: { ...doc().headers, 'content-security-policy': policy } })).not.toEqual([])
  })
  test('D5 no referrer policy', () => {
    expect(bad({ headers: without(doc().headers, 'referrer-policy') })).not.toEqual([])
  })
  test('D5b no Permissions-Policy, or one that differs', () => {
    expect(bad({ headers: without(doc().headers, 'permissions-policy') })).not.toEqual([])
    expect(
      bad({
        headers: { ...doc().headers, 'permissions-policy': PERMISSIONS_POLICY.replace('camera=(self)', 'camera=*') },
      }),
    ).not.toEqual([])
    expect(bad({ headers: { ...doc().headers, 'permissions-policy': 'camera=(self)' } })).not.toEqual([])
  })
  test('D5c missing or wrong PS-04 hardening headers or page cache-control fail', () => {
    for (const key of [
      'x-content-type-options',
      'x-frame-options',
      'cross-origin-opener-policy',
      'cross-origin-embedder-policy',
      'cross-origin-resource-policy',
      'x-robots-tag',
      'cache-control',
    ]) {
      expect(bad({ headers: without(doc().headers, key) }), key).not.toEqual([])
      expect(bad({ headers: { ...doc().headers, [key]: 'wrong' } }), key).not.toEqual([])
    }
  })
  test('D6 a cookie', () => {
    expect(bad({ headers: { ...doc().headers, 'set-cookie': 'a=b' } })).not.toEqual([])
  })
  test('D7 another or dirty commit', () => {
    expect(bad({ body: BODY.replace(COMMIT, 'fff9999') })).not.toEqual([])
    expect(bad({ body: BODY.replace(COMMIT, `${COMMIT}-dirty`) })).not.toEqual([])
  })
  test('D8 no demonstration line, no robots tag', () => {
    expect(bad({ body: BODY.replace(DEMONSTRATION_LINE, '') })).not.toEqual([])
    expect(bad({ body: BODY.replace('<meta name="robots" content="noindex" />', '') })).not.toEqual([])
  })
  test('D9 no translate="no"', () => {
    expect(bad({ body: BODY.replace(' translate="no"', '') })).not.toEqual([])
  })
  test('D10 the toolbar script', () => {
    expect(
      bad({ body: `${BODY}<script src="https://vercel.live/_next-live/feedback/feedback.js"></script>` }),
    ).not.toEqual([])
  })
})

describe('assetProblems', () => {
  test('D11', () => {
    const asset = doc({
      url: 'https://x.example/assets/a.js',
      headers: { ...HEADERS, 'content-type': 'text/javascript', 'cache-control': ASSET_CACHE_CONTROL },
      body: '',
    })
    expect(assetProblems(asset)).toEqual([])
    expect(assetProblems({ ...asset, status: 404 })).not.toEqual([])
    expect(assetProblems({ ...asset, headers: {} })).not.toEqual([])
    expect(assetProblems({ ...asset, headers: without(asset.headers, 'permissions-policy') })).not.toEqual([])
    expect(assetProblems({ ...asset, headers: without(asset.headers, 'referrer-policy') })).not.toEqual([])
    expect(assetProblems({ ...asset, headers: without(asset.headers, 'x-content-type-options') })).not.toEqual([])
    expect(assetProblems({ ...asset, headers: without(asset.headers, 'cache-control') })).not.toEqual([])
  })
})

describe('notFoundProblems', () => {
  test('D12 a clean 404', () => expect(notFoundProblems(missing())).toEqual([]))
  test('D13 a single-page fallback', () => {
    expect(notFoundProblems(missing({ status: 200, body: BODY }))).not.toEqual([])
  })
  test('D14 no policy, no heading', () => {
    expect(notFoundProblems(missing({ headers: {} }))).not.toEqual([])
    expect(notFoundProblems(missing({ headers: without(missing().headers, 'permissions-policy') }))).not.toEqual([])
    expect(notFoundProblems(missing({ headers: without(missing().headers, 'referrer-policy') }))).not.toEqual([])
    expect(notFoundProblems(missing({ headers: without(missing().headers, 'x-frame-options') }))).not.toEqual([])
    expect(notFoundProblems(missing({ body: NOT_FOUND_BODY.replace("This page isn't here", '') }))).not.toEqual([])
  })
  test('PS-07 /vercel.json must return 404 with policy headers and never 200', () => {
    expect(notFoundProblems(missing({ url: 'https://x.example/vercel.json' }))).toEqual([])
    expect(
      notFoundProblems(missing({ url: 'https://x.example/vercel.json', status: 200, body: '{"headers":[]}' })),
    ).not.toEqual([])
  })
})

const file = (change: Partial<Fetched> = {}): Fetched => ({
  url: 'https://x.example/favicon.svg',
  status: 200,
  headers: { ...HEADERS, 'content-type': 'image/svg+xml' },
  body: '',
  ...change,
})

describe('the brand files and the document tags', () => {
  const HEAD_TAGS = `<link rel="icon" href="/favicon.svg" type="image/svg+xml" /><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
<link rel="icon" href="/favicon-16.png" sizes="16x16" type="image/png" /><link rel="apple-touch-icon" href="/apple-touch-icon.png" />`
  const SHARE_TAGS = `<meta property="og:type" content="website" /><meta property="og:title" content="Zed" /><meta property="og:description" content="${SHARE_LINE}" />
<meta property="og:image" content="https://x.example/share-card.png" /><meta name="twitter:card" content="summary_large_image" />`

  test('BD1 a brand file served with its type and the site headers is clean, and a missing one, a wrong type or a missing header is not', () => {
    expect(brandFileServedProblems('/favicon.svg', file())).toEqual([])
    expect(
      brandFileServedProblems('/share-card.png', file({ headers: { ...HEADERS, 'content-type': 'image/png' } })),
    ).toEqual([])
    expect(brandFileServedProblems('/favicon.svg', file({ status: 404 }))).not.toEqual([])
    expect(
      brandFileServedProblems('/favicon.svg', file({ headers: { ...HEADERS, 'content-type': 'text/html' } })),
    ).not.toEqual([])
    expect(brandFileServedProblems('/favicon.svg', file({ headers: { 'content-type': 'image/svg+xml' } }))).not.toEqual(
      [],
    )
  })
  test('BD2 the four icon links are found, and a missing one is named', () => {
    expect(iconLinkProblems(HEAD_TAGS)).toEqual([])
    expect(iconLinkProblems(HEAD_TAGS.replace('/favicon-16.png', '/other.png'))).toEqual([
      'no <link rel="icon" href="/favicon-16.png">',
    ])
    expect(iconLinkProblems('<head></head>')).toHaveLength(4)
  })
  test('BD3 the share tags are the name, the line, the absolute card address, the type and the card kind', () => {
    expect(shareTagProblems(SHARE_TAGS, 'https://x.example', 'Zed', SHARE_LINE)).toEqual([])
    expect(shareTagProblems(SHARE_TAGS, 'https://y.example', 'Zed', SHARE_LINE)).toHaveLength(1)
    expect(shareTagProblems(SHARE_TAGS, 'https://x.example', 'Other', SHARE_LINE)).toHaveLength(1)
    expect(shareTagProblems('<head></head>', 'https://x.example', 'Zed', SHARE_LINE)).toHaveLength(5)
  })
})
