// scripts/planted-violations.test.ts
// Plants each Oxlint-held form in a file named zz-planted.*, expects vp lint to fail on that rule, and deletes the file.
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { describe, expect, test } from 'vite-plus/test'

function lint(path: string, text: string): { status: number | null; output: string } {
  mkdirSync(dirname(path), { recursive: true })
  try {
    writeFileSync(path, text)
    const result = spawnSync('vp', ['lint', path], { encoding: 'utf8' })
    return { status: result.status, output: `${result.stdout}${result.stderr}` }
  } finally {
    rmSync(path, { force: true })
    try {
      rmdirSync(dirname(path))
    } catch {
      // the folder is not empty, so it is real
    }
  }
}

const PLANTED = 'src/ui/zz-planted.ts'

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

describe('group 1: banned global names are held by Oxlint', () => {
  for (const [id, name, bare] of groupOne) {
    test(`${id} ${name}, bare form`, () => {
      const result = lint(PLANTED, `${bare}\n`)
      expect(result.status).not.toBe(0)
      expect(result.output).toContain(`no-restricted-globals`)
      expect(result.output).toContain(`'${name}'`)
    })
    test(`${id} ${name}, window form`, () => {
      const result = lint(PLANTED, `window.${name}\n`)
      expect(result.status).not.toBe(0)
      expect(result.output).toContain(`'window.${name}' is restricted`)
    })
  }
  test('B19 window.open', () => {
    const result = lint(PLANTED, "window.open('/a')\n")
    expect(result.status).not.toBe(0)
    expect(result.output).toContain("'window.open' is restricted")
  })
})

describe('B34 history, location and navigation outside the shell', () => {
  const text = "history.pushState({}, '')\nlocation.assign('/a')\n"
  test('caught outside the shell', () => {
    const result = lint('src/ui/screens/zz-planted.ts', text)
    expect(result.status).not.toBe(0)
    expect(result.output).toContain("Unexpected use of 'history'")
    expect(result.output).toContain("Unexpected use of 'location'")
  })
  test('window forms are caught outside the shell', () => {
    const result = lint(
      'src/ui/screens/zz-planted.ts',
      "window.history.pushState({}, '')\nwindow.location.assign('/a')\n",
    )
    expect(result.output).toContain("'window.history' is restricted")
    expect(result.output).toContain("'window.location' is restricted")
  })
  test('the same text in another shell file is now caught by B34 (PS-05), while real history.ts passes', () => {
    const planted = lint('src/ui/shell/zz-planted.ts', text)
    expect(planted.status).not.toBe(0)
    expect(planted.output).toContain("Unexpected use of 'history'")
    expect(planted.output).toContain("Unexpected use of 'location'")
    const real = spawnSync('vp', ['lint', 'src/ui/shell/history.ts'], { encoding: 'utf8' })
    expect(real.status, `${real.stdout}${real.stderr}`).toBe(0)
  })
})

describe('review fixes: other script extensions and aliased holders', () => {
  for (const ext of ['mts', 'cts', 'js', 'jsx', 'mjs', 'cjs']) {
    test(`a ${ext} file under src is linted with the group 1 bans`, () => {
      const result = lint(`src/ui/screens/zz-planted.${ext}`, "localStorage.setItem('k', 'v')\n")
      expect(result.status).not.toBe(0)
      expect(result.output).toContain("Unexpected use of 'localStorage'")
    })
  }
  for (const holder of ['self', 'globalThis', 'top', 'parent', 'frames']) {
    test(`B2x the holder ${holder} is banned outside the shell`, () => {
      const result = lint(PLANTED, `const w = ${holder}\nexport { w }\n`)
      expect(result.status).not.toBe(0)
      expect(result.output).toContain(`Unexpected use of '${holder}'`)
    })
  }
  test('B2x the holder window is banned in the logic packages', () => {
    const result = lint('src/packages/sheets/zz-planted.ts', 'const w = window\nexport { w }\n')
    expect(result.status).not.toBe(0)
    expect(result.output).toContain("Unexpected use of 'window'")
  })
  test('B window is now restricted in generic src/ui files (PS-05), while real print files pass', () => {
    const generic = lint(PLANTED, 'window.print()\n')
    expect(generic.status).not.toBe(0)
    expect(generic.output).toContain("Unexpected use of 'window'")
    const banned = lint(PLANTED, 'window.localStorage\n')
    expect(banned.output).toContain("'window.localStorage' is restricted")
    for (const file of ['src/ui/screens/week-sheet/week-sheet.tsx', 'src/ui/screens/preview/preview.tsx']) {
      const real = spawnSync('vp', ['lint', file], { encoding: 'utf8' })
      expect(real.status, `${file}: ${real.stdout}${real.stderr}`).toBe(0)
    }
  })
  test('E a local variable named top is not the global', () => {
    const result = lint(PLANTED, 'const top = [1, 2, 3]\nexport const first = top[0]\n')
    expect(result.output).not.toContain('restricted')
  })
  test('PS-05 arbitrary shell files cannot use window or other holders, while real listener files pass', () => {
    for (const holder of ['window', 'self', 'globalThis', 'top', 'parent', 'frames']) {
      const result = lint('src/ui/shell/zz-planted.ts', `const w = ${holder}\nexport { w }\n`)
      expect(result.status, holder).not.toBe(0)
      expect(result.output, holder).toContain(`Unexpected use of '${holder}'`)
    }
    for (const file of ['src/ui/shell/history.ts', 'src/ui/shell/leave-rules.ts', 'src/ui/shell/lock-on-print.ts']) {
      const real = spawnSync('vp', ['lint', file], { encoding: 'utf8' })
      expect(real.status, `${file}: ${real.stdout}${real.stderr}`).toBe(0)
    }
  })
  test('PS-05 newly banned globals and document properties fail lint, while guide-fonts.ts may use FontFace', () => {
    for (const [name, code] of [
      ['opener', 'export const o = opener\n'],
      ['open', "open('/x')\n"],
      ['postMessage', "postMessage('x', '*')\n"],
      ['MessageChannel', 'export const c = new MessageChannel()\n'],
      ['Audio', "export const a = new Audio('/x')\n"],
      ['FontFace', "export const f = new FontFace('a', 'url(/x)')\n"],
      ['DOMParser', 'export const d = new DOMParser()\n'],
      ['Function', "export const fn = Function('return 1')\n"],
      ['ReportingObserver', 'export const r = ReportingObserver\n'],
    ] as const) {
      const result = lint(PLANTED, code)
      expect(result.status, name).not.toBe(0)
      expect(result.output, name).toContain(`Unexpected use of '${name}'`)
    }
    for (const prop of ['cookie', 'defaultView', 'write', 'writeln']) {
      const result = lint(PLANTED, `export const v = document.${prop}\n`)
      expect(result.status, prop).not.toBe(0)
      expect(result.output, prop).toContain(`'document.${prop}' is restricted`)
    }
    const guideFonts = spawnSync('vp', ['lint', 'src/ui/guide/guide-fonts.ts'], { encoding: 'utf8' })
    expect(guideFonts.status, `${guideFonts.stdout}${guideFonts.stderr}`).toBe(0)
  })
})

const planted = (tag: string) =>
  `import type { ReactElement } from 'react'\nexport function Planted(): ReactElement {\n  return <${tag} tabIndex={0} aria-label="x">x</${tag}>\n}\n`

describe('tabIndex 0 is allowed on a section in the sheet view and nowhere else', () => {
  for (const tag of ['div', 'p', 'section']) {
    test(`${tag} in another file fails`, () => {
      const result = lint('src/ui/zz-planted.tsx', planted(tag))
      expect(result.status).not.toBe(0)
      expect(result.output).toContain('no-noninteractive-tabindex')
    })
  }
  test('the sheet view, which has a section with a tab stop, passes', () => {
    expect(readFileSync('src/ui/parts/sheet-view.tsx', 'utf8')).toContain('<section tabIndex={0}')
    const result = spawnSync('vp', ['lint', 'src/ui/parts/sheet-view.tsx'], { encoding: 'utf8' })
    expect(`${result.stdout}${result.stderr}`).not.toContain('no-noninteractive-tabindex')
    expect(result.status).toBe(0)
  })
})

describe('RM10 navigator.mediaDevices in one file only, and a muted video only (ticket 60, stage D)', () => {
  const MEDIA = 'const stream = await navigator.mediaDevices.getUserMedia({ video: true })\nexport { stream }\n'
  test('navigator.mediaDevices fails no-restricted-globals in any other file, beside camera.ts or far away', () => {
    for (const path of [
      'src/ui/screens/continue/zz-planted.ts',
      'src/ui/screens/continue/zz-planted.tsx',
      'src/ui/screens/continue/camera-planted.ts',
      'src/ui/parts/zz-planted.ts',
      'src/ui/shell/zz-planted.ts',
      'src/zz-planted.ts',
    ]) {
      const result = lint(path, MEDIA)
      expect(result.status, path).not.toBe(0)
      expect(result.output, path).toContain('no-restricted-globals')
      expect(result.output, path).toContain("'navigator'")
    }
  })
  test('window.navigator is still restricted, so the one file cannot reach it by a holder either', () => {
    const result = lint(PLANTED, 'const media = window.navigator.mediaDevices\nexport { media }\n')
    expect(result.status).not.toBe(0)
    expect(result.output).toContain("'window.navigator' is restricted")
  })
  test('the real camera.ts passes lint, which is the lift working on its one file', () => {
    const result = spawnSync('vp', ['lint', 'src/ui/screens/continue/camera.ts'], { encoding: 'utf8' })
    const output = `${result.stdout}${result.stderr}`
    expect(output).not.toContain('no-restricted-globals')
    expect(result.status, output).toBe(0)
  })
  test('the lift in vite.config.ts names the files of the allowed-files table, and removes navigator and nothing else', () => {
    const config = readFileSync('vite.config.ts', 'utf8')
    // The files are named once, in the table of scripts/source-bans.ts, and the config reads that table.
    expect(config).not.toMatch(/src\/ui\/screens\/continue\/camera\.ts/)
    expect(config).not.toMatch(/src\/ui\/motion\/device-signals\.ts/)
    expect(config).toContain("import { NAVIGATOR_FILES, PRIVATE_SAVE_FILE } from './scripts/source-bans.ts'")
    expect(config.match(/Object\.keys\(NAVIGATOR_FILES\)/g)).toHaveLength(1)
    const lift = /files: NAVIGATOR_LIFTED_FILES[\s\S]*?\n {6}\},/.exec(config)?.[0] ?? ''
    expect(lift).toContain("BANNED_GLOBALS.filter((banned) => banned !== 'navigator')")
    expect(lift.match(/'navigator'/g)).toHaveLength(1)
    expect(config.match(/NAVIGATOR_LIFTED_FILES/g)).toHaveLength(2)
  })
  test('a video with no muted attribute fails jsx-a11y/media-has-caption, and a muted one passes it', () => {
    const bare = lint(
      'src/ui/screens/continue/zz-planted.tsx',
      'export function Planted() {\n  return <video aria-label="x" />\n}\n',
    )
    expect(bare.status).not.toBe(0)
    expect(bare.output).toContain('media-has-caption')
    const muted = lint(
      'src/ui/screens/continue/zz-planted.tsx',
      'export function Planted() {\n  return <video aria-label="x" muted playsInline />\n}\n',
    )
    expect(muted.output).not.toContain('media-has-caption')
  })
})

describe('MX4 and MX5 navigator in the signals file only, with every other form restricted (ticket 62, stage 2)', () => {
  const SIGNALS = 'src/ui/motion/device-signals.ts'
  const OWN = 'const link = navigator.connection\nexport { link }\n'
  test('navigator fails no-restricted-globals in every other file, beside device-signals.ts or far away', () => {
    for (const path of [
      'src/ui/motion/zz-planted.ts',
      'src/ui/motion/zz-planted.tsx',
      'src/ui/motion/device-signals-planted.ts',
      'src/ui/motion/device-signals.planted.ts',
      'src/ui/screens/continue/zz-planted.ts',
      'src/ui/parts/zz-planted.ts',
      'src/ui/shell/zz-planted.ts',
      'src/zz-planted.ts',
    ]) {
      const result = lint(path, OWN)
      expect(result.status, path).not.toBe(0)
      expect(result.output, path).toContain('no-restricted-globals')
      expect(result.output, path).toContain("'navigator'")
    }
  })
  test('the holders of navigator are still restricted, so the one file cannot reach it by an alias of the page', () => {
    for (const holder of ['window', 'globalThis', 'self']) {
      const result = lint(PLANTED, `const link = ${holder}.navigator.connection\nexport { link }\n`)
      expect(result.status, holder).not.toBe(0)
      expect(result.output, holder).toMatch(/restricted/)
    }
  })
  test('clientInformation, the navigator under another name, fails lint in other files (the two files of the table are held by B17 in source-bans.test.ts; the lint helper deletes its file, so it never plants over a real one)', () => {
    for (const path of ['src/ui/motion/zz-planted.ts', 'src/ui/screens/continue/zz-planted.ts', 'src/zz-planted.ts']) {
      const result = lint(path, 'const link = clientInformation.connection\nexport { link }\n')
      expect(result.status, path).not.toBe(0)
      expect(result.output, path).toContain('no-restricted-globals')
      expect(result.output, path).toContain("'clientInformation'")
    }
  })
  test('window.clientInformation and the other holders fail lint', () => {
    for (const holder of ['window', 'globalThis', 'self']) {
      const result = lint(PLANTED, `const link = ${holder}.clientInformation.connection\nexport { link }\n`)
      expect(result.status, holder).not.toBe(0)
      expect(result.output, holder).toMatch(/restricted/)
    }
  })
  test('the real device-signals.ts passes lint, which is the lift working on its one file', () => {
    const result = spawnSync('vp', ['lint', SIGNALS], { encoding: 'utf8' })
    const output = `${result.stdout}${result.stderr}`
    expect(output).not.toContain('no-restricted-globals')
    expect(result.status, output).toBe(0)
  })
  test('the file reads no property of navigator but its three, by the scan the lint rule hands the line to', () => {
    const text = readFileSync(SIGNALS, 'utf8')
    const forms = [...text.matchAll(/\bnavigator\b[^\n]{0,24}/g)].map((match) => match[0].replace(/[^\w.].*$/, ''))
    expect([...new Set(forms)].toSorted()).toEqual([
      'navigator.connection',
      'navigator.deviceMemory',
      'navigator.hardwareConcurrency',
    ])
  })
})

describe('pen-test dynamic code execution bans (ticket 37, row S2)', () => {
  test('S2 new Function, string setTimeout and indirect eval fail vp lint', () => {
    const fn = lint(PLANTED, "export const f = new Function('return 1')\n")
    expect(fn.status).not.toBe(0)
    expect(fn.output).toMatch(/no-implied-eval|no-restricted-globals/)

    const timer = lint(PLANTED, "setTimeout('window.x = 1', 10)\n")
    expect(timer.status).not.toBe(0)
    expect(timer.output).toContain('no-implied-eval')

    const indirect = lint(PLANTED, "export const v = (0, eval)('1')\n")
    expect(indirect.status).not.toBe(0)
    expect(indirect.output).toMatch(/no-eval|no-restricted-globals/)
  })
})

describe('private-save narrow lint lift (PRIVATE-SAVE.md)', () => {
  test('localStorage fails Oxlint in sibling private-save files and everywhere else, while real encrypted-plan.ts passes', () => {
    for (const path of [
      'src/ui/private-save/zz-planted.ts',
      'src/ui/private-save/zz-planted.tsx',
      'src/ui/guide/zz-planted.ts',
    ]) {
      const result = lint(path, "export const v = localStorage.getItem('plan_vault_v1')\n")
      expect(result.status, path).not.toBe(0)
      expect(result.output, path).toContain('no-restricted-globals')
      expect(result.output, path).toContain("'localStorage'")
    }
    const real = spawnSync('vp', ['lint', 'src/ui/private-save/encrypted-plan.ts'], { encoding: 'utf8' })
    expect(real.status, `${real.stdout}${real.stderr}`).toBe(0)
  })
})
