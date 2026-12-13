// scripts/third-party-licences.ts
// Makes public/third-party-licences.txt, the plain-text file served with the site that names each package and file whose code or
// type is shipped in out/ (ticket 60, the licences stage; the owner's yes of 2026-12-08). Each entry carries the name, the exact
// installed version, the licence name, the copyright line and the full licence text, all read from node_modules, from the font
// file and from docs/licences/. Run `node scripts/write-third-party-licences.ts` to write the file; scripts/third-party-licences.test.ts
// fails when the committed file differs from what this makes, and when a shipped package or font has no entry here.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { brotliDecompressSync } from 'node:zlib'

export const FILE_PATH = 'public/third-party-licences.txt'

export type PackageEntry = {
  kind: 'package'
  name: string
  /** A package that is not in node_modules at the top (pnpm keeps it beside the package that needs it): the package it sits beside. */
  via?: string
  /** The package's own licence file, or none when it ships none. */
  licenceFile?: string
  /** Source files of the package, shipped in out/, whose header names another holder than the licence file does. Each Copyright line in
   *  them is copied word for word into the entry, after the licence file's own line, under the same label. */
  headerFiles?: readonly string[]
}
export type FontEntry = {
  kind: 'font'
  name: string
  /** The font file(s) under public/, from the repository root. */
  file: string
  /** Additional files of the same typeface sharing the same version and licence. */
  extraFiles?: readonly string[]
  /** The licence text kept in the repository for it. */
  licenceFile: string
}
/** A typeface whose letters are shipped as drawn outlines (SVG paths) and no font file: the wordmark. The font file is not in the
 *  repository, so the version is written here, read from the file's own name table when the outlines were made. */
export type OutlinesEntry = {
  kind: 'outlines'
  name: string
  version: string
  /** The licence text kept in the repository for it. */
  licenceFile: string
  /** What of the font is shipped, in a plain sentence for the entry. */
  shipped: string
}
export type Entry = PackageEntry | FontEntry | OutlinesEntry

/** Every package and font shipped in out/, in the order the file lists them. The test reads the bundler's module list and the
 *  fonts under public/ and fails when one is missing here. */
export const ENTRIES: readonly Entry[] = [
  { kind: 'package', name: 'react', licenceFile: 'LICENSE' },
  { kind: 'package', name: 'react-dom', licenceFile: 'LICENSE' },
  { kind: 'package', name: 'scheduler', via: 'react-dom', licenceFile: 'LICENSE' },
  { kind: 'package', name: 'qrcode', licenceFile: 'license', headerFiles: ['lib/core/qrcode.js'] },
  { kind: 'package', name: 'dijkstrajs', via: 'qrcode', licenceFile: 'LICENSE.md' },
  { kind: 'package', name: 'jsqr', licenceFile: 'LICENSE' },
  { kind: 'package', name: 'gsap' },
  {
    kind: 'font',
    name: 'Anton',
    file: 'public/landing/anton-latin.woff2',
    licenceFile: 'docs/licences/anton-OFL.txt',
  },
  {
    kind: 'font',
    name: 'DM Sans',
    file: 'public/guide/dm-sans.ttf',
    extraFiles: ['public/guide/dm-sans-semibold.ttf'],
    licenceFile: 'docs/licences/dm-sans-OFL.txt',
  },
  {
    kind: 'font',
    name: 'Newsreader',
    file: 'public/guide/newsreader.ttf',
    extraFiles: ['public/guide/newsreader-italic.ttf'],
    licenceFile: 'docs/licences/newsreader-OFL.txt',
  },
  {
    kind: 'font',
    name: 'Reenie Beanie',
    file: 'public/guide/hand.woff2',
    licenceFile: 'docs/licences/reenie-beanie-OFL.txt',
  },
  {
    kind: 'outlines',
    name: 'Atkinson Hyperlegible Bold',
    version: '1.006',
    licenceFile: 'docs/licences/atkinson-hyperlegible-OFL.txt',
    shipped:
      'No font file is shipped. The letters of the site name in the top bar and on the share card are outlines of this font, drawn as shapes.',
  },
]

const LICENCE_NAMES: Readonly<Record<string, string>> = {
  MIT: 'MIT',
  'Apache-2.0': 'Apache License, Version 2.0 (Apache-2.0)',
}
const OFL_NAME = 'SIL Open Font License, Version 1.1'

export type PackageJson = {
  name: string
  version: string
  license?: string
  contributors?: { name: string }[]
  dependencies: Record<string, string>
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A package.json, read from the folder `dir` (or the repository root, with `.`), with only the fields this file uses. */
export function readPackageJson(dir: string): PackageJson {
  const raw: unknown = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  if (!isRecord(raw) || typeof raw['name'] !== 'string' || typeof raw['version'] !== 'string') {
    throw new Error(`${dir}/package.json has no name and version`)
  }
  const contributors = Array.isArray(raw['contributors'])
    ? raw['contributors'].flatMap((person: unknown) =>
        isRecord(person) && typeof person['name'] === 'string' ? [{ name: person['name'] }] : [],
      )
    : undefined
  const dependencies: Record<string, string> = {}
  if (isRecord(raw['dependencies'])) {
    for (const [name, range] of Object.entries(raw['dependencies']))
      if (typeof range === 'string') dependencies[name] = range
  }
  return {
    name: raw['name'],
    version: raw['version'],
    ...(typeof raw['license'] === 'string' ? { license: raw['license'] } : {}),
    ...(contributors === undefined ? {} : { contributors }),
    dependencies,
  }
}

/** The folder of an installed package. A package kept beside another one (pnpm's layout) is found through that one's real path. */
export function packageDirOf(name: string, via?: string): string {
  const top = join('node_modules', name)
  if (via === undefined) {
    if (!existsSync(top))
      throw new Error(`${name} is not installed at the top of node_modules; name the package it sits beside`)
    return realpathSync(top)
  }
  return join(dirname(realpathSync(join('node_modules', via))), name)
}

/** The Copyright lines in the comments of a source file, as written there (the comment marks left off). */
export function headerCopyrightLines(code: string): string[] {
  const lines: string[] = []
  for (const match of code.matchAll(/^[\s/*#]*(Copyright\s*(?:\([cC]\)|©)\s*[^\n]*?)\s*\*?\/?\s*$/gm)) {
    const line = (match[1] ?? '').replace(/\s+/g, ' ').trim()
    if (!lines.includes(line)) lines.push(line)
  }
  return lines
}

const oneLineEndings = (text: string): string => text.replaceAll('\r\n', '\n').trimEnd()

/** The first line of a licence text that starts with Copyright. A line that holds the year and no holder takes the name on the
 *  line after it (the address in angle brackets is left off). */
export function copyrightLineOf(licence: string): string | null {
  const lines = licence.split('\n').map((line) => line.trim())
  const at = lines.findIndex((line) => /^Copyright\b/.test(line))
  if (at === -1) return null
  const line = lines[at] ?? ''
  if (!/^Copyright\s*(\([cC]\)|©)?\s*[\d,\s-]+$/.test(line)) return line
  const holder = (lines[at + 1] ?? '').replace(/\s*<[^>]*>/g, '').trim()
  return holder === '' ? line : `${line} ${holder}`
}

/** The strings of a WOFF2 font's name table, by name id, read from the file itself (WOFF2 stores the tables in one Brotli stream; the
 *  name table is stored as it is). Windows-platform records only. */
export function woff2Names(bytes: Buffer): Map<number, string> {
  if (bytes.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a WOFF2 file')
  const known = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep']
  const count = bytes.readUInt16BE(12)
  const compressed = bytes.readUInt32BE(20)
  let at = 48
  const varint = (): number => {
    let value = 0
    for (let i = 0; i < 5; i += 1) {
      const byte = bytes[at] ?? 0
      at += 1
      value = value * 128 + (byte & 127)
      if ((byte & 128) === 0) break
    }
    return value
  }
  const tables: { tag: string; length: number }[] = []
  for (let i = 0; i < count; i += 1) {
    const flags = bytes[at] ?? 0
    at += 1
    const index = flags & 63
    let tag = known[index] ?? ''
    if (index === 63) {
      tag = bytes.toString('latin1', at, at + 4)
      at += 4
    }
    const transform = (flags >> 6) & 3
    const original = varint()
    // glyf and loca are transformed unless the version bits say 3; any other table is transformed when they say anything but 0.
    const transformed = tag === 'glyf' || tag === 'loca' ? transform === 0 : transform !== 0
    tables.push({ tag, length: transformed ? varint() : original })
  }
  const data = brotliDecompressSync(bytes.subarray(at, at + compressed))
  let offset = 0
  const names = new Map<number, string>()
  for (const table of tables) {
    if (table.tag === 'name') {
      const name = data.subarray(offset, offset + table.length)
      const records = name.readUInt16BE(2)
      const strings = name.readUInt16BE(4)
      for (let i = 0; i < records; i += 1) {
        const record = 6 + i * 12
        if (name.readUInt16BE(record) !== 3) continue
        const length = name.readUInt16BE(record + 8)
        const start = strings + name.readUInt16BE(record + 10)
        const id = name.readUInt16BE(record + 6)
        if (!names.has(id))
          names.set(
            id,
            Buffer.from(name.subarray(start, start + length))
              .swap16()
              .toString('utf16le'),
          )
      }
    }
    offset += table.length
  }
  return names
}

/** The strings of a TrueType (.ttf) font's name table, by name id, read from the file itself. Windows-platform records only. */
export function ttfNames(bytes: Buffer): Map<number, string> {
  const sfnt = bytes.readUInt32BE(0)
  if (sfnt !== 0x00010000 && bytes.toString('latin1', 0, 4) !== 'OTTO') throw new Error('not a TTF/OTF file')
  const count = bytes.readUInt16BE(4)
  const names = new Map<number, string>()
  for (let i = 0; i < count; i += 1) {
    const entry = 12 + i * 16
    if (bytes.toString('latin1', entry, entry + 4) !== 'name') continue
    const tableOffset = bytes.readUInt32BE(entry + 8)
    const tableLength = bytes.readUInt32BE(entry + 12)
    const name = bytes.subarray(tableOffset, tableOffset + tableLength)
    const records = name.readUInt16BE(2)
    const strings = name.readUInt16BE(4)
    for (let j = 0; j < records; j += 1) {
      const record = 6 + j * 12
      if (name.readUInt16BE(record) !== 3) continue
      const length = name.readUInt16BE(record + 8)
      const start = strings + name.readUInt16BE(record + 10)
      const id = name.readUInt16BE(record + 6)
      if (!names.has(id)) {
        names.set(
          id,
          Buffer.from(name.subarray(start, start + length))
            .swap16()
            .toString('utf16le'),
        )
      }
    }
    break
  }
  return names
}

/** Reads the name table of a WOFF2 or TrueType font file. */
export function fontNames(file: string): Map<number, string> {
  const bytes = readFileSync(file)
  return file.endsWith('.woff2') ? woff2Names(bytes) : ttfNames(bytes)
}

export type EntryFacts = { name: string; version: string; licence: string; copyright: string; text: string }

function stripParenEmail(line: string): string {
  return line.replace(/\s*\([^)]*@[^)]*\)/g, '')
}

/** What one entry says, read from its own files. */
export function licenceTextOf(entry: Entry): EntryFacts {
  if (entry.kind === 'font') {
    const names = fontNames(entry.file)
    const version = /^Version\s+([\d.]+)/.exec(names.get(5) ?? '')?.[1]
    const copyright = names.get(0)
    if (version === undefined || copyright === undefined)
      throw new Error(`${entry.file}: the font file names no version or copyright`)
    const text = oneLineEndings(readFileSync(entry.licenceFile, 'utf8'))
    const firstLine = text.split('\n')[0] ?? ''
    if (!text.startsWith(copyright) && stripParenEmail(firstLine) !== stripParenEmail(copyright))
      throw new Error(`${entry.licenceFile} does not start with the font's own copyright line`)
    return { name: entry.name, version, licence: OFL_NAME, copyright, text }
  }
  if (entry.kind === 'outlines') {
    const text = oneLineEndings(readFileSync(entry.licenceFile, 'utf8'))
    const copyright = copyrightLineOf(text)
    if (copyright === null) throw new Error(`${entry.licenceFile} has no copyright line`)
    return {
      name: entry.name,
      version: entry.version,
      licence: OFL_NAME,
      copyright,
      text: `${entry.shipped}\n\n${text}`,
    }
  }
  const dir = packageDirOf(entry.name, entry.via)
  const json = readPackageJson(dir)
  if (json.name !== entry.name) throw new Error(`${dir} holds ${json.name}, not ${entry.name}`)
  const field = json.license ?? ''
  if (entry.licenceFile === undefined) {
    // A package that ships no licence file: its package.json licence field word for word, and the address it names, as plain text.
    const address = /https?:\/\/\S+?(?=[.,;]?(?:\s|$))/.exec(field)?.[0]
    const header = /@license\s+(Copyright[^\n]*)/.exec(readFileSync(join(dir, 'gsap-core.js'), 'utf8'))?.[1]
    if (address === undefined || header === undefined)
      throw new Error(`${entry.name}: no address in its licence field, or no copyright header in its code`)
    return {
      name: entry.name,
      version: json.version,
      licence: field,
      copyright: header,
      text: [
        'This package ships no licence file. The licence field of its package.json reads, word for word:',
        field,
        '',
        'The address it names, as plain text:',
        address,
      ].join('\n'),
    }
  }
  const licence = LICENCE_NAMES[field]
  if (licence === undefined)
    throw new Error(`${entry.name}: the licence "${field}" has no name in LICENCE_NAMES; add it after reading its text`)
  const own = oneLineEndings(readFileSync(join(dir, entry.licenceFile), 'utf8'))
  const parts = [own]
  if (field === 'Apache-2.0') {
    for (const file of readdirSync(dir)
      .filter((candidate) => /^NOTICE(\.|$)/i.test(candidate))
      .toSorted()) {
      parts.push(`NOTICE file (${file}):`, oneLineEndings(readFileSync(join(dir, file), 'utf8')))
    }
  }
  let copyright = copyrightLineOf(own)
  if (field === 'Apache-2.0' && (copyright === null || /\{[^}]*\}/.test(copyright))) {
    // The Apache text carries the template line and no holder. Say so, and name the contributors the package lists.
    const who = (json.contributors ?? []).map((person) => person.name).join(', ')
    copyright = `not stated in the package: its licence file leaves the notice line unfilled${who === '' ? '' : `; its package.json lists the contributors ${who}`}`
  }
  if (copyright === null) throw new Error(`${entry.name}: no copyright line in ${entry.licenceFile}`)
  for (const file of entry.headerFiles ?? []) {
    for (const line of headerCopyrightLines(readFileSync(join(dir, file), 'utf8'))) {
      if (!copyright.includes(line)) copyright = `${copyright}\nCopyright: ${line}`
    }
  }
  return { name: entry.name, version: json.version, licence, copyright, text: parts.join('\n\n') }
}

const RULE = '='.repeat(40)

/** The whole file. */
export function buildLicenceFile(): string {
  const blocks = ENTRIES.map((entry) => {
    const facts = licenceTextOf(entry)
    return [
      RULE,
      facts.name,
      `Version: ${facts.version}`,
      `Licence: ${facts.licence}`,
      `Copyright: ${facts.copyright}`,
      '',
      facts.text,
    ].join('\n')
  })
  return `Third-party licences\n\n${blocks.join('\n\n')}\n`
}
