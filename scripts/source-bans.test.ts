// scripts/source-bans.test.ts
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { findBans, importSpecifiers, testFileProblems } from './source-bans.ts'

const UI = 'src/ui/screens/x/x.tsx'
const CSS = 'src/ui/styles/x.css'
const SHELL = 'src/ui/shell/x.ts'

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`],
  )
}

function ids(path: string, text: string): string[] {
  return findBans(path, text).map((hit) => hit.id)
}
function caught(path: string, text: string, id: string): boolean {
  return ids(path, text).includes(id)
}
function count(path: string, text: string, id: string): number {
  return ids(path, text).filter((found) => found === id).length
}

describe('B22 to B33 scan rows', () => {
  const planted: [string, string, string, string][] = [
    ['B22', UI, "document.cookie = 'a=b'", ''],
    ['B23', UI, "window.name = 'a'", ''],
    ['B24', UI, "document.execCommand('copy')", ''],
    ['B24', UI, 'const text = a.clipboard', ''],
    ['B25', UI, '<a download="a.txt">x</a>', ''],
    ['B25', UI, 'URL.createObjectURL(blob)', ''],
    ['B26', UI, '<input type="file" />', ''],
    ['B27', UI, "const m = import('./a')", ''],
    ['B28', UI, "'use server'", ''],
    ['B28', UI, '<form action="/a">x</form>', ''],
    ['B28', UI, '<button formAction={a}>x</button>', ''],
    ['B28', UI, '<form method="post">x</form>', ''],
    ['B29', UI, 'el.innerHTML = a', ''],
    ['B29', UI, '<p dangerouslySetInnerHTML={a} />', ''],
    ['B30', UI, "<p style={{ color: 'red' }}>x</p>", ''],
    ['B31', UI, '<img src="/a" />', ''],
    ['B31', UI, '<iframe title="a" />', ''],
    ['B31', UI, '<script />', ''],
    ['B31', UI, '<link />', ''],
    ['B32', CSS, 'a { background: url(/a.png) }', ''],
    ['B32', CSS, "@import 'other.css';", ''],
    ['B32', CSS, "@import 'tailwindcss';", ''],
    ['B32', CSS, "@import 'tailwindcss/preflight.css' layer(base);", ''],
    ['B33', UI, "const a = 'mailto:a@a.invalid'", ''],
  ]
  for (const [id, path, text] of planted) {
    test(`${id} catches ${text}`, () => {
      expect(count(path, text, id)).toBe(1)
    })
  }
  test('ordinary code gives no hit', () => {
    for (const text of [
      "if (income.method === 'cash') {}",
      "const method = 'cash'",
      'const action = {}',
      'el.style.color',
    ]) {
      expect(ids(UI, text)).toEqual([])
    }
  })
  test("B32 lets the layout stylesheet import Tailwind's theme and utilities, and nothing else", () => {
    expect(ids(CSS, "@import 'tailwindcss/theme.css' layer(theme);")).toEqual([])
    expect(ids(CSS, "@import 'tailwindcss/utilities.css' layer(utilities) source(none);")).toEqual([])
  })
})

describe('B34 to B37 the address and history in the shell', () => {
  test('B35', () => {
    expect(ids(SHELL, 'history.go(-1)\nhistory.go()\nhistory.back(1)\nhistory.back(-1)')).toEqual([
      'B35',
      'B35',
      'B35',
      'B35',
    ])
    expect(ids(SHELL, 'history.back()')).toEqual([])
    expect(ids(SHELL, 'history.back ()')).toEqual(['B35'])
    expect(ids(SHELL, 'history.forward()')).toEqual(['B35'])
    expect(ids(UI, 'history.back()')).toContain('B34')
    const clean = [
      'const s = history.state',
      '// src/ui/shell/history.ts',
      "import { pushEntry } from './history.ts'",
      "import './history.test.ts'",
    ].join('\n')
    expect(ids(SHELL, clean)).toEqual([])
  })
  test('B34 a path that is not the shell leaves the import of the shell file alone', () => {
    expect(ids(UI, "import { pushEntry } from '../shell/history.ts'")).toEqual([])
  })
  test('B36', () => {
    const planted =
      "history.pushState(state, '', '/a')\nhistory.replaceState(state, '', '#a')\nhistory.pushState(\n  state,\n  '',\n)"
    expect(ids(SHELL, planted).filter((id) => id === 'B36')).toHaveLength(3)
    expect(ids(SHELL, "history.pushState(state, '')")).toEqual([])
  })
  test('B37', () => {
    const planted = "location.href = '/a'\nlocation.assign('/a')\nnavigation.navigate('/a')"
    expect(ids(SHELL, planted)).toEqual(['B37', 'B37', 'B37'])
    expect(ids(SHELL, 'location.reload()')).toEqual([])
  })
})

describe('B38 to B40 outside links and exemptions', () => {
  test('B38', () => {
    expect(count('src/ui/parts/x.tsx', "const a = 'https://a.invalid/'", 'B38')).toBe(1)
    expect(count('src/ui/parts/x.tsx', "const a = '//a.invalid/x'", 'B38')).toBe(1)
    expect(ids('src/packages/content/x.ts', "const a = 'https://a.invalid/'")).toEqual([])
  })
  test('B39', () => {
    expect(count(UI, '<a href={x}>x</a>', 'B39')).toBe(1)
    expect(count(UI, '<span target="_blank">x</span>', 'B39')).toBe(1)
    expect(ids('src/ui/parts/external-link.tsx', '<a href={x} target="_blank">x</a>')).toEqual([])
    expect(ids(UI, "if (event.target === el) {}\ntarget = 'start'")).toEqual([])
  })
  test('B40', () => {
    expect(count('src/ui/x.ts', '// oxlint-disable-next-line', 'B40')).toBe(1)
  })
})

describe('I1 to I5 import boundaries', () => {
  test('I1', () => {
    for (const text of ["import 'react'", "import '../content/x'", "import 'node:fs'"]) {
      expect(caught('src/packages/domain/x.ts', text, 'I1')).toBe(true)
    }
    expect(ids('src/packages/domain/x.ts', "import './y'")).toEqual([])
    expect(ids('src/packages/domain/a/x.ts', "import '../y'")).toEqual([])
    expect(ids('src/packages/domain/x.test.ts', "import { test } from 'vite-plus/test'")).toEqual([])
  })
  test('I2', () => {
    const path = 'src/packages/content/x.ts'
    expect(caught(path, "import { apply } from '../domain'", 'I2')).toBe(true)
    expect(caught(path, "import type { Session } from '../domain'", 'I2')).toBe(true)
    expect(caught(path, "import 'react'", 'I2')).toBe(true)
    expect(ids(path, "import type { LocalDate } from '../domain'")).toEqual([])
    expect(ids(path, "import { name } from '../../../app.config'")).toEqual([])
  })
  test('I3', () => {
    const path = 'src/packages/sheets/x.ts'
    expect(caught(path, "import 'react'", 'I3')).toBe(true)
    expect(caught(path, "import '../../ui/parts/x'", 'I3')).toBe(true)
  })
  test('I4', () => {
    const path = 'src/ui/screens/x.ts'
    expect(caught(path, "import 'lodash'", 'I4')).toBe(true)
    expect(caught(path, "import '../../../scripts/policy'", 'I4')).toBe(true)
    expect(ids(path, "import { useState } from 'react'")).toEqual([])
    expect(ids('src/main.tsx', "import './ui/styles/global.css'")).toEqual([])
  })
  test('I5', () => {
    expect(caught('src/ui/x.ts', "import '../../docs/product/x.json'", 'I5')).toBe(true)
  })
  test('importSpecifiers reads every form', () => {
    const text =
      "import a from 'a'\nimport 'b'\nexport * from 'c'\nexport { d } from 'd'\nconst e = import('e')\nconst f = require('f')"
    expect(importSpecifiers(text)).toEqual(expect.arrayContaining(['a', 'b', 'c', 'd', 'e', 'f']))
  })
})

describe('M1 the subject changes only through navigate', () => {
  test('M1 useMergeSubject outside shell.tsx and memory.tsx is a hit', () => {
    expect(caught(UI, "import { useMergeSubject } from '../../shell/memory'", 'M1')).toBe(true)
    expect(caught('src/ui/shell/frame.tsx', 'const merge = useMergeSubject()', 'M1')).toBe(true)
    expect(caught('src/ui/shell/shell.tsx', 'const merge = useMergeSubject()', 'M1')).toBe(false)
    expect(caught('src/ui/shell/memory.tsx', 'export function useMergeSubject() {}', 'M1')).toBe(false)
  })
})

describe('T1 to T3 rules for the test files', () => {
  test('T1 and R1 a spec takes test and expect from the accessibility fixture only', () => {
    const spec = 'e2e/x.spec.ts'
    expect(testFileProblems(spec, "import { test } from '@playwright/test'")).not.toEqual([])
    expect(testFileProblems(spec, "import { test } from './other-fixture.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import { test } from './privacy-guard.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import { expect, test } from './privacy-guard.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import * as guard from './privacy-guard.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import guard from './privacy-guard.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import * as fixture from './accessibility-fixture.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import fixture from './accessibility-fixture.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import { test, expect } from './accessibility-fixture.ts'")).toEqual([])
    expect(testFileProblems(spec, "import { type Page } from './privacy-guard.ts'")).toEqual([])
    expect(testFileProblems('e2e/accessibility-fixture.ts', "import { test } from '@playwright/test'")).not.toEqual([])
    expect(
      testFileProblems('e2e/accessibility-fixture.ts', "import { test, expect } from './privacy-guard.ts'"),
    ).toEqual([])
  })
  test('T2', () => {
    expect(testFileProblems('e2e/x.spec.ts', 'test.use({ autoCheck: false })')).not.toEqual([])
  })
  test('T3 the real src and e2e trees hold no hit', () => {
    const hits: string[] = []
    for (const path of walk('src')) {
      if (/\/zz-planted\./.test(path)) continue
      for (const hit of findBans(path, readFileSync(path, 'utf8')))
        hits.push(`${hit.id} ${hit.path}:${hit.line} ${hit.text}`)
    }
    for (const path of walk('e2e')) {
      if (!path.endsWith('.ts')) continue
      hits.push(...testFileProblems(path, readFileSync(path, 'utf8')))
    }
    expect(hits).toEqual([])
  })
  test('git lists no planted file', () => {
    expect(execFileSync('git', ['ls-files'], { encoding: 'utf8' })).not.toContain('zz-planted.')
  })
})

describe('review fixes: file types, aliases and indirection', () => {
  test('X1 any file under src that is not ts, tsx, css or d.ts is a hit', () => {
    for (const path of [
      'src/ui/screens/leak.mts',
      'src/ui/screens/leak.js',
      'src/ui/x.jsx',
      'src/ui/x.html',
      'src/packages/domain/leak.cts',
    ]) {
      expect(ids(path, "localStorage.setItem('k', typed)")).toContain('B41')
    }
    expect(ids('src/env.d.ts', '/// <reference types="vite/client" />')).toEqual([])
    expect(ids('src/ui/styles/x.css', 'a { color: red }')).toEqual([])
  })
  test('holders and tokens cannot be aliased', () => {
    const forms = [
      'const w = window; w.localStorage.setItem(k, typed)',
      "document.defaultView?.sessionStorage.setItem('k', typed)",
      'window.top?.localStorage.setItem(k, typed)',
      'const store = window[key]',
      'const d = document[key]',
      'const n = navigator',
      'const idb = indexedDB',
      'const c = caches',
      'const cs = cookieStore',
      'window.name = typed',
    ]
    for (const text of forms) expect(ids(UI, text).length).toBeGreaterThan(0)
    expect(ids(UI, 'const w = window; w.localStorage.setItem(k, typed)')).toContain('B1')
    expect(ids(UI, 'const store = window[key]')).toContain('B44')
  })
  test('B22 matches the bare token', () => {
    for (const text of ["document['cookie'] = part('q=', typed)", 'document["cookie"] = x', 'document.cookie = x']) {
      expect(count(UI, text, 'B22')).toBe(1)
    }
  })
  test('B34 bare history, location and navigation outside the shell', () => {
    for (const text of ['const h = history', 'const l = location', 'const n = navigation']) {
      expect(caught(UI, text, 'B34')).toBe(true)
    }
    expect(ids(UI, "import { pushEntry } from '../shell/history'")).toEqual([])
    expect(ids(UI, "import { pushEntry } from '../shell/history.ts'")).toEqual([])
  })
  test('shell aliases are hits', () => {
    expect(ids(SHELL, 'const l = location\nl.href = typed')).toContain('B37')
    expect(ids(SHELL, "const h = history\nh['pushState']({}, '', typed)")).toContain('B35')
    expect(ids(SHELL, "const { pushState } = history\npushState.call(history, {}, '', typed)")).toContain('B36')
    expect(ids(SHELL, "window['location'].href = typed")).toContain('B44')
    expect(ids(SHELL, 'const w = window')).toContain('B44')
    expect(ids(SHELL, "window.addEventListener('popstate', onPop)")).toEqual([])
    expect(ids(SHELL, 'const s = history.state\nlocation.reload()')).toEqual([])
  })
  test('B28 B31 B17 B42 indirection', () => {
    expect(caught(UI, "const f = document.createElement('form')", 'B31')).toBe(true)
    expect(caught(UI, 'const b = document.createElement("img")', 'B31')).toBe(true)
    expect(caught(UI, 'f.submit()', 'B28')).toBe(true)
    expect(caught(UI, "w.sendBeacon('/b', typed)", 'B17')).toBe(true)
    expect(caught(UI, "const get = Reflect.get(w, 'fetch')", 'B42')).toBe(true)
    expect(caught(UI, 'Reflect.apply(f, w, [])', 'B42')).toBe(true)
  })
  test('I5 import.meta.glob and import.meta.url', () => {
    expect(caught('src/packages/domain/x.ts', "const m = import.meta.glob('../../../scripts/*.ts')", 'I5')).toBe(true)
    expect(caught('src/ui/x.ts', "new URL('../x', import.meta.url)", 'I5')).toBe(true)
  })
  test('T4 a spec cannot run the app outside the guard', () => {
    const spec = 'e2e/x.spec.ts'
    const forms = [
      'async ({ browser }) => { const c = await browser.newContext() }',
      'async ({ playwright }) => {}',
      'async ({ request }) => {}',
      'const t = test.extend({ guard: [async ({}, use) => use(stub), { auto: true }] })',
      'chromium.launch()',
    ]
    for (const text of forms) {
      expect(testFileProblems(spec, `import { test } from './privacy-guard.ts'\n${text}`)).not.toEqual([])
    }
    expect(testFileProblems(spec, "page.on('request', (request) => request.url())")).toEqual([])
    expect(
      testFileProblems(
        'e2e/accessibility-fixture.ts',
        "import { test as base } from './privacy-guard.ts'\nexport const test = base.extend({})",
      ),
    ).toEqual([])
    expect(
      testFileProblems(
        'e2e/accessibility-fixture.ts',
        'export const test = base.extend({ guard: [async () => {}, { auto: true }] })',
      ),
    ).not.toEqual([])
  })
})

describe('final pass: code forms only, print allowed, extra bans', () => {
  const CONTENT = 'src/packages/content/x.ts'
  const SHEETS = 'src/packages/sheets/x.ts'
  test('E authored text and ordinary names give no hit', () => {
    const clean = [
      "const a = 'Reviewed application navigation'",
      "const b = 'Check the location, hours, access'",
      "const c = 'The location, and how I will get there'",
      "const d = 'Ask a benefits navigator'",
      "const e = 'This site sets no cookie'",
      'type Place = { location: string }',
      'function f(history: string) {}',
      'copy.name = next',
      'const top = [1, 2, 3]\ntop[0]',
      'const n = event.target.name',
      '<input name="amount" />',
    ]
    for (const text of clean) {
      for (const path of [UI, CONTENT]) expect(ids(path, text), `${path}: ${text}`).toEqual([])
    }
  })
  test('A code forms of the address names outside the shell are hits', () => {
    for (const text of [
      'history.pushState({}, "")',
      'location?.href',
      "history['pushState']",
      'const h = history',
      'const { href } = location',
      'x.ownerDocument.location.href',
      'x.location.href',
      'x.history[0]',
      'x.location = y',
    ]) {
      expect(caught(UI, text, 'B34'), text).toBe(true)
    }
  })
  test('A cookie, navigator, name and top', () => {
    for (const text of ['x.cookie', "x['cookie']", 'x["cookie"]']) expect(caught(UI, text, 'B22'), text).toBe(true)
    expect(caught(UI, 'cookieStore.set(a)', 'B6')).toBe(true)
    for (const text of [
      'navigator.sendBeacon(a)',
      'navigator?.x',
      "navigator['x']",
      'const n = navigator',
      'b.sendBeacon(a)',
    ]) {
      expect(caught(UI, text, 'B17'), text).toBe(true)
    }
    for (const text of ['window.name = a', 'globalThis.name = a', 'top.name = a'])
      expect(caught(UI, text, 'B23'), text).toBe(true)
    expect(caught(UI, "top.localStorage.getItem('k')", 'B44')).toBe(true)
    expect(caught(UI, "parent['localStorage']", 'B44')).toBe(true)
    expect(caught(UI, 'window[key]', 'B44')).toBe(true)
    expect(ids(UI, 'top[0]\nparent.id')).toEqual([])
  })
  test('B printing is allowed, other uses of window are not', () => {
    expect(ids(UI, 'window.print()\nprint()')).toEqual([])
    expect(ids(SHELL, 'window.print()')).toEqual([])
    expect(caught(UI, 'const w = window', 'B44')).toBe(true)
    expect(caught(UI, 'window.open(a)', 'B44')).toBe(true)
    expect(caught(UI, 'foo(window)', 'B44')).toBe(true)
    expect(caught(SHELL, 'globalThis.open(a)', 'B44')).toBe(true)
    expect(caught(SHELL, 'const s = self', 'B44')).toBe(true)
    expect(ids(UI, "const a = 'the plan window. Next'")).toEqual([])
  })
  test('C low-noise bans', () => {
    const forms: [string, string][] = [
      ['B45', 'a.ownerDocument.body'],
      ['B45', 'e.nativeEvent.view'],
      ['B45', 'e.view.open(a)'],
      ['B45', 'a.constructor.constructor("x")'],
      ['B23', 'document.defaultView'],
      ['B42', "Reflect.set(a, 'b', c)"],
      ['B42', 'Reflect.defineProperty(a, b, c)'],
      ['B42', 'Object.getOwnPropertyDescriptor(a, b)'],
      ['B42', 'Object.getOwnPropertyDescriptors(a)'],
      ['B42', 'Object.defineProperty(a, b, c)'],
      ['B42', 'Object.defineProperties(a, b)'],
      ['B31', "document.createElement('a')"],
      ['B31', 'document.createElement("a")'],
    ]
    for (const [id, text] of forms) {
      expect(caught(UI, text, id), text).toBe(true)
      expect(caught(SHELL, text, id), `shell ${text}`).toBe(true)
    }
    expect(ids(UI, "import { x } from './screen.view.ts'\nconst v = items.view")).toEqual(['B45'])
  })
  test('D DOM type names in the logic packages', () => {
    for (const text of [
      'const d: Document = x',
      'function f(w: Window) {}',
      'const e = x as HTMLElement',
      'const l: Array<Element> = []',
    ]) {
      expect(caught(SHEETS, text, 'B46'), text).toBe(true)
    }
    expect(ids(SHEETS, "const a = 'Document your income'\nconst b = 'Window: Element of the plan'")).toEqual([])
    expect(ids(UI, 'const d: Document = x')).toEqual([])
  })
})

describe('LR3 gsap in the motion chunk only (ticket 59, stage B)', () => {
  const MOTION = 'src/ui/landing/landing-motion.tsx'
  const GSAP = "import { gsap } from 'gsap'"
  const TRIGGER = "import { ScrollTrigger } from 'gsap/ScrollTrigger'"

  test('LR3 gsap and gsap/ScrollTrigger pass in landing-motion.tsx, with neither I4 nor I5 raised', () => {
    expect(ids(MOTION, GSAP)).toEqual([])
    expect(ids(MOTION, TRIGGER)).toEqual([])
    expect(ids(MOTION, `${GSAP}\n${TRIGGER}`)).toEqual([])
  })
  test('LR3 the same imports fail I4 and I5 in the page and in a screen', () => {
    for (const path of [
      'src/ui/landing/landing.tsx',
      'src/ui/screens/start/start.tsx',
      'src/ui/landing/landing-film.ts',
    ]) {
      for (const text of [GSAP, TRIGGER]) {
        expect(caught(path, text, 'I4'), `${path} ${text}`).toBe(true)
        expect(caught(path, text, 'I5'), `${path} ${text}`).toBe(true)
      }
    }
  })
  test('LR3 another gsap file and every other package fail I4 and I5 in landing-motion.tsx', () => {
    for (const text of [
      "import x from 'gsap/Flip'",
      "import x from 'gsap/all'",
      "import x from 'gsap/dist/gsap'",
      "import x from 'gsap/ScrollTrigger.js'",
      "import x from 'three'",
      "import x from 'motion'",
      "import x from 'lodash'",
    ]) {
      expect(caught(MOTION, text, 'I4'), text).toBe(true)
      expect(caught(MOTION, text, 'I5'), text).toBe(true)
    }
  })
  test('LR3 any other package under src/ui/landing/ fails, and so does gsap in a file with a similar name', () => {
    for (const path of [
      'src/ui/landing/light-canvas.tsx',
      'src/ui/landing/landing-motion.ts',
      'src/ui/landing/landing-motion.test.tsx',
    ]) {
      expect(caught(path, GSAP, 'I4'), path).toBe(true)
      expect(caught(path, GSAP, 'I5'), path).toBe(true)
    }
  })
})

describe('LR1 and LR4 the narrow lifts of the opening page (ticket 59)', () => {
  const GATE = 'src/ui/shell/landing-gate.tsx'
  const PAGE = 'src/ui/landing/landing.tsx'
  const LAZY = "const Landing = lazy(() => import('../landing/landing'))"

  test('LR1 a planted import() in Start fails B27, and the real ones in the gate and the page pass', () => {
    expect(count('src/ui/screens/start/start.tsx', "const m = import('./x')", 'B27')).toBe(1)
    expect(ids(GATE, LAZY)).toEqual([])
    expect(ids(PAGE, "const Motion = lazy(() => import('./landing-motion'))")).toEqual([])
  })
  test('LR1b a third file with import() fails B27, a neighbour of the page included', () => {
    for (const path of [
      'src/ui/shell/shell.tsx',
      'src/ui/landing/landing-motion.tsx',
      'src/ui/landing/light-canvas.tsx',
    ]) {
      expect(count(path, LAZY, 'B27'), path).toBe(1)
    }
  })
  test('LR1d in the gate and the page only a literal relative path may be imported', () => {
    for (const path of [GATE, PAGE]) {
      for (const text of [
        'const m = import(path)',
        'const m = import(`./x${value}`)',
        "const m = import('./a' + b)",
        "const m = import('https://x.example/a.js')",
        "const m = import('/x')",
        "const m = import('pkg')",
      ]) {
        expect(count(path, text, 'B27'), `${path} ${text}`).toBeGreaterThan(0)
      }
      expect(ids(path, 'const m = import("../landing/landing")')).toEqual([])
    }
  })
  test('LR1c the real gate and page files hold no ban', () => {
    for (const path of [GATE, PAGE]) expect(findBans(path, readFileSync(path, 'utf8')), path).toEqual([])
  })
  test('LR4 picture, source, srcSet, a style attribute and url( stay banned under src/ui/landing/', () => {
    const tsx = 'src/ui/landing/landing.tsx'
    expect(count(tsx, '<source src="/a" />', 'B31')).toBe(1)
    expect(count(tsx, '<picture>x</picture>', 'B31')).toBe(1)
    expect(count(tsx, '<span srcSet="a" />', 'B31')).toBe(1)
    expect(count(tsx, "<p style={{ color: 'red' }}>x</p>", 'B30')).toBe(1)
    expect(count('src/ui/landing/landing.module.css', 'a { background: url(/a.png) }', 'B32')).toBe(1)
  })
})

describe('LR2 pictures and films under src/ui/landing/ only, and only from the manifest (ticket 59, stage C)', () => {
  const LANDING = 'src/ui/landing/landing.tsx'
  test('a src that is not a manifest entry fails, a literal path and a variable alike', () => {
    expect(count(LANDING, '<video src={userPath} muted />', 'B31')).toBe(1)
    expect(count(LANDING, '<img src="/other.png" alt="" />', 'B31')).toBe(1)
    expect(count(LANDING, '<img src={`/landing/${name}.webp`} alt="" />', 'B31')).toBe(1)
    expect(count(LANDING, '<video poster="/landing/a.webp" muted />', 'B31')).toBe(1)
    expect(count(LANDING, '<img src={path} alt="" />', 'B31')).toBe(1)
    expect(count(LANDING, '<img src={OTHER_FILES.doorAjar2048} alt="" />', 'B31')).toBe(1)
  })
  test('a src or poster read from LANDING_FILES passes, by name or by key', () => {
    expect(ids(LANDING, '<img src={LANDING_FILES.doorShutLast1024} alt="" />')).toEqual([])
    expect(ids(LANDING, '<img src={LANDING_FILES[picture.base]} alt="" />')).toEqual([])
    expect(
      ids(LANDING, '<video src={LANDING_FILES.doorShut1080} poster={LANDING_FILES.doorAjar2048} muted />'),
    ).toEqual([])
  })
  test('an image or a film anywhere else fails B31, even with a manifest entry', () => {
    for (const path of ['src/ui/screens/start/start.tsx', 'src/ui/shell/frame.tsx', 'src/ui/parts/sheet-view.tsx']) {
      expect(count(path, '<img src={LANDING_FILES.doorShutLast1024} alt="" />', 'B31'), path).toBe(1)
      expect(count(path, '<video src={LANDING_FILES.doorShut1080} muted />', 'B31'), path).toBe(1)
    }
    expect(count('src/ui/screens/about/about.tsx', '<img src="/a.png" alt="" />', 'B31')).toBe(1)
  })
  test('createElement of an image stays banned under src/ui/landing/', () => {
    expect(count(LANDING, "const a = document.createElement('img')", 'B31')).toBe(1)
  })
})
