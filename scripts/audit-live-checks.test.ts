// scripts/audit-live-checks.test.ts
// Rows L1 to L7 of ticket 31: the live address is refused unless it is the site's own, and the config keeps the live
// run to one file.
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vite-plus/test'
import { siteUrl } from '../app.config.ts'
import { liveAuditProblems } from './audit-live-checks.ts'

function listTests(address: string, ...files: string[]) {
  return spawnSync(
    process.execPath,
    ['node_modules/@playwright/test/cli.js', 'test', '--list', '--project=chromium', ...files],
    {
      env: { ...process.env, PRIVACY_AUDIT_URL: address },
      encoding: 'utf8',
      timeout: 60_000,
    },
  )
}

describe('audit-live-checks', () => {
  test('L1 the owner address may run', () => {
    expect(liveAuditProblems('https://first-week-home.vercel.app')).toEqual([])
  })

  test('L2 the placeholder is named', () => {
    const problems = liveAuditProblems('https://site.invalid')
    expect(problems.some((problem) => problem.includes('placeholder'))).toBe(true)
  })

  test('L3 an address that is not an https origin is a problem', () => {
    expect(liveAuditProblems('http://first-week-home.vercel.app').length).toBeGreaterThan(0)
    expect(liveAuditProblems('https://first-week-home.vercel.app/').length).toBeGreaterThan(0)
  })

  test('L4 an address with a path or a query is a problem', () => {
    expect(liveAuditProblems('https://a.example/path').length).toBeGreaterThan(0)
    expect(liveAuditProblems('https://a.example?x=1').length).toBeGreaterThan(0)
  })

  test('L5 the config refuses any address but siteUrl', () => {
    const run = listTests('https://other.example')
    expect(run.status).not.toBe(0)
    expect(`${run.stdout}${run.stderr}`).toContain('PRIVACY_AUDIT_URL')
  })

  test('L6 the config accepts siteUrl and lists the live-audit block', () => {
    const run = listTests(siteUrl, 'e2e/11-privacy-security-and-a11y.spec.ts', '--grep', '@live-audit')
    expect(run.status).toBe(0)
    expect(run.stdout).toContain('11-privacy-security-and-a11y.spec.ts')
    expect(run.stdout).toContain('privacy-audit @live-audit')
    expect(run.stdout).not.toContain('privacy-guard')
  })

  test('L7 with the variable set only the three live-safe blocks in suite 11 are matched', () => {
    const run = listTests(siteUrl)
    expect(run.status).toBe(0)
    expect(run.stdout).toContain('privacy-audit @live-audit')
    expect(run.stdout).toContain('pen-policy @pen-live')
    expect(run.stdout).toContain('pen-host @pen-live')
    expect(run.stdout).not.toContain('privacy-guard')
    expect(run.stdout).not.toContain('pen-injection')
    const files = new Set([...run.stdout.matchAll(/[\w-]+\.spec\.ts/g)].map((match) => match[0]))
    expect([...files].toSorted((a, b) => a.localeCompare(b))).toEqual(['11-privacy-security-and-a11y.spec.ts'])
  })
})
