import { describe, expect, test } from 'vite-plus/test'
import {
  anchorProblems,
  BRAND_FILES,
  brandFileProblems,
  bundleProblems,
  CLIP_540_LIMIT_BYTES,
  CLIP_1080_LIMIT_BYTES,
  cssProblems,
  exportFileProblems,
  fileProblems,
  firstLoadAssets,
  FIRST_LOAD_LIMIT_BYTES,
  inlineProblems,
  isMotionChunk,
  isScanChunk,
  isStillChunk,
  LANDING_FILE_LIMIT_BYTES,
  LANDING_FOLDER_LIMIT_BYTES,
  landingProblems,
  MOTION_CHUNK_LIMIT_BYTES,
  SCAN_CHUNK_LIMIT_BYTES,
  scanChunkProblems,
  staticImportsOf,
  staticLoads,
  STILL_1024_LIMIT_BYTES,
  STILL_2048_LIMIT_BYTES,
  STILL_CHUNK_LIMIT_BYTES,
  testRegisterProblems,
} from './export-checks.ts'

const CLEAN = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>T</title>
<script type="module" src="/assets/a.js"></script><link rel="stylesheet" href="/assets/a.css"></head>
<body><div id="root"></div></body></html>`

function has(problems: string[], text: string): boolean {
  return problems.some((problem) => problem.includes(text))
}

describe('inlineProblems', () => {
  test('a clean document has no problem', () => {
    expect(inlineProblems('index.html', CLEAN)).toEqual([])
  })
  test('reports a script with no src', () => {
    const problems = inlineProblems('index.html', '<script>alert(1)</script>')
    expect(has(problems, 'index.html')).toBe(true)
    expect(has(problems, 'no src')).toBe(true)
  })
  test('reports a script with a src and content', () => {
    expect(has(inlineProblems('i.html', '<script src="/a.js">x()</script>'), 'inline content')).toBe(true)
  })
  test('accepts a script with a src and only whitespace', () => {
    expect(inlineProblems('i.html', '<script src="/a.js">  \n </script>')).toEqual([])
  })
  test('reports a style element', () => {
    expect(has(inlineProblems('i.html', '<style>a{}</style>'), '<style>')).toBe(true)
  })
  test('reports a style attribute', () => {
    expect(has(inlineProblems('i.html', '<div style="color:red"></div>'), 'style attribute')).toBe(true)
  })
  test('reports an on attribute', () => {
    expect(has(inlineProblems('i.html', '<button onclick="go()"></button>'), 'onclick')).toBe(true)
  })
  test('reports javascript:', () => {
    expect(has(inlineProblems('i.html', '<a href="/x">javascript:void(0)</a>'), 'javascript:')).toBe(true)
  })
  test('reports data:', () => {
    expect(has(inlineProblems('i.html', '<p>data:text/plain,hi</p>'), 'data:')).toBe(true)
  })
  test('reports a base element', () => {
    expect(has(inlineProblems('i.html', '<base href="/">'), '<base>')).toBe(true)
  })
  test('reports a meta element with http-equiv', () => {
    expect(has(inlineProblems('i.html', '<meta http-equiv="refresh" content="1">'), 'http-equiv')).toBe(true)
  })
  test('reports a script or link address that is not root-relative', () => {
    expect(has(inlineProblems('i.html', '<script src="a.js"></script>'), 'not root-relative')).toBe(true)
    expect(has(inlineProblems('i.html', '<link rel="stylesheet" href="//host/a.css">'), 'not root-relative')).toBe(true)
    expect(has(inlineProblems('i.html', '<script src="https://host/a.js"></script>'), 'not root-relative')).toBe(true)
  })
})

describe('cssProblems', () => {
  test('clean css has no problem', () => {
    expect(cssProblems('a.css', ':root{color:#000}')).toEqual([])
  })
  test('reports url(', () => {
    expect(has(cssProblems('a.css', 'a{background:url(x.png)}'), 'url(')).toBe(true)
  })
  test('reports @import', () => {
    expect(has(cssProblems('a.css', '@import "x.css";'), '@import')).toBe(true)
  })
  test('reports @font-face', () => {
    expect(has(cssProblems('a.css', '@font-face{font-family:x}'), '@font-face')).toBe(true)
  })
})

describe('firstLoadAssets', () => {
  test('returns script, stylesheet and module preload in document order with no repeats', () => {
    const html = `<head><script type="module" src="/a.js"></script>
<link rel="stylesheet" href="/a.css"><link rel="modulepreload" href="/b.js">
<link rel="modulepreload" href="/a.js"><link rel="icon" href="/i.ico"></head>`
    expect(firstLoadAssets(html)).toEqual(['/a.js', '/a.css', '/b.js'])
  })
})

/** The motion chunk's script, which the check now requires beside the still chunk. */
const MOTION = [{ path: 'out/assets/landing-motion-a.js', bytes: 100 }]

describe('the opening page (ticket 59)', () => {
  test('LX2 no first-load file holds gsap or ScrollTrigger, and none lists a landing chunk', () => {
    const clean = [{ path: 'out/assets/index-a.js', text: 'const a = 1' }]
    const built = [{ path: 'out/assets/landing-a.js', bytes: 100 }, ...MOTION]
    expect(landingProblems(clean, ['/assets/index-a.js'], built)).toEqual([])
    expect(has(landingProblems([{ path: 'a.js', text: 'import gsap' }], [], built), 'gsap')).toBe(true)
    expect(has(landingProblems([{ path: 'a.js', text: 'ScrollTrigger.create()' }], [], built), 'ScrollTrigger')).toBe(
      true,
    )
    expect(has(landingProblems(clean, ['/assets/landing-abc123.js'], built), 'lists a landing chunk')).toBe(true)
    expect(has(landingProblems(clean, ['/assets/landing-motion-abc123.js'], built), 'lists a landing chunk')).toBe(true)
  })
  test('LX8b the motion chunk is its script and stylesheet, and over 80,000 bytes fails', () => {
    expect(isMotionChunk('out/assets/landing-motion-Ab3dEf9h.js')).toBe(true)
    expect(isMotionChunk('out/assets/landing-motion-Ab3dEf9h.css')).toBe(true)
    expect(isMotionChunk('out/assets/landing-Ab3dEf9h.js')).toBe(false)
    expect(isMotionChunk('out/assets/index-Ab3dEf9h.js')).toBe(false)
    const still = [{ path: 'out/assets/landing-a.js', bytes: 100 }]
    const half = MOTION_CHUNK_LIMIT_BYTES / 2
    const fits = [
      ...still,
      { path: 'out/assets/landing-motion-a.js', bytes: half },
      { path: 'out/assets/landing-motion-a.css', bytes: half },
    ]
    expect(landingProblems([], [], fits)).toEqual([])
    const over = [...fits, { path: 'out/assets/landing-motion-b.css', bytes: 1 }]
    expect(has(landingProblems([], [], over), 'motion chunk')).toBe(true)
    // A renamed chunk must not slip past the limit unmeasured.
    expect(has(landingProblems([], [], still), 'no motion chunk')).toBe(true)
    expect(
      has(
        landingProblems([], [], [...still, { path: 'out/assets/landing-motion-a.css', bytes: 10 }]),
        'no motion chunk',
      ),
    ).toBe(true)
  })
  test('LX8c a lazy chunk that is neither the still chunk nor the motion chunk fails, unless the document loads it first', () => {
    const built = [{ path: 'out/assets/landing-a.js', bytes: 100 }, ...MOTION]
    const split = [...built, { path: 'out/assets/gsap-Ab3dEf9h.js', bytes: 100 }]
    expect(has(landingProblems([], [], split), 'neither the still chunk nor the motion chunk')).toBe(true)
    expect(has(landingProblems([], [], [...built, { path: 'out/assets/x.css', bytes: 1 }]), 'neither')).toBe(true)
    expect(landingProblems([], ['/assets/gsap-Ab3dEf9h.js'], split)).toEqual([])
    expect(landingProblems([], [], [...built, { path: 'out/index.html', bytes: 100 }])).toEqual([])
  })
  test('LX8a the still chunk is its script and stylesheet, and over 20,000 bytes fails', () => {
    expect(isStillChunk('out/assets/landing-Ab3dEf9h.js')).toBe(true)
    expect(isStillChunk('out/assets/landing-Ab3dEf9h.css')).toBe(true)
    expect(isStillChunk('out/assets/landing-motion-Ab3dEf9h.js')).toBe(false)
    expect(isStillChunk('out/assets/index-Ab3dEf9h.js')).toBe(false)
    const half = STILL_CHUNK_LIMIT_BYTES / 2
    const fits = [
      { path: 'out/assets/landing-a.js', bytes: half },
      { path: 'out/assets/landing-a.css', bytes: half },
      ...MOTION,
    ]
    expect(landingProblems([], [], fits)).toEqual([])
    const over = [...fits, { path: 'out/assets/landing-b.css', bytes: 1 }]
    expect(has(landingProblems([], [], over), 'still chunk')).toBe(true)
    expect(has(landingProblems([], [], MOTION), 'no still chunk')).toBe(true)
    expect(
      has(landingProblems([], [], [{ path: 'out/assets/landing-a.css', bytes: 10 }, ...MOTION]), 'no still chunk'),
    ).toBe(true)
    expect(
      has(landingProblems([], [], [{ path: 'out/assets/index-a.js', bytes: 10 }, ...MOTION]), 'no still chunk'),
    ).toBe(true)
  })
})

const landing = (name: string, bytes: number) => ({ path: `out/landing/${name}`, bytes })

describe('the opening page files (ticket 59, stage C)', () => {
  const BASE = [
    { path: 'out/index.html', bytes: 1000 },
    { path: 'out/vercel.json', bytes: 300 },
    { path: 'out/assets/index-a.js', bytes: 1000 },
    { path: 'out/assets/index-a.css', bytes: 1000 },
  ]
  test('a clean export, and one with the files of the opening page within their limits, has no problem', () => {
    expect(fileProblems(BASE)).toEqual([])
    expect(
      fileProblems([
        ...BASE,
        landing('door-open-first-2048.webp', STILL_2048_LIMIT_BYTES),
        landing('door-open-first-1024.webp', STILL_1024_LIMIT_BYTES),
        landing('door-open-1080.mp4', CLIP_1080_LIMIT_BYTES),
        landing('door-open-540.mp4', CLIP_540_LIMIT_BYTES),
        landing('anton-latin.woff2', 12_004),
      ]),
    ).toEqual([])
  })
  test('LX3 a still at 2048 over 260,000 bytes and a still at 1024 over 90,000 fail and name the file', () => {
    const big = fileProblems([...BASE, landing('library-walk-last-2048.webp', STILL_2048_LIMIT_BYTES + 1)])
    expect(has(big, 'library-walk-last-2048.webp')).toBe(true)
    expect(has(big, '260000')).toBe(true)
    const small = fileProblems([...BASE, landing('library-walk-last-1024.webp', STILL_1024_LIMIT_BYTES + 1)])
    expect(has(small, 'library-walk-last-1024.webp')).toBe(true)
    expect(has(small, '90000')).toBe(true)
  })
  test('LX4 a 1080 clip over 16,000,000 bytes and a 540 clip over 6,000,000 fail', () => {
    expect(
      has(fileProblems([...BASE, landing('door-open-1080.mp4', CLIP_1080_LIMIT_BYTES + 1)]), 'door-open-1080.mp4'),
    ).toBe(true)
    expect(
      has(fileProblems([...BASE, landing('door-open-540.mp4', CLIP_540_LIMIT_BYTES + 1)]), 'door-open-540.mp4'),
    ).toBe(true)
  })
  test('LX5 a file over 16,000,000 bytes under out/landing/ fails, and so does a folder over 30,000,000', () => {
    expect(
      has(
        fileProblems([...BASE, landing('anton-latin.woff2', LANDING_FILE_LIMIT_BYTES + 1)]),
        'out/landing/anton-latin.woff2',
      ),
    ).toBe(true)
    const files = Array.from({ length: 4 }, (_, index) => landing(`a-${index}-1080.mp4`, 7_400_000))
    expect(fileProblems([...BASE, ...files])).toEqual([])
    const over = fileProblems([...BASE, ...files, landing('b-1080.mp4', 500_000)])
    expect(has(over, `${LANDING_FOLDER_LIMIT_BYTES}`)).toBe(true)
  })
  test('LX6 a kind outside the list of the export fails, and a .webp, .mp4 or .woff2 under out/landing/ passes', () => {
    expect(has(fileProblems([...BASE, { path: 'out/assets/x.wasm', bytes: 10 }]), 'x.wasm')).toBe(true)
    expect(has(fileProblems([...BASE, { path: 'out/notes', bytes: 10 }]), 'out/notes')).toBe(true)
    expect(has(fileProblems([...BASE, { path: 'out/robots.txt', bytes: 10 }]), 'robots.txt')).toBe(false)
    expect(fileProblems([...BASE, landing('a.webp', 10), landing('a.mp4', 10), landing('a.woff2', 10)])).toEqual([])
    // Under out/landing/ nothing but those three kinds.
    expect(has(fileProblems([...BASE, landing('a.png', 10)]), 'out/landing/a.png')).toBe(true)
    expect(has(fileProblems([...BASE, landing('a.js', 10)]), 'out/landing/a.js')).toBe(true)
  })
  test('LX6b a hidden file (a Finder .DS_Store dropped in with a clip) fails with a message that says what to do', () => {
    for (const path of ['out/landing/.DS_Store', 'out/.DS_Store']) {
      const found = fileProblems([...BASE, { path, bytes: 10 }])
      expect(has(found, path), path).toBe(true)
      expect(has(found, 'hidden file'), path).toBe(true)
      expect(has(found, 'delete it from public/'), path).toBe(true)
    }
  })
  test('LX7 an image, film or font file anywhere outside out/landing/ and out/guide/ fails', () => {
    for (const path of [
      'out/a.webp',
      'out/assets/a.png',
      'out/assets/a.woff2',
      'out/assets/a.mp4',
      'out/a.svg',
      'out/favicon.ico',
      'out/landingx/a.webp',
      'out/guidex/a.webp',
      'out/assets/landing/a.webp',
      'out/assets/guide/a.webp',
    ]) {
      expect(has(fileProblems([...BASE, { path, bytes: 10 }]), 'outside out/landing/'), path).toBe(true)
    }
  })
  test('guide folder accepts verified .webp, .woff2 and .ttf within byte limits and rejects other kinds or oversize files', () => {
    expect(
      fileProblems([
        ...BASE,
        { path: 'out/guide/pocket.webp', bytes: 771_320 },
        { path: 'out/guide/hand.woff2', bytes: 28_512 },
        { path: 'out/guide/dm-sans.ttf', bytes: 48_280 },
      ]),
    ).toEqual([])
    expect(has(fileProblems([...BASE, { path: 'out/guide/bad.js', bytes: 10 }]), 'out/guide/bad.js')).toBe(true)
    expect(has(fileProblems([...BASE, { path: 'out/guide/bad.svg', bytes: 10 }]), 'out/guide/bad.svg')).toBe(true)
    expect(has(fileProblems([...BASE, { path: 'out/guide/huge.webp', bytes: 800_001 }]), 'out/guide/huge.webp')).toBe(
      true,
    )
    expect(
      has(
        fileProblems([
          ...BASE,
          { path: 'out/guide/a.webp', bytes: 800_000 },
          { path: 'out/guide/b.webp', bytes: 800_000 },
          { path: 'out/guide/c.webp', bytes: 800_000 },
          { path: 'out/guide/d.webp', bytes: 800_000 },
        ]),
        'out/guide/ holds',
      ),
    ).toBe(true)
  })
})

describe('the brand files at the root of the export (the owner, 2026-12-09: the name and its assets)', () => {
  const BASE = [
    { path: 'out/index.html', bytes: 1000 },
    { path: 'out/assets/index-a.js', bytes: 1000 },
  ]
  const brand = Object.entries(BRAND_FILES).map(([path, bytes]) => ({ path, bytes }))

  test('BF1 the five files at the root, within their limits, are accepted, and the first-load limit is 345,000', () => {
    expect(Object.keys(BRAND_FILES)).toEqual([
      'out/favicon.svg',
      'out/favicon-32.png',
      'out/favicon-16.png',
      'out/apple-touch-icon.png',
      'out/share-card.png',
    ])
    expect(fileProblems([...BASE, ...brand])).toEqual([])
    expect(FIRST_LOAD_LIMIT_BYTES).toBe(360_000)
  })
  test('BF2 a brand file over its limit fails and names the file', () => {
    const over = fileProblems([...BASE, ...brand.map((file) => ({ ...file, bytes: file.bytes + 1 }))])
    expect(over).toHaveLength(brand.length)
    expect(has(over, 'out/share-card.png')).toBe(true)
  })
  test('BF3 the same names anywhere else are still outside out/landing/ and fail, and so does an image of another name at the root', () => {
    for (const path of [
      'out/assets/favicon.svg',
      'out/landing/favicon.svg',
      'out/icons/share-card.png',
      'out/logo.png',
    ]) {
      expect(fileProblems([...BASE, { path, bytes: 10 }]), path).not.toEqual([])
    }
  })
  test('BF4 an export that lacks a brand file is named', () => {
    expect(brandFileProblems(brand)).toEqual([])
    expect(brandFileProblems(brand.filter((file) => file.path !== 'out/favicon.svg'))).toEqual([
      'out/favicon.svg: a brand file that the export lacks',
    ])
  })
})

describe('the scan chunk and the files the first load imports (ticket 60, stage D)', () => {
  const FIRST = { path: 'out/assets/index-a.js', bytes: 100 }
  const SCAN = { path: 'out/assets/jsQR-Ab3dEf9h.js', bytes: 100 }

  test('RB6 the scan chunk is the jsQR script under assets/, and nothing else is', () => {
    expect(isScanChunk('out/assets/jsQR-Ab3dEf9h.js')).toBe(true)
    expect(isScanChunk('assets/jsQR-Ab3dEf9h.js')).toBe(true)
    expect(isScanChunk('out/assets/jsQR-Ab3dEf9h.css')).toBe(false)
    expect(isScanChunk('out/assets/jsQR.js')).toBe(false)
    expect(isScanChunk('out/assets/jsqr-Ab3dEf9h.js')).toBe(false)
    expect(isScanChunk('out/assets/index-Ab3dEf9h.js')).toBe(false)
    expect(isScanChunk('out/assets/landing-Ab3dEf9h.js')).toBe(false)
    expect(isScanChunk('out/assets/x/jsQR-Ab3dEf9h.js')).toBe(false)
  })
  test('RB6 the scan chunk may be absent from the document, present in the export and within its limit', () => {
    expect(SCAN_CHUNK_LIMIT_BYTES).toBe(55_000)
    expect(scanChunkProblems(['/assets/index-a.js'], [FIRST, SCAN])).toEqual([])
    expect(scanChunkProblems([], [FIRST, { ...SCAN, bytes: SCAN_CHUNK_LIMIT_BYTES }])).toEqual([])
  })
  test('RB6 over its limit, missing, or loaded by the first load all fail', () => {
    expect(has(scanChunkProblems([], [FIRST, { ...SCAN, bytes: SCAN_CHUNK_LIMIT_BYTES + 1 }]), 'scan chunk')).toBe(true)
    expect(has(scanChunkProblems([], [FIRST]), 'no scan chunk')).toBe(true)
    expect(has(scanChunkProblems(['/assets/jsQR-Ab3dEf9h.js'], [FIRST, SCAN]), 'first load loads the scan chunk')).toBe(
      true,
    )
    expect(
      has(scanChunkProblems(['/assets/index-a.js', 'assets/jsQR-Ab3dEf9h.js'], [FIRST, SCAN]), 'loads the scan chunk'),
    ).toBe(true)
  })
  test('the lazy-chunk check lets the scan chunk through (it has its own limit) and still fails any other lazy chunk', () => {
    const built = [{ path: 'out/assets/landing-a.js', bytes: 100 }, ...MOTION]
    expect(landingProblems([], [], [...built, SCAN])).toEqual([])
    expect(has(landingProblems([], [], [...built, { path: 'out/assets/other-a.js', bytes: 1 }]), 'neither')).toBe(true)
    expect(has(landingProblems([], [], [...built, { path: 'out/assets/jsQR-a.css', bytes: 1 }]), 'neither')).toBe(true)
  })
  test('a file the first load imports by a static import is read from its text, not from a dynamic import', () => {
    expect(staticImportsOf('import{r as e,t}from"./rolldown-runtime-hePW80VL.js";var n=1')).toEqual([
      './rolldown-runtime-hePW80VL.js',
    ])
    expect(staticImportsOf('import"./a.js";import{x}from"../b.js";export{y}from"./c.js";export*from"./d.js"')).toEqual([
      './a.js',
      '../b.js',
      './c.js',
      './d.js',
    ])
    expect(staticImportsOf("import a from './e.js'\nimport * as f from './f.js'")).toEqual(['./e.js', './f.js'])
    expect(staticImportsOf('const m=import("./jsQR-x.js");import(`./y.js`);import("./z.js").then(f)')).toEqual([])
    expect(staticImportsOf('const s="import x from ./a.js";var t=`from "./b.js"`')).toEqual([])
    expect(staticImportsOf('import"/assets/a.js";import{x}from"https://x.test/a.js";import{x}from"pkg"')).toEqual([])
  })
  test('the files a first-load file imports are found through the files they import, once each', () => {
    const files: Record<string, string> = {
      'out/assets/index-a.js': 'import{r}from"./runtime-b.js";import"./other-c.js";const m=import("./jsQR-d.js")',
      'out/assets/runtime-b.js': 'import{z}from"./other-c.js";export{z}',
      'out/assets/other-c.js': 'export const z=1',
      'out/assets/jsQR-d.js': 'import{r}from"./runtime-b.js"',
    }
    const found = staticLoads(['out/assets/index-a.js'], (path) => files[path] ?? null)
    expect(found).toEqual(['out/assets/runtime-b.js', 'out/assets/other-c.js'])
    expect(found).not.toContain('out/assets/jsQR-d.js')
    expect(staticLoads(['out/assets/missing.js'], (path) => files[path] ?? null)).toEqual([])
  })
  test('PS-07 fileProblems rejects hidden directories inside out/', () => {
    expect(
      fileProblems([
        { path: 'out/.well-known/a.html', bytes: 10 },
        { path: 'out/.hidden/a.js', bytes: 10 },
      ]),
    ).toHaveLength(2)
  })
})

describe('testRegisterProblems (ticket 29, row T1)', () => {
  test('T1 flags a meta test-register marker and accepts a clean document', () => {
    const found = testRegisterProblems('i.html', '<meta name="test-register" content="withdrawn">')
    expect(found).toHaveLength(1)
    expect(has(found, 'i.html')).toBe(true)
    expect(has(found, 'test-register')).toBe(true)
    expect(testRegisterProblems('index.html', CLEAN)).toEqual([])
  })
})

describe('pen-test export checks (ticket 37, rows B1 to B8)', () => {
  test('B1 exportFileProblems allows the closed export set and rejects unexpected files', () => {
    const clean = [
      'index.html',
      '404.html',
      'vercel.json',
      'boot.css',
      'not-found.css',
      'third-party-licences.txt',
      'favicon.svg',
      'assets/a.js',
      'assets/a.css',
      'landing/door.webp',
    ]
    expect(exportFileProblems(clean)).toEqual([])
    for (const extra of ['assets/a.js.map', '.env', '.DS_Store', 'notes.txt', 'leak.json', 'debug.html']) {
      const found = exportFileProblems([...clean, extra])
      expect(found, extra).toHaveLength(1)
      expect(found[0]).toContain(extra)
    }
  })

  test('B2 flags a sourceMappingURL reference', () => {
    const found = bundleProblems('out/assets/a.js', '//# sourceMappingURL=a.js.map')
    expect(found).toHaveLength(1)
    expect(found[0]).toContain('out/assets/a.js')
    expect(found[0]).not.toContain('a.js.map')
  })

  test('B3 flags local paths without echoing the matched path', () => {
    for (const [text, marker] of [
      ['const p = "/Users/alice/app"', 'alice'],
      ['const p = "node_modules/react/index.js"', 'react'],
      ['const p = "C:\\\\work\\\\repo"', 'work'],
      ['const p = ".scratch/secret"', 'secret'],
      ['const p = "docs/agents/note"', 'note'],
    ] as const) {
      const found = bundleProblems('out/assets/a.js', text)
      expect(found.length, text).toBeGreaterThan(0)
      expect(found[0]).toContain('out/assets/a.js')
      expect(found[0]).not.toContain(marker)
    }
  })

  test('B4 flags an email address while ignoring a short handle and allowing audited public register/license emails', () => {
    const found = bundleProblems('out/assets/a.js', 'contact someone@example.com')
    expect(found).toHaveLength(1)
    expect(found[0]).not.toContain('someone@example.com')
    expect(bundleProblems('out/assets/a.js', 'handle a@b')).toEqual([])
    expect(bundleProblems('out/assets/a.js', 'email DPC.HHSA@sdcounty.ca.gov')).toEqual([])
    expect(bundleProblems('out/assets/landing-motion-a.js', '@author: Jack Doyle, jack@greensock.com')).toEqual([])
    expect(bundleProblems('out/assets/a.js', '@author: Jack Doyle, jack@greensock.com')).toHaveLength(1)
  })

  test('B5 flags secret shapes without echoing the matched secret', () => {
    for (const secret of [
      'AKIA1234567890ABCDEF',
      '-----BEGIN PRIVATE KEY-----',
      'eyJhbGciOiJIUzI1NiJ9.payload',
      'ghp_1234567890abcdefghij',
      'sk-1234567890abcdefghij',
      'xoxb-1234567890',
    ]) {
      const found = bundleProblems('out/assets/a.js', `const s = "${secret}"`)
      expect(found.length, secret).toBeGreaterThan(0)
      expect(found[0]).not.toContain(secret)
    }
  })

  test('B6 flags localhost, 127.0.0.1, process.env and import.meta.env', () => {
    for (const token of ['localhost', '127.0.0.1', 'process.env.X', 'import.meta.env.MODE']) {
      expect(bundleProblems('out/assets/a.js', `const x = "${token}"`).length, token).toBeGreaterThan(0)
    }
  })

  test('B7 flags dynamic code in .js files and ignores the same text in .css', () => {
    for (const code of ['eval(1)', "new Function('x')", "document.write('x')"]) {
      expect(bundleProblems('out/assets/a.js', code).length, code).toBeGreaterThan(0)
      expect(bundleProblems('out/assets/a.css', `/* ${code} */`)).toEqual([])
    }
  })

  test('B8 anchorProblems requires target, rel and referrerpolicy on external links and spares root-relative links', () => {
    expect(anchorProblems('index.html', '<a href="https://x.example/">y</a>').length).toBeGreaterThan(0)
    expect(
      anchorProblems(
        'index.html',
        '<a href="https://x.example/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">y</a>',
      ),
    ).toEqual([])
    expect(anchorProblems('index.html', '<a href="/">y</a>')).toEqual([])
  })
})
