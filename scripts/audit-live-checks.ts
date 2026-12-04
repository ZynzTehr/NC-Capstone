// scripts/audit-live-checks.ts
/** Every reason not to run the audit against this address. Empty when it may run. */
export function liveAuditProblems(address: string): string[] {
  const problems: string[] = []
  if (address === 'https://site.invalid') problems.push('siteUrl in app.config.ts is still the placeholder')
  if (!/^https:\/\/[a-z0-9.-]+$/.test(address)) {
    problems.push('siteUrl is not an https origin with no path, query or fragment')
  }
  return problems
}
