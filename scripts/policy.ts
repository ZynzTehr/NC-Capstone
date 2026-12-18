// scripts/policy.ts
/** The Content-Security-Policy, copied from the spec. Changing it is a tier 3 change. On 2026-12-07 the owner added img-src,
 *  media-src and font-src for the opening page's pictures, films and poster type (ticket 59, decision 11), and on 2026-12-09
 *  added worker-src 'none' and object-src 'none' (PS-04). Same origin only, no `data:`, no `blob:`, no host, and no
 *  `upgrade-insecure-requests` (which breaks local http://127.0.0.1 runs). */
export const CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; img-src 'self'; media-src 'self'; font-src 'self'; worker-src 'none'; object-src 'none'"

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

/** Hardening headers approved by the owner on 2026-12-09 (security audit PS-04, Batch C). */
export const CONTENT_TYPE_OPTIONS = 'nosniff'
export const FRAME_OPTIONS = 'DENY'
export const CROSS_ORIGIN_OPENER_POLICY = 'same-origin'
export const CROSS_ORIGIN_EMBEDDER_POLICY = 'require-corp'
export const CROSS_ORIGIN_RESOURCE_POLICY = 'same-origin'
export const ROBOTS_TAG = 'noindex'
export const PAGE_CACHE_CONTROL = 'no-store'
export const ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable'
export const GUIDE_CACHE_CONTROL = 'public, max-age=86400'

export const GLOBAL_SECURITY_HEADERS: readonly { key: string; value: string }[] = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'Referrer-Policy', value: REFERRER_POLICY },
  { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
  { key: 'X-Content-Type-Options', value: CONTENT_TYPE_OPTIONS },
  { key: 'X-Frame-Options', value: FRAME_OPTIONS },
  { key: 'Cross-Origin-Opener-Policy', value: CROSS_ORIGIN_OPENER_POLICY },
  { key: 'Cross-Origin-Embedder-Policy', value: CROSS_ORIGIN_EMBEDDER_POLICY },
  { key: 'Cross-Origin-Resource-Policy', value: CROSS_ORIGIN_RESOURCE_POLICY },
  { key: 'X-Robots-Tag', value: ROBOTS_TAG },
]

export const EXPECTED_HEADER_RULES: readonly { source: string; headers: readonly { key: string; value: string }[] }[] =
  [
    { source: '/(.*)', headers: GLOBAL_SECURITY_HEADERS },
    { source: '/', headers: [{ key: 'Cache-Control', value: PAGE_CACHE_CONTROL }] },
    { source: '/index.html', headers: [{ key: 'Cache-Control', value: PAGE_CACHE_CONTROL }] },
    { source: '/404.html', headers: [{ key: 'Cache-Control', value: PAGE_CACHE_CONTROL }] },
    { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: ASSET_CACHE_CONTROL }] },
    { source: '/guide/(.*)', headers: [{ key: 'Cache-Control', value: GUIDE_CACHE_CONTROL }] },
  ]

export const DEMONSTRATION_LINE = 'Demonstration build, fictional examples, not yet reviewed for public use'
export const NOT_FOUND_HEADING = "This page isn't here"
