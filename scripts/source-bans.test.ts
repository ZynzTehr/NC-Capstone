// scripts/source-bans.test.ts
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { findBans, importSpecifiers, NAVIGATOR_FILES, PRIVATE_SAVE_FILE, testFileProblems } from './source-bans.ts'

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
    expect(ids(SHELL, "history.replaceState(state, '', '/')")).toEqual([])
    expect(ids(SHELL, "history.pushState(state, '', '/')")).toEqual([])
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
    for (const path of ['app.config.ts', ...walk('src')]) {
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
    expect(count(LANDING, '<img src={OTHER_FILES.doorOpenFirst2048} alt="" />', 'B31')).toBe(1)
  })
  test('a src or poster read from LANDING_FILES passes, by name or by key', () => {
    expect(ids(LANDING, '<img src={LANDING_FILES.doorOpenLast1024} alt="" />')).toEqual([])
    expect(ids(LANDING, '<img src={LANDING_FILES[picture.base]} alt="" />')).toEqual([])
    expect(
      ids(LANDING, '<video src={LANDING_FILES.doorOpen1080} poster={LANDING_FILES.doorOpenFirst2048} muted />'),
    ).toEqual([])
  })
  test('an image or a film anywhere else fails B31, even with a manifest entry', () => {
    for (const path of ['src/ui/screens/start/start.tsx', 'src/ui/shell/frame.tsx', 'src/ui/parts/sheet-view.tsx']) {
      expect(count(path, '<img src={LANDING_FILES.doorOpenLast1024} alt="" />', 'B31'), path).toBe(1)
      expect(count(path, '<video src={LANDING_FILES.doorOpen1080} muted />', 'B31'), path).toBe(1)
    }
    expect(count('src/ui/screens/about/about.tsx', '<img src="/a.png" alt="" />', 'B31')).toBe(1)
  })
  test('createElement of an image stays banned under src/ui/landing/', () => {
    expect(count(LANDING, "const a = document.createElement('img')", 'B31')).toBe(1)
  })
  test('guide-art.tsx may render <img> strictly from GUIDE_FILES and guide-fonts.ts may construct FontFace only', () => {
    const ART = 'src/ui/guide/guide-art.tsx'
    const FONTS = 'src/ui/guide/guide-fonts.ts'
    expect(ids(ART, '<img src={GUIDE_FILES.pocket} alt="" />')).toEqual([])
    expect(ids(ART, '<img src={GUIDE_FILES[name]} alt="" />')).toEqual([])
    expect(count(ART, '<img src="/guide/pocket.webp" alt="" />', 'B31')).toBe(1)
    expect(count(ART, '<img src={path} alt="" />', 'B31')).toBe(1)
    expect(count(ART, '<video src={GUIDE_FILES.pocket} muted />', 'B31')).toBeGreaterThan(0)
    expect(count('src/ui/guide/other.tsx', '<img src={GUIDE_FILES.pocket} alt="" />', 'B31')).toBe(1)
    expect(ids(FONTS, "new FontFace('DM Sans', 'url(/guide/dm-sans.ttf)')")).toEqual([])
    expect(count(ART, "new FontFace('DM Sans', 'url(/guide/dm-sans.ttf)')", 'B31')).toBe(1)
  })
})

describe('RM10 the five narrow exceptions of the square and the camera (ticket 60, stage D, tier 3)', () => {
  const CAMERA = 'src/ui/screens/continue/camera.ts'
  const PANEL = 'src/ui/screens/continue/scan-panel.tsx'
  const SQUARE = 'src/ui/parts/qr-square.tsx'
  const SQUARE_TEST = 'src/ui/parts/qr-square.test.ts'
  // Every other place a person could plant the same text: a sibling of each named file, a file with a similar name, a test file
  // beside it, the screen that mounts it, and a few far away.
  const ELSEWHERE = [
    'src/ui/screens/continue/continue.tsx',
    'src/ui/screens/continue/code-panel.tsx',
    'src/ui/screens/continue/camera.tsx',
    'src/ui/screens/continue/camera.test.ts',
    'src/ui/screens/continue/camera-extra.ts',
    'src/ui/screens/continue/cameras.ts',
    'src/ui/screens/continue/scan-panel.test.tsx',
    'src/ui/screens/continue/scan-panel-two.tsx',
    'src/ui/screens/money/code-card.tsx',
    'src/ui/parts/qr-square.test.tsx',
    'src/ui/parts/qr-square-two.tsx',
    'src/ui/parts/sheet-view.tsx',
    'src/ui/shell/shell.tsx',
    'src/ui/landing/landing.tsx',
    'src/packages/domain/x.ts',
    'src/packages/sheets/x.ts',
    'src/main.tsx',
  ]

  describe('B17: navigator.mediaDevices.getUserMedia in camera.ts, and nothing else of navigator anywhere', () => {
    const ALLOWED = [
      "const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })",
      'const stream = await navigator.mediaDevices?.getUserMedia(constraints)',
      'if (navigator.mediaDevices === undefined) return null',
      'if (navigator.mediaDevices !== undefined) go()',
    ]
    test('the four forms the camera uses pass in camera.ts, with nothing else raised', () => {
      for (const text of ALLOWED) expect(ids(CAMERA, text), text).toEqual([])
    })
    test('the same lines fail B17 in every other file', () => {
      for (const path of [UI, SHELL, PANEL, SQUARE, ...ELSEWHERE]) {
        for (const text of ALLOWED) expect(caught(path, text, 'B17'), `${path} ${text}`).toBe(true)
      }
    })
    test('every other use of navigator fails B17 in camera.ts too', () => {
      for (const text of [
        'navigator.clipboard.writeText(words)',
        "navigator.sendBeacon('/a', words)",
        "navigator.serviceWorker.register('/a')",
        'const agent = navigator.userAgent',
        'const n = navigator',
        'const media = navigator.mediaDevices',
        'const { mediaDevices } = navigator',
        "const media = navigator['mediaDevices']",
        'const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })',
        'const list = await navigator.mediaDevices.enumerateDevices()',
        "navigator.mediaDevices.addEventListener('devicechange', f)",
        'if (typeof navigator === "undefined") return',
        'navigator?.mediaDevices?.getUserMedia(x)',
        'navigator',
        'const stream = await navigator.mediaDevices.getUserMedia(x), other = navigator.clipboard',
        'beacon.sendBeacon(a)',
        'const send = sendBeacon',
        'sendBeacon(a)',
      ]) {
        expect(caught(CAMERA, text, 'B17'), text).toBe(true)
      }
    })
    test('a line that names navigator and breaks before the property fails closed', () => {
      expect(caught(CAMERA, 'const media = navigator\n  .mediaDevices', 'B17')).toBe(true)
      expect(caught(CAMERA, 'const stream = await navigator.mediaDevices\n  .getUserMedia(x)', 'B17')).toBe(true)
    })
    test('the clipboard fails its own row too', () => {
      expect(caught(CAMERA, 'navigator.clipboard.readText()', 'B24')).toBe(true)
    })
    test('a word in a comment is not a use of the global, as before', () => {
      expect(ids(CAMERA, '// the camera is asked for in one place')).toEqual([])
      expect(ids(UI, 'const label = "a benefits navigator"')).toEqual([])
    })
  })

  describe("B27: import('jsqr') in camera.ts, and no other import() there or anywhere new", () => {
    const LAZY = "const reader = await import('jsqr')"
    test("import('jsqr') passes in camera.ts, with neither I4 nor I5 raised, in either quote", () => {
      expect(ids(CAMERA, LAZY)).toEqual([])
      expect(ids(CAMERA, 'const reader = await import("jsqr")')).toEqual([])
      expect(ids(CAMERA, "const reader = import('jsqr').then((m) => m.default)")).toEqual([])
    })
    test("the same import('jsqr') fails B27, I4 and I5 in every other file", () => {
      for (const path of [UI, PANEL, SQUARE, SQUARE_TEST, ...ELSEWHERE]) {
        expect(caught(path, LAZY, 'B27'), path).toBe(true)
        // The square test may import the package, as the next test says, but it may not import it lazily.
        if (path === SQUARE_TEST) continue
        expect(caught(path, LAZY, 'I5'), path).toBe(true)
        if (path.startsWith('src/ui/')) expect(caught(path, LAZY, 'I4'), path).toBe(true)
      }
    })
    test('any other import() in camera.ts fails B27', () => {
      for (const text of [
        'const m = import(path)',
        "const m = import('jsqr/dist/jsQR')",
        "const m = import('qrcode')",
        "const m = import('./other')",
        "const m = import('../parts/qr-square')",
        "const m = import('https://x.example/a.js')",
        "const m = import('jsqr' + other)",
        'const m = import(`jsqr`)',
        "const m = import('jsqr', { with: {} })",
        "const m = import('JSQR')",
      ]) {
        expect(caught(CAMERA, text, 'B27'), text).toBe(true)
      }
    })
    test('a static import of jsqr in camera.ts fails B27, so the reader cannot reach the first load', () => {
      expect(caught(CAMERA, "import jsQR from 'jsqr'", 'B27')).toBe(true)
      expect(caught(CAMERA, "import type { QRCode } from 'jsqr'", 'B27')).toBe(true)
      expect(caught(CAMERA, "export { default } from 'jsqr'", 'B27')).toBe(true)
    })
    test('the gate and the page keep their own narrow lift, and camera.ts does not give it to anyone', () => {
      expect(ids('src/ui/shell/landing-gate.tsx', "const L = lazy(() => import('../landing/landing'))")).toEqual([])
      expect(caught('src/ui/shell/landing-gate.tsx', LAZY, 'B27')).toBe(true)
      expect(caught(CAMERA, "const L = lazy(() => import('../landing/landing'))", 'B27')).toBe(true)
    })
  })

  describe('I4 and I5: jsqr in camera.ts and qr-square.test.ts, qrcode in qr-square.tsx and qr-square.test.ts', () => {
    const JSQR = "import jsQR from 'jsqr'"
    const QRCODE = "import { create } from 'qrcode'"
    test('jsqr is imported statically only by the square test', () => {
      expect(ids(SQUARE_TEST, JSQR)).toEqual([])
      // camera.ts may name the package, but only in import(): a static import there fails B27 instead.
      expect(ids(CAMERA, JSQR)).toEqual(['B27'])
      for (const path of [PANEL, SQUARE, ...ELSEWHERE.filter((p) => p !== SQUARE_TEST)]) {
        if (path.startsWith('src/packages/')) continue
        expect(caught(path, JSQR, 'I5'), path).toBe(true)
        expect(caught(path, JSQR, 'I4'), path).toBe(true)
      }
    })
    test('qrcode passes in the square and its test, with neither row raised', () => {
      expect(ids(SQUARE, QRCODE)).toEqual([])
      expect(ids(SQUARE_TEST, QRCODE)).toEqual([])
      expect(ids(SQUARE, "import type { QrCode } from 'qrcode'")).toEqual([])
    })
    test('qrcode fails I4 and I5 in every other file, camera.ts and the sheet view included', () => {
      for (const path of [CAMERA, PANEL, UI, ...ELSEWHERE.filter((p) => p !== SQUARE_TEST)]) {
        if (path.startsWith('src/packages/')) continue
        expect(caught(path, QRCODE, 'I4'), path).toBe(true)
        expect(caught(path, QRCODE, 'I5'), path).toBe(true)
      }
    })
    test('jsqr is not allowed in the square, and qrcode is not allowed in the camera', () => {
      expect(caught(SQUARE, JSQR, 'I4')).toBe(true)
      expect(caught(SQUARE, JSQR, 'I5')).toBe(true)
      expect(caught(CAMERA, QRCODE, 'I4')).toBe(true)
      expect(caught(CAMERA, QRCODE, 'I5')).toBe(true)
    })
    test('another file of either package, a deep path or another package fails in the named files', () => {
      for (const text of [
        "import x from 'qrcode/lib/browser'",
        "import x from 'qrcode/lib/core/qrcode'",
        "import x from 'qrcode/build/qrcode.js'",
        "import x from 'jsqr/dist/jsQR'",
        "import x from 'jsqr/dist/jsQR.js'",
        "import x from 'pngjs'",
        "import x from 'dijkstrajs'",
        "import x from 'yargs'",
        "import x from 'qr-code'",
        "import x from 'lodash'",
      ]) {
        for (const path of [SQUARE, SQUARE_TEST]) {
          expect(caught(path, text, 'I4'), `${path} ${text}`).toBe(true)
          expect(caught(path, text, 'I5'), `${path} ${text}`).toBe(true)
        }
        expect(caught(CAMERA, text, 'I5'), `${CAMERA} ${text}`).toBe(true)
      }
    })
    test('the gsap lift is untouched', () => {
      expect(ids('src/ui/landing/landing-motion.tsx', "import { gsap } from 'gsap'")).toEqual([])
      expect(caught(CAMERA, "import { gsap } from 'gsap'", 'I5')).toBe(true)
      expect(caught(SQUARE, "import { gsap } from 'gsap'", 'I5')).toBe(true)
    })
  })

  describe('B31: <video> in scan-panel.tsx and under the landing folder only', () => {
    const VIDEO = '<video ref={videoRef} muted playsInline aria-label="x" />'
    test('a muted video passes in the scan panel, with nothing else raised', () => {
      expect(ids(PANEL, VIDEO)).toEqual([])
      expect(ids(PANEL, '<video\n  ref={videoRef}\n  muted\n/>')).toEqual([])
    })
    test('the same video fails B31 in every other file', () => {
      for (const path of [UI, CAMERA, SQUARE, ...ELSEWHERE.filter((p) => !p.startsWith('src/ui/landing/'))]) {
        if (path.startsWith('src/packages/')) {
          expect(caught(path, VIDEO, 'B31'), path).toBe(true)
          continue
        }
        expect(caught(path, VIDEO, 'B31'), path).toBe(true)
      }
    })
    test('a media tag whose name ends its line, as the formatter lays out a tag with several props, fails B31 in every other file', () => {
      for (const path of [UI, CAMERA, SQUARE, ...ELSEWHERE.filter((p) => !p.startsWith('src/ui/landing/'))]) {
        expect(caught(path, '(\n  <video\n    muted\n    ref={r}\n  />\n)', 'B31'), path).toBe(true)
        expect(caught(path, '(\n  <img\n    alt=""\n  />\n)', 'B31'), path).toBe(true)
        for (const tag of [
          'picture',
          'source',
          'audio',
          'iframe',
          'embed',
          'object',
          'script',
          'link',
          'style',
          'base',
          'meta',
        ]) {
          expect(caught(path, `(\n  <${tag}\n    title="a"\n  />\n)`, 'B31'), `${tag} in ${path}`).toBe(true)
        }
      }
      expect(caught(PANEL, '(\n  <img\n    alt=""\n  />\n)', 'B31')).toBe(true)
      expect(caught(PANEL, '(\n  <audio\n    muted\n  />\n)', 'B31')).toBe(true)
    })
    test('a longer name that only starts like a media tag is not a hit', () => {
      expect(ids(UI, '<videoFrame />')).toEqual([])
      expect(ids(UI, '<image-box />')).toEqual([])
      expect(ids(UI, '<imgs />')).toEqual([])
    })
    test('createElement of a video or an audio fails B31 in every file, the scan panel and the landing folder too', () => {
      for (const path of [UI, PANEL, CAMERA, 'src/ui/landing/landing.tsx']) {
        expect(caught(path, "const v = document.createElement('video')", 'B31'), path).toBe(true)
        expect(caught(path, 'const a = document.createElement("audio")', 'B31'), path).toBe(true)
      }
    })
    test('an address on the scan panel video, and every other media element there, still fail B31', () => {
      for (const text of [
        '<video src="/a.mp4" muted />',
        '<video src={url} muted />',
        '<video poster="/a.webp" muted />',
        '<video muted src={stream} />',
        '<img src="/a.png" alt="" />',
        '<img alt="" />',
        '<audio muted />',
        '<source src="/a.mp4" />',
        '<picture>x</picture>',
        '<iframe title="a" />',
        '<embed />',
        '<object />',
        '<span srcSet="a" />',
        "const a = document.createElement('img')",
      ]) {
        expect(caught(PANEL, text, 'B31'), text).toBe(true)
      }
    })
    test('the opening page keeps its own lift', () => {
      expect(ids('src/ui/landing/landing.tsx', '<video src={LANDING_FILES.doorOpen1080} muted />')).toEqual([])
      expect(caught('src/ui/landing/landing.tsx', '<video src="/a.mp4" muted />', 'B31')).toBe(true)
    })
  })

  describe('the real files hold no ban', () => {
    test('camera.ts, scan-panel.tsx, qr-square.tsx and the square test pass the scan', () => {
      for (const path of [CAMERA, PANEL, SQUARE, SQUARE_TEST]) {
        let text: string | null = null
        try {
          text = readFileSync(path, 'utf8')
        } catch {
          // a stage that has not built the file yet
        }
        if (text !== null) expect(findBans(path, text), path).toEqual([])
      }
    })
  })

  describe('the camera file holds none of the names that keep a picture or send one', () => {
    test('the scan finds MediaRecorder, ImageCapture, toDataURL, toBlob, createObjectURL and FileReader as hits only in a test of camera.ts', () => {
      // These names are listed in camera.test.ts (RM6), which reads camera.ts itself. Here: createObjectURL is a scan row everywhere.
      expect(caught(CAMERA, 'const url = URL.createObjectURL(blob)', 'B25')).toBe(true)
      expect(caught(PANEL, 'const url = URL.createObjectURL(blob)', 'B25')).toBe(true)
    })
  })
})

describe('MX4 and MX5 navigator in two files, each limited to its own properties (ticket 62, stage 2, tier 3)', () => {
  const SIGNALS = 'src/ui/motion/device-signals.ts'
  const CAMERA = 'src/ui/screens/continue/camera.ts'
  // A third file: a sibling of each named file, a file with a similar name, a test beside it, the provider that calls the signals,
  // and a few far away. None of them may name navigator at all.
  const THIRD = [
    'src/ui/motion/motion-provider.tsx',
    'src/ui/motion/frame-probe.ts',
    'src/ui/motion/device-signals.test.ts',
    'src/ui/motion/device-signals.tsx',
    'src/ui/motion/device-signals-extra.ts',
    'src/ui/motion/device-signal.ts',
    'src/ui/motion/zz-planted.ts',
    'src/ui/screens/continue/camera.test.ts',
    'src/ui/screens/continue/zz-planted.ts',
    'src/ui/shell/shell.tsx',
    'src/ui/landing/landing.tsx',
    'src/ui/parts/sheet-view.tsx',
    'src/packages/domain/x.ts',
    'src/main.tsx',
  ]
  const OWN = [
    'const link = navigator.connection',
    'const memory = navigator.deviceMemory',
    'const cores = navigator.hardwareConcurrency',
    'get connection() { return navigator.connection },',
    'const type = navigator.connection?.effectiveType',
  ]

  test('MX4 the table names exactly two files, each with its own properties', () => {
    expect(NAVIGATOR_FILES).toEqual({
      [CAMERA]: ['mediaDevices'],
      [SIGNALS]: ['connection', 'deviceMemory', 'hardwareConcurrency'],
    })
  })
  test('MX4 the three properties pass in device-signals.ts, with nothing else raised', () => {
    for (const text of OWN) expect(ids(SIGNALS, text), text).toEqual([])
  })
  test('MX4 the same lines fail B17 in every other file, the camera included', () => {
    for (const path of [CAMERA, UI, SHELL, ...THIRD]) {
      for (const text of OWN) expect(caught(path, text, 'B17'), `${path} ${text}`).toBe(true)
    }
  })
  test('MX4 the camera forms fail in device-signals.ts, which has no media devices', () => {
    for (const text of [
      'const stream = await navigator.mediaDevices.getUserMedia({ video: true })',
      'if (navigator.mediaDevices === undefined) return null',
      'const media = navigator.mediaDevices',
    ]) {
      expect(caught(SIGNALS, text, 'B17'), text).toBe(true)
    }
  })
  test('MX4 the signals forms fail in camera.ts, which may not name connection, deviceMemory or hardwareConcurrency', () => {
    for (const text of OWN) expect(caught(CAMERA, text, 'B17'), text).toBe(true)
    expect(caught(CAMERA, 'const t = navigator.connection.effectiveType', 'B17')).toBe(true)
  })
  test('MX4 the camera keeps its two forms, as ticket 60 pinned them', () => {
    expect(ids(CAMERA, 'const stream = await navigator.mediaDevices.getUserMedia(constraints)')).toEqual([])
    expect(ids(CAMERA, 'if (navigator.mediaDevices === undefined) return null')).toEqual([])
    expect(caught(CAMERA, 'const media = navigator.mediaDevices', 'B17')).toBe(true)
  })

  const PLANTED = [
    "navigator.sendBeacon('/a', words)",
    "navigator.serviceWorker.register('/a')",
    'navigator.clipboard.writeText(words)',
    'const media = navigator.mediaDevices',
    'navigator.geolocation.getCurrentPosition(f)',
    'const store = navigator.storage',
    'const agent = navigator.userAgent',
    'const platform = navigator.platform',
    'const languages = navigator.languages',
    "navigator['connection']",
    "const x = navigator['x']",
    'const n = navigator',
    'let n; n = navigator',
    'const { connection } = navigator',
    'const { deviceMemory, hardwareConcurrency } = navigator',
    'function read(nav = navigator) { return nav.connection }',
    'const read = (nav = navigator) => nav.deviceMemory',
    'const link = globalThis.navigator.connection',
    'const link = self.navigator.connection',
    'const link = window.navigator.connection',
    'const link = top.navigator.connection',
    'const link = (globalThis as any).navigator.connection',
    "const link = globalThis['navigator'].connection",
    "const link = Reflect.get(globalThis, 'navigator')",
    'if (typeof navigator === "undefined") return',
    'navigator?.connection',
    'navigator?.sendBeacon(x)',
    'const link = navigator.connectionType',
    'const link = navigator.deviceMemoryGb',
    'const link = navigator.connection2',
    'const send = sendBeacon',
    'sendBeacon(a)',
    'beacon.sendBeacon(a)',
    'navigator',
  ]
  test('MX5 every planted form fails B17 in device-signals.ts, except where it is a property it may read', () => {
    for (const text of PLANTED) {
      expect(caught(SIGNALS, text, 'B17') || caught(SIGNALS, text, 'B44') || caught(SIGNALS, text, 'B42'), text).toBe(
        true,
      )
    }
    // The ones that name only the global, and not one of the three properties, are B17 itself.
    for (const text of PLANTED.filter((entry) => !/\b(?:globalThis|self|window|top)\b|Reflect/.test(entry))) {
      expect(caught(SIGNALS, text, 'B17'), text).toBe(true)
    }
  })
  test('MX5 and holders fail B17 in device-signals.ts by name, even when the property after them is its own', () => {
    for (const text of [
      'const link = globalThis.navigator.connection',
      'const link = self.navigator.deviceMemory',
      'const link = window.navigator.hardwareConcurrency',
      'const link = globalThis?.navigator.connection',
      'const link = frames.navigator.connection',
    ]) {
      expect(caught(SIGNALS, text, 'B17'), text).toBe(true)
    }
  })
  test('MX5 every planted form fails in a third file', () => {
    // The bare global, with no property after it, is held by the lint rule everywhere (planted-violations.test.ts), and the scan
    // leaves it alone so that a word in authored text ("a benefits navigator") stays free.
    const bare = new Set(['if (typeof navigator === "undefined") return', 'navigator'])
    for (const path of THIRD) {
      for (const text of PLANTED.filter((entry) => !bare.has(entry))) {
        expect(
          caught(path, text, 'B17') || caught(path, text, 'B44') || caught(path, text, 'B42'),
          `${path} ${text}`,
        ).toBe(true)
      }
    }
  })
  test('MX5 a name split over two lines fails closed in both files, and in a third file', () => {
    const split = [
      'const link = navigator\n  .connection',
      'const link = navigator.\n  connection',
      'const link = navigator?.\n  connection',
      'const link = navigator\n  ?.connection',
      'const link = navigator\n  [key]',
      'const link = navigator.\n  sendBeacon(x)',
      'const link = navigator\n  .sendBeacon(x)',
      'const media = navigator.\n  mediaDevices',
      'const link = globalThis.\n  navigator.connection',
      'const link = globalThis\n  .navigator\n  .connection',
      'const link =\n  navigator\n    .deviceMemory',
    ]
    for (const path of [SIGNALS, CAMERA, ...THIRD]) {
      for (const text of split) {
        expect(caught(path, text, 'B17') || caught(path, text, 'B44'), `${path} ${JSON.stringify(text)}`).toBe(true)
      }
    }
  })
  test('MX5 a Unicode-escaped name fails B17 in both files, where the lint lift cannot parse it', () => {
    // The lint lift removes the bare-global rule in these two files, and an escaped identifier is the same identifier to the
    // engine but different text to the scan, so any escape written in either file is a hit. The backslash is built here so that
    // this file holds no escape of its own.
    const u = String.fromCharCode(92) + 'u'
    const escaped = [
      `const agent = ${u}006eavigator.userAgent`,
      `const agent = ${u}{6e}avigator.platform`,
      `const x = ${u}006Eavigator.geolocation`,
      `const x = ${u}006eavigator.storage`,
      `const x = ${u}006eavigator.serviceWorker`,
      `const x = ${u}006eavigator.userAgentData`,
      `const x = ${u}006eavigator.languages`,
      `const x = ${u}006eavigator.mediaDevices.enumerateDevices()`,
      `const x = ${u}006eavigator.connection`,
      `const x = navigator.connect${u}0069on`,
      `const x = navigator.userA${u}0067ent`,
      `const x = navigator.connection${u}0058`,
    ]
    for (const path of [SIGNALS, CAMERA]) {
      for (const text of escaped) expect(caught(path, text, 'B17'), `${path} ${text}`).toBe(true)
    }
  })
  test('MX5 the plain reads of an unlisted property fail B17 in both files', () => {
    for (const path of [SIGNALS, CAMERA]) {
      for (const text of [
        'const a = navigator.userAgent',
        'const a = navigator.x',
        'const a = navigator.userAgentData',
      ]) {
        expect(caught(path, text, 'B17'), `${path} ${text}`).toBe(true)
      }
    }
  })
  test('MX5 a split that ends in a hit is reported on the line it starts', () => {
    const hits = findBans(THIRD[0] ?? '', 'const a = 1\nconst link = navigator.\n  connection\n')
    expect(hits.filter((hit) => hit.id === 'B17').map((hit) => hit.line)).toEqual([2])
  })
  test('MX5 a word in authored text is not a use, in either file or a third', () => {
    for (const path of THIRD) {
      expect(ids(path, 'const label = "a benefits navigator"'), path).toEqual([])
      expect(ids(path, '// ask a benefits navigator.'), path).toEqual([])
    }
  })
  test('MX5 accepted cost: a sentence that ends a line with navigator. before a line that starts with a letter is a hit', () => {
    // The whole-file form reads raw text, comments and strings included, and errs on the blocking side. A reword clears it.
    expect(caught(THIRD[0] ?? '', '// ask a benefits navigator.\nconst y = 1', 'B17')).toBe(true)
    expect(ids(THIRD[0] ?? '', '// ask a benefits navigator for help.\nconst y = 1')).toEqual([])
  })
  test('MX5 the properties do not bring a sibling rule with them: the clipboard fails B24 in device-signals.ts too', () => {
    expect(caught(SIGNALS, 'navigator.clipboard.readText()', 'B24')).toBe(true)
    expect(caught(SIGNALS, 'navigator.clipboard.readText()', 'B17')).toBe(true)
  })
  test('MX5 the other privacy rows still hold in device-signals.ts', () => {
    expect(caught(SIGNALS, "localStorage.setItem('a', b)", 'B1')).toBe(true)
    expect(caught(SIGNALS, "document.cookie = 'a=b'", 'B22')).toBe(true)
    expect(caught(SIGNALS, 'const w = window', 'B44')).toBe(true)
    expect(caught(SIGNALS, 'window.addEventListener(a, b)', 'B44')).toBe(true)
    expect(caught(SIGNALS, 'history.pushState(a, b)', 'B34')).toBe(true)
    expect(caught(SIGNALS, "const m = import('./a')", 'B27')).toBe(true)
  })
  test('MX5 clientInformation is the same object as navigator under another name, and fails B17 in every file, the two named files included', () => {
    const alias = [
      'export const a = clientInformation.userAgent',
      'clientInformation.mediaDevices.enumerateDevices()',
      'const n = clientInformation\nexport const a = n.geolocation',
      'const { platform } = clientInformation',
      'const link = clientInformation.connection',
      'const link = clientInformation?.deviceMemory',
      "const link = clientInformation['hardwareConcurrency']",
      'const link = clientInformation\n  .connection',
      'const link = window.clientInformation.connection',
      'const link = self.clientInformation.connection',
      'const link = globalThis.clientInformation.connection',
      'if (typeof clientInformation === "undefined") return',
      'clientInformation',
    ]
    for (const path of [SIGNALS, CAMERA, UI, SHELL, ...THIRD]) {
      for (const text of alias) expect(caught(path, text, 'B17'), `${path} ${text}`).toBe(true)
    }
  })
  test('MX5 accepted cost: the bare word clientInformation is a hit in a string and in a comment too', () => {
    // No sentence of the app uses the word; the scan errs on the blocking side rather than parse what the name is bound to; a sentence that needs the word is reworded.
    for (const path of THIRD) {
      expect(caught(path, 'const label = "the clientInformation of a form"', 'B17'), path).toBe(true)
      expect(caught(path, '// the clientInformation form', 'B17'), path).toBe(true)
    }
  })
  test('MX4 the real files pass the scan', () => {
    for (const path of [SIGNALS, CAMERA]) {
      let text: string | null = null
      try {
        text = readFileSync(path, 'utf8')
      } catch {
        // a stage that has not built the file yet
      }
      if (text !== null) expect(findBans(path, text), path).toEqual([])
    }
  })
  test('MX4 no other file under src/ names navigator in a code form', () => {
    for (const path of walk('src')) {
      if (path === SIGNALS || path === CAMERA) continue
      if (!/\.tsx?$/.test(path)) continue
      expect(
        findBans(path, readFileSync(path, 'utf8')).filter((hit) => hit.id === 'B17'),
        path,
      ).toEqual([])
    }
  })
})

describe('B44: a holder of the globals behind a type assertion (the coordinator, after ticket 62 stage 2)', () => {
  const PATHS = [
    UI,
    SHELL,
    'src/ui/motion/device-signals.ts',
    'src/ui/screens/continue/camera.ts',
    'src/packages/domain/x.ts',
    'src/main.tsx',
  ]
  const FORMS = [
    "export const ua = (window as unknown as Record<string, Navigator>)['navi' + 'gator'].userAgent",
    "const k = ['navi', 'gator'].join('')\nexport const n = (window as unknown as Record<string, unknown>)[k]",
    "export const s = (self as unknown as Record<string, Storage>)['local' + 'Storage']",
    'export const g = (globalThis as unknown as { navigator: Navigator }).navigator',
    "export const w = (\n  window\n    as unknown as Record<string, unknown>\n)['x']",
    'export const v = (window satisfies object) as unknown',
    "export const b = window!['navigator']",
    'export const c = self!.navigator',
    "const w = window as unknown as Record<string, unknown>\nexport const n = w['navi' + 'gator']",
    'function h() {\n  return globalThis as unknown as Record<string, unknown>\n}',
    'use(1, self as unknown)',
  ]
  test('a window, self or globalThis cast or asserted non-null is a hit in every file, the two table files and the shell included', () => {
    for (const path of PATHS) {
      for (const text of FORMS) expect(caught(path, text, 'B44'), `${path}: ${text}`).toBe(true)
    }
  })
  test('a word that only ends like a holder is not a hit, and neither is a cast of something else', () => {
    expect(ids(UI, 'export const t = itself as unknown')).not.toContain('B44')
    expect(ids(UI, 'export const t = (value as unknown as Record<string, unknown>).x')).not.toContain('B44')
    expect(ids(UI, 'export const t = windowSize as number')).not.toContain('B44')
    expect(ids(UI, '// The words give way to the window as it grows.')).not.toContain('B44')
  })
})

describe('The tier 3 review of ticket 62 stage 2: a window value or a navigator read through another holder (the coordinator)', () => {
  const OTHERS = [UI, SHELL, 'src/packages/domain/x.ts', 'src/main.tsx', 'src/ui/motion/motion-provider.tsx']
  const TABLE = ['src/ui/motion/device-signals.ts', 'src/ui/screens/continue/camera.ts']
  test('F1: navigator read as a property of any other value is a hit in every file outside the table', () => {
    for (const path of OTHERS) {
      for (const text of [
        "addEventListener('resize', (e) => {\n  const n = (e.currentTarget as Window).navigator\n})",
        'export const n = getW().navigator',
        'export const n = h.w\n  .navigator',
        'export const n = h?.navigator',
        "export const n = h['navigator']",
      ]) {
        expect(caught(path, text, 'B17'), `${path}: ${text}`).toBe(true)
      }
    }
  })
  test('F2: a window, self or globalThis value handed on, or anything cast to Window, is a hit in every file, the table files included', () => {
    // Outside src/ui/ lint bans every holder as a global (no-restricted-globals in vite.config.ts), so the scan reads these under src/ui/.
    for (const path of [UI, SHELL, 'src/ui/motion/motion-provider.tsx', ...TABLE]) {
      for (const text of [
        "const getW = () => window\nexport const ua = getW()[['navi', 'gator'].join('')]",
        'function w() {\n  return self\n}',
        'export const all = [window]',
        'export const box = { w: window }',
        'export const box = { window }',
        'export const pick = (yes: boolean) => (yes ? window : null)',
        'export const copy = { ...globalThis }',
        'export const w =\n  window',
        'export const all = Object.values(\n  window,\n)',
        "addEventListener('resize', (e) => {\n  const w = e.currentTarget as Window\n})",
        'export const g = thing as typeof globalThis',
      ]) {
        expect(caught(path, text, 'B44'), `${path}: ${text}`).toBe(true)
      }
    }
  })
  test('F2: the shapes the real code uses are not hits', () => {
    expect(ids(SHELL, "return () => window.removeEventListener('popstate', handler)")).toEqual([])
    for (const text of ['print: () => window.print()', '// Note the window as it grows.']) {
      expect(ids(UI, text), text).toEqual([])
    }
    // The forecast's input has a field named window (its length in days); a key is not the global.
    for (const text of [
      'export const input = {\n  window: 14,\n  start: 1,\n}',
      'return {\n  window: run.window,\n}',
    ]) {
      expect(ids('src/packages/domain/x.ts', text), text).toEqual([])
    }
  })
  test('F2: a cast to Window is a hit outside src/ui/ too, and a local named window in the domain is not', () => {
    for (const path of ['src/packages/domain/x.ts', 'src/main.tsx']) {
      expect(caught(path, 'export const w = thing as Window', 'B44'), path).toBe(true)
    }
    expect(
      ids(
        'src/packages/domain/x.ts',
        'const { window, days } = result\nexport const r = walk({\n  window,\n  days,\n})',
      ),
    ).toEqual([])
  })
  test('F4: building code from text is a hit in every file', () => {
    for (const path of [...OTHERS, ...TABLE]) {
      for (const text of [
        'export const f = new Function("return 1")',
        'export const f = Function("return 1")',
        'export const f = (() => 0).constructor("return 1")',
        'export const v = eval("1")',
      ]) {
        expect(caught(path, text, 'B44'), `${path}: ${text}`).toBe(true)
      }
    }
  })
})

describe('PS-05 audit bypass probes, app.config.ts and SiteFileLink', () => {
  test('all 14 bypass probes from verify-guard-bypasses.mjs are caught', () => {
    const probes: { id: string; path: string; code: string }[] = [
      {
        id: 'app-config-excluded',
        path: 'app.config.ts',
        code: 'export const name = "Example"; localStorage.setItem("k", "v"); fetch("/leak");',
      },
      {
        id: 'shell-top-alias-computed',
        path: 'src/ui/shell/example.ts',
        code: 'const w = top as unknown as Record<string, Function>; w["fe" + "tch"]("/leak");',
      },
      {
        id: 'shell-frames-and-top-computed',
        path: 'src/ui/shell/example.ts',
        code: 'const k = "fe" + "tch"; (frames as unknown as Record<string, Function>)[k]("/leak"); (top as unknown as Record<string, { log: Function }>)["con" + "sole"].log("x");',
      },
      {
        id: 'ui-logical-and-window',
        path: 'src/ui/example.ts',
        code: 'const w = (true && window) as unknown as Record<string, Function>; w["fe" + "tch"]("/leak");',
      },
      {
        id: 'ui-unicode-escape-window',
        path: 'src/ui/example.ts',
        code: 'const w = \\u0077indow as unknown as Record<string, Function>; w["fe" + "tch"]("/leak");',
      },
      {
        id: 'ui-multiline-window-name',
        path: 'src/ui/example.ts',
        code: 'window\n.name = "leaked";',
      },
      {
        id: 'shell-unicode-history-location',
        path: 'src/ui/shell/example.ts',
        code: '\\u0068istory.\\u0070ushState({}, "", "/?q=1"); \\u006cocation.href = "/x";',
      },
      {
        id: 'doc-unicode-defaultView-cookie',
        path: 'src/ui/example.ts',
        code: 'const v = document.\\u0064efaultView; document.\\u0063ookie = "a=1";',
      },
      {
        id: 'doc-cast-and-multiline-bracket',
        path: 'src/ui/example.ts',
        code: 'const d = document as unknown as Record<string, unknown>; d["default" + "View"]; document\n["coo" + "kie"];',
      },
      {
        id: 'csp-allowed-same-origin-sinks',
        path: 'src/ui/example.ts',
        code: [
          'void new FontFace("f", "url(/leak)").load();',
          'void new Audio("/leak");',
          'const el = document.body; el.style.backgroundImage = "url(/leak)";',
        ].join('\n'),
      },
      {
        id: 'jsx-input-image-and-svg-image',
        path: 'src/ui/example.tsx',
        code: 'export const X = () => <><input type="image" src="/leak" /><svg><image href="/leak" /></svg></>;',
      },
      {
        id: 'unbanned-bare-globals',
        path: 'src/ui/example.ts',
        code: 'open("/x"); postMessage("x", "*"); const mc = new MessageChannel(); name = "leak";',
      },
      {
        id: 'createElement-case-multiline-ns',
        path: 'src/ui/example.ts',
        code: 'const ns = ["ht", "tp://www.w3.org/1999/xhtml"].join(""); document.createElement("IMG"); document.createElement(\n"img"\n); document.createElementNS(ns, "img");',
      },
      {
        id: 'multiline-anchor-and-dynamic-import',
        path: 'src/ui/example.tsx',
        code: 'const mod = "./x"; void import\n(mod); export const A = () => <a\n href="/leak">x</a>;',
      },
    ]
    for (const probe of probes) {
      expect(findBans(probe.path, probe.code).length, probe.id).toBeGreaterThan(0)
    }
    // Each sub-form inside the multi-statement probes is also caught on its own.
    expect(ids(UI, 'void new FontFace("f", "url(/leak)").load()').length).toBeGreaterThan(0)
    expect(ids('src/ui/landing/landing.tsx', 'const face = new FontFace("Anton", `url(${path})`)')).toEqual([])
    expect(ids(UI, 'void new Audio("/leak")').length).toBeGreaterThan(0)
    expect(ids(UI, 'el.style.backgroundImage = "url(/leak)"').length).toBeGreaterThan(0)
    expect(ids(UI, '<input type="image" src="/leak" />').length).toBeGreaterThan(0)
    expect(ids(UI, '<svg><image href="/leak" /></svg>').length).toBeGreaterThan(0)
    expect(ids(UI, 'postMessage("x", "*")').length).toBeGreaterThan(0)
    expect(ids(UI, 'new MessageChannel()').length).toBeGreaterThan(0)
    expect(ids(UI, 'new DOMParser()').length).toBeGreaterThan(0)
    expect(ids(UI, 'document.createElement("IMG")').length).toBeGreaterThan(0)
    expect(ids(UI, 'document.createElement(\n"img"\n)').length).toBeGreaterThan(0)
    expect(ids(UI, 'document.createElementNS(ns, "img")').length).toBeGreaterThan(0)
    expect(ids(UI, 'void import\n(mod)').length).toBeGreaterThan(0)
    expect(ids(UI, '<a\n href="/leak">x</a>').length).toBeGreaterThan(0)
    expect(ids('app.config.ts', 'fetch("/leak")').length).toBeGreaterThan(0)
  })
  test('app.config.ts holds only its two literal string exports', () => {
    const config = readFileSync('app.config.ts', 'utf8')
    const statements = config
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '' && !line.startsWith('//'))
    expect(statements).toEqual([
      expect.stringMatching(/^export const name: string = '[^']+'$/),
      expect.stringMatching(/^export const siteUrl: string = 'https:\/\/[a-z0-9.-]+'$/),
    ])
  })
})

describe('pen-test B47 and T2 allowlist (ticket 37, rows S3, S4 and S6)', () => {
  test('S3 B47 catches hand-built markup, dangerous attributes and cross-window messages', () => {
    for (const code of [
      "document.createElement('video')",
      'new DOMParser()',
      'range.createContextualFragment(x)',
      "el.setAttribute('onclick', x)",
      "el.setAttribute('href', x)",
      'el.setAttribute(attrName, x)',
      'parent.appendChild(x)',
      'parent.append(x)',
      'window.postMessage(x)',
      "addEventListener('message', f)",
      'el.setHTML(x)',
      'el.cloneNode(true)',
      'const mk = document.createElement',
      "document.createElement\n('video')",
      "const QUIET_ATTRIBUTE = 'onclick'\nel.setAttribute(QUIET_ATTRIBUTE, x)",
      "el.setAttribute('class', x)",
    ]) {
      expect(caught(UI, code, 'B47'), code).toBe(true)
    }
    // Even inside the audited files, non-audited tags or attributes still trip B47.
    expect(caught('src/ui/motion/grow-into.ts', "document.createElement('video')", 'B47')).toBe(true)
    expect(caught('src/ui/motion/grow-into.ts', "document.createElement('canvas')", 'B47')).toBe(false)
    expect(caught('src/ui/motion/grow-into.ts', 'document.body.append(surface)', 'B47')).toBe(false)
    expect(caught('src/ui/motion/grow-into.ts', "el.setAttribute('class', x)", 'B47')).toBe(false)
    expect(caught('src/ui/shell/handoff-focus.ts', "heading.setAttribute(QUIET_ATTRIBUTE, '')", 'B47')).toBe(false)
    expect(caught('src/ui/shell/handoff-focus.ts', "heading.setAttribute('onclick', '')", 'B47')).toBe(true)
    expect(caught(UI, "el.setAttribute('data-seen', '')", 'B47')).toBe(false)
    expect(caught(UI, "el.setAttribute('aria-label', name)", 'B47')).toBe(false)
  })

  test('S4 ordinary identifiers and prose do not trip B47', () => {
    for (const code of [
      'const appendix = 1',
      'replaceWithStart(id)',
      "const note = 'Please append a note'",
      'const parser = 1',
    ]) {
      expect(caught(UI, code, 'B47'), code).toBe(false)
    }
  })

  test('S6 T2 lets e2e/pen-policy.spec.ts disable autoCheck and refuses e2e/pen-injection.spec.ts', () => {
    const code = "import { test } from './accessibility-fixture.ts'\ntest.use({ autoCheck: false })\n"
    expect(testFileProblems('e2e/pen-policy.spec.ts', code)).toEqual([])
    expect(testFileProblems('e2e/pen-injection.spec.ts', code)).toEqual(['T2 e2e/pen-injection.spec.ts: autoCheck'])
  })
})

describe('private-save narrow B1 and T5 bounds (PRIVATE-SAVE.md)', () => {
  const ADAPTER = PRIVATE_SAVE_FILE

  test('B1 allows only the three constant-key operations in encrypted-plan.ts and rejects all other forms', () => {
    for (const allowed of [
      'const raw = localStorage.getItem(PRIVATE_PLAN_KEY)',
      'localStorage.setItem(PRIVATE_PLAN_KEY, raw)',
      'localStorage.removeItem(PRIVATE_PLAN_KEY)',
    ]) {
      expect(ids(ADAPTER, allowed), allowed).toEqual([])
    }
    for (const forbidden of [
      'localStorage.clear()',
      "localStorage.getItem('plan_vault_v1')",
      'localStorage.setItem(dynamicKey, raw)',
      'localStorage.removeItem(otherKey)',
      'localStorage.key(0)',
      'localStorage.length',
      'const s = localStorage',
      "localStorage['getItem'](PRIVATE_PLAN_KEY)",
      'window.localStorage.getItem(PRIVATE_PLAN_KEY)',
      'globalThis.localStorage.getItem(PRIVATE_PLAN_KEY)',
      'const x = \\u006cocalStorage.getItem(PRIVATE_PLAN_KEY)',
    ]) {
      expect(caught(ADAPTER, forbidden, 'B1'), forbidden).toBe(true)
    }
    expect(caught(ADAPTER, 'sessionStorage.getItem(PRIVATE_PLAN_KEY)', 'B2')).toBe(true)
  })

  test('B1 stays active in every other file including sibling files in src/ui/private-save/', () => {
    for (const path of [
      'src/ui/private-save/private-save-context.tsx',
      'src/ui/private-save/second-adapter.ts',
      'src/ui/guide/save-options-dialog.tsx',
      'src/ui/shell/shell.tsx',
    ]) {
      expect(caught(path, 'localStorage.getItem(PRIVATE_PLAN_KEY)', 'B1'), path).toBe(true)
      expect(caught(path, 'localStorage.setItem(PRIVATE_PLAN_KEY, raw)', 'B1'), path).toBe(true)
    }
  })

  test('the real encrypted-plan.ts defines the single constant key, imports only domain, and has zero top-level storage access', () => {
    const source = readFileSync(ADAPTER, 'utf8')
    expect(findBans(ADAPTER, source)).toEqual([])
    expect(source).toContain("export const PRIVATE_PLAN_KEY = 'plan_vault_v1'")
    expect(source).toContain('export const PBKDF2_ITERATIONS = 600_000')
    expect(importSpecifiers(source)).toEqual(['../../packages/domain'])
    const lines = source.split('\n')
    for (const line of lines) {
      if (/\blocalStorage\b/.test(line)) {
        // Every call must sit inside an indented function body, never at module top level.
        expect(line.startsWith('  ')).toBe(true)
      }
    }
  })

  test('T5 allows allowEncryptedSave only in privacy-guard and encrypted-save specs', () => {
    const code = "import { test } from './accessibility-fixture.ts'\ntest.use({ allowEncryptedSave: true })\n"
    expect(testFileProblems('e2e/encrypted-save.spec.ts', code)).toEqual([])
    expect(testFileProblems('e2e/privacy-guard.spec.ts', code)).toEqual([])
    expect(testFileProblems('e2e/start.spec.ts', code)).toEqual(['T5 e2e/start.spec.ts: allowEncryptedSave'])
  })
})
