// scripts/source-bans.ts
// The bans that Oxlint cannot hold, read from raw text. A banned form inside a comment or a string also fails.
import { posix } from 'node:path'

export type BanHit = { id: string; path: string; line: number; text: string }

type Rule = {
  id: string
  patterns: RegExp[]
  kinds: ('code' | 'css')[]
  skip?: (path: string) => boolean
  only?: (path: string) => boolean
}

const CODE: ('code' | 'css')[] = ['code']
const BOTH: ('code' | 'css')[] = ['code', 'css']

/** The two files that may call import(): the gate, which loads the opening page, and the page, which loads its motion chunk. */
const LANDING_FOLDER = 'src/ui/landing/'

const LAZY_LOADERS = ['src/ui/shell/landing-gate.tsx', 'src/ui/landing/landing.tsx']

/** Ticket 60, stage D (the owner's word of 2026-12-08): the five narrow lifts of the resume code's square and camera. Each is
 *  one named file and one named use, and planted violations in every other file prove the ban holds there (rows RM10). */
/** The one file that may use navigator, and only as navigator.mediaDevices.getUserMedia or a test of navigator.mediaDevices
 *  against undefined, and the one file that may call import(), and only import('jsqr'). */
const CAMERA_FILE = 'src/ui/screens/continue/camera.ts'
/** The one file that may hold a video element (it plays the camera's stream and nothing fetched). */
const SCAN_PANEL = 'src/ui/screens/continue/scan-panel.tsx'

const RULES: Rule[] = [
  { id: 'B1', patterns: [/\blocalStorage\b/], kinds: CODE },
  { id: 'B2', patterns: [/\bsessionStorage\b/], kinds: CODE },
  { id: 'B3', patterns: [/\bindexedDB\b/], kinds: CODE },
  { id: 'B5', patterns: [/\bcaches\b/], kinds: CODE },
  { id: 'B6', patterns: [/\bcookieStore\b/], kinds: CODE },
  // Code forms only: a word in authored text ("a benefits navigator", "no cookie") is not a use.
  {
    id: 'B17',
    patterns: [/\b(navigator|sendBeacon)(\.(?=[A-Za-z_$])|\?\.|\[)/, /=\s*(navigator|sendBeacon)\b/, /\bsendBeacon\(/],
    kinds: CODE,
    skip: (path) => path === CAMERA_FILE,
  },
  // In camera.ts the lift is exactly two forms, navigator.mediaDevices.getUserMedia( and navigator.mediaDevices compared with
  // undefined. Every other mention of the word, on any line, is a hit, so a line that breaks before the property fails closed,
  // and sendBeacon, the clipboard and the service worker stay banned there as everywhere.
  {
    id: 'B17',
    patterns: [
      /\bsendBeacon\b/,
      /\bnavigator\b(?!\s*\.\s*mediaDevices\s*(?:\?\.|\.)\s*getUserMedia\s*\()(?!\s*\.\s*mediaDevices\s*[!=]==\s*undefined\b)/,
    ],
    kinds: CODE,
    only: (path) => path === CAMERA_FILE,
  },
  { id: 'B22', patterns: [/\.cookie\b/, /\[\s*["']cookie["']\s*\]/], kinds: CODE },
  {
    id: 'B23',
    patterns: [/\b(window|self|globalThis|top|parent|frames)\s*\.\s*name\s*=(?!=)/, /\bdefaultView\b/],
    kinds: CODE,
  },
  {
    id: 'B42',
    patterns: [
      /\bReflect\s*\.\s*(get|apply|set|defineProperty)\b/,
      /\bObject\s*\.\s*(getOwnPropertyDescriptors?|defineProperty|defineProperties)\b/,
    ],
    kinds: CODE,
  },
  {
    id: 'B44',
    patterns: [
      /\b(window|self|globalThis|frames|document)\s*\[/,
      /\b(top|parent)\s*\.\s*(localStorage|sessionStorage|indexedDB|caches|cookieStore|navigator|history|location|document|name|open|fetch)\b/,
      /\b(top|parent)\s*\[\s*["'\x60]/,
    ],
    kinds: CODE,
  },
  {
    // window is allowed only for print() under src/ui/, so any other code form of it is a hit. The shell has its own rule.
    id: 'B44',
    patterns: [
      /(?<![\w$.-])window(\?\.|\.(?!print\s*\()[A-Za-z_$]|\[)/,
      /=\s*window\b(?!\s*\.\s*print\s*\()/,
      /[(,]\s*window\s*[,)]/,
    ],
    kinds: CODE,
    skip: (path) => path.startsWith('src/ui/shell/'),
  },
  {
    id: 'B45',
    patterns: [
      /\bownerDocument\b/,
      /\bnativeEvent\b/,
      /\.view\b(?!\.(?:test\.)?tsx?\b)/,
      /\.constructor\s*\.\s*constructor\b/,
    ],
    kinds: CODE,
  },
  {
    id: 'B46',
    patterns: [
      /[:<|&(,]\s*(Document|Window|HTMLElement|Element)\s*[>|&;,)=[\]]/,
      /\b(as|extends|instanceof)\s+(Document|Window|HTMLElement|Element)\b/,
    ],
    kinds: CODE,
    only: (path) => path.startsWith('src/packages/'),
  },
  { id: 'B24', patterns: [/\.clipboard\b/, /\bexecCommand\b/], kinds: CODE },
  { id: 'B25', patterns: [/\bdownload=["'{]/, /\.download\b/, /\bcreateObjectURL\b/], kinds: CODE },
  { id: 'B26', patterns: [/type\s*=\s*["'{]+\s*["']?file\b/], kinds: CODE },
  // Ticket 59: the opening page is a lazy chunk. Exactly two files may load a chunk, and every specifier is a literal path.
  {
    id: 'B27',
    patterns: [/\bimport\s*\(/],
    kinds: CODE,
    skip: (path) => LAZY_LOADERS.includes(path) || path === CAMERA_FILE,
  },
  // In those two files the lift is narrow: the only import() is one with a quoted relative path and nothing else inside.
  {
    id: 'B27',
    patterns: [/\bimport\s*\((?!\s*(["'])\.{1,2}\/[^"'\x60$\\\n]+\1\s*\))/],
    kinds: CODE,
    only: (path) => LAZY_LOADERS.includes(path),
  },
  // In camera.ts the only import() is import('jsqr') with nothing else inside, and no static import of the package, so the reader
  // is a lazy chunk and never in the first load.
  {
    id: 'B27',
    patterns: [/\bimport\s*\((?!\s*(["'])jsqr\1\s*\))/, /\bfrom\s*["']jsqr["']/, /\bimport\s+["']jsqr["']/],
    kinds: CODE,
    only: (path) => path === CAMERA_FILE,
  },
  { id: 'B28', patterns: [/["']use server["']/, /\b(action|formAction|method)=["'{]/, /\.submit\s*\(/], kinds: CODE },
  {
    id: 'B29',
    patterns: [
      /\b(innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|srcdoc|srcDoc)\b/,
      /\bdocument\s*\.\s*write(ln)?\b/,
    ],
    kinds: CODE,
  },
  { id: 'B30', patterns: [/\bstyle=["'{]/], kinds: CODE },
  {
    id: 'B31',
    patterns: [
      // A tag name ends at anything but a name character, the end of the line included: the scan reads one line at a time, and
      // the formatter puts a tag with several props on lines of its own, with the name alone on the first.
      /<(picture|source|audio|iframe|embed|object|script|link|style|base|meta)(?![\w-])/,
      /\b(srcSet|ping)\s*=/,
      /createElement\(\s*["'\x60](img|form|link|script|iframe|a|video|audio)["'\x60]/,
    ],
    kinds: CODE,
  },
  // Ticket 59, stage C (the owner's word of 2026-12-07): <img> and <video> are allowed under src/ui/landing/ and nowhere else. Not
  // <source>, <picture>, srcSet or createElement, which stay banned there too.
  {
    id: 'B31',
    patterns: [/<img(?![\w-])/],
    kinds: CODE,
    skip: (path) => path.startsWith(LANDING_FOLDER),
  },
  // Ticket 60, stage D: the camera's view is a <video> in the scan panel, which plays a stream the page was handed. It has no
  // address of its own: a src or a poster there is a hit, and jsx-a11y/media-has-caption holds that the element is muted.
  {
    id: 'B31',
    patterns: [/<video(?![\w-])/],
    kinds: CODE,
    skip: (path) => path.startsWith(LANDING_FOLDER) || path === SCAN_PANEL,
  },
  {
    id: 'B31',
    patterns: [/\b(src|poster)\s*=/],
    kinds: CODE,
    only: (path) => path === SCAN_PANEL,
  },
  // In that folder every src and poster is read from the one manifest, so no address a person typed can reach a picture or a film.
  // The manifest holds only same-origin paths under /landing/ (src/ui/landing/landing-assets.ts, rows LM5 and LR2).
  {
    id: 'B31',
    patterns: [/\b(src|poster)\s*=(?!\s*\{\s*LANDING_FILES(?:\.[A-Za-z0-9]+|\[[^\]\n]+\])\s*\})/],
    kinds: CODE,
    only: (path) => path.startsWith(LANDING_FOLDER),
  },
  // Record 0003: the only stylesheet import is Tailwind's theme or utilities, which the build compiles in place.
  {
    id: 'B32',
    patterns: [/url\(/, /@import(?!\s+'tailwindcss\/(?:theme|utilities)\.css'\s+layer\()/, /@font-face/, /image-set\(/],
    kinds: ['css'],
  },
  { id: 'B33', patterns: [/\b(mailto|tel|sms):/], kinds: BOTH },
  {
    id: 'B38',
    patterns: [/https?:/i, /["'\x60]\/\/[A-Za-z0-9]/],
    kinds: BOTH,
    skip: (path) => path.startsWith('src/packages/content/'),
  },
  {
    id: 'B39',
    patterns: [/<a[\s>]/, /\b(target|rel)=["'{]/],
    kinds: CODE,
    skip: (path) => path === 'src/ui/parts/external-link.tsx',
  },
  { id: 'B40', patterns: [/\b(oxlint|eslint)-disable/], kinds: BOTH },
]

function kindOf(path: string): 'code' | 'css' | 'other' | null {
  if (!path.startsWith('src/')) return null
  if (path.endsWith('.css')) return 'css'
  if (path.endsWith('.ts') || path.endsWith('.tsx')) return 'code'
  return 'other'
}

type Import = { specifier: string; typeOnly: boolean; names: string[] }

const IMPORT_FROM = /\bimport\s+(type\s+)?([^'";]*?)\s*from\s*["']([^"']+)["']/g
const IMPORT_BARE = /\bimport\s*["']([^"']+)["']/g
const EXPORT_FROM = /\bexport\s+(type\s+)?(\*|\{[^}]*\})(?:\s+as\s+[\w$]+)?\s*from\s*["']([^"']+)["']/g
const IMPORT_CALL = /\b(?:import|require)\s*\(\s*["']([^"']+)["']/g

function namesOf(clause: string): string[] {
  const names: string[] = []
  const braces = /\{([^}]*)\}/.exec(clause)
  const head = clause
    .replace(/\{[^}]*\}/, '')
    .replaceAll(',', ' ')
    .trim()
  if (head !== '') names.push('default')
  for (const part of (braces?.[1] ?? '').split(',')) {
    const name = part
      .trim()
      .replace(/^type\s+/, '')
      .split(/\s+as\s+/)[0]
      ?.trim()
    if (name !== undefined && name !== '') names.push(name)
  }
  return names
}

function readImports(text: string): Import[] {
  const found: Import[] = []
  for (const m of text.matchAll(IMPORT_FROM)) {
    found.push({ specifier: m[3] ?? '', typeOnly: m[1] !== undefined, names: namesOf(m[2] ?? '') })
  }
  for (const m of text.matchAll(IMPORT_BARE)) found.push({ specifier: m[1] ?? '', typeOnly: false, names: [] })
  for (const m of text.matchAll(EXPORT_FROM)) {
    found.push({ specifier: m[3] ?? '', typeOnly: m[1] !== undefined, names: namesOf(m[2] ?? '') })
  }
  for (const m of text.matchAll(IMPORT_CALL)) found.push({ specifier: m[1] ?? '', typeOnly: false, names: [] })
  return found
}

/** The import specifiers in a file: static imports, re-exports, import() and require(). */
export function importSpecifiers(text: string): string[] {
  return readImports(text).map((item) => item.specifier)
}

const UI_PACKAGES = ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client']

/** The allowed-packages table (ticket 59, decision 22; rows LR3): the one file that may import a package other than React, and
 *  the exact specifiers it may import. Both I4 and I5 are lifted for these and for nothing else, so a sibling file, another
 *  file of the gsap package or any other package still fails. The motion chunk is the only place the library is loaded. */
const ALLOWED_PACKAGES: Readonly<Record<string, readonly string[]>> = {
  'src/ui/landing/landing-motion.tsx': ['gsap', 'gsap/ScrollTrigger'],
  // Ticket 60, stage D: the square is drawn by qrcode in one component and its test, and read back by jsqr in the same test. The
  // camera names jsqr in an import() only (row B27 holds the form), so the reader is a lazy chunk.
  'src/ui/parts/qr-square.tsx': ['qrcode'],
  'src/ui/parts/qr-square.test.ts': ['qrcode', 'jsqr'],
  'src/ui/screens/continue/camera.ts': ['jsqr'],
}

function isAllowedPackage(path: string, specifier: string): boolean {
  return ALLOWED_PACKAGES[path]?.includes(specifier) === true
}

function resolveFrom(path: string, specifier: string): string {
  return posix.normalize(posix.join(posix.dirname(path), specifier))
}

function isInside(resolved: string, folder: string): boolean {
  return resolved === folder || resolved.startsWith(`${folder}/`)
}

function isConfig(resolved: string): boolean {
  return resolved === 'app.config' || resolved === 'app.config.ts'
}

function importProblems(path: string, text: string): { id: string; specifier: string }[] {
  const problems: { id: string; specifier: string }[] = []
  const isTest = /\.test\.tsx?$/.test(path)
  for (const item of readImports(text)) {
    const { specifier } = item
    if (isTest && specifier === 'vite-plus/test') continue
    const relative = specifier.startsWith('.')
    const resolved = relative ? resolveFrom(path, specifier) : specifier
    const add = (id: string) => problems.push({ id, specifier })
    if (path.startsWith('src/packages/domain/')) {
      if (!relative || !isInside(resolved, 'src/packages/domain') || specifier.endsWith('.css')) add('I1')
    } else if (path.startsWith('src/packages/content/')) {
      const typeFromDomain =
        relative &&
        isInside(resolved, 'src/packages/domain') &&
        item.typeOnly &&
        item.names.length > 0 &&
        item.names.every((name) => name === 'LocalDate' || name === 'DateValue')
      if (!(relative && (isInside(resolved, 'src/packages/content') || isConfig(resolved))) && !typeFromDomain)
        add('I2')
    } else if (path.startsWith('src/packages/sheets/')) {
      const insidePackages = relative && (isInside(resolved, 'src/packages') || isConfig(resolved))
      if (!insidePackages || specifier.endsWith('.css')) add('I3')
    } else if (path.startsWith('src/ui/') || path === 'src/main.tsx') {
      const allowed = relative
        ? isInside(resolved, 'src') || isConfig(resolved)
        : UI_PACKAGES.includes(specifier) || isAllowedPackage(path, specifier)
      if (!allowed) add('I4')
    }
    const outside = relative && ['e2e', 'scripts', 'docs'].some((folder) => isInside(resolved, folder))
    const strangePackage = !relative && !UI_PACKAGES.includes(specifier) && !isAllowedPackage(path, specifier)
    if (outside || specifier.endsWith('.json') || strangePackage) add('I5')
  }
  return problems
}

const ADDRESS_FORMS = [
  /\b(history|location|navigation)(\.(?!(?:test\.)?tsx?\b)(?=[A-Za-z_$])|\?\.|\[)/,
  /=\s*(history|location|navigation)\b/,
  /\{[^}]*\}\s*=\s*(history|location|navigation)\b/,
  /\.\s*(history|location|navigation)\s*(\.(?=[A-Za-z_$])|\?\.|\[|=(?!=))/,
]
const tokens = (names: string): RegExp => new RegExp(`(?<![\\w$/.-])(${names})\\b(?!\\.(?:test\\.)?tsx?\\b)`, 'g')

/** Every ban the scan holds that this file breaks. path is relative to the repository root, with forward slashes. */
export function findBans(path: string, text: string): BanHit[] {
  const kindOrOther = kindOf(path)
  if (kindOrOther === null) return []
  // A file type the scan does not know fails closed, and is read as code as well.
  const kind = kindOrOther === 'other' ? 'code' : kindOrOther
  const hits: BanHit[] = []
  const lines = text.split('\n')
  const hit = (id: string, index: number) => {
    if (!hits.some((existing) => existing.id === id && existing.line === index + 1)) {
      hits.push({ id, path, line: index + 1, text: (lines[index] ?? '').trim() })
    }
  }
  if (kindOrOther === 'other') hit('B41', 0)
  lines.forEach((line, index) => {
    for (const rule of RULES) {
      if (!rule.kinds.includes(kind) || rule.skip?.(path) === true || rule.only?.(path) === false) continue
      if (rule.patterns.some((pattern) => pattern.test(line))) hit(rule.id, index)
    }
  })

  const lineOf = (offset: number) => text.slice(0, offset).split('\n').length - 1
  // The address tokens. A token in an import path or a file name (history.ts, '../shell/history') is not a use.
  if (kind === 'code' && !path.startsWith('src/ui/shell/')) {
    // Code forms only: the global followed by a dot, a bracket or an optional chain, or assigned from.
    lines.forEach((line, index) => {
      if (ADDRESS_FORMS.some((pattern) => pattern.test(line))) hit('B34', index)
    })
  }
  if (kind === 'code' && path.startsWith('src/ui/shell/')) {
    const after = (match: RegExpMatchArray) => text.slice((match.index ?? 0) + match[0].length)
    for (const match of text.matchAll(tokens('history'))) {
      if (!/^\s*\.\s*(state\b|pushState\(|replaceState\(|back\(\s*\))/.test(after(match)))
        hit('B35', lineOf(match.index ?? 0))
    }
    lines.forEach((line, index) => {
      const writes = /\b(pushState|replaceState)\b/.test(line)
      if (writes && !/^\s*history\.(pushState|replaceState)\([^,()]+, ''\)\s*;?\s*$/.test(line)) hit('B36', index)
    })
    for (const match of text.matchAll(tokens('location'))) {
      if (!/^\s*\.\s*reload\(\)/.test(after(match))) hit('B37', lineOf(match.index ?? 0))
    }
    for (const match of text.matchAll(tokens('navigation'))) hit('B37', lineOf(match.index ?? 0))
    // The shell may use window, globalThis and self only to add or remove a listener, or to print.
    for (const match of text.matchAll(/(?<![\w$.])(window|globalThis|self)\b/g)) {
      if (!/^\s*\.\s*((add|remove)EventListener|print)\(/.test(after(match))) hit('B44', lineOf(match.index ?? 0))
    }
  }
  // The subject changes only through navigate, so only the shell's own files may name the merge hook.
  if (kind === 'code' && path !== 'src/ui/shell/shell.tsx' && path !== 'src/ui/shell/memory.tsx') {
    lines.forEach((line, index) => {
      if (/\buseMergeSubject\b/.test(line)) hit('M1', index)
    })
  }
  if (kind === 'code') {
    for (const match of text.matchAll(/\bimport\.meta\.(glob|url)\b/g)) hit('I5', lineOf(match.index ?? 0))
    for (const problem of importProblems(path, text)) {
      const index = lines.findIndex((line) => line.includes(problem.specifier))
      hit(problem.id, Math.max(index, 0))
    }
  }
  return hits
}

/** Rules T1 to T3 for one file under e2e/. Empty when the file follows them. */
export function testFileProblems(path: string, text: string): string[] {
  const problems: string[] = []
  if (!path.startsWith('e2e/')) return problems
  const imports = readImports(text)
  const guardFile = path === 'e2e/privacy-guard.ts'
  if (!guardFile && imports.some((item) => item.specifier === '@playwright/test')) {
    problems.push(`T1 ${path}: imports @playwright/test`)
  }
  if (path.endsWith('.spec.ts')) {
    for (const item of imports) {
      const takesFixture = item.names.some((name) => name === 'test' || name === 'expect' || name === 'default')
      if (takesFixture && item.specifier !== './accessibility-fixture.ts')
        problems.push(`T1 ${path}: test or expect from ${item.specifier}`)
      // A default or namespace import of the fixture hides which names the spec takes.
      if (item.specifier === './accessibility-fixture.ts' && item.names.includes('default'))
        problems.push(`T1 ${path}: default or namespace import of ${item.specifier}`)
    }
  }
  if (path === 'e2e/accessibility-fixture.ts') {
    for (const item of imports) {
      if (item.names.some((name) => name === 'test' || name === 'expect') && item.specifier !== './privacy-guard.ts') {
        problems.push(`T1 ${path}: test or expect from ${item.specifier}`)
      }
    }
  }
  if (path !== 'e2e/privacy-guard.ts') {
    // T4: nothing may run the app outside the guard, or replace the guard fixture.
    const outside = [/\bnewContext\b/, /\blaunch\s*\(/, /\bguard\s*:/]
    for (const params of text.matchAll(/\(\s*\{([^}]*)\}[^)]*\)\s*=>/g)) {
      if (/\b(browser|playwright|request|browserType)\b/.test(params[1] ?? ''))
        problems.push(`T4 ${path}: fixture ${params[1]}`)
    }
    for (const pattern of outside) if (pattern.test(text)) problems.push(`T4 ${path}: ${pattern.source}`)
    if (path !== 'e2e/accessibility-fixture.ts' && /\.extend\s*[<(]/.test(text)) problems.push(`T4 ${path}: extend`)
  }
  if (text.includes('autoCheck') && path !== 'e2e/privacy-guard.ts' && path !== 'e2e/privacy-guard.spec.ts') {
    problems.push(`T2 ${path}: autoCheck`)
  }
  if (
    text.includes('extraPaths') &&
    !['e2e/privacy-guard.ts', 'e2e/privacy-guard.spec.ts', 'e2e/smoke.spec.ts'].includes(path)
  ) {
    problems.push(`T3 ${path}: extraPaths`)
  }
  return problems
}
