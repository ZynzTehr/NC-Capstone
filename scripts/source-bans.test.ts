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
})

describe('B34 to B37 the address and history in the shell', () => {
  test('B35', () => {
    expect(ids(SHELL, 'history.go(-1)\nhistory.back()')).toEqual(['B35', 'B35'])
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

describe('T1 to T3 rules for the test files', () => {
  test('T1', () => {
    const spec = 'e2e/x.spec.ts'
    expect(testFileProblems(spec, "import { test } from '@playwright/test'")).not.toEqual([])
    expect(testFileProblems(spec, "import { test } from './other-fixture.ts'")).not.toEqual([])
    expect(testFileProblems(spec, "import { test, expect } from './accessibility-fixture.ts'")).toEqual([])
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
      'w.name = typed',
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
