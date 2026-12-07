// scripts/export-checks.ts
export const FIRST_LOAD_LIMIT_BYTES = 235_000
/** The still chunk of the opening page: its script and its stylesheet together, gzipped (row LX8a). */
export const STILL_CHUNK_LIMIT_BYTES = 20_000
/** The motion chunk of the opening page: GSAP with ScrollTrigger and the film's code, script and stylesheet together, gzipped
 *  (row LX8b). It loads only at level full, after the still chunk. */
export const MOTION_CHUNK_LIMIT_BYTES = 80_000

interface Tag {
  tag: string
  attrs: Map<string, string>
  end: number
}

const TAG_PATTERN = /<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g
const ATTR_PATTERN = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

function readTags(html: string): Tag[] {
  const tags: Tag[] = []
  for (const match of html.matchAll(TAG_PATTERN)) {
    const attrs = new Map<string, string>()
    for (const attr of (match[2] ?? '').matchAll(ATTR_PATTERN)) {
      const attrName = (attr[1] ?? '').toLowerCase()
      if (!attrs.has(attrName)) attrs.set(attrName, attr[2] ?? attr[3] ?? attr[4] ?? '')
    }
    tags.push({ tag: (match[1] ?? '').toLowerCase(), attrs, end: (match.index ?? 0) + match[0].length })
  }
  return tags
}

function isRootRelative(address: string): boolean {
  return /^\/[^/]/.test(address)
}

/** Problems in one built HTML file. Empty when clean. */
export function inlineProblems(file: string, html: string): string[] {
  const problems: string[] = []
  for (const tag of readTags(html)) {
    if (tag.tag === 'script') {
      if (!tag.attrs.has('src')) {
        problems.push(`${file}: inline <script> element with no src`)
      } else {
        const close = html.toLowerCase().indexOf('</script', tag.end)
        const content = close === -1 ? '' : html.slice(tag.end, close)
        if (content.trim() !== '') problems.push(`${file}: <script> element with a src and inline content`)
      }
    }
    if (tag.tag === 'style') problems.push(`${file}: <style> element`)
    if (tag.attrs.has('style')) problems.push(`${file}: style attribute on <${tag.tag}>`)
    for (const attrName of tag.attrs.keys()) {
      if (attrName.startsWith('on')) problems.push(`${file}: event handler attribute ${attrName} on <${tag.tag}>`)
    }
    if (tag.tag === 'base') problems.push(`${file}: <base> element`)
    if (tag.tag === 'meta' && tag.attrs.has('http-equiv')) problems.push(`${file}: <meta> element with http-equiv`)
    if (tag.tag === 'script' || tag.tag === 'link') {
      for (const attrName of ['src', 'href']) {
        const value = tag.attrs.get(attrName)
        if (value !== undefined && !isRootRelative(value)) {
          problems.push(`${file}: <${tag.tag}> ${attrName} is not root-relative: ${value}`)
        }
      }
    }
  }
  const lower = html.toLowerCase()
  if (lower.includes('javascript:')) problems.push(`${file}: text javascript:`)
  if (lower.includes('data:')) problems.push(`${file}: text data:`)
  return problems
}

/** Problems in one built stylesheet. Empty when clean. */
export function cssProblems(file: string, css: string): string[] {
  const problems: string[] = []
  const lower = css.toLowerCase()
  for (const text of ['url(', '@import', '@font-face']) {
    if (lower.includes(text)) problems.push(`${file}: stylesheet holds ${text}`)
  }
  return problems
}

/** The root-relative paths the document loads first, in document order with no repeats. */
export function firstLoadAssets(html: string): string[] {
  const assets: string[] = []
  for (const tag of readTags(html)) {
    let address: string | undefined
    if (tag.tag === 'script') address = tag.attrs.get('src')
    if (tag.tag === 'link') {
      const rel = (tag.attrs.get('rel') ?? '').toLowerCase().split(/\s+/)
      if (rel.includes('stylesheet') || rel.includes('modulepreload')) address = tag.attrs.get('href')
    }
    if (address !== undefined && !assets.includes(address)) assets.push(address)
  }
  return assets
}

/** The motion chunk's files: `landing-motion-<hash>.js` and `landing-motion-<hash>.css` under assets/. */
export function isMotionChunk(path: string): boolean {
  return /(^|\/)assets\/landing-motion-[A-Za-z0-9_-]+\.(js|css)$/.test(path)
}

/** The still chunk's files: `landing-<hash>.js` and `landing-<hash>.css` under assets/. The motion chunk, `landing-motion-...`,
 *  is another chunk with its own limit. */
export function isStillChunk(path: string): boolean {
  return /(^|\/)assets\/landing-[A-Za-z0-9_-]+\.(js|css)$/.test(path) && !/\/landing-motion-/.test(path)
}

/** Problems with the opening page's loads (rows LX2, LX8a and LX8b). `firstLoad` is each file the document loads first, with its
 *  text; `sizes` is every built file with its gzipped size. */
export function landingProblems(
  firstLoad: { path: string; text: string }[],
  assets: string[],
  sizes: { path: string; bytes: number }[],
): string[] {
  const problems: string[] = []
  for (const { path, text } of firstLoad) {
    for (const word of ['gsap', 'ScrollTrigger']) {
      if (text.includes(word)) problems.push(`${path}: the first load holds the text ${word}`)
    }
  }
  for (const asset of assets) {
    if (/\/landing(-|\.)/.test(asset)) problems.push(`${asset}: the first load lists a landing chunk`)
  }
  const still = sizes.filter(({ path }) => isStillChunk(path))
  // A renamed chunk must not slip past the limit unmeasured.
  if (!still.some(({ path }) => path.endsWith('.js')))
    problems.push('no still chunk (assets/landing-<hash>.js) is in the export, so the limit measured nothing')
  const total = still.reduce((sum, { bytes }) => sum + bytes, 0)
  if (total > STILL_CHUNK_LIMIT_BYTES)
    problems.push(
      `the still chunk is ${total} bytes, over the ${STILL_CHUNK_LIMIT_BYTES} limit (${still.map(({ path }) => path).join(', ')})`,
    )
  const motion = sizes.filter(({ path }) => isMotionChunk(path))
  if (!motion.some(({ path }) => path.endsWith('.js')))
    problems.push('no motion chunk (assets/landing-motion-<hash>.js) is in the export, so the limit measured nothing')
  const motionTotal = motion.reduce((sum, { bytes }) => sum + bytes, 0)
  if (motionTotal > MOTION_CHUNK_LIMIT_BYTES)
    problems.push(
      `the motion chunk is ${motionTotal} bytes, over the ${MOTION_CHUNK_LIMIT_BYTES} limit (${motion.map(({ path }) => path).join(', ')})`,
    )
  // Every other script and stylesheet under assets/ must be one that the document loads first. A shared piece that the bundler
  // later splits out of the motion chunk (gsap or ScrollTrigger on its own) would otherwise escape both limits.
  for (const { path } of sizes) {
    if (!/(^|\/)assets\/[^/]+\.(js|css)$/.test(path) || isStillChunk(path) || isMotionChunk(path)) continue
    if (assets.some((asset) => path.endsWith(asset))) continue
    problems.push(`${path}: a lazy chunk that is neither the still chunk nor the motion chunk, so no limit measures it`)
  }
  return problems
}
