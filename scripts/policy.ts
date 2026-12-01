// scripts/policy.ts
/** The Content-Security-Policy, copied from the spec. Changing it is a tier 3 change. */
export const CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"

export const REFERRER_POLICY = 'no-referrer'
export const DEMONSTRATION_LINE = 'demonstration build, fictional examples, not yet reviewed for public use'
export const NOINDEX_TAG = '<meta name="robots" content="noindex" />'
export const NOT_FOUND_HEADING = 'Page not found'
