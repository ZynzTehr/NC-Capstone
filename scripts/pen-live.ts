// scripts/pen-live.ts
// Runs the two live-safe pen-test suites (pen-policy and pen-host) against siteUrl.
// Run ONLY on the owner's explicit word in the session. Never part of `vp run check`.
import { execFileSync } from 'node:child_process'
import { siteUrl } from '../app.config.ts'
import { liveAuditProblems } from './audit-live-checks.ts'

const problems = liveAuditProblems(siteUrl)
if (problems.length > 0) {
  for (const problem of problems) console.error(`pen-live: ${problem}`)
  process.exit(1)
}

try {
  execFileSync(
    process.execPath,
    [
      'node_modules/@playwright/test/cli.js',
      'test',
      '--project=chromium',
      '--project=webkit',
      'e2e/11-privacy-security-and-a11y.spec.ts',
      '--grep',
      '@pen-live',
    ],
    { stdio: 'inherit', env: { ...process.env, PRIVACY_AUDIT_URL: siteUrl } },
  )
} catch {
  process.exit(1)
}
