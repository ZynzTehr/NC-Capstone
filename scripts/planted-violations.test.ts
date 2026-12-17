// scripts/planted-violations.test.ts
// Plants each Oxlint-held form in temporary zz-planted-* files, runs ONE batched `vp lint --format=json` over all planted
// files and ONE over the real lifted files, asserts every expected Oxlint diagnostic, and cleans up all planted files.
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test'

type Diagnostic = { message: string; code: string; severity: string; filename: string }
type BatchResult = { status: number | null; byFile: Map<string, string> }

function isDiagnostic(value: unknown): value is Diagnostic {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof Reflect.get(value, 'filename') === 'string' &&
    typeof Reflect.get(value, 'code') === 'string' &&
    typeof Reflect.get(value, 'message') === 'string'
  )
}

function parseJsonLint(stdout: string, stderr: string): Map<string, string> {
  const byFile = new Map<string, string>()
  const start = stdout.indexOf('{')
  if (start < 0) return byFile
  try {
    const parsed: unknown = JSON.parse(stdout.slice(start))
    const raw = typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'diagnostics') : undefined
    const diagnostics = Array.isArray(raw) ? raw.filter(isDiagnostic) : []
    for (const d of diagnostics) {
      const prev = byFile.get(d.filename) ?? ''
      byFile.set(d.filename, `${prev}${d.code}: ${d.message}\n`)
    }
  } catch {
    byFile.set('__raw__', `${stdout}${stderr}`)
  }
  return byFile
}

function runBatchLint(files: ReadonlyMap<string, string>): BatchResult {
  const createdDirs: string[] = []
  const paths = [...files.keys()]
  try {
    for (const [path, text] of files) {
      mkdirSync(dirname(path), { recursive: true })
      createdDirs.push(dirname(path))
      writeFileSync(path, text)
    }
    const res = spawnSync('vp', ['lint', '--format=json', ...paths], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    return { status: res.status, byFile: parseJsonLint(res.stdout, res.stderr) }
  } finally {
    for (const path of paths) rmSync(path, { force: true })
    for (const dir of [...new Set(createdDirs)].toReversed()) {
      try {
        rmdirSync(dir)
      } catch {
        // Real directory is non-empty.
      }
    }
  }
}

const groupOne: [string, string, string][] = [
  ['B1', 'localStorage', "localStorage.setItem('a', 'b')"],
  ['B2', 'sessionStorage', "sessionStorage.setItem('a', 'b')"],
  ['B3', 'indexedDB', "indexedDB.open('a')"],
  ['B4', 'openDatabase', "openDatabase('a', '1', 'a', 1)"],
  ['B5', 'caches', "caches.open('a')"],
  ['B6', 'cookieStore', "cookieStore.set('a', 'b')"],
  ['B7', 'BroadcastChannel', "new BroadcastChannel('a')"],
  ['B8', 'fetch', "fetch('/a')"],
  ['B9', 'XMLHttpRequest', 'new XMLHttpRequest()'],
  ['B10', 'WebSocket', "new WebSocket('wss://a.invalid')"],
  ['B11', 'EventSource', "new EventSource('/a')"],
  ['B12', 'WebTransport', "new WebTransport('https://a.invalid')"],
  ['B13', 'RTCPeerConnection', 'new RTCPeerConnection()'],
  ['B14', 'Worker', "new Worker('/a.js')"],
  ['B14', 'SharedWorker', "new SharedWorker('/a.js')"],
  ['B15', 'importScripts', "importScripts('/a.js')"],
  ['B16', 'Image', "new Image().src = '/a'"],
  ['B17', 'navigator', "navigator.sendBeacon('/a')"],
  ['B18', 'showSaveFilePicker', 'showSaveFilePicker()'],
  ['B18', 'showOpenFilePicker', 'showOpenFilePicker()'],
  ['B18', 'showDirectoryPicker', 'showDirectoryPicker()'],
  ['B20', 'eval', "eval('1')"],
  ['B21', 'console', "console.log('a')"],
]

const PLANTED_FILES = new Map<string, string>()
const plant = (dir: string, key: string, ext: string, code: string): string => {
  const path = `${dir}/zz-planted-${key}.${ext}`
  PLANTED_FILES.set(path, code)
  return path
}

// Register every planted file up front so beforeAll runs ONE vp lint call.
const G1_BARE = groupOne.map(([id, name, bare], i) => ({
  id,
  name,
  path: plant('src/features/cover', `g1b-${i}`, 'ts', `${bare}\n`),
}))
const G1_WIN = groupOne.map(([id, name], i) => ({
  id,
  name,
  path: plant('src/features/cover', `g1w-${i}`, 'ts', `window.${name}\n`),
}))
const B19_PATH = plant('src/features/cover', 'b19', 'ts', "window.open('/a')\n")
const B34_OUTSIDE = plant('src/features/cover', 'b34-out', 'ts', "history.pushState({}, '')\nlocation.assign('/a')\n")
const B34_WIN = plant(
  'src/features/cover',
  'b34-win',
  'ts',
  "window.history.pushState({}, '')\nwindow.location.assign('/a')\n",
)
const B34_APP = plant('src/app', 'b34-app', 'ts', "history.pushState({}, '')\nlocation.assign('/a')\n")

const EXT_FILES = ['mts', 'cts', 'js', 'jsx', 'mjs', 'cjs'].map((ext) => ({
  ext,
  path: plant('src/features/cover', `ext-${ext}`, ext, "localStorage.setItem('k', 'v')\n"),
}))
const HOLDER_FILES = ['self', 'globalThis', 'top', 'parent', 'frames'].map((holder) => ({
  holder,
  path: plant('src/features/cover', `holder-${holder}`, 'ts', `const w = ${holder}\nexport { w }\n`),
}))
const PURE_WIN = plant('src/sheets', 'pure-win', 'ts', 'const w = window\nexport { w }\n')
const GENERIC_PRINT = plant('src/features/cover', 'gen-print', 'ts', 'window.print()\n')
const GENERIC_WIN_LS = plant('src/features/cover', 'gen-win-ls', 'ts', 'window.localStorage\n')
const LOCAL_TOP = plant('src/features/cover', 'local-top', 'ts', 'const top = [1, 2, 3]\nexport const first = top[0]\n')
const APP_HOLDERS = ['window', 'self', 'globalThis', 'top', 'parent', 'frames'].map((holder) => ({
  holder,
  path: plant('src/app', `app-holder-${holder}`, 'ts', `const w = ${holder}\nexport { w }\n`),
}))
const NEW_GLOBALS = (
  [
    ['opener', 'export const o = opener\n'],
    ['open', "open('/x')\n"],
    ['postMessage', "postMessage('x', '*')\n"],
    ['MessageChannel', 'export const c = new MessageChannel()\n'],
    ['Audio', "export const a = new Audio('/x')\n"],
    ['FontFace', "export const f = new FontFace('a', 'url(/x)')\n"],
    ['DOMParser', 'export const d = new DOMParser()\n'],
    ['Function', "export const fn = Function('return 1')\n"],
    ['ReportingObserver', 'export const r = ReportingObserver\n'],
  ] as const
).map(([name, code], i) => ({ name, path: plant('src/features/cover', `ng-${i}`, 'ts', code) }))
const DOC_PROPS = ['cookie', 'defaultView', 'write', 'writeln'].map((prop) => ({
  prop,
  path: plant('src/features/cover', `doc-${prop}`, 'ts', `export const v = document.${prop}\n`),
}))
const TAB_FILES = ['div', 'p', 'section'].map((tag) => ({
  tag,
  path: plant(
    'src/features/cover',
    `tab-${tag}`,
    'tsx',
    `import type { ReactElement } from 'react'\nexport function Planted(): ReactElement {\n  return <${tag} tabIndex={0} aria-label="x">x</${tag}>\n}\n`,
  ),
}))
const MEDIA = 'const stream = await navigator.mediaDevices.getUserMedia({ video: true })\nexport { stream }\n'
const CAMERA_OTHER_FILES = [
  'src/features/resume/zz-planted-cam1.ts',
  'src/features/resume/zz-planted-cam2.tsx',
  'src/features/resume/camera-planted.ts',
  'src/design/primitives/zz-planted-cam3.ts',
  'src/app/zz-planted-cam4.ts',
  'src/zz-planted-cam5.ts',
]
for (const path of CAMERA_OTHER_FILES) PLANTED_FILES.set(path, MEDIA)
const WIN_NAV = plant(
  'src/features/cover',
  'win-nav',
  'ts',
  'const media = window.navigator.mediaDevices\nexport { media }\n',
)
const VIDEO_BARE = plant(
  'src/features/resume',
  'vid-bare',
  'tsx',
  'export function Planted() {\n  return <video aria-label="x" />\n}\n',
)
const VIDEO_MUTED = plant(
  'src/features/resume',
  'vid-muted',
  'tsx',
  'export function Planted() {\n  return <video aria-label="x" muted playsInline />\n}\n',
)

const SIGNALS_OWN = 'const link = navigator.connection\nexport { link }\n'
const SIGNALS_OTHER_FILES = [
  'src/design/primitives/motion/zz-planted-sig1.ts',
  'src/design/primitives/motion/zz-planted-sig2.tsx',
  'src/design/primitives/motion/device-signals-planted.ts',
  'src/design/primitives/motion/device-signals.planted.ts',
  'src/features/resume/zz-planted-sig3.ts',
  'src/design/primitives/zz-planted-sig4.ts',
  'src/app/zz-planted-sig5.ts',
  'src/zz-planted-sig6.ts',
]
for (const path of SIGNALS_OTHER_FILES) PLANTED_FILES.set(path, SIGNALS_OWN)
const NAV_HOLDERS = ['window', 'globalThis', 'self'].map((holder) => ({
  holder,
  path: plant(
    'src/features/cover',
    `nav-h-${holder}`,
    'ts',
    `const link = ${holder}.navigator.connection\nexport { link }\n`,
  ),
}))
const CLIENT_INFO_FILES = [
  'src/design/primitives/motion/zz-planted-ci1.ts',
  'src/features/resume/zz-planted-ci2.ts',
  'src/zz-planted-ci3.ts',
]
for (const path of CLIENT_INFO_FILES) {
  PLANTED_FILES.set(path, 'const link = clientInformation.connection\nexport { link }\n')
}
const CLIENT_INFO_HOLDERS = ['window', 'globalThis', 'self'].map((holder) => ({
  holder,
  path: plant(
    'src/features/cover',
    `ci-h-${holder}`,
    'ts',
    `const link = ${holder}.clientInformation.connection\nexport { link }\n`,
  ),
}))
const S2_FN = plant('src/features/cover', 's2-fn', 'ts', "export const f = new Function('return 1')\n")
const S2_TIMER = plant('src/features/cover', 's2-timer', 'ts', "setTimeout('window.x = 1', 10)\n")
const S2_EVAL = plant('src/features/cover', 's2-eval', 'ts', "export const v = (0, eval)('1')\n")
const PRIVATE_SAVE_OTHER_FILES = [
  'src/app/private-save/zz-planted-ps1.ts',
  'src/app/private-save/zz-planted-ps2.tsx',
  'src/design/layout/zz-planted-ps3.ts',
]
for (const path of PRIVATE_SAVE_OTHER_FILES) {
  PLANTED_FILES.set(path, "export const v = localStorage.getItem('plan_vault_v1')\n")
}
const PRIVATE_SAVE_SESSION = plant(
  'src/app/private-save',
  'ps-ss',
  'ts',
  "export const v = sessionStorage.getItem('plan_vault_v1')\n",
)

const REAL_LIFTED_FILES = [
  'src/app/history.ts',
  'src/app/leave-rules.ts',
  'src/app/lock-on-print.ts',
  'src/app/private-save/encrypted-plan.ts',
  'src/features/sheets-print/week-sheet.tsx',
  'src/features/sheets-print/preview.tsx',
  'src/features/sheets-print/sheet-view.tsx',
  'src/features/resume/camera.ts',
  'src/design/primitives/motion/device-signals.ts',
]

let plantedOut = new Map<string, string>()
let realStatus: number | null = 0
let realOut = new Map<string, string>()

beforeAll(() => {
  plantedOut = runBatchLint(PLANTED_FILES).byFile
  const real = spawnSync('vp', ['lint', '--format=json', ...REAL_LIFTED_FILES], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
  realStatus = real.status
  realOut = parseJsonLint(real.stdout, real.stderr)
})

afterAll(() => {
  for (const path of PLANTED_FILES.keys()) rmSync(path, { force: true })
})

const outOf = (path: string): string => plantedOut.get(path) ?? ''

describe('group 1: banned global names are held by Oxlint', () => {
  for (const { id, name, path } of G1_BARE) {
    test(`${id} ${name}, bare form`, () => {
      expect(outOf(path)).toContain('no-restricted-globals')
      expect(outOf(path)).toContain(`'${name}'`)
    })
  }
  for (const { id, name, path } of G1_WIN) {
    test(`${id} ${name}, window form`, () => {
      expect(outOf(path)).toContain(`'window.${name}' is restricted`)
    })
  }
  test('B19 window.open', () => {
    expect(outOf(B19_PATH)).toContain("'window.open' is restricted")
  })
})

describe('B34 history, location and navigation outside the shell', () => {
  test('caught outside the shell', () => {
    expect(outOf(B34_OUTSIDE)).toContain("Unexpected use of 'history'")
    expect(outOf(B34_OUTSIDE)).toContain("Unexpected use of 'location'")
  })
  test('window forms are caught outside the shell', () => {
    expect(outOf(B34_WIN)).toContain("'window.history' is restricted")
    expect(outOf(B34_WIN)).toContain("'window.location' is restricted")
  })
  test('caught in other app files while real history.ts passes', () => {
    expect(outOf(B34_APP)).toContain("Unexpected use of 'history'")
    expect(outOf(B34_APP)).toContain("Unexpected use of 'location'")
    expect(realOut.get('src/app/history.ts') ?? '').toBe('')
    expect(realStatus).toBe(0)
  })
})

describe('review fixes: other script extensions and aliased holders', () => {
  for (const { ext, path } of EXT_FILES) {
    test(`a ${ext} file under src is linted with the group 1 bans`, () => {
      expect(outOf(path)).toContain("Unexpected use of 'localStorage'")
    })
  }
  for (const { holder, path } of HOLDER_FILES) {
    test(`B2x the holder ${holder} is banned outside the shell`, () => {
      expect(outOf(path)).toContain(`Unexpected use of '${holder}'`)
    })
  }
  test('B2x the holder window is banned in the logic packages', () => {
    expect(outOf(PURE_WIN)).toContain("Unexpected use of 'window'")
  })
  test('B window is restricted in generic feature files while real print files pass', () => {
    expect(outOf(GENERIC_PRINT)).toContain("Unexpected use of 'window'")
    expect(outOf(GENERIC_WIN_LS)).toContain("'window.localStorage' is restricted")
    expect(realOut.get('src/features/sheets-print/week-sheet.tsx') ?? '').toBe('')
    expect(realOut.get('src/features/sheets-print/preview.tsx') ?? '').toBe('')
  })
  test('E a local variable named top is not the global', () => {
    expect(outOf(LOCAL_TOP)).not.toContain('restricted')
  })
  test('PS-05 arbitrary app files cannot use window or other holders, while real listener files pass', () => {
    for (const { holder, path } of APP_HOLDERS) {
      expect(outOf(path), holder).toContain(`Unexpected use of '${holder}'`)
    }
    for (const file of ['src/app/history.ts', 'src/app/leave-rules.ts', 'src/app/lock-on-print.ts']) {
      expect(realOut.get(file) ?? '', file).toBe('')
    }
  })
  test('PS-05 newly banned globals (including FontFace) and document properties fail lint', () => {
    for (const { name, path } of NEW_GLOBALS) {
      expect(outOf(path), name).toContain(`Unexpected use of '${name}'`)
    }
    for (const { prop, path } of DOC_PROPS) {
      expect(outOf(path), prop).toContain(`'document.${prop}' is restricted`)
    }
  })
})

describe('tabIndex 0 is allowed on a section in the sheet view and nowhere else', () => {
  for (const { tag, path } of TAB_FILES) {
    test(`${tag} in another file fails`, () => {
      expect(outOf(path)).toContain('no-noninteractive-tabindex')
    })
  }
  test('the sheet view, which has a section with a tab stop, passes', () => {
    expect(readFileSync('src/features/sheets-print/sheet-view.tsx', 'utf8')).toContain('<section tabIndex={0}')
    expect(realOut.get('src/features/sheets-print/sheet-view.tsx') ?? '').toBe('')
  })
})

describe('RM10 navigator.mediaDevices in one file only, and a muted video only', () => {
  test('navigator.mediaDevices fails no-restricted-globals in any other file', () => {
    for (const path of CAMERA_OTHER_FILES) {
      expect(outOf(path), path).toContain('no-restricted-globals')
      expect(outOf(path), path).toContain("'navigator'")
    }
  })
  test('window.navigator is still restricted', () => {
    expect(outOf(WIN_NAV)).toContain("'window.navigator' is restricted")
  })
  test('the real camera.ts passes lint', () => {
    expect(realOut.get('src/features/resume/camera.ts') ?? '').toBe('')
  })
  test('the lift in vite.config.ts names NAVIGATOR_FILES and removes navigator only', () => {
    const config = readFileSync('vite.config.ts', 'utf8')
    expect(config).not.toMatch(/src\/features\/resume\/camera\.ts/)
    expect(config).not.toMatch(/src\/design\/primitives\/motion\/device-signals\.ts/)
    expect(config).toContain("import { NAVIGATOR_FILES, PRIVATE_SAVE_FILE } from './scripts/source-bans.ts'")
    expect(config.match(/Object\.keys\(NAVIGATOR_FILES\)/g)).toHaveLength(1)
    const lift = /files: NAVIGATOR_LIFTED_FILES[\s\S]*?\n {6}\},/.exec(config)?.[0] ?? ''
    expect(lift).toContain("BANNED_GLOBALS.filter((banned) => banned !== 'navigator')")
    expect(lift.match(/'navigator'/g)).toHaveLength(1)
    expect(config.match(/NAVIGATOR_LIFTED_FILES/g)).toHaveLength(2)
  })
  test('a video with no muted attribute fails jsx-a11y/media-has-caption, and a muted one passes it', () => {
    expect(outOf(VIDEO_BARE)).toContain('media-has-caption')
    expect(outOf(VIDEO_MUTED)).not.toContain('media-has-caption')
  })
})

describe('MX4 and MX5 navigator in device-signals.ts only, with every other form restricted', () => {
  const SIGNALS = 'src/design/primitives/motion/device-signals.ts'
  test('navigator fails no-restricted-globals in every other file', () => {
    for (const path of SIGNALS_OTHER_FILES) {
      expect(outOf(path), path).toContain('no-restricted-globals')
      expect(outOf(path), path).toContain("'navigator'")
    }
  })
  test('holders of navigator are restricted', () => {
    for (const { holder, path } of NAV_HOLDERS) {
      expect(outOf(path), holder).toMatch(/restricted/)
    }
  })
  test('clientInformation fails lint everywhere', () => {
    for (const path of CLIENT_INFO_FILES) {
      expect(outOf(path), path).toContain('no-restricted-globals')
      expect(outOf(path), path).toContain("'clientInformation'")
    }
    for (const { holder, path } of CLIENT_INFO_HOLDERS) {
      expect(outOf(path), holder).toMatch(/restricted/)
    }
  })
  test('real device-signals.ts passes lint and reads only its three navigator properties', () => {
    expect(realOut.get(SIGNALS) ?? '').toBe('')
    const text = readFileSync(SIGNALS, 'utf8')
    const forms = [...text.matchAll(/\bnavigator\b[^\n]{0,24}/g)].map((match) => match[0].replace(/[^\w.].*$/, ''))
    expect([...new Set(forms)].toSorted()).toEqual([
      'navigator.connection',
      'navigator.deviceMemory',
      'navigator.hardwareConcurrency',
    ])
  })
})

describe('pen-test dynamic code execution bans (row S2)', () => {
  test('S2 new Function, string setTimeout and indirect eval fail vp lint', () => {
    expect(outOf(S2_FN)).toMatch(/no-implied-eval|no-restricted-globals/)
    expect(outOf(S2_TIMER)).toContain('no-implied-eval')
    expect(outOf(S2_EVAL)).toMatch(/no-eval|no-restricted-globals/)
  })
})

describe('private-save narrow lint lift (PRIVATE-SAVE.md)', () => {
  test('localStorage and sessionStorage fail Oxlint in sibling private-save files, real encrypted-plan.ts passes, and app.config.ts is in SCRIPT_FILES', () => {
    for (const path of PRIVATE_SAVE_OTHER_FILES) {
      expect(outOf(path), path).toContain('no-restricted-globals')
      expect(outOf(path), path).toContain("'localStorage'")
    }
    expect(outOf(PRIVATE_SAVE_SESSION)).toContain("'sessionStorage'")
    expect(realOut.get('src/app/private-save/encrypted-plan.ts') ?? '').toBe('')
    const config = readFileSync('vite.config.ts', 'utf8')
    expect(config).toMatch(/SCRIPT_FILES\s*=\s*\[\s*'app\.config\.ts'/)
  })
})
