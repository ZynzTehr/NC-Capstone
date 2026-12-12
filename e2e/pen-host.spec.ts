// e2e/pen-host.spec.ts
// Rows H1 to H16 of ticket 37: host header, odd-path, sensitive-path, method, CORS, TLS and deployment checks.
// Runs against the built export (serve-out.ts) inside vp run check; H11 to H16 run only under pentest:live.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { connect as tlsConnect } from 'node:tls'
import {
  assetProblems,
  buildCommitOf,
  documentProblems,
  notFoundProblems,
  type Fetched,
} from '../scripts/deployed-checks.ts'
import { firstLoadAssets } from '../scripts/export-checks.ts'
import {
  commonProblems,
  corsProblems,
  deploymentProblems,
  documentCacheProblems,
  hstsProblems,
  httpRedirectProblems,
  listingProblems,
  LIVE_GAP_MS,
  MAX_LIVE_REQUESTS,
  ODD_PATHS,
  oddPathProblems,
  policyHeaderProblems,
  SENSITIVE_PATHS,
  sensitivePathProblems,
  tlsProblems,
  vercelJsonProblems,
  type Target,
  type TlsFacts,
} from '../scripts/pen-host-checks.ts'
import { expect, test } from './accessibility-fixture.ts'

test.describe.configure({ mode: 'serial' })

const target: Target = process.env['PRIVACY_AUDIT_URL'] === undefined ? 'export' : 'live'
const requestLog: { method: string; url: string; status: number }[] = []
const responses = new Map<string, Fetched>()
const assetResponses: { path: string; res: Fetched }[] = []
const servers = new Set<string>()
let requestCount = 0

function headersMap(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {}
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value
  })
  return out
}

async function sendOnce(url: string, init: RequestInit = {}, logLabel?: string): Promise<Fetched> {
  requestCount += 1
  if (target === 'live' && requestCount > MAX_LIVE_REQUESTS) {
    throw new Error(`pen-host: live request budget exceeded (${MAX_LIVE_REQUESTS})`)
  }
  if (target === 'live' && requestCount > 1) {
    await new Promise((resolve) => setTimeout(resolve, LIVE_GAP_MS))
  }
  const method = (init.method ?? 'GET').toUpperCase()
  const res = await fetch(url, { ...init, method, redirect: 'manual', credentials: 'omit' })
  const body = method === 'HEAD' ? '' : await res.text()
  const headers = headersMap(res.headers)
  if (headers['server'] !== undefined) servers.add(headers['server'])
  requestLog.push({ method, url: logLabel ?? url, status: res.status })
  return { url, status: res.status, headers, body }
}

function readTls(host: string): Promise<TlsFacts> {
  return new Promise((resolve, reject) => {
    const socket = tlsConnect({ host, port: 443, servername: host, rejectUnauthorized: false }, () => {
      const cert = socket.getPeerCertificate()
      const san = typeof cert.subjectaltname === 'string' ? cert.subjectaltname : ''
      const names = san
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.startsWith('DNS:'))
        .map((part) => part.slice(4))
      if (typeof cert.subject?.CN === 'string') names.push(cert.subject.CN)
      const validToMs = Date.parse(cert.valid_to ?? '')
      const facts: TlsFacts = {
        protocol: socket.getProtocol(),
        authorized: socket.authorized,
        validToMs: Number.isNaN(validToMs) ? 0 : validToMs,
        names,
      }
      socket.end()
      resolve(facts)
    })
    socket.on('error', reject)
  })
}

const committedVercelJson = readFileSync('public/vercel.json', 'utf8')

type BuiltExport = { outHtml: string; expectedCommit: string; firstAssets: string[]; assetNames: string[] }
let cachedExport: BuiltExport | null = null
function builtExport(): BuiltExport {
  if (cachedExport === null) {
    const outHtml = readFileSync('out/index.html', 'utf8')
    cachedExport = {
      outHtml,
      expectedCommit: buildCommitOf(outHtml) ?? '',
      firstAssets: firstLoadAssets(outHtml),
      assetNames: readdirSync('out/assets'),
    }
  }
  return cachedExport
}

test.beforeEach(({ a11y, browserName }) => {
  a11y.notApplicable('the host rows inspect HTTP responses and read no screen')
  test.skip(browserName !== 'chromium', 'host checks run once in Chromium')
})

test.afterAll(({ browserName }) => {
  if (browserName !== 'chromium' || requestLog.length === 0) return
  mkdirSync('artifacts/pen-test', { recursive: true })
  writeFileSync(
    `artifacts/pen-test/host-requests-${target}.json`,
    JSON.stringify({ target, count: requestLog.length, servers: [...servers], requests: requestLog }, null, 2),
  )
})

test('H1 GET / serves exact headers, policy, build-commit and no cookie or version leak', async ({ baseURL }) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  const doc = await sendOnce(`${origin}/`)
  responses.set('/', doc)
  expect(documentProblems(doc, builtExport().expectedCommit)).toEqual([])
  expect(policyHeaderProblems(doc)).toEqual([])
  expect(commonProblems(doc)).toEqual([])
})

test('H2 GET first-load assets carry exact headers, MIME types and no cookie', async ({ baseURL }) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  assetResponses.length = 0
  for (const asset of builtExport().firstAssets) {
    const res = await sendOnce(`${origin}${asset}`)
    assetResponses.push({ path: asset, res })
    expect(assetProblems(res), asset).toEqual([])
    expect(commonProblems(res), asset).toEqual([])
    const ct = (res.headers['content-type'] ?? '').toLowerCase()
    if (asset.endsWith('.js')) expect(ct, asset).toMatch(/^(text|application)\/javascript/)
    if (asset.endsWith('.css')) expect(ct, asset).toMatch(/^text\/css/)
  }
})

test('H3 GET /no-such-page-pen-test returns static 404 with headers and does not reflect the path', async ({
  baseURL,
}) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  const res = await sendOnce(`${origin}/no-such-page-pen-test`)
  responses.set('/no-such-page-pen-test', res)
  expect(notFoundProblems(res)).toEqual([])
  expect(commonProblems(res)).toEqual([])
  expect(res.body).not.toContain('no-such-page-pen-test')
})

test('H4 GET eight odd paths returns no 5xx, no off-origin redirect, no reflection and clean headers', async ({
  baseURL,
}) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  for (const path of ODD_PATHS) {
    const res = await sendOnce(`${origin}${path}`)
    expect(oddPathProblems(path, res, origin), path).toEqual([])
  }
})

test('H5 GET sensitive paths and script .map path all return 404 with no sensitive content', async ({ baseURL }) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  const firstScript = builtExport().firstAssets.find((a) => a.endsWith('.js'))
  const paths = [...SENSITIVE_PATHS, ...(firstScript === undefined ? [] : [`${firstScript}.map`])]
  for (const path of paths) {
    const res = await sendOnce(`${origin}${path}`)
    expect(sensitivePathProblems(path, res), path).toEqual([])
  }
})

test('H6 GET /vercel.json and /VERCEL.JSON are blocked on export and match committed policy if served live', async ({
  baseURL,
}) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  const lower = await sendOnce(`${origin}/vercel.json`)
  const upper = await sendOnce(`${origin}/VERCEL.JSON`)
  if (target === 'export') {
    expect(lower.status).toBe(404)
    expect(upper.status).toBe(404)
  }
  expect(vercelJsonProblems(lower, committedVercelJson)).toEqual([])
  expect(vercelJsonProblems(upper, committedVercelJson)).toEqual([])
})

test('H7 GET /assets/ and /assets do not list built files', async ({ baseURL }) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  for (const path of ['/assets/', '/assets']) {
    const res = await sendOnce(`${origin}${path}`)
    expect(listingProblems(res, origin, builtExport().assetNames), path).toEqual([])
  }
})

test('H8 HEAD /, cross-origin OPTIONS / and POST / are safe and reflect no attacker origin', async ({ baseURL }) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173'
  const head = await sendOnce(`${origin}/`, { method: 'HEAD' })
  expect(head.status).toBe(200)
  expect(policyHeaderProblems(head)).toEqual([])
  expect(commonProblems(head)).toEqual([])

  const options = await sendOnce(`${origin}/`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://attacker.example' },
  })
  expect(corsProblems(options)).toEqual([])
  expect(commonProblems(options)).toEqual([])

  const post = await sendOnce(`${origin}/`, { method: 'POST', body: '' })
  expect(post.status).toBeLessThan(500)
  expect(commonProblems(post)).toEqual([])
  expect(policyHeaderProblems(post)).toEqual([])
})

test('H9 and H10 no response from H1 to H8 sets a cookie, x-powered-by or versioned server header', () => {
  expect(requestLog.length).toBeGreaterThan(0)
  for (const res of [...responses.values(), ...assetResponses.map((a) => a.res)]) {
    expect(commonProblems(res)).toEqual([])
  }
  test.info().annotations.push({ type: 'server-headers', description: [...servers].join(', ') || 'none' })
})

test('H11 live document cache-control revalidates or uses no-store', () => {
  test.skip(target !== 'live', 'live host check runs only under pentest:live')
  const doc = responses.get('/')
  expect(doc).toBeDefined()
  expect(documentCacheProblems(doc!)).toEqual([])
})

test('H12 live plain HTTP redirects to HTTPS origin', async ({ baseURL }) => {
  test.skip(target !== 'live', 'live host check runs only under pentest:live')
  const httpsOrigin = baseURL ?? ''
  const httpOrigin = httpsOrigin.replace(/^https:/, 'http:')
  const res = await sendOnce(`${httpOrigin}/`)
  expect(httpRedirectProblems(res, httpsOrigin)).toEqual([])
})

test('H13 live HSTS header and TLS 1.2+ certificate validity', async ({ baseURL }) => {
  test.skip(target !== 'live', 'live host check runs only under pentest:live')
  const doc = responses.get('/')
  expect(doc).toBeDefined()
  expect(hstsProblems(doc!)).toEqual([])
  const host = new URL(baseURL ?? '').hostname
  const facts = await readTls(host)
  expect(tlsProblems(facts, host, Date.now())).toEqual([])
})

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

test('H14 live per-deployment URLs require authentication and show no app body', async () => {
  test.skip(target !== 'live', 'live host check runs only under pentest:live')
  const logPath = 'artifacts/deploy-log.jsonl'
  expect(existsSync(logPath), `${logPath} must exist for live H14`).toBe(true)
  const urls: string[] = []
  for (const line of readFileSync(logPath, 'utf8').trim().split('\n')) {
    if (line.trim() === '') continue
    const entry: unknown = JSON.parse(line)
    if (!isObj(entry) || typeof entry['deployment'] !== 'string') continue
    try {
      const inner: unknown = JSON.parse(entry['deployment'])
      const dep = isObj(inner) ? inner['deployment'] : undefined
      const url = isObj(dep) ? dep['url'] : undefined
      if (typeof url === 'string' && !urls.includes(url)) urls.push(url)
    } catch {
      // skip non-JSON deployment note
    }
  }
  const latest = urls.slice(-3)
  expect(latest.length, `${logPath} has no usable deployment line`).toBeGreaterThan(0)
  for (let i = 0; i < latest.length; i += 1) {
    const hostOrUrl = latest[i]
    if (hostOrUrl === undefined) continue
    const full = hostOrUrl.startsWith('https://') ? hostOrUrl : `https://${hostOrUrl}`
    const res = await sendOnce(full, {}, `https://[redacted-deployment-${i + 1}]`)
    expect(deploymentProblems(res)).toEqual([])
  }
})

test('H15 live Vercel analytics endpoints are unused and set no cookie', async ({ baseURL }) => {
  test.skip(target !== 'live', 'live host check runs only under pentest:live')
  const origin = baseURL ?? ''
  const insights = await sendOnce(`${origin}/_vercel/insights/script.js`)
  expect(insights.status, '/_vercel/insights/script.js').toBe(404)
  expect(commonProblems(insights), '/_vercel/insights/script.js').toEqual([])

  // Vercel Hobby exposes /_vercel/speed-insights/script.js globally from edge cache even when Speed Insights
  // is disabled on the project (verified 2026-12-11: isEnabled=false, isLegacyEnabled=false, hasData=false).
  // Require clean headers (no cookie) and prove the built document and bundles never reference /_vercel/.
  const speed = await sendOnce(`${origin}/_vercel/speed-insights/script.js`)
  expect([404, 200]).toContain(speed.status)
  expect(commonProblems(speed), '/_vercel/speed-insights/script.js').toEqual([])
  const { outHtml, assetNames } = builtExport()
  expect(outHtml).not.toContain('_vercel/')
  for (const name of assetNames) {
    expect(readFileSync(`out/assets/${name}`, 'utf8'), name).not.toContain('_vercel/')
  }
})

test('H16 live document and first-load assets match built out/ byte for byte', () => {
  test.skip(target !== 'live', 'live host check runs only under pentest:live')
  const { outHtml, firstAssets } = builtExport()
  const doc = responses.get('/')
  expect(doc).toBeDefined()
  expect(doc?.body).toBe(outHtml)
  expect(assetResponses.length).toBe(firstAssets.length)
  for (const { path, res } of assetResponses) {
    expect(res.body, path).toBe(readFileSync(`out${path}`, 'utf8'))
  }
})
