// scripts/audit-live.ts
// Runs the privacy-audit suite against the live address. Run by hand at Gate 3. Never part of `check`.
import { execFileSync } from 'node:child_process'
import { siteUrl } from '../app.config.ts'
import { liveAuditProblems } from './audit-live-checks.ts'

const problems = liveAuditProblems(siteUrl)
if (problems.length > 0) {
  for (const problem of problems) console.error(`audit-live: ${problem}`)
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
      '@live-audit',
    ],
    { stdio: 'inherit', env: { ...process.env, PRIVACY_AUDIT_URL: siteUrl } },
  )
} catch {
  process.exit(1)
}
