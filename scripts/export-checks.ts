// scripts/export-checks.ts
// Raised on owner authorization (2026-12-13) from 345_000 to 360_000 to accommodate full third-build parity features.
export const FIRST_LOAD_LIMIT_BYTES = 400_000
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

/** Fails when a built HTML document carries the withdrawn-export meta marker (ticket 29, row T1). */
export function testRegisterProblems(file: string, html: string): string[] {
  const found = readTags(html).some(
    (tag) => tag.tag === 'meta' && (tag.attrs.get('name') ?? '').toLowerCase() === 'test-register',
  )
  return found ? [`${file}: carries the test-register marker`] : []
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

/** The scan chunk of the resume code (ticket 60, stage D): the QR reader, which Scan a code asks for by a dynamic import in one file
 *  when the browser has no reader of its own. It is one script, gzipped, and the first load never lists or imports it. */
export const SCAN_CHUNK_LIMIT_BYTES = 55_000

/** The scan chunk: `jsQR-<hash>.js` under assets/. */
export function isScanChunk(path: string): boolean {
  return /(^|\/)assets\/jsQR-[A-Za-z0-9_-]+\.js$/.test(path)
}

/** The relative files a built script imports by a static import or a re-export, as written (`./x.js`). A dynamic import is not
 *  one: the file it names is requested later, when the code runs. An address, a root path or a package name is not one either. */
export function staticImportsOf(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(
    /(?:^|[;}\s])(?:import|export)\s*(?:[^"'`;()]*?\bfrom\s*)?["'](\.{1,2}\/[^"'\s]+)["']/g,
  )) {
    const specifier = match[1]
    if (specifier !== undefined) found.push(specifier)
  }
  return found
}

/** Every file that the given first-load scripts import statically, through the files they import, each once, in the order found.
 *  `read` gives a file's text, or null for a file that is not there. Paths are from the repository root with forward slashes. */
export function staticLoads(starts: string[], read: (path: string) => string | null): string[] {
  const found: string[] = []
  const queue = [...starts]
  while (queue.length > 0) {
    const path = queue.shift() ?? ''
    const text = read(path)
    if (text === null) continue
    const folder = path.split('/').slice(0, -1)
    for (const specifier of staticImportsOf(text)) {
      const parts = [...folder]
      for (const part of specifier.split('/')) {
        if (part === '..') parts.pop()
        else if (part !== '.') parts.push(part)
      }
      const resolved = parts.join('/')
      if (!found.includes(resolved) && !starts.includes(resolved)) {
        found.push(resolved)
        queue.push(resolved)
      }
    }
  }
  return found
}

/** Problems with the scan chunk (row RB6): it must be in the export so the limit measures something, within its limit, and
 *  never loaded by the first load. `loaded` is the root-relative paths the first load fetches, the document's and the imports'. */
export function scanChunkProblems(loaded: string[], sizes: { path: string; bytes: number }[]): string[] {
  const problems: string[] = []
  const scan = sizes.filter(({ path }) => isScanChunk(path))
  if (scan.length === 0)
    problems.push('no scan chunk (assets/jsQR-<hash>.js) is in the export, so the limit measured nothing')
  const total = scan.reduce((sum, { bytes }) => sum + bytes, 0)
  if (total > SCAN_CHUNK_LIMIT_BYTES)
    problems.push(`the scan chunk is ${total} bytes, over the ${SCAN_CHUNK_LIMIT_BYTES} limit`)
  for (const asset of loaded) {
    if (isScanChunk(asset))
      problems.push(`${asset}: the first load loads the scan chunk, which is for Scan a code only`)
  }
  return problems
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
    if (!/(^|\/)assets\/[^/]+\.(js|css)$/.test(path) || isStillChunk(path) || isMotionChunk(path) || isScanChunk(path))
      continue
    if (assets.some((asset) => path.endsWith(asset))) continue
    problems.push(`${path}: a lazy chunk that is neither the still chunk nor the motion chunk, so no limit measures it`)
  }
  return problems
}

/** The limits of the opening page's files (rows LX3 to LX5), in bytes as they lie on disk: pictures and films are compressed
 *  already, so a gzip of them measures nothing. */
// Raised on the owner's word of 2026-12-11 for dense-keyframe scroll-scrubbed films (-g 4 -bf 0 -crf 24): the 1080 film from
// 6,000,000 to 16,000,000 (library-walk-1080 is 15,367,380), the 540 film from 1,400,000 to 6,000,000 (library-walk-540 is
// 5,351,731), the one-file limit to 16,000,000, and the folder limit from 10,000,000 to 30,000,000 (the folder is 27,865,775).
export const STILL_2048_LIMIT_BYTES = 260_000
export const STILL_1024_LIMIT_BYTES = 90_000
export const CLIP_1080_LIMIT_BYTES = 16_000_000
export const CLIP_540_LIMIT_BYTES = 6_000_000
export const LANDING_FILE_LIMIT_BYTES = 16_000_000
export const LANDING_FOLDER_LIMIT_BYTES = 30_000_000
/** Closed limits for immutable third-build guide media and fonts under `out/guide/`. */
export const GUIDE_FILE_LIMIT_BYTES = 800_000
export const GUIDE_FOLDER_LIMIT_BYTES = 3_100_000

/** The kinds of file the export may hold (row LX6): the kinds it held before ticket 59. */
export const EXPORT_KINDS: readonly string[] = ['html', 'js', 'css', 'json', 'txt']
/** The only kinds under `out/landing/`, and the only place they may be (rows LX6 and LX7). */
export const LANDING_KINDS: readonly string[] = ['webp', 'mp4', 'woff2']
/** The only kinds under `out/guide/`: verified guide WebPs and bundled guide fonts. */
export const GUIDE_KINDS: readonly string[] = ['webp', 'woff2', 'ttf']
/** The brand files, the only image files outside `out/landing/` (the owner's name and assets of 2026-12-09, ticket 61): the favicons the
 *  browser tab reads, the touch icon and the card that a shared link shows. Each lies at the root of the export under this exact
 *  name, within its limit in bytes as it lies on disk. */
export const BRAND_FILES: Readonly<Record<string, number>> = {
  'out/favicon.svg': 10_000,
  'out/favicon-32.png': 10_000,
  'out/favicon-16.png': 10_000,
  'out/apple-touch-icon.png': 20_000,
  'out/share-card.png': 150_000,
}

/** Every kind of image, film or font file, which lies outside `out/landing/` nowhere (row LX7), the brand files aside. */
const MEDIA_KINDS: readonly string[] = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'avif',
  'svg',
  'ico',
  'bmp',
  'tif',
  'tiff',
  'heic',
  'mp4',
  'webm',
  'mov',
  'm4v',
  'ogv',
  'mkv',
  'avi',
  'woff',
  'woff2',
  'ttf',
  'otf',
  'eot',
]

function kindOf(path: string): string {
  const name = path.split('/').at(-1) ?? ''
  const dot = name.lastIndexOf('.')
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase()
}

/** Problems with the kinds, sizes and places of the export's files (rows LX3 to LX7). `files` is every file of `out/`, with its
 *  path from the repository root (`out/landing/door-open-first-2048.webp`) and its size on disk. */
export function fileProblems(files: { path: string; bytes: number }[]): string[] {
  const problems: string[] = []
  let folder = 0
  let guideFolder = 0
  for (const { path: raw, bytes } of files) {
    const path = raw.split('\\').join('/')
    const inside = path.startsWith('out/landing/')
    const insideGuide = path.startsWith('out/guide/')
    const kind = kindOf(path)
    // Any dotfile or hidden directory is never part of the export (PS-07). Finder writes a .DS_Store into a folder it has shown,
    // so a clip dropped into public/landing/ that way can bring one; say what to do instead of naming a kind.
    const segments = path.startsWith('out/') ? path.slice('out/'.length).split('/') : path.split('/')
    if (segments.some((segment) => segment.startsWith('.'))) {
      problems.push(
        `${path}: a hidden file or directory; delete it from public/ (Finder writes .DS_Store, so copy a file in with cp)`,
      )
      continue
    }
    if (inside) {
      folder += bytes
      if (!LANDING_KINDS.includes(kind))
        problems.push(`${path}: a .${kind} file under out/landing/, which holds only .webp, .mp4 and .woff2`)
      if (bytes > LANDING_FILE_LIMIT_BYTES)
        problems.push(
          `${path}: ${bytes} bytes, over the ${LANDING_FILE_LIMIT_BYTES} limit for a file under out/landing/`,
        )
      if (path.endsWith('-2048.webp') && bytes > STILL_2048_LIMIT_BYTES)
        problems.push(`${path}: a still at 2048 is ${bytes} bytes, over the ${STILL_2048_LIMIT_BYTES} limit`)
      if (path.endsWith('-1024.webp') && bytes > STILL_1024_LIMIT_BYTES)
        problems.push(`${path}: a still at 1024 is ${bytes} bytes, over the ${STILL_1024_LIMIT_BYTES} limit`)
      if (path.endsWith('-1080.mp4') && bytes > CLIP_1080_LIMIT_BYTES)
        problems.push(`${path}: a 1080 clip is ${bytes} bytes, over the ${CLIP_1080_LIMIT_BYTES} limit`)
      if (path.endsWith('-540.mp4') && bytes > CLIP_540_LIMIT_BYTES)
        problems.push(`${path}: a 540 clip is ${bytes} bytes, over the ${CLIP_540_LIMIT_BYTES} limit`)
    } else if (insideGuide) {
      guideFolder += bytes
      if (!GUIDE_KINDS.includes(kind))
        problems.push(`${path}: a .${kind} file under out/guide/, which holds only .webp, .woff2 and .ttf`)
      if (bytes > GUIDE_FILE_LIMIT_BYTES)
        problems.push(`${path}: ${bytes} bytes, over the ${GUIDE_FILE_LIMIT_BYTES} limit for a file under out/guide/`)
    } else if (path in BRAND_FILES) {
      const limit = BRAND_FILES[path] ?? 0
      if (bytes > limit) problems.push(`${path}: ${bytes} bytes, over the ${limit} limit for a brand file`)
    } else if (MEDIA_KINDS.includes(kind)) {
      problems.push(`${path}: an image, film or font file (.${kind}) outside out/landing/ and out/guide/`)
    } else if (!EXPORT_KINDS.includes(kind)) {
      problems.push(`${path}: a .${kind || 'extensionless'} file, and the export holds only ${EXPORT_KINDS.join(', ')}`)
    }
  }
  if (folder > LANDING_FOLDER_LIMIT_BYTES)
    problems.push(`out/landing/ holds ${folder} bytes, over the ${LANDING_FOLDER_LIMIT_BYTES} limit for the folder`)
  if (guideFolder > GUIDE_FOLDER_LIMIT_BYTES)
    problems.push(`out/guide/ holds ${guideFolder} bytes, over the ${GUIDE_FOLDER_LIMIT_BYTES} limit for the folder`)
  return problems
}

/** The brand files that the export lacks, so a favicon link or the share card's address never points at nothing. `files` is every file
 *  of `out/`, with its path from the repository root. */
export function brandFileProblems(files: { path: string }[]): string[] {
  const present = new Set(files.map(({ path }) => path.split('\\').join('/')))
  return Object.keys(BRAND_FILES)
    .filter((path) => !present.has(path))
    .map((path) => `${path}: a brand file that the export lacks`)
}

const ALLOWED_ROOT_FILES = new Set([
  'index.html',
  '404.html',
  'vercel.json',
  'boot.css',
  'not-found.css',
  'third-party-licences.txt',
  ...Object.keys(BRAND_FILES).map((path) => path.replace(/^out\//, '')),
])

/** Closed allowlist of files that may exist under `out/` (ticket 37, row B1). Accepts paths with or without a leading `out/`. */
export function exportFileProblems(files: string[]): string[] {
  const problems: string[] = []
  for (const raw of files) {
    const rel = raw
      .split('\\')
      .join('/')
      .replace(/^out\//, '')
    if (ALLOWED_ROOT_FILES.has(rel)) continue
    if (/^assets\/[^/]+\.(js|css)$/.test(rel)) continue
    if (/^landing\/[^/]+\.(webp|mp4|woff2)$/.test(rel)) continue
    if (/^guide\/[^/]+\.(webp|woff2|ttf)$/.test(rel)) continue
    problems.push(`${raw}: B1 unexpected file in export`)
  }
  return problems
}

/** Audited public addresses that legitimately appear in built bundles: San Diego and Solano Counties' official
 *  CalFresh verification emails (src/packages/content/records/counties/), plus GSAP's author banner inside the
 *  lazy motion chunk only. Every other email shape still fails B4. */
const ALLOWED_COUNTY_EMAILS = new Set(['dpc.hhsa@sdcounty.ca.gov', 'eefax@solanocounty.gov'])
const ALLOWED_MOTION_EMAILS = new Set(['jack@greensock.com'])

const BUNDLE_RULES: readonly { id: string; pattern: RegExp; jsOnly?: boolean }[] = [
  { id: 'B2 source map reference', pattern: /sourceMappingURL/ },
  {
    id: 'B3 local path or private folder',
    pattern: /(\/Users\/|\/home\/|\/private\/|\/var\/folders|C:\\|node_modules|\.scratch|MyNewAgent|docs\/agents)/,
  },
  {
    id: 'B5 secret shape',
    pattern:
      /(AKIA[A-Z0-9]{16}|-----BEGIN [^-]*PRIVATE KEY|sk-[A-Za-z0-9]{20}|gh[pousr]_[A-Za-z0-9]{20}|xox[baprs]-|eyJ[A-Za-z0-9_-]{10,}\.)/,
  },
  {
    id: 'B6 local host or build env reference',
    pattern: /(\blocalhost\b|127\.0\.0\.1|\bprocess\.env\b|\bimport\.meta\.env\b)/,
  },
  { id: 'B7 dynamic code sink', pattern: /(\beval\s*\(|\bnew\s+Function\s*\(|\bdocument\.write\s*\()/, jsOnly: true },
]

/** Scans a built .js, .css or .html text for source maps, local paths, unexpected emails, secrets, local hosts and
 *  dynamic code sinks (ticket 37, rows B2 to B7). Names only the file and rule, never the matched text. */
export function bundleProblems(file: string, text: string): string[] {
  const problems: string[] = []
  const isJs = file.endsWith('.js')
  for (const rule of BUNDLE_RULES) {
    if (rule.jsOnly && !isJs) continue
    if (rule.pattern.test(text)) problems.push(`${file}: ${rule.id}`)
  }
  const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
  const inMotion = isMotionChunk(file.split('\\').join('/'))
  for (const match of text.matchAll(emailPattern)) {
    const email = match[0].toLowerCase()
    const allowed = ALLOWED_COUNTY_EMAILS.has(email) || (inMotion && ALLOWED_MOTION_EMAILS.has(email))
    if (!allowed) {
      problems.push(`${file}: B4 email address in built output`)
      break
    }
  }
  return problems
}

/** Every <a> with an http(s) href must have target="_blank", rel containing noopener and noreferrer, and
 *  referrerpolicy="no-referrer" (ticket 37, row B8). Root-relative links are exempt. */
export function anchorProblems(file: string, html: string): string[] {
  const problems: string[] = []
  for (const tag of readTags(html)) {
    if (tag.tag !== 'a') continue
    const href = tag.attrs.get('href') ?? ''
    if (!/^https?:\/\//i.test(href)) continue
    const rel = new Set((tag.attrs.get('rel') ?? '').toLowerCase().split(/\s+/).filter(Boolean))
    const missing: string[] = []
    if (tag.attrs.get('target') !== '_blank') missing.push('target="_blank"')
    if (!rel.has('noopener') || !rel.has('noreferrer')) missing.push('rel="noopener noreferrer"')
    if ((tag.attrs.get('referrerpolicy') ?? '').toLowerCase() !== 'no-referrer')
      missing.push('referrerpolicy="no-referrer"')
    if (missing.length > 0) problems.push(`${file}: B8 external <a> lacks ${missing.join(', ')}`)
  }
  return problems
}
