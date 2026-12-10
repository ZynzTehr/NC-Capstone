// scripts/deploy-preflight.ts
import { buildCommitOf, hasNoindex } from './deployed-checks.ts'
import { brandFileProblems } from './export-checks.ts'
import { readHeaderRules } from './header-file.ts'
import { DEMONSTRATION_LINE, EXPECTED_HEADER_RULES } from './policy.ts'

export type Preflight = {
  porcelain: string // git status --porcelain
  head: string // git rev-parse --short HEAD
  siteUrl: string
  vercelProject: string
  vercelScope: string
  documentHtml: string | null // out/index.html, or null when missing
  notFoundHtml: string | null // out/404.html
  headerFileText: string | null // out/vercel.json
  outFiles: string[] // every file of out/, from the repository root (out/favicon.svg)
  stamp: { commit: string; dirty: boolean; outHash: string } | null
  outHash: string // outHash('out') now
}

/** Every reason to refuse. Empty when the deploy may go ahead. */
export function refusals(input: Preflight): string[] {
  const reasons: string[] = []
  if (input.porcelain !== '') reasons.push('the tree is dirty: commit or stash every change')
  if (input.siteUrl === 'https://site.invalid' || !/^https:\/\/[a-z0-9.-]+$/.test(input.siteUrl)) {
    reasons.push('siteUrl in app.config.ts is the placeholder or is not an https origin with no path')
  }
  if (input.vercelProject === '') reasons.push('vercelProject in scripts/deploy-config.ts is empty')
  if (input.vercelScope === '') reasons.push('vercelScope in scripts/deploy-config.ts is empty')
  if (input.documentHtml === null) reasons.push('out/index.html is missing')
  else {
    if (buildCommitOf(input.documentHtml) !== input.head) {
      reasons.push(`out/index.html build-commit does not equal ${input.head}`)
    }
    if (!input.documentHtml.includes(DEMONSTRATION_LINE)) reasons.push('out/index.html lacks the demonstration line')
    if (!hasNoindex(input.documentHtml)) reasons.push('out/index.html lacks the robots noindex tag')
  }
  if (input.headerFileText === null) reasons.push('out/vercel.json is missing')
  else {
    try {
      const rules = readHeaderRules(input.headerFileText)
      if (rules.length !== EXPECTED_HEADER_RULES.length) {
        reasons.push('out/vercel.json header rule count differs from the expected policy')
      }
      for (const expectedRule of EXPECTED_HEADER_RULES) {
        const foundRule = rules.find((rule) => rule.source === expectedRule.source)
        if (foundRule === undefined) {
          reasons.push(`out/vercel.json lacks header rule for ${expectedRule.source}`)
          continue
        }
        if (foundRule.headers.length !== expectedRule.headers.length) {
          reasons.push(`out/vercel.json header count for ${expectedRule.source} differs from the expected policy`)
        }
        for (const expectedHeader of expectedRule.headers) {
          const foundHeader = foundRule.headers.find((pair) => pair.key === expectedHeader.key)
          if (foundHeader?.value !== expectedHeader.value) {
            reasons.push(`out/vercel.json ${expectedHeader.key} for ${expectedRule.source} is missing or differs`)
          }
        }
      }
    } catch (error) {
      reasons.push(`out/vercel.json is unsupported: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  if (input.notFoundHtml === null) reasons.push('out/404.html is missing')
  else if (!hasNoindex(input.notFoundHtml)) reasons.push('out/404.html lacks the robots noindex tag')
  reasons.push(...brandFileProblems(input.outFiles.map((path) => ({ path }))))
  const again = 'run pnpm check on this commit first'
  if (input.stamp === null) reasons.push(`no pass stamp: ${again}`)
  else {
    if (input.stamp.commit !== input.head) reasons.push(`the pass stamp is for another commit: ${again}`)
    if (input.stamp.dirty) reasons.push(`the pass stamp was written on a dirty tree: ${again}`)
    if (input.stamp.outHash !== input.outHash) reasons.push(`out/ changed since the pass stamp: ${again}`)
  }
  return reasons
}
