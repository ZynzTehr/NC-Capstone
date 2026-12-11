// scripts/deployed-checks.ts
import {
  ASSET_CACHE_CONTROL,
  DEMONSTRATION_LINE,
  GLOBAL_SECURITY_HEADERS,
  NOT_FOUND_HEADING,
  PAGE_CACHE_CONTROL,
} from './policy.ts'

export type Fetched = { url: string; status: number; headers: Record<string, string>; body: string } // header names in lower case

const ROBOTS_NOINDEX = /<meta\s[^>]*name\s*=\s*["']robots["'][^>]*content\s*=\s*["'][^"']*noindex[^"']*["'][^>]*>/i
const ROBOTS_NOINDEX_REVERSED =
  /<meta\s[^>]*content\s*=\s*["'][^"']*noindex[^"']*["'][^>]*name\s*=\s*["']robots["'][^>]*>/i

/** True when the text holds a robots meta tag that says noindex. */
export function hasNoindex(html: string): boolean {
  return ROBOTS_NOINDEX.test(html) || ROBOTS_NOINDEX_REVERSED.test(html)
}

/** The content of the build-commit meta tag, or null. */
export function buildCommitOf(html: string): string | null {
  const tag = /<meta\s[^>]*name\s*=\s*["']build-commit["'][^>]*>/i.exec(html)
  if (tag === null) return null
  const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag[0])
  return content?.[1] ?? null
}

function policyProblems(res: Fetched): string[] {
  const problems: string[] = []
  for (const { key, value } of GLOBAL_SECURITY_HEADERS) {
    const lower = key.toLowerCase()
    const got = res.headers[lower]
    if (got === undefined) problems.push(`no ${lower} header`)
    else if (got !== value) problems.push(`${lower} differs from the expected policy`)
  }
  if (res.headers['set-cookie'] !== undefined) problems.push('a set-cookie header is present')
  return problems
}

export function documentProblems(doc: Fetched, expectedCommit: string): string[] {
  const problems: string[] = []
  if (doc.status !== 200) problems.push(`status is ${doc.status}, not 200`)
  if (!(doc.headers['content-type'] ?? '').startsWith('text/html')) problems.push('content-type is not text/html')
  problems.push(...policyProblems(doc))
  if (doc.headers['cache-control'] !== PAGE_CACHE_CONTROL) problems.push(`cache-control is not ${PAGE_CACHE_CONTROL}`)
  if (buildCommitOf(doc.body) !== expectedCommit) problems.push(`no build-commit meta tag equal to ${expectedCommit}`)
  if (!doc.body.includes(DEMONSTRATION_LINE)) problems.push('the demonstration line is missing')
  if (!hasNoindex(doc.body)) problems.push('no robots meta tag with noindex')
  const htmlTag = /<html[\s>][^>]*>|<html>/i.exec(doc.body)
  if (htmlTag === null || !/\btranslate\s*=\s*["']no["']/i.test(htmlTag[0]))
    problems.push('the html tag has no translate="no"')
  for (const marker of ['vercel.live', '/_vercel/insights', '/_vercel/speed-insights']) {
    if (doc.body.includes(marker)) problems.push(`the document holds ${marker}`)
  }
  return problems
}

export function assetProblems(asset: Fetched): string[] {
  const problems: string[] = []
  if (asset.status !== 200) problems.push(`status is ${asset.status}, not 200`)
  problems.push(...policyProblems(asset))
  try {
    if (new URL(asset.url).pathname.startsWith('/assets/') && asset.headers['cache-control'] !== ASSET_CACHE_CONTROL) {
      problems.push(`cache-control is not ${ASSET_CACHE_CONTROL}`)
    }
  } catch {
    // Non-URL string in a unit stub; skip path-based cache check.
  }
  return problems
}

export function notFoundProblems(res: Fetched): string[] {
  const problems: string[] = []
  if (res.status !== 404) problems.push(`status is ${res.status}, not 404`)
  problems.push(...policyProblems(res))
  if (!res.body.includes(NOT_FOUND_HEADING)) problems.push(`the body lacks the heading ${NOT_FOUND_HEADING}`)
  if (!hasNoindex(res.body)) problems.push('no robots meta tag with noindex')
  return problems
}

/** The line that the share card and the share tags carry: the coordinator's placeholder of 2026-12-09, kept for the owner's wording read. */
export const SHARE_LINE =
  'From your first day home, start planning: your money, the first short day, and one next step toward a steadier life.'

/** The content type a brand file is served with, by its extension. */
const BRAND_TYPES: Readonly<Record<string, string>> = { svg: 'image/svg+xml', png: 'image/png' }

/** Problems with one brand file served at the root (the favicons, the touch icon and the share card): found, the site's headers, an
 *  image type that matches its extension. `path` is the root-relative address, such as `/favicon.svg`. */
export function brandFileServedProblems(path: string, res: Fetched): string[] {
  const problems = assetProblems(res)
  const type = BRAND_TYPES[path.split('.').at(-1) ?? '']
  const served = (res.headers['content-type'] ?? '').split(';')[0]?.trim()
  if (type === undefined || served !== type)
    problems.push(`content-type is ${served ?? 'missing'}, not ${type ?? 'a known type'}`)
  return problems
}

/** Every <link> tag of a document, as its attributes (names in lower case). */
function linkTags(html: string): Map<string, string>[] {
  return [...html.matchAll(/<link\s([^>]*)>/gi)].map(
    (tag) =>
      new Map(
        [...(tag[1] ?? '').matchAll(/([a-z-]+)\s*=\s*["']([^"']*)["']/gi)].map((a) => [
          (a[1] ?? '').toLowerCase(),
          a[2] ?? '',
        ]),
      ),
  )
}

/** The favicon links a document must carry, each to a root-relative file: the vector icon, the two PNG sizes and the touch icon. */
export const ICON_LINKS: readonly { rel: string; href: string }[] = [
  { rel: 'icon', href: '/favicon.svg' },
  { rel: 'icon', href: '/favicon-32.png' },
  { rel: 'icon', href: '/favicon-16.png' },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
]

/** Problems with the icon links of a document. */
export function iconLinkProblems(html: string): string[] {
  const links = linkTags(html)
  return ICON_LINKS.filter(
    ({ rel, href }) => !links.some((link) => link.get('rel') === rel && link.get('href') === href),
  ).map(({ rel, href }) => `no <link rel="${rel}" href="${href}">`)
}

/** The content of the meta tag with this attribute and value (`property="og:title"`), or null. */
function metaContent(html: string, attribute: 'name' | 'property', value: string): string | null {
  for (const tag of html.matchAll(/<meta\s([^>]*)>/gi)) {
    const attrs = new Map(
      [...(tag[1] ?? '').matchAll(/([a-z:-]+)\s*=\s*["']([^"']*)["']/gi)].map((a) => [
        (a[1] ?? '').toLowerCase(),
        a[2] ?? '',
      ]),
    )
    if (attrs.get(attribute) === value) return attrs.get('content') ?? null
  }
  return null
}

/** Problems with the share tags of the document: the Open Graph title, description, image and type, and the Twitter card. The image
 *  is the absolute address of the card under `siteUrl`. */
export function shareTagProblems(html: string, siteUrl: string, name: string, line: string): string[] {
  const problems: string[] = []
  const expected: [string, 'name' | 'property', string, string][] = [
    ['og:title', 'property', 'og:title', name],
    ['og:description', 'property', 'og:description', line],
    ['og:image', 'property', 'og:image', `${siteUrl}/share-card.png`],
    ['og:type', 'property', 'og:type', 'website'],
    ['twitter:card', 'name', 'twitter:card', 'summary_large_image'],
  ]
  for (const [label, attribute, value, content] of expected) {
    const found = metaContent(html, attribute, value)
    if (found === null) problems.push(`no ${label} meta tag`)
    else if (found !== content) problems.push(`${label} is "${found}", not "${content}"`)
  }
  return problems
}
