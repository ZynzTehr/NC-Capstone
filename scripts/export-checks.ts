// scripts/export-checks.ts
export const FIRST_LOAD_LIMIT_BYTES = 220_000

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
