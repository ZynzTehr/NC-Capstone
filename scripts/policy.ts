// scripts/policy.ts
/** The Content-Security-Policy, copied from the spec. Changing it is a tier 3 change. On 2026-12-07 the owner added the last
 *  three directives, for the opening page's pictures, films and poster type (ticket 59, decision 11): same origin only, no
 *  `data:`, no `blob:`, no host. */
export const CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; img-src 'self'; media-src 'self'; font-src 'self'"

export const REFERRER_POLICY = 'no-referrer'
export const DEMONSTRATION_LINE = 'Demonstration build, fictional examples, not yet reviewed for public use'
export const NOT_FOUND_HEADING = "This page isn't here"
