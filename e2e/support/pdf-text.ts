// e2e/support/pdf-text.ts
// The text of each page of a PDF that Chromium wrote. It reads only the plain objects, the Flate streams and the
// ToUnicode maps of that writer, and it is not a general PDF reader.
import { inflateSync } from 'node:zlib'

type PdfObject = { dict: string; stream: Buffer | null }

function objectsOf(pdf: Buffer): Map<number, PdfObject> {
  const text = pdf.toString('latin1')
  const found = new Map<number, PdfObject>()
  for (const match of text.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) {
    const [, id = '', body = ''] = match
    const start = body.indexOf('stream\n')
    const dict = start === -1 ? body : body.slice(0, start)
    let stream: Buffer | null = null
    if (start !== -1) {
      const raw = Buffer.from(body.slice(start + 7, body.lastIndexOf('\nendstream')), 'latin1')
      stream = dict.includes('/FlateDecode') ? inflateSync(raw) : raw
    }
    found.set(Number(id), { dict, stream })
  }
  return found
}

const decode = (hex: string): string =>
  String.fromCodePoint(...(hex.match(/.{4}/g) ?? []).map((unit) => parseInt(unit, 16)))

type Cmap = { map: Map<number, string>; width: number }

function cmapOf(stream: Buffer): Cmap {
  const map = new Map<number, string>()
  const text = stream.toString('latin1')
  const width = (/begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(text)?.[1] ?? '00').length
  for (const block of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of (block[1] ?? '').matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      map.set(parseInt(pair[1] ?? '', 16), decode(pair[2] ?? ''))
    }
  }
  for (const block of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const range of (block[1] ?? '').matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      const low = parseInt(range[1] ?? '', 16)
      const high = parseInt(range[2] ?? '', 16)
      const first = (range[3] ?? '').match(/.{4}/g) ?? []
      const lead = first
        .slice(0, -1)
        .map((unit) => String.fromCodePoint(parseInt(unit, 16)))
        .join('')
      const last = parseInt(first.at(-1) ?? '0', 16)
      for (let code = low; code <= high; code += 1) map.set(code, lead + String.fromCodePoint(last + code - low))
    }
  }
  return { map, width }
}

/** One string for each page, in order. */
export function pdfPageTexts(pdf: Buffer): string[] {
  const objects = objectsOf(pdf)
  const maps = new Map<number, Cmap>()
  const fontMap = (id: number): Cmap => {
    const held = maps.get(id)
    if (held !== undefined) return held
    const ref = /\/ToUnicode (\d+) 0 R/.exec(objects.get(id)?.dict ?? '')
    const stream = ref === null ? undefined : objects.get(Number(ref[1]))?.stream
    const made = stream === undefined || stream === null ? { map: new Map<number, string>(), width: 4 } : cmapOf(stream)
    maps.set(id, made)
    return made
  }
  const pages: string[] = []
  for (const [, object] of [...objects].toSorted((a, b) => a[0] - b[0])) {
    if (!/\/Type\s*\/Page[^s]/.test(object.dict)) continue
    const fonts = new Map<string, number>()
    for (const font of object.dict.matchAll(/\/(F\d+) (\d+) 0 R/g)) fonts.set(font[1] ?? '', Number(font[2]))
    const contents = [...(/\/Contents\s*(\[[^\]]*\]|\d+ 0 R)/.exec(object.dict)?.[1] ?? '').matchAll(/(\d+) 0 R/g)]
    let page = ''
    for (const ref of contents) {
      const stream = objects.get(Number(ref[1]))?.stream
      if (stream === undefined || stream === null) continue
      let current: Cmap = { map: new Map<number, string>(), width: 4 }
      for (const op of stream
        .toString('latin1')
        .matchAll(/\/(F\d+) [\d.]+ Tf|\[((?:[^\]]*))\]\s*TJ|<([0-9a-fA-F]+)>\s*Tj/g)) {
        if (op[1] !== undefined) current = fontMap(fonts.get(op[1]) ?? -1)
        else {
          const hexes = [...(op[2] ?? op[3] ?? '').matchAll(/<([0-9a-fA-F]+)>/g)].map((hex) => hex[1] ?? '')
          const direct = op[3] === undefined ? hexes : [op[3]]
          for (const hex of direct) {
            for (const unit of hex.match(new RegExp(`.{${current.width}}`, 'g')) ?? []) {
              page += current.map.get(parseInt(unit, 16)) ?? ''
            }
          }
        }
      }
    }
    pages.push(page)
  }
  return pages
}

/** The text without any white space, so a phrase can be searched whatever the line breaks and gaps were. */
export const squash = (text: string): string => text.replace(/\s+/g, '')
