// scripts/source-bans.ts
// The bans that Oxlint cannot hold, read from raw text. A banned form inside a comment or a string also fails.
import { posix } from 'node:path'

export type BanHit = { id: string; path: string; line: number; text: string }

type Rule = {
  id: string
  patterns: RegExp[]
  /** Patterns read against the whole file, so a form split over two lines is still one form. The hit is on the line it starts. */
  across?: RegExp[]
  kinds: ('code' | 'css')[]
  skip?: (path: string) => boolean
  only?: (path: string) => boolean
}

const CODE: ('code' | 'css')[] = ['code']
const BOTH: ('code' | 'css')[] = ['code', 'css']

/** The two files that may call import(): the gate, which loads the opening page, and the page, which loads its motion chunk. */
const LANDING_FOLDER = 'src/ui/landing/'
/** The one audited guide image component that may render <img> strictly from GUIDE_FILES. */
const GUIDE_ART_FILE = 'src/ui/guide/guide-art.tsx'
/** The one audited guide font loader that may construct FontFace strictly from GUIDE_FILES / LANDING_FILES. */
const GUIDE_FONTS_FILE = 'src/ui/guide/guide-fonts.ts'
/** The single audited consent-gated encrypted personal-device storage adapter (owner decision 2026-12-13, PRIVATE-SAVE.md). */
export const PRIVATE_SAVE_FILE = 'src/ui/private-save/encrypted-plan.ts'

const LAZY_LOADERS = ['src/ui/shell/landing-gate.tsx', 'src/ui/landing/landing.tsx']

/** Ticket 60, stage D (the owner's word of 2026-12-08): the five narrow lifts of the resume code's square and camera. Each is
 *  one named file and one named use, and planted violations in every other file prove the ban holds there (rows RM10). */
const CAMERA_FILE = 'src/ui/screens/continue/camera.ts'

/** The allowed-files table for navigator (ticket 62, decision 8; rows MX4 and MX5): each file that may name the global, with the
 *  properties it may read, and no others. A new feature that needs another property adds a row here with the owner's word and
 *  never loosens the ban for everyone. vite.config.ts lifts the lint rule for exactly these files; this scan holds each one to
 *  its own properties, because the lint rule cannot tell one property from another. Both files are held to a bare `navigator`
 *  followed by `.property`, so an alias, a destructuring, a default argument, a bracket, a holder (window, self, globalThis) and
 *  a name split over two lines each fail. Ticket 60 (the owner's word of 2026-12-08): the camera. Ticket 62 stage 2 (the
 *  owner's word of 2026-12-08): the signals that choose how much moves. The row names top-level properties only: what
 *  device-signals.ts reads of `connection` (saveData, effectiveType and its change listener) is held by MG6's recording proxy in
 *  device-signals.test.ts, not by this scan. */
export const NAVIGATOR_FILES: Readonly<Record<string, readonly string[]>> = {
  [CAMERA_FILE]: ['mediaDevices'],
  'src/ui/motion/device-signals.ts': ['connection', 'deviceMemory', 'hardwareConcurrency'],
}

/** A file's own properties may be narrower still: in camera.ts the lift is exactly two forms, navigator.mediaDevices.getUserMedia(
 *  and navigator.mediaDevices compared with undefined. */
const NAVIGATOR_FORMS: Readonly<Record<string, readonly string[]>> = {
  [CAMERA_FILE]: [
    String.raw`\s*\.\s*mediaDevices\s*(?:\?\.|\.)\s*getUserMedia\s*\(`,
    String.raw`\s*\.\s*mediaDevices\s*[!=]==\s*undefined\b`,
  ],
}

const hasNavigatorRow = (path: string): boolean => Object.hasOwn(NAVIGATOR_FILES, path)

/** What may follow the word navigator in one file of the table: its properties, or its narrower forms. */
function navigatorAllowed(path: string): string {
  const forms = NAVIGATOR_FORMS[path]
  if (forms !== undefined) return forms.join('|')
  return String.raw`\s*\.\s*(?:${(NAVIGATOR_FILES[path] ?? []).join('|')})\b`
}

/** ASCII Unicode escapes (`\u0041`..`\u007a`, `\u{66}`, etc.) can spell any ASCII global or property name while hiding it from
 *  text rules. Non-ASCII typography escapes like `\u2019` or `\u2192` stay free; NAVIGATOR_FILES keep the stricter ban below. */
const ASCII_UNICODE_ESCAPE = /\\u(?:00[2-7][0-9A-Fa-f]|\{0*[2-7][0-9A-Fa-f]\})/

/** A Unicode escape in an identifier: `\u006eavigator` is the same name as navigator to the engine and different text to this scan,
 *  and in the table's files the lint rule that would parse it is lifted. Neither file has any use for an escape, so one is a hit. */
const IDENTIFIER_ESCAPE = /\\u\{?[0-9A-Fa-f]/

/** The B17 rules of the files in the table. Every mention of the word, on any line, that is not one of the file's own forms is a
 *  hit, so a line that breaks before the property fails closed. sendBeacon stays banned there as everywhere, and so does a
 *  holder: any member access that ends in .navigator, on this line or the one before it, and a Unicode escape. */
const NAVIGATOR_FILE_RULES: Rule[] = Object.keys(NAVIGATOR_FILES).map((file) => ({
  id: 'B17',
  patterns: [/\bsendBeacon\b/, new RegExp(String.raw`\bnavigator\b(?!${navigatorAllowed(file)})`), IDENTIFIER_ESCAPE],
  across: [/\.\s*navigator\b/],
  kinds: CODE,
  only: (path: string) => path === file,
}))

/** The one file that may hold a video element (it plays the camera's stream and nothing fetched). */
const SCAN_PANEL = 'src/ui/screens/continue/scan-panel.tsx'

const RULES: Rule[] = [
  { id: 'B1', patterns: [/\blocalStorage\b/], kinds: CODE, skip: (path) => path === PRIVATE_SAVE_FILE },
  // In the single encrypted-save adapter, localStorage may be named only as a bare identifier calling getItem, setItem, or
  // removeItem on the single constant key PRIVATE_PLAN_KEY. clear(), dynamic keys, brackets, holders, aliasing and escapes fail.
  {
    id: 'B1',
    patterns: [
      /\blocalStorage\b(?!\s*\.\s*(?:getItem\s*\(\s*PRIVATE_PLAN_KEY\s*\)|setItem\s*\(\s*PRIVATE_PLAN_KEY\s*,|removeItem\s*\(\s*PRIVATE_PLAN_KEY\s*\)))/,
      IDENTIFIER_ESCAPE,
    ],
    across: [/\.\s*localStorage\b/, /\[\s*["'\x60]localStorage["'\x60]\s*\]/],
    kinds: CODE,
    only: (path) => path === PRIVATE_SAVE_FILE,
  },
  { id: 'B2', patterns: [/\bsessionStorage\b/], kinds: CODE },
  { id: 'B3', patterns: [/\bindexedDB\b/], kinds: CODE },
  { id: 'B5', patterns: [/\bcaches\b/], kinds: CODE },
  { id: 'B6', patterns: [/\bcookieStore\b/], kinds: CODE },
  {
    id: 'B8',
    patterns: [
      /(?<![\w$.])fetch\s*\(/,
      /\b(XMLHttpRequest|WebSocket|EventSource|WebTransport|RTCPeerConnection|SharedWorker|MessageChannel|DOMParser|ReportingObserver)\b/,
      /\bnew\s+(Worker|Audio)\b/,
      /(?<![\w$.])(postMessage|Audio)\s*\(/,
    ],
    kinds: CODE,
  },
  {
    id: 'B31',
    patterns: [/\bFontFace\b/],
    kinds: CODE,
    skip: (path) => path === 'src/ui/landing/landing.tsx' || path === GUIDE_FONTS_FILE,
  },
  // Code forms only: a word in authored text ("a benefits navigator", "no cookie") is not a use. The scan reads one line at a time, so
  // the forms that split the word from its property over two lines are read against the whole file. One accepted cost, on the
  // blocking side: that whole-file form reads raw text, so a sentence that ends a line with "navigator." and is followed by a line
  // that starts with a letter is a hit too. Reword the sentence; the per-line forms are not loosened to spare it.
  {
    id: 'B17',
    patterns: [/\b(navigator|sendBeacon)(\.(?=[A-Za-z_$])|\?\.|\[)/, /=\s*(navigator|sendBeacon)\b/, /\bsendBeacon\(/],
    across: [/\bnavigator[ \t]*\.[ \t]*\r?\n\s*[A-Za-z_$]/, /\bnavigator[ \t]*\r?\n\s*(?:\?\.|\.(?=[A-Za-z_$])|\[)/],
    kinds: CODE,
    skip: hasNavigatorRow,
  },
  // navigator read as a property of any other value (an event's target cast to Window, a function's result, an object's field) or
  // by its name as a key: outside the table it is a hit, whatever holds it, and read across lines (the tier 3 review of ticket 62
  // stage 2, finding F1). The table files have their own rule for the same forms.
  {
    id: 'B17',
    patterns: [/\[\s*["'\x60]navigator["'\x60]\s*\]/],
    across: [/\.\s*navigator\b/],
    kinds: CODE,
    skip: hasNavigatorRow,
  },
  ...NAVIGATOR_FILE_RULES,
  // clientInformation is the same object as navigator under another name (lib.dom declares it as a Navigator; Chromium, WebKit and
  // Firefox set window.clientInformation to navigator), so the word is a hit in every file, the files of the table included. A word
  // in authored text is not code and stays free.
  { id: 'B17', patterns: [/\bclientInformation\b/], kinds: CODE },
  { id: 'B22', patterns: [/\.cookie\b/, /\[\s*["']cookie["']\s*\]/], kinds: CODE },
  {
    id: 'B23',
    patterns: [/\bdefaultView\b/],
    across: [/\b(window|self|globalThis|top|parent|frames)\s*\.\s*name\s*=(?!=)/],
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
      ASCII_UNICODE_ESCAPE,
      /\b(top|parent)\s*\.\s*(localStorage|sessionStorage|indexedDB|caches|cookieStore|navigator|history|location|document|name|open|fetch)\b/,
      /\b(top|parent)\s*\[\s*["'\x60]/,
    ],
    across: [/\b(window|self|globalThis|frames|document)\s*\[/],
    kinds: CODE,
  },
  {
    // A holder of the globals behind a type assertion, in every file, the shell and the two navigator files included: a cast
    // hides the holder from the dot and bracket forms above, and a key built from pieces (`['navi' + 'gator']`) hides the name
    // from every other row. Read across lines, because the formatter can put the holder and its `as` on lines of their own.
    id: 'B44',
    patterns: [/\b(window|self|globalThis|top|parent|frames|document)\s*!(?!=)/],
    // Only where code puts a value (after a bracket, an equals sign, a comma, return, or logical operators), so prose in comments is not a hit.
    across: [
      /(?:[(=,]|\breturn\b|&&|\|\||\?\?)\s*(window|self|globalThis|top|parent|frames|document)\s+(?:as|satisfies)\b/,
      /\(\s*(?:[^()]*?(?:&&|\|\||\?\?)\s*)?(window|self|globalThis|top|parent|frames|document)\s*\)\s+(?:as|satisfies)\b/,
    ],
    kinds: CODE,
  },
  {
    // A holder of the globals handed on as a value, in every file, the table files included (the tier 3 review of ticket 62 stage
    // 2, finding F2): returned, put in an array or an object, chosen by a condition, spread, or assigned across lines. Once a holder
    // is a plain value, a key built from pieces reaches any global with no name to match. A holder followed by a dot is a property
    // read, which the rows above judge; a key named window (the forecast's length in days) is not the global. Anything cast to
    // Window or to the type of a holder is a hit for the same reason. Building code from text (eval, Function, a constructor) is a
    // hit too: the policy blocks it on the live site, and this keeps it out of the source as well (finding F4).
    id: 'B44',
    patterns: [/\beval\s*\(/, /\bnew\s+Function\b/, /(?<![\w$.])Function\s*\(/, /\.\s*constructor\s*\(/],
    across: [/\bas\s+(?:Window\b|typeof\s+(?:globalThis|window|self)\b)/],
    kinds: CODE,
  },
  {
    // The value positions, under src/ui/ only: outside it lint's no-restricted-globals already bans every holder as a global, and a
    // local binding named window (the forecast's days) is the domain's own word.
    id: 'B44',
    patterns: [],
    across: [
      /(?:=>|\breturn\b|[[(=?:]|\.\.\.|&&|\|\||\?\?)\s*(window|self|globalThis)\b(?!\s*(?:\.|\?\.))/,
      /[{,]\s*(window|self|globalThis)\b(?!\s*(?:\.|\?\.|:))/,
    ],
    kinds: CODE,
    only: (path) => path.startsWith('src/ui/'),
  },
  {
    // window is allowed only for print() under src/ui/, so any other code form of it is a hit. The shell has its own rule.
    id: 'B44',
    patterns: [/=\s*window\b(?!\s*\.\s*print\s*\()/, /[(,]\s*window\s*[,)]/],
    across: [/(?<![\w$.-])window\s*(?:\?\.|\.(?!\s*print\s*\()[A-Za-z_$]|\[)/],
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
  { id: 'B26', patterns: [/type\s*=\s*["'{]+\s*["']?(file|image)\b/i], kinds: CODE },
  // Ticket 59: the opening page is a lazy chunk. Exactly two files may load a chunk, and every specifier is a literal path.
  {
    id: 'B27',
    patterns: [],
    across: [/\bimport\s*\(/],
    kinds: CODE,
    skip: (path) => LAZY_LOADERS.includes(path) || path === CAMERA_FILE,
  },
  // In those two files the lift is narrow: the only import() is one with a quoted relative path and nothing else inside.
  {
    id: 'B27',
    patterns: [],
    across: [/\bimport\s*\((?!\s*(["'])\.{1,2}\/[^"'\x60$\\\n]+\1\s*\))/],
    kinds: CODE,
    only: (path) => LAZY_LOADERS.includes(path),
  },
  // In camera.ts the only import() is import('jsqr') with nothing else inside, and no static import of the package, so the reader
  // is a lazy chunk and never in the first load.
  {
    id: 'B27',
    patterns: [/\bfrom\s*["']jsqr["']/, /\bimport\s+["']jsqr["']/],
    across: [/\bimport\s*\((?!\s*(["'])jsqr\1\s*\))/],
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
  {
    id: 'B30',
    patterns: [
      /\bstyle=["'{]/,
      /\.style\s*\.\s*(backgroundImage|background|listStyleImage|borderImage|borderImageSource|maskImage|content|cssText)\b/,
      /\.style\s*\[\s*["'\x60]/,
      /\.style\s*\.\s*setProperty\s*\(\s*["'\x60](?:background|list-style|border-image|mask-image|content)/i,
    ],
    kinds: CODE,
  },
  {
    id: 'B31',
    patterns: [
      // A tag name ends at anything but a name character, the end of the line included: the scan reads one line at a time, and
      // the formatter puts a tag with several props on lines of its own, with the name alone on the first.
      /<(picture|source|audio|iframe|embed|object|script|link|style|base|meta|image)(?![\w-])/,
      /\b(srcSet|ping)\s*=/,
    ],
    across: [
      /createElement(?:NS)?\s*\([^)]*["'\x60](img|form|link|script|iframe|a|video|audio|object|embed|source|picture|image|style|base|meta)["'\x60]/i,
    ],
    kinds: CODE,
  },
  // Ticket 59, stage C (the owner's word of 2026-12-07): <img> is allowed under src/ui/landing/ and in the single audited
  // guide art component (third build), and nowhere else. <source>, <picture>, srcSet and createElement stay banned everywhere.
  {
    id: 'B31',
    patterns: [/<img(?![\w-])/],
    kinds: CODE,
    skip: (path) => path.startsWith(LANDING_FOLDER) || path === GUIDE_ART_FILE,
  },
  {
    id: 'B31',
    patterns: [/\b(src|poster)\s*=(?!\s*\{\s*GUIDE_FILES(?:\.[A-Za-z0-9]+|\[[^\]\n]+\])\s*\})/],
    kinds: CODE,
    only: (path) => path === GUIDE_ART_FILE,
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
    skip: (path) => path.startsWith('src/packages/content/') || path === 'app.config.ts',
  },
  {
    id: 'B39',
    patterns: [/\b(target|rel)=["'{]/],
    across: [/<a[\s>]/],
    kinds: CODE,
    skip: (path) => path === 'src/ui/parts/external-link.tsx',
  },
  { id: 'B40', patterns: [/\b(oxlint|eslint)-disable/], kinds: BOTH },
  // Ticket 37 (row S3): ban hand-built markup, DOM parsing, risky attribute writes and cross-window messages.
  // Narrowed strictly per-file around the audited inert uses already in src/ (canvas in grow-into/camera, div
  // feature-check in landing-gate, surface append + class/width/height in grow-into, QUIET_ATTRIBUTE in
  // handoff-focus, and literal data-*/aria-* setAttribute calls).
  {
    id: 'B47',
    patterns: [
      /\b(createElementNS|createContextualFragment|DOMParser|parseFromString|setHTML|setHTMLUnsafe|parseHTMLUnsafe|XSLTProcessor|importNode|adoptNode|postMessage|MessageChannel|onmessage)\b/,
    ],
    across: [
      /\.(setAttributeNS|setAttributeNode|insertAdjacentElement|appendChild|replaceChild|insertBefore|replaceWith|prepend|cloneNode)\s*\(/,
      /\baddEventListener\s*\(\s*["']message["']/,
    ],
    kinds: CODE,
  },
  {
    id: 'B47',
    patterns: [],
    across: [/\.setAttribute\s*\(\s*(?!["'](?:data-|aria-))/],
    kinds: CODE,
    skip: (path) => path === 'src/ui/shell/handoff-focus.ts' || path === 'src/ui/motion/grow-into.ts',
  },
  {
    id: 'B47',
    patterns: [],
    across: [/\.setAttribute\s*\(\s*(?!["'](?:data-|aria-)|QUIET_ATTRIBUTE\b)/],
    kinds: CODE,
    only: (path) => path === 'src/ui/shell/handoff-focus.ts',
  },
  {
    id: 'B47',
    patterns: [],
    across: [/\.setAttribute\s*\(\s*(?!["'](?:data-|aria-|class["']|width["']|height["']))/],
    kinds: CODE,
    only: (path) => path === 'src/ui/motion/grow-into.ts',
  },
  {
    id: 'B47',
    patterns: [/\bcreateElement\b/],
    kinds: CODE,
    skip: (path) =>
      path === 'src/ui/shell/landing-gate.tsx' ||
      path === 'src/ui/motion/grow-into.ts' ||
      path === 'src/ui/screens/continue/camera.ts',
  },
  {
    id: 'B47',
    patterns: [],
    across: [/\bcreateElement\s*\(\s*(?!["']canvas["']\s*\))/],
    kinds: CODE,
    only: (path) => path === 'src/ui/motion/grow-into.ts' || path === 'src/ui/screens/continue/camera.ts',
  },
  {
    id: 'B47',
    patterns: [],
    across: [/\bcreateElement\s*\(\s*(?!["']div["']\s*\))/],
    kinds: CODE,
    only: (path) => path === 'src/ui/shell/landing-gate.tsx',
  },
  {
    id: 'B47',
    patterns: [],
    across: [/\.append\s*\(/],
    kinds: CODE,
    skip: (path) => path === 'src/ui/motion/grow-into.ts',
  },
]

function kindOf(path: string): 'code' | 'css' | 'other' | null {
  if (path === 'app.config.ts') return 'code'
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
  for (const rule of RULES) {
    if (!rule.kinds.includes(kind) || rule.skip?.(path) === true || rule.only?.(path) === false) continue
    for (const pattern of rule.across ?? []) {
      for (const match of text.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))) {
        hit(rule.id, text.slice(0, match.index ?? 0).split('\n').length - 1)
      }
    }
  }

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
      if (writes && !/^\s*history\.(pushState|replaceState)\([^,()]+, ''(?:, '\/')?\)\s*;?\s*$/.test(line))
        hit('B36', index)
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
  if (
    text.includes('autoCheck') &&
    path !== 'e2e/privacy-guard.ts' &&
    path !== 'e2e/privacy-guard.spec.ts' &&
    path !== 'e2e/pen-policy.spec.ts'
  ) {
    problems.push(`T2 ${path}: autoCheck`)
  }
  if (
    text.includes('extraPaths') &&
    !['e2e/privacy-guard.ts', 'e2e/privacy-guard.spec.ts', 'e2e/smoke.spec.ts'].includes(path)
  ) {
    problems.push(`T3 ${path}: extraPaths`)
  }
  if (
    text.includes('allowEncryptedSave') &&
    !['e2e/privacy-guard.ts', 'e2e/privacy-guard.spec.ts', 'e2e/encrypted-save.spec.ts'].includes(path)
  ) {
    problems.push(`T5 ${path}: allowEncryptedSave`)
  }
  return problems
}
