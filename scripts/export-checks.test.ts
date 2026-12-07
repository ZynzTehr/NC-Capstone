import { describe, expect, test } from 'vite-plus/test'
import {
  cssProblems,
  firstLoadAssets,
  inlineProblems,
  isStillChunk,
  landingProblems,
  STILL_CHUNK_LIMIT_BYTES,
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

describe('the opening page (ticket 59)', () => {
  test('LX2 no first-load file holds gsap or ScrollTrigger, and none lists a landing chunk', () => {
    const clean = [{ path: 'out/assets/index-a.js', text: 'const a = 1' }]
    const built = [{ path: 'out/assets/landing-a.js', bytes: 100 }]
    expect(landingProblems(clean, ['/assets/index-a.js'], built)).toEqual([])
    expect(has(landingProblems([{ path: 'a.js', text: 'import gsap' }], [], built), 'gsap')).toBe(true)
    expect(has(landingProblems([{ path: 'a.js', text: 'ScrollTrigger.create()' }], [], built), 'ScrollTrigger')).toBe(
      true,
    )
    expect(has(landingProblems(clean, ['/assets/landing-abc123.js'], built), 'lists a landing chunk')).toBe(true)
    expect(has(landingProblems(clean, ['/assets/landing-motion-abc123.js'], built), 'lists a landing chunk')).toBe(true)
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
    ]
    expect(landingProblems([], [], fits)).toEqual([])
    const over = [...fits, { path: 'out/assets/landing-b.css', bytes: 1 }]
    expect(has(landingProblems([], [], over), 'still chunk')).toBe(true)
    expect(has(landingProblems([], [], []), 'no still chunk')).toBe(true)
    expect(has(landingProblems([], [], [{ path: 'out/assets/landing-a.css', bytes: 10 }]), 'no still chunk')).toBe(true)
    expect(has(landingProblems([], [], [{ path: 'out/assets/index-a.js', bytes: 10 }]), 'no still chunk')).toBe(true)
  })
})
