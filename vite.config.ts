// vite.config.ts
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite-plus'
import { name, siteUrl } from './app.config.ts'
import { NAVIGATOR_FILES, PRIVATE_SAVE_FILE } from './scripts/source-bans.ts'
import { treeState } from './scripts/tree-state.ts'

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

/** The short hash of HEAD, with -dirty when the tree has uncommitted changes. */
function buildCommit(): string {
  const hash = git('rev-parse', '--short', 'HEAD')
  return treeState() === '' ? hash : `${hash}-dirty`
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** The files in public/landing/, for src/ui/landing/landing-assets.ts. A file made later is found at the next build. */
function landingFiles(): string[] {
  return existsSync('public/landing')
    ? readdirSync('public/landing')
        .filter((entry) => !entry.startsWith('.'))
        .toSorted()
    : []
}

/** The files in public/guide/, for src/ui/guide/guide-assets.ts. Closed, predeclared guide art and font manifest. */
function guideFiles(): string[] {
  return existsSync('public/guide')
    ? readdirSync('public/guide')
        .filter((entry) => !entry.startsWith('.'))
        .toSorted()
    : []
}

/** Writes the name and the site's address into the document and adds the build-commit meta tag. */
function documentValues(): Plugin {
  return {
    name: 'document-values',
    transformIndexHtml(html) {
      return {
        html: html.replaceAll('%APP_NAME%', escapeHtml(name)).replaceAll('%SITE_URL%', siteUrl),
        tags: [{ tag: 'meta', attrs: { name: 'build-commit', content: buildCommit() }, injectTo: 'head' }],
      }
    },
  }
}

/** Group 1 of the privacy bans: names that store, send or open anything. Applies to every file under src/. */
const BANNED_GLOBALS = [
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'openDatabase',
  'caches',
  'cookieStore',
  'BroadcastChannel',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'WebTransport',
  'RTCPeerConnection',
  'Worker',
  'SharedWorker',
  'importScripts',
  'Image',
  'navigator',
  // The same object as navigator under another name (lib.dom: `declare var clientInformation: Navigator`), so it is banned in every
  // file, the files of the allowed-files table included.
  'clientInformation',
  'showSaveFilePicker',
  'showOpenFilePicker',
  'showDirectoryPicker',
  'eval',
  'Function',
  'console',
  'opener',
  'open',
  'postMessage',
  'MessageChannel',
  'Audio',
  'FontFace',
  'DOMParser',
  'ReportingObserver',
]
/** Group 3: the address and history. Lifted only in src/ui/shell/history.ts (PS-05), which the scan holds to B35–B37. */
const ADDRESS_GLOBALS = ['history', 'location', 'navigation']
/** Every script extension under src/ plus app.config.ts (PS-05), so no shipped code file escapes lint. */
const SCRIPT_FILES = [
  'app.config.ts',
  ...['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs'].map((ext) => `src/**/*.${ext}`),
]
/** The five files that legitimately use `window` (for print() or window event listeners; PS-05). */
const WINDOW_LIFTED_FILES = [
  'src/ui/shell/history.ts',
  'src/ui/shell/leave-rules.ts',
  'src/ui/shell/lock-on-print.ts',
  'src/ui/screens/week-sheet/week-sheet.tsx',
  'src/ui/screens/preview/preview.tsx',
]
const HISTORY_LIFTED_FILES = ['src/ui/shell/history.ts']
const FONT_FACE_LIFTED_FILES = ['src/ui/landing/landing.tsx', 'src/ui/guide/guide-fonts.ts']
/** The files that may use the global navigator: the keys of the allowed-files table in scripts/source-bans.ts (ticket 60, stage D,
 *  the camera; ticket 62, stage 2, the signals that choose how much moves; the owner's word of 2026-12-08 for both). The lint rule
 *  cannot tell navigator.mediaDevices from navigator.clipboard, so row B17 of that scan holds each file to its own properties:
 *  the table names them, and anything else fails there. */
const NAVIGATOR_LIFTED_FILES = Object.keys(NAVIGATOR_FILES)
/** The single audited consent-gated encrypted-save adapter (owner decision 2026-12-13, PRIVATE-SAVE.md).
 *  Only bare `localStorage` is lifted here; sessionStorage, every holder (window.localStorage, globalThis, etc.),
 *  and all other banned globals stay restricted, and scripts/source-bans.ts holds it to PRIVATE_PLAN_KEY only. */
const PRIVATE_SAVE_LIFTED_FILES = [PRIVATE_SAVE_FILE]
/** The objects that hold every global. Every holder except `window` in the five named files stays banned everywhere under src/. */
const HOLDER_GLOBALS = ['window', 'self', 'globalThis', 'top', 'parent', 'frames']
const HOLDERS = ['window', 'globalThis', 'self', 'top', 'parent', 'frames', 'opener', 'document']

function bannedProperties(names: string[]) {
  return [
    ...HOLDERS.flatMap((object) => names.map((property) => ({ object, property }))),
    { object: 'document', property: 'cookie' },
    { object: 'document', property: 'defaultView' },
    { object: 'document', property: 'write' },
    { object: 'document', property: 'writeln' },
  ]
}

/** Keeps GSAP's verbatim license header on any built chunk that bundles gsap, without adding bytes to the first load (PS-09). */
function gsapLicenceBanner(): Plugin {
  const source = readFileSync('node_modules/gsap/gsap-core.js', 'utf8')
  const match = /\/\*![\s\S]*?\*\//.exec(source)
  if (match === null) throw new Error('gsapLicenceBanner: GreenSock license header not found in gsap-core.js')
  const banner = `${match[0]}\n`
  return {
    name: 'gsap-licence-banner',
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type !== 'chunk') continue
        const hasGsap = Object.keys(item.modules).some((id) => id.includes('/node_modules/gsap/'))
        if (hasGsap && !item.code.startsWith(banner)) item.code = banner + item.code
      }
    },
  }
}

/** True only in the build that scripts/build-withdrawn-export.ts starts. It changes three things together: the register, the output folder and a marker in the document. */
const TEST_REGISTER = process.env['TEST_REGISTER'] === 'withdrawn'
const SHIPPED_REGISTER = resolve('src/packages/content/register.ts')
const WITHDRAWN_REGISTER = resolve('src/packages/content/test-registers/withdrawn.ts')

function testRegister(): Plugin {
  return {
    name: 'test-register',
    enforce: 'pre',
    resolveId(source, importer) {
      if (importer === undefined || !source.startsWith('.')) return null
      const resolved = resolve(dirname(importer), source)
      return resolved === SHIPPED_REGISTER || `${resolved}.ts` === SHIPPED_REGISTER ? WITHDRAWN_REGISTER : null
    },
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { name: 'test-register', content: 'withdrawn' }, injectTo: 'head' }]
    },
  }
}

function listCssModules(dir: string): string[] {
  const found: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) found.push(...listCssModules(full))
    else if (entry.name.endsWith('.module.css')) found.push(relative(process.cwd(), full).replaceAll('\\', '/'))
  }
  return found.toSorted()
}

const KEPT_CLASS_NAMES = new Set([
  'endBar',
  'paidBar',
  'plan',
  'next',
  'primary',
  'selected',
  'tag',
  'codeSquare',
  'poster',
  'warning',
])

const CSS_MODULE_IDS = new Map(listCssModules('src').map((rel, index) => [rel, index.toString(36)]))
const CSS_CLASS_IDS = new Map<string, string>()
for (const rel of CSS_MODULE_IDS.keys()) {
  const raw = readFileSync(resolve(process.cwd(), rel), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//g, '')
  const names = [...new Set([...raw.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((m) => m[1] ?? ''))].toSorted()
  for (const cls of names) {
    if (!KEPT_CLASS_NAMES.has(cls)) {
      CSS_CLASS_IDS.set(`${rel}:${cls}`, `g${CSS_CLASS_IDS.size.toString(36)}`)
    }
  }
}

function cssScopeName(local: string, filename: string): string {
  const rel = relative(process.cwd(), filename.split('?')[0] ?? filename).replaceAll('\\', '/')
  const id = CSS_MODULE_IDS.get(rel) ?? 'z'
  if (KEPT_CLASS_NAMES.has(local)) return `_${local}_${id}`
  return CSS_CLASS_IDS.get(`${rel}:${local}`) ?? `_${local}_${id}`
}

const RETAINED_CSS_MODULES = new Set<string>()
const CSS_CLASS_CACHE = new Map<string, Set<string>>()

function classesOfCss(cssPath: string): Set<string> {
  let set = CSS_CLASS_CACHE.get(cssPath)
  if (set === undefined) {
    const raw = readFileSync(cssPath, 'utf8').replaceAll(/\/\*[\s\S]*?\*\//g, '')
    set = new Set([...raw.matchAll(/\.([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1] ?? ''))
    CSS_CLASS_CACHE.set(cssPath, set)
  }
  return set
}

function foldModuleCssInSource(code: string, cleanId: string): { code: string; changed: boolean; retained: string[] } {
  const retained: string[] = []
  if (!code.includes('.module.css')) return { code, changed: false, retained }
  let next = code
  let changed = false
  const importRe = /^import\s+([A-Za-z_$][\w$]*)\s+from\s+(['"])([^'"]+\.module\.css)\2[;\r]*$/gm
  for (const m of code.matchAll(importRe)) {
    const full = m[0]
    const ident = m[1] ?? ''
    const quote = m[2] ?? "'"
    const spec = m[3] ?? ''
    const cssPath = resolve(dirname(cleanId), spec)
    if (!existsSync(cssPath)) continue
    if (new RegExp(`\\b${ident}\\s*\\[`).test(next)) {
      retained.push(cssPath)
      continue
    }
    const known = classesOfCss(cssPath)
    let replacedAny = false
    const propRe = new RegExp(`(?<![.\\w$])${ident}\\.([A-Za-z_][A-Za-z0-9_]*)\\b`, 'g')
    const bodyReplaced = next.replace(propRe, (whole, prop: string) => {
      if (!known.has(prop)) return whole
      replacedAny = true
      return JSON.stringify(cssScopeName(prop, cssPath))
    })
    if (!replacedAny) {
      retained.push(cssPath)
      continue
    }
    const withoutImport = bodyReplaced.replace(full, '')
    const stillReferenced = new RegExp(`(?<![.\\w$])${ident}(?![\\w$])`).test(
      withoutImport.replaceAll(/\/\/.*$/gm, '').replaceAll(/\/\*[\s\S]*?\*\//g, ''),
    )
    if (stillReferenced) {
      retained.push(cssPath)
      next = bodyReplaced
    } else {
      next = bodyReplaced.replace(full, `import ${quote}${spec}${quote}`)
    }
    changed = true
  }
  return { code: next, changed, retained }
}

function listSrcScripts(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) out.push(...listSrcScripts(full))
    else if (/\.(?:tsx?|jsx?)$/.test(entry.name) && !entry.name.includes('.test.')) out.push(full)
  }
  return out
}

/** Inlines static `styles.foo` CSS-module reads to their deterministic scoped class literals at build time and keeps a
 *  bare side-effect import so every `.module.css` file still emits its full CSS while dead JS maps can be stripped. */
function foldCssModuleMaps(): Plugin {
  return {
    name: 'fold-css-module-maps',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      RETAINED_CSS_MODULES.clear()
      CSS_CLASS_CACHE.clear()
      for (const file of listSrcScripts('src')) {
        const res = foldModuleCssInSource(readFileSync(file, 'utf8'), file)
        for (const cssPath of res.retained) RETAINED_CSS_MODULES.add(cssPath)
      }
    },
    transform(code, id) {
      const cleanId = id.split('?')[0] ?? id
      if (!/\.(?:tsx?|jsx?)$/.test(cleanId)) return null
      const res = foldModuleCssInSource(code, cleanId)
      return res.changed ? { code: res.code, map: null } : null
    },
  }
}

/** Preserves full CSS emission for `.module.css` files while stripping unreferenced JS class-map objects. */
function keepCssModules(): Plugin {
  return {
    name: 'keep-css-modules',
    apply: 'build',
    enforce: 'post',
    transform(code, id) {
      const cleanId = id.split('?')[0] ?? id
      if (!cleanId.endsWith('.module.css')) return null
      if (!RETAINED_CSS_MODULES.has(cleanId) && code.includes('export ')) {
        return { code: 'export {}', map: null, moduleSideEffects: 'no-treeshake' }
      }
      return { code, map: null, moduleSideEffects: 'no-treeshake' }
    },
  }
}

/** Resolves qrcode to its core alphanumeric encoder in production builds since qr-square.tsx only passes alphanumeric segments to create(). */
function qrCoreOnly(): Plugin {
  const SEGMENTS_ID = '\0qr-alphanumeric-segments'
  return {
    name: 'qr-core-only',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === 'qrcode') return this.resolve('qrcode/lib/core/qrcode.js')
      if (source === './segments' && importer !== undefined && importer.includes('/qrcode/lib/core/'))
        return SEGMENTS_ID
      return null
    },
    load(id) {
      if (id !== SEGMENTS_ID) return null
      return [
        `import AlphanumericData from 'qrcode/lib/core/alphanumeric-data.js'`,
        `export const fromArray = (a) => a.filter((s) => s && s.data).map((s) => new AlphanumericData(s.data))`,
        `export const fromString = (d) => [new AlphanumericData(d)]`,
        `export const rawSplit = fromString`,
        `export default { fromArray, fromString, rawSplit }`,
      ].join('\n')
    },
  }
}

/** Wraps CJS react and react/jsx-runtime exports as static ESM bindings for src/ imports so Rolldown emits direct mangled calls instead of `(0,X.jsx)(`. */
function esmReactInterop(): Plugin {
  const JSX_ID = '\0esm-jsx-runtime'
  const REACT_ID = '\0esm-react'
  return {
    name: 'esm-react-interop',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      if (importer === undefined || importer === JSX_ID || importer === REACT_ID || importer.includes('node_modules')) {
        return null
      }
      if (source === 'react/jsx-runtime') return JSX_ID
      if (source === 'react') return REACT_ID
      return null
    },
    load(id) {
      if (id === JSX_ID) {
        return `import _j from 'react/jsx-runtime'\nexport const jsx = _j.jsx, jsxs = _j.jsxs, Fragment = _j.Fragment\nexport default _j\n`
      }
      if (id === REACT_ID) {
        return [
          `import _r from 'react'`,
          `export const { Children, Component, Fragment, Profiler, PureComponent, StrictMode, Suspense, cloneElement, createContext, createElement, createRef, forwardRef, isValidElement, lazy, memo, startTransition, use, useActionState, useCallback, useContext, useDebugValue, useDeferredValue, useEffect, useId, useImperativeHandle, useInsertionEffect, useLayoutEffect, useMemo, useOptimistic, useReducer, useRef, useState, useSyncExternalStore, useTransition, version } = _r`,
          `export default _r`,
        ].join('\n')
      }
      return null
    },
  }
}

/** Shortens static CSS-only custom properties across all built stylesheets while excluding every `--*` referenced in JS/TS, HTML, boot CSS, or E2E tests. */
function shortenCssVars(): Plugin {
  const walk = (dir: string, ext: RegExp): string[] => {
    if (!existsSync(dir)) return []
    const out: string[] = []
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name)
      if (entry.isDirectory()) out.push(...walk(full, ext))
      else if (ext.test(entry.name) && !entry.name.includes('.test.')) out.push(full)
    }
    return out
  }
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const shortName = (n: number): string => {
    let s = ''
    let x = n
    do {
      s = (alphabet[x % alphabet.length] ?? 'a') + s
      x = Math.floor(x / alphabet.length) - 1
    } while (x >= 0)
    return `--${s}`
  }
  return {
    name: 'shorten-css-vars',
    apply: 'build',
    generateBundle(_options, bundle) {
      const excluded = new Set<string>()
      const scanFiles = [...walk('src', /\.(?:tsx?|jsx?|mjs|cjs)$/), ...walk('e2e', /\.ts$/), 'index.html', '404.html']
      for (const file of scanFiles) {
        if (!existsSync(file)) continue
        for (const match of readFileSync(file, 'utf8').matchAll(/--[A-Za-z][A-Za-z0-9_-]*/g)) {
          excluded.add(match[0])
        }
      }
      const cssAssets = Object.values(bundle).filter(
        (item): item is Extract<typeof item, { type: 'asset' }> =>
          item.type === 'asset' && item.fileName.endsWith('.css') && typeof item.source === 'string',
      )
      const counts = new Map<string, number>()
      for (const asset of cssAssets) {
        for (const match of String(asset.source).matchAll(/--[A-Za-z][A-Za-z0-9_-]*/g)) {
          const varName = match[0]
          if (!excluded.has(varName)) counts.set(varName, (counts.get(varName) ?? 0) + 1)
        }
      }
      const map = new Map<string, string>()
      let index = 0
      const sorted = [...counts.entries()].toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      for (const [varName] of sorted) {
        let candidate = ''
        do {
          candidate = shortName(index++)
        } while (excluded.has(candidate) || counts.has(candidate))
        map.set(varName, candidate)
      }
      for (const asset of cssAssets) {
        asset.source = String(asset.source).replaceAll(/--[A-Za-z][A-Za-z0-9_-]*/g, (m) => map.get(m) ?? m)
      }
    },
  }
}

export default defineConfig({
  base: '/',
  envDir: false,
  css: { modules: { generateScopedName: cssScopeName } },
  define: {
    LANDING_FILE_NAMES: JSON.stringify(landingFiles()),
    GUIDE_FILE_NAMES: JSON.stringify(guideFiles()),
  },
  plugins: [
    tailwindcss(),
    react(),
    documentValues(),
    gsapLicenceBanner(),
    qrCoreOnly(),
    esmReactInterop(),
    foldCssModuleMaps(),
    keepCssModules(),
    shortenCssVars(),
    ...(TEST_REGISTER ? [testRegister()] : []),
  ],
  build: {
    outDir: TEST_REGISTER ? 'artifacts/withdrawn-export' : 'out',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    sourcemap: false,
    // Two documents: the app's and the not-found page (404.html, ticket 61 stage 3e), which takes the site's name from the same plugin
    // and holds no script. Vite writes each at the top of out/ under its own name.
    rollupOptions: { input: { index: 'index.html', '404': '404.html' } },
    // A lazy chunk's only script dependency is the entry, which is already loaded, so preloading it again only made
    // WebKit warn that a preloaded script went unused, and the privacy guard fails any console warning. Its CSS is
    // still fetched before the chunk runs.
    modulePreload: {
      polyfill: false,
      resolveDependencies: (_file, deps) => deps.filter((dep) => dep.endsWith('.css')),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.{ts,tsx}'],
    environment: 'node',
    passWithNoTests: false,
    testTimeout: 30_000,
    // The tokens suite reads stylesheets as text with ?raw. Vitest otherwise returns an empty string for a .css import.
    css: { include: [/\.css\?raw$/] },
  },
  fmt: {
    semi: false,
    singleQuote: true,
    printWidth: 120,
    trailingComma: 'all',
  },
  lint: {
    plugins: ['typescript', 'unicorn', 'oxc', 'react', 'jsx-a11y', 'import'],
    categories: { correctness: 'error', suspicious: 'error' },
    options: { typeAware: true, typeCheck: true, denyWarnings: true },
    overrides: [
      {
        files: SCRIPT_FILES,
        rules: {
          'no-restricted-globals': ['error', ...BANNED_GLOBALS, ...ADDRESS_GLOBALS, ...HOLDER_GLOBALS],
          'no-restricted-properties': ['error', ...bannedProperties([...BANNED_GLOBALS, ...ADDRESS_GLOBALS])],
        },
      },
      {
        // Only the five files that call window.print() or attach window listeners may name `window` (PS-05).
        // Every other holder (self, globalThis, top, parent, frames) stays banned everywhere.
        files: WINDOW_LIFTED_FILES,
        rules: {
          'no-restricted-globals': [
            'error',
            ...BANNED_GLOBALS,
            ...ADDRESS_GLOBALS,
            ...HOLDER_GLOBALS.filter((holder) => holder !== 'window'),
          ],
          'no-restricted-properties': ['error', ...bannedProperties([...BANNED_GLOBALS, ...ADDRESS_GLOBALS])],
        },
      },
      {
        // Only src/ui/landing/landing.tsx may construct FontFace for the local Anton poster font (PS-05).
        files: FONT_FACE_LIFTED_FILES,
        rules: {
          'no-restricted-globals': [
            'error',
            ...BANNED_GLOBALS.filter((banned) => banned !== 'FontFace'),
            ...ADDRESS_GLOBALS,
            ...HOLDER_GLOBALS,
          ],
          'no-restricted-properties': ['error', ...bannedProperties([...BANNED_GLOBALS, ...ADDRESS_GLOBALS])],
        },
      },
      {
        // The files of the table may use the global navigator and nothing else that is banned: every other name, every address
        // global and every holder (window.navigator included) stays restricted. Applied after the overrides above, so it wins
        // for these files only.
        files: NAVIGATOR_LIFTED_FILES,
        rules: {
          'no-restricted-globals': [
            'error',
            ...BANNED_GLOBALS.filter((banned) => banned !== 'navigator'),
            ...ADDRESS_GLOBALS,
            ...HOLDER_GLOBALS,
          ],
          'no-restricted-properties': ['error', ...bannedProperties([...BANNED_GLOBALS, ...ADDRESS_GLOBALS])],
        },
      },
      {
        // A scrollable region must be reachable by keyboard, so a section may take a tab stop in these three files and
        // nowhere else: the sheet's tables, the body of the About dialog, which has no control of its own to scroll by,
        // and the body of the Motion dialog (ticket 62), whose last lines lie below its last radio when the text is large
        // and an arrow key on a radio changes the choice instead of scrolling.
        files: ['src/ui/parts/sheet-view.tsx', 'src/ui/screens/about/about.tsx', 'src/ui/motion/motion-dialog.tsx'],
        rules: {
          'jsx-a11y/no-noninteractive-tabindex': [
            'error',
            { tags: ['section'], roles: [], allowExpressionValues: false },
          ],
        },
      },
      {
        // CustomSelect implements the WAI-ARIA select-only combobox/listbox pattern to replace native <select> controls.
        files: ['src/ui/parts/custom-select.tsx'],
        rules: {
          'jsx-a11y/prefer-tag-over-role': 'off',
        },
      },
      {
        // Only the single encrypted-save adapter may name bare localStorage; sessionStorage, all holders (window.localStorage,
        // globalThis, etc.), and all other banned globals remain restricted. scripts/source-bans.ts enforces the single key.
        files: PRIVATE_SAVE_LIFTED_FILES,
        rules: {
          'no-restricted-globals': [
            'error',
            ...BANNED_GLOBALS.filter((banned) => banned !== 'localStorage'),
            ...ADDRESS_GLOBALS,
            ...HOLDER_GLOBALS,
          ],
          'no-restricted-properties': ['error', ...bannedProperties([...BANNED_GLOBALS, ...ADDRESS_GLOBALS])],
        },
      },
      {
        // Only src/ui/shell/history.ts may use history, location and window (PS-05). navigation and all other holders stay banned.
        files: HISTORY_LIFTED_FILES,
        rules: {
          'no-restricted-globals': [
            'error',
            ...BANNED_GLOBALS,
            'navigation',
            ...HOLDER_GLOBALS.filter((holder) => holder !== 'window'),
          ],
          'no-restricted-properties': ['error', ...bannedProperties([...BANNED_GLOBALS, 'navigation'])],
        },
      },
    ],
    rules: {
      'react/react-in-jsx-scope': 'off',
      'import/no-unassigned-import': 'off',
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/anchor-has-content': 'error',
      'jsx-a11y/anchor-is-valid': 'error',
      'jsx-a11y/aria-activedescendant-has-tabindex': 'error',
      'jsx-a11y/aria-props': 'error',
      'jsx-a11y/aria-role': 'error',
      'jsx-a11y/aria-unsupported-elements': 'error',
      'jsx-a11y/autocomplete-valid': 'error',
      'jsx-a11y/click-events-have-key-events': 'error',
      'jsx-a11y/heading-has-content': 'error',
      'jsx-a11y/html-has-lang': 'error',
      'jsx-a11y/iframe-has-title': 'error',
      'jsx-a11y/img-redundant-alt': 'error',
      'jsx-a11y/label-has-associated-control': 'error',
      'jsx-a11y/lang': 'error',
      'jsx-a11y/media-has-caption': 'error',
      'jsx-a11y/mouse-events-have-key-events': 'error',
      'jsx-a11y/no-access-key': 'error',
      'jsx-a11y/no-aria-hidden-on-focusable': 'error',
      'jsx-a11y/no-autofocus': 'error',
      'jsx-a11y/no-distracting-elements': 'error',
      'jsx-a11y/no-noninteractive-tabindex': 'error',
      'jsx-a11y/no-redundant-roles': 'error',
      'jsx-a11y/no-static-element-interactions': 'error',
      'jsx-a11y/prefer-tag-over-role': 'error',
      'jsx-a11y/role-has-required-aria-props': 'error',
      'jsx-a11y/role-supports-aria-props': 'error',
      'jsx-a11y/scope': 'error',
      'jsx-a11y/tabindex-no-positive': 'error',
    },
  },
})
