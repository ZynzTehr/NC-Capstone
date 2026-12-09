// scripts/policy.ts
/** The Content-Security-Policy, copied from the spec. Changing it is a tier 3 change. On 2026-12-07 the owner added the last
 *  three directives, for the opening page's pictures, films and poster type (ticket 59, decision 11): same origin only, no
 *  `data:`, no `blob:`, no host. */
export const CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; img-src 'self'; media-src 'self'; font-src 'self'"

export const REFERRER_POLICY = 'no-referrer'

/** The Permissions-Policy. On 2026-12-09 the owner approved it (ticket 31, "your recommendation"): the camera for the site's
 *  own origin only, because Scan a code is the one place the site uses a powerful feature, and every other powerful feature
 *  the site does not use switched off. No wildcard and no host. Changing it is a tier 3 change. `browsing-topics` and
 *  `interest-cohort` are left out: the Chromium that Playwright 1.65.1 installs prints "Unrecognized feature" as a console warning
 *  for each, and the privacy guard fails any console warning. */
export const PERMISSIONS_POLICY = [
  'camera=(self)',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'serial=()',
  'bluetooth=()',
  'hid=()',
  'midi=()',
  'display-capture=()',
  'screen-wake-lock=()',
  'xr-spatial-tracking=()',
  'publickey-credentials-get=()',
  'idle-detection=()',
  'local-fonts=()',
].join(', ')

export const DEMONSTRATION_LINE = 'Demonstration build, fictional examples, not yet reviewed for public use'
export const NOT_FOUND_HEADING = "This page isn't here"
