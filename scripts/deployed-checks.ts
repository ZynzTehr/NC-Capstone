// scripts/deployed-checks.ts
import {
  CONTENT_SECURITY_POLICY,
  DEMONSTRATION_LINE,
  NOT_FOUND_HEADING,
  PERMISSIONS_POLICY,
  REFERRER_POLICY,
} from './policy.ts'

export type Fetched = { url: string; status: number; headers: Record<string, string>; body: string } // header names in lower case

const ROBOTS_NOINDEX = /<meta\s[^>]*name\s*=\s*["']robots["'][^>]*content\s*=\s*["'][^"']*noindex[^"']*["'][^>]*>/i
const ROBOTS_NOINDEX_REVERSED =
  /<meta\s[^>]*content\s*=\s*["'][^"']*noindex[^"']*["'][^>]*name\s*=\s*["']robots["'][^>]*>/i

/** True when the text holds a robots meta tag that says noindex. */
export function hasNoindex(html: string): boolean {
  return ROBOTS_NOINDEX.test(html) || ROBOTS_NOINDEX_REVERSED.test(html)
}

/** The content of the build-commit meta tag, or null. */
export function buildCommitOf(html: string): string | null {
  const tag = /<meta\s[^>]*name\s*=\s*["']build-commit["'][^>]*>/i.exec(html)
  if (tag === null) return null
  const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag[0])
  return content?.[1] ?? null
}

function policyProblems(res: Fetched): string[] {
  const problems: string[] = []
  const policy = res.headers['content-security-policy']
  if (policy === undefined) problems.push('no content-security-policy header')
  else if (policy !== CONTENT_SECURITY_POLICY) problems.push('content-security-policy differs from the expected policy')
  const permissions = res.headers['permissions-policy']
  if (permissions === undefined) problems.push('no permissions-policy header')
  else if (permissions !== PERMISSIONS_POLICY) problems.push('permissions-policy differs from the expected policy')
  if (res.headers['set-cookie'] !== undefined) problems.push('a set-cookie header is present')
  return problems
}

export function documentProblems(doc: Fetched, expectedCommit: string): string[] {
  const problems: string[] = []
  if (doc.status !== 200) problems.push(`status is ${doc.status}, not 200`)
  if (!(doc.headers['content-type'] ?? '').startsWith('text/html')) problems.push('content-type is not text/html')
  problems.push(...policyProblems(doc))
  if (doc.headers['referrer-policy'] !== REFERRER_POLICY) problems.push('referrer-policy is not no-referrer')
  if (buildCommitOf(doc.body) !== expectedCommit) problems.push(`no build-commit meta tag equal to ${expectedCommit}`)
  if (!doc.body.includes(DEMONSTRATION_LINE)) problems.push('the demonstration line is missing')
  if (!hasNoindex(doc.body)) problems.push('no robots meta tag with noindex')
  const htmlTag = /<html[\s>][^>]*>|<html>/i.exec(doc.body)
  if (htmlTag === null || !/\btranslate\s*=\s*["']no["']/i.test(htmlTag[0]))
    problems.push('the html tag has no translate="no"')
  for (const marker of ['vercel.live', '/_vercel/insights', '/_vercel/speed-insights']) {
    if (doc.body.includes(marker)) problems.push(`the document holds ${marker}`)
  }
  return problems
}

export function assetProblems(asset: Fetched): string[] {
  const problems: string[] = []
  if (asset.status !== 200) problems.push(`status is ${asset.status}, not 200`)
  problems.push(...policyProblems(asset))
  return problems
}

export function notFoundProblems(res: Fetched): string[] {
  const problems: string[] = []
  if (res.status !== 404) problems.push(`status is ${res.status}, not 404`)
  problems.push(...policyProblems(res))
  if (!res.body.includes(NOT_FOUND_HEADING)) problems.push(`the body lacks the heading ${NOT_FOUND_HEADING}`)
  if (!hasNoindex(res.body)) problems.push('no robots meta tag with noindex')
  return problems
}
