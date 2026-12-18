// scripts/header-file.ts
export type HeaderPair = { key: string; value: string }
export type HeaderRule = { source: string; headers: HeaderPair[] }

const ALLOWED_SOURCES = new Set(['/(.*)', '/', '/index.html', '/404.html', '/assets/(.*)', '/guide/(.*)'])

function hasKeys(value: object, expected: string[]): boolean {
  const keys = Object.keys(value)
  return keys.length === expected.length && expected.every((key) => keys.includes(key))
}

/** The header rules in out/vercel.json. Throws on any unsupported key, unknown source, duplicate source, or duplicate header key. */
export function readHeaderRules(text: string): HeaderRule[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('the header file is not valid JSON')
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('the header file must be a JSON object')
  }
  const keys = Object.keys(parsed)
  if (keys.length !== 1 || keys[0] !== 'headers')
    throw new Error('the header file must hold the key headers and no other')
  const list: unknown = Reflect.get(parsed, 'headers')
  if (!Array.isArray(list) || list.length === 0) throw new Error('the header file must hold at least one headers entry')
  const seenSources = new Set<string>()
  const rules: HeaderRule[] = []
  for (const entry of list) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry))
      throw new Error('a headers entry is not an object')
    if (!hasKeys(entry, ['headers', 'source'])) throw new Error('a headers entry must hold source and headers only')
    const source: unknown = Reflect.get(entry, 'source')
    if (typeof source !== 'string' || !ALLOWED_SOURCES.has(source))
      throw new Error(`unsupported headers entry source: ${String(source)}`)
    if (seenSources.has(source)) throw new Error(`duplicate headers entry source: ${source}`)
    seenSources.add(source)
    const pairs: unknown = Reflect.get(entry, 'headers')
    if (!Array.isArray(pairs)) throw new Error('a headers entry must hold a list of headers')
    const seenKeys = new Set<string>()
    const result: HeaderPair[] = []
    for (const pair of pairs) {
      if (typeof pair !== 'object' || pair === null || Array.isArray(pair)) throw new Error('a header is not an object')
      if (!hasKeys(pair, ['key', 'value'])) throw new Error('a header must hold key and value only')
      const key: unknown = Reflect.get(pair, 'key')
      const value: unknown = Reflect.get(pair, 'value')
      if (typeof key !== 'string' || typeof value !== 'string')
        throw new Error('a header key and value must be strings')
      const lower = key.toLowerCase()
      if (seenKeys.has(lower)) throw new Error(`duplicate header key ${key} in ${source}`)
      seenKeys.add(lower)
      result.push({ key, value })
    }
    rules.push({ source, headers: result })
  }
  if (rules[0]?.source !== '/(.*)') throw new Error('the first headers entry source must be /(.*)')
  return rules
}

/** The global headers in the first `/(.*)` entry of out/vercel.json. */
export function readHeaderFile(text: string): HeaderPair[] {
  return readHeaderRules(text)[0]?.headers ?? []
}

function ruleMatches(source: string, path: string): boolean {
  if (source === '/(.*)') return true
  if (source === '/assets/(.*)') return path.startsWith('/assets/')
  if (source === '/guide/(.*)') return path.startsWith('/guide/')
  return path === source
}

/** Merges every matching header rule for a request path in order, matching Vercel's rule evaluation. */
export function headersForPath(rules: readonly HeaderRule[], path: string): Record<string, string> {
  const merged: Record<string, string> = {}
  for (const rule of rules) {
    if (!ruleMatches(rule.source, path)) continue
    for (const pair of rule.headers) merged[pair.key] = pair.value
  }
  return merged
}
