// scripts/policy.ts
/** The Content-Security-Policy, copied from the spec. Changing it is a tier 3 change. */
export const CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
