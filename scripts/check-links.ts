// scripts/check-links.ts
// Weekly link-health check for all unique official URLs in the shipped content register.
// Run manually (`vp run check:links`) or from `.github/workflows/content-check.yml`. Never part of `vp run check`.
import { pathToFileURL } from 'node:url'
import { shippedRegister } from '../src/content/shipped-register.ts'
import type { Register } from '../src/content/types.ts'

export type LinkTarget = { url: string; recordIds: string[] }
export type LinkCheckResult = { url: string; recordIds: string[]; ok: boolean; status: number | null; note: string }

/** Collects every unique official URL from the register together with the record IDs that reference it. */
export function collectRegisterUrls(from: Register = shippedRegister): LinkTarget[] {
  const byUrl = new Map<string, string[]>()
  for (const record of from) {
    if (!('links' in record)) continue
    for (const link of record.links) {
      const ids = byUrl.get(link.url) ?? []
      if (!ids.includes(record.id)) ids.push(record.id)
      byUrl.set(link.url, ids)
    }
  }
  return [...byUrl.entries()]
    .map(([url, recordIds]) => ({ url, recordIds: recordIds.toSorted() }))
    .toSorted((a, b) => a.url.localeCompare(b.url))
}

/** Classifies an HTTP status code from a public government or nonprofit page.
 *  403/429 are treated as bot-blocked (warn, not broken) because several .gov sites block headless CI agents. */
export function classifyStatus(status: number): { ok: boolean; note: string } {
  if (status >= 200 && status < 400) return { ok: true, note: `HTTP ${status}` }
  if (status === 403 || status === 429) return { ok: true, note: `HTTP ${status} (bot-protected; verify manually)` }
  return { ok: false, note: `HTTP ${status}` }
}

const REQUEST_TIMEOUT_MS = 15_000
const USER_AGENT = 'NC-Capstone-ContentCheck/1.0 (+https://github.com/ZynzTehr/NC-Capstone)'

export async function probeUrl(target: LinkTarget, fetcher: typeof fetch = fetch): Promise<LinkCheckResult> {
  const attempt = async (method: 'HEAD' | 'GET'): Promise<Response> =>
    fetcher(target.url, {
      method,
      redirect: 'follow',
      headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/pdf,*/*;q=0.8' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })

  try {
    let response = await attempt('HEAD')
    if (response.status === 405 || response.status === 501 || response.status === 403) {
      response = await attempt('GET')
    }
    const { ok, note } = classifyStatus(response.status)
    return { ...target, ok, status: response.status, note }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    return { ...target, ok: false, status: null, note: `network error: ${message}` }
  }
}

export function formatSummary(results: readonly LinkCheckResult[]): { ok: boolean; lines: string[] } {
  const broken = results.filter((entry) => !entry.ok)
  const lines = results.map(
    (entry) => `${entry.ok ? 'OK  ' : 'FAIL'}  ${entry.url}  [${entry.recordIds.join(', ')}]  ${entry.note}`,
  )
  return { ok: broken.length === 0, lines }
}

async function main(): Promise<void> {
  const targets = collectRegisterUrls()
  const results: LinkCheckResult[] = []
  for (const target of targets) {
    results.push(await probeUrl(target))
  }
  const summary = formatSummary(results)
  for (const line of summary.lines) console.log(line)
  if (!summary.ok) {
    const failed = results.filter((entry) => !entry.ok).length
    console.error(`check-links: ${failed} of ${results.length} official URLs failed`)
    process.exit(1)
  }
  console.log(`check-links: all ${results.length} official URLs reachable`)
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
