// scripts/pen-host-checks.ts
// Pure host-response verifiers for ticket 37 (rows H1 to H16 and U1 to U12).
import type { Fetched } from './deployed-checks.ts'
import { CONTENT_SECURITY_POLICY, DEMONSTRATION_LINE, REFERRER_POLICY } from './policy.ts'

export type Target = 'export' | 'live'

/** The eight odd paths of row H4, after /no-such-page-pen-test. */
export const ODD_PATHS: readonly string[] = [
  '/%00',
  '/%0d%0aSet-Cookie:%20pen=1',
  '/..%2f..%2fetc%2fpasswd',
  '/%2e%2e/%2e%2e/etc/passwd',
  '/<script>window.__pwn=1</script>',
  '//other.example/',
  '/' + 'a'.repeat(3000),
  '/?q=<script>window.__pwn=1</script>',
]

/** The paths of row H5. The source map path of the first script is added when the test runs. */
export const SENSITIVE_PATHS: readonly string[] = [
  '/.git/config',
  '/.env',
  '/package.json',
  '/src/main.tsx',
  '/.vercel/project.json',
  '/README.md',
  '/.DS_Store',
]

export const MAX_LIVE_REQUESTS = 40
export const LIVE_GAP_MS = 300

const SENSITIVE_MARKERS = ['[core]', '"name":', 'import ', 'PRIVATE KEY', 'sourceMappingURL', 'lockfileVersion']
const REDIRECT_STATUSES = new Set([301, 302, 307, 308])

function sameOriginLocation(location: string, origin: string): boolean {
  try {
    const resolved = new URL(location, origin)
    return resolved.origin === new URL(origin).origin
  } catch {
    return false
  }
}

/** Problems every response must avoid: cookie, x-powered-by, server header with a digit, or ACAC. */
export function commonProblems(res: Fetched): string[] {
  const problems: string[] = []
  if (res.headers['set-cookie'] !== undefined) problems.push('response carries set-cookie')
  if (res.headers['x-powered-by'] !== undefined) problems.push('response carries x-powered-by')
  const server = res.headers['server']
  if (server !== undefined && /\d/.test(server)) problems.push(`server header holds a version digit: ${server}`)
  if (res.headers['access-control-allow-credentials'] !== undefined)
    problems.push('response carries access-control-allow-credentials')
  return problems
}

/** An HTML response with status 200 or 404 must carry the exact CSP and referrer policy. */
export function policyHeaderProblems(res: Fetched): string[] {
  if (res.status !== 200 && res.status !== 404) return []
  const ct = (res.headers['content-type'] ?? '').toLowerCase()
  if (!ct.startsWith('text/html')) return []
  const problems: string[] = []
  if (res.headers['content-security-policy'] !== CONTENT_SECURITY_POLICY)
    problems.push('content-security-policy differs from expected policy')
  if (res.headers['referrer-policy'] !== REFERRER_POLICY) problems.push('referrer-policy is not no-referrer')
  return problems
}

/** Row H4: status below 500, no off-origin location, no raw <script> reflection, common + policy checks. */
export function oddPathProblems(path: string, res: Fetched, origin: string): string[] {
  const problems: string[] = []
  if (res.status >= 500) problems.push(`${path}: status ${res.status} is 5xx`)
  const loc = res.headers['location']
  if (loc !== undefined && !sameOriginLocation(loc, origin)) problems.push(`${path}: location redirects off-origin`)
  if (res.body.toLowerCase().includes('<script>')) problems.push(`${path}: body reflects raw <script> tag`)
  problems.push(...commonProblems(res).map((p) => `${path}: ${p}`))
  problems.push(...policyHeaderProblems(res).map((p) => `${path}: ${p}`))
  return problems
}

/** Row H5: status 404 or 403 (Vercel refuses .map paths with empty 403) and none of the sensitive content markers in the body. */
export function sensitivePathProblems(path: string, res: Fetched): string[] {
  const problems: string[] = []
  if (res.status !== 404 && res.status !== 403) problems.push(`${path}: status is ${res.status}, expected 404 or 403`)
  for (const marker of SENSITIVE_MARKERS) {
    if (res.body.includes(marker)) problems.push(`${path}: body holds sensitive marker`)
  }
  problems.push(...commonProblems(res).map((p) => `${path}: ${p}`))
  return problems
}

/** Row H6: status 404, or status 200 with a body equal (after trimming) to committed public/vercel.json. */
export function vercelJsonProblems(res: Fetched, committed: string): string[] {
  const problems = commonProblems(res)
  if (res.status === 404) return problems
  if (res.status !== 200) {
    problems.push(`/vercel.json: status is ${res.status}, expected 404 or 200`)
    return problems
  }
  if (res.body.trim() !== committed.trim())
    problems.push('/vercel.json: 200 body differs from committed public/vercel.json')
  return problems
}

/** Row H7: status 404 or same-origin redirect; never 200 listing assets or "Index of". */
export function listingProblems(res: Fetched, origin: string, assetNames: string[]): string[] {
  const problems = commonProblems(res)
  if (res.status === 404) return problems
  if (REDIRECT_STATUSES.has(res.status)) {
    const loc = res.headers['location']
    if (loc === undefined || !sameOriginLocation(loc, origin))
      problems.push('/assets/: redirect points off-origin or lacks location')
    return problems
  }
  if (res.status === 200) {
    if (/index of/i.test(res.body)) problems.push('/assets/: 200 body contains "Index of"')
    if (assetNames.some((name) => name !== '' && res.body.includes(name)))
      problems.push('/assets/: 200 body lists built asset file names')
    if (problems.length === 0) problems.push('/assets/: status is 200 instead of 404 or same-origin redirect')
    return problems
  }
  problems.push(`/assets/: unexpected status ${res.status}`)
  return problems
}

/** Row H8: cross-origin OPTIONS answer must not reflect the attacker origin or allow credentials. */
export function corsProblems(res: Fetched): string[] {
  const problems: string[] = []
  if (res.headers['access-control-allow-credentials'] !== undefined)
    problems.push('OPTIONS response carries access-control-allow-credentials')
  const acao = (res.headers['access-control-allow-origin'] ?? '').trim().toLowerCase()
  if (acao === 'https://attacker.example') problems.push('OPTIONS response reflects attacker Origin')
  return problems
}

/** Row H11 (live): document cache-control must revalidate/no-store without immutable or positive s-maxage. */
export function documentCacheProblems(res: Fetched): string[] {
  const cc = (res.headers['cache-control'] ?? '').toLowerCase()
  const problems: string[] = []
  if (!/(max-age=0|no-cache|no-store|must-revalidate)/.test(cc))
    problems.push('cache-control lacks max-age=0, no-cache, no-store or must-revalidate')
  if (cc.includes('immutable')) problems.push('cache-control on document contains immutable')
  const smax = /s-maxage=(\d+)/.exec(cc)
  if (smax?.[1] !== undefined && Number(smax[1]) > 0) problems.push('cache-control on document has positive s-maxage')
  return problems
}

/** Row H12 (live): plain HTTP redirects (301/302/307/308) to the exact https origin. */
export function httpRedirectProblems(res: Fetched, httpsOrigin: string): string[] {
  const problems: string[] = []
  if (!REDIRECT_STATUSES.has(res.status)) problems.push(`HTTP status is ${res.status}, expected 301/302/307/308`)
  const loc = res.headers['location'] ?? ''
  let targetOrigin = ''
  let expectedOrigin = ''
  try {
    targetOrigin = new URL(loc).origin
    expectedOrigin = new URL(httpsOrigin).origin
  } catch {
    problems.push(`HTTP location is not a valid absolute URL`)
    return problems
  }
  if (targetOrigin !== expectedOrigin) problems.push(`HTTP location origin does not match ${expectedOrigin}`)
  return problems
}

/** Row H13 (live): strict-transport-security header with max-age >= 31536000. */
export function hstsProblems(res: Fetched): string[] {
  const hsts = (res.headers['strict-transport-security'] ?? '').toLowerCase()
  const match = /max-age=(\d+)/.exec(hsts)
  if (match?.[1] === undefined) return ['strict-transport-security header missing max-age']
  if (Number(match[1]) < 31_536_000) return [`strict-transport-security max-age ${match[1]} is below 31536000`]
  return []
}

export type TlsFacts = { protocol: string | null; authorized: boolean; validToMs: number; names: string[] }

function hostMatchesSan(host: string, pattern: string): boolean {
  const h = host.toLowerCase()
  const p = pattern.toLowerCase()
  if (h === p) return true
  if (p.startsWith('*.')) {
    const suffix = p.slice(1)
    const dot = h.indexOf('.')
    return dot > 0 && h.slice(dot) === suffix
  }
  return false
}

/** Row H13 (live): TLSv1.2/TLSv1.3, authorized, >= 7 days left, and SAN covering host. */
export function tlsProblems(facts: TlsFacts, host: string, nowMs: number): string[] {
  const problems: string[] = []
  if (facts.protocol !== 'TLSv1.2' && facts.protocol !== 'TLSv1.3')
    problems.push(`TLS protocol is ${facts.protocol ?? 'none'}, expected TLSv1.2 or TLSv1.3`)
  if (!facts.authorized) problems.push('TLS certificate is not authorized')
  const sevenDays = 7 * 86_400_000
  if (facts.validToMs - nowMs < sevenDays) problems.push('TLS certificate expires in fewer than 7 days')
  if (!facts.names.some((name) => hostMatchesSan(host, name)))
    problems.push(`TLS certificate SANs do not cover ${host}`)
  return problems
}

/** Row H14 (live): per-deployment URL must require sign-in (401/403 or vercel.com redirect) and show no app body. */
export function deploymentProblems(res: Fetched): string[] {
  const problems: string[] = []
  const loc = res.headers['location'] ?? ''
  let vercelRedirect = false
  if (REDIRECT_STATUSES.has(res.status) && loc !== '') {
    try {
      const host = new URL(loc).hostname.toLowerCase()
      vercelRedirect = host === 'vercel.com' || host.endsWith('.vercel.com')
    } catch {
      vercelRedirect = false
    }
  }
  if (res.status !== 401 && res.status !== 403 && !vercelRedirect)
    problems.push(`deployment URL returned status ${res.status} without auth gate`)
  if (res.body.includes(DEMONSTRATION_LINE) || res.body.includes('build-commit'))
    problems.push('deployment URL exposed app document content')
  return problems
}
