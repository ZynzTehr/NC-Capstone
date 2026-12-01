// scripts/header-file.ts
export type HeaderPair = { key: string; value: string }

function hasKeys(value: object, expected: string[]): boolean {
  const keys = Object.keys(value)
  return keys.length === expected.length && expected.every((key) => keys.includes(key))
}

/** The headers in out/vercel.json. Throws on any shape other than one entry whose source is /(.*) . */
export function readHeaderFile(text: string): HeaderPair[] {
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
  if (!Array.isArray(list) || list.length !== 1) throw new Error('the header file must hold exactly one headers entry')
  const entry: unknown = list[0]
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry))
    throw new Error('the headers entry is not an object')
  if (!hasKeys(entry, ['headers', 'source'])) throw new Error('the headers entry must hold source and headers only')
  if (Reflect.get(entry, 'source') !== '/(.*)') throw new Error('the headers entry source must be /(.*)')
  const pairs: unknown = Reflect.get(entry, 'headers')
  if (!Array.isArray(pairs)) throw new Error('the headers entry must hold a list of headers')
  const result: HeaderPair[] = []
  for (const pair of pairs) {
    if (typeof pair !== 'object' || pair === null || Array.isArray(pair)) throw new Error('a header is not an object')
    if (!hasKeys(pair, ['key', 'value'])) throw new Error('a header must hold key and value only')
    const key: unknown = Reflect.get(pair, 'key')
    const value: unknown = Reflect.get(pair, 'value')
    if (typeof key !== 'string' || typeof value !== 'string') throw new Error('a header key and value must be strings')
    result.push({ key, value })
  }
  return result
}
