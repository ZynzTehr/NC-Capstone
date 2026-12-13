// vite.config.ts
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite-plus'
import { name, siteUrl } from './app.config.ts'
import { NAVIGATOR_FILES } from './scripts/source-bans.ts'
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

/** Rewrites static `styles.foo` CSS-module reads into named imports at build time while preserving CSS side effects so Rolldown constant-folds class strings and drops lookup maps. */
function foldCssModuleMaps(): Plugin {
  const classCache = new Map<string, Set<string>>()
  const classesOf = (cssPath: string): Set<string> => {
    let set = classCache.get(cssPath)
    if (set === undefined) {
      const raw = readFileSync(cssPath, 'utf8').replaceAll(/\/\*[\s\S]*?\*\//g, '')
      set = new Set([...raw.matchAll(/\.([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1] ?? ''))
      classCache.set(cssPath, set)
    }
    return set
  }
  return {
    name: 'fold-css-module-maps',
    apply: 'build',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!source.endsWith('.module.css')) return null
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
      return resolved === null ? null : { ...resolved, moduleSideEffects: true }
    },
    transform(code, id) {
      const cleanId = id.split('?')[0] ?? id
      if (!/\.(?:tsx?|jsx?)$/.test(cleanId) || !code.includes('.module.css')) return null
      let next = code
      let changed = false
      let counter = 0
      const importRe = /^import\s+([A-Za-z_$][\w$]*)\s+from\s+(['"])([^'"]+\.module\.css)\2[;\r]*$/gm
      for (const m of code.matchAll(importRe)) {
        const full = m[0]
        const ident = m[1] ?? ''
        const quote = m[2] ?? "'"
        const spec = m[3] ?? ''
        const cssPath = resolve(dirname(cleanId), spec)
        if (!existsSync(cssPath) || new RegExp(`\\b${ident}\\s*\\[`).test(next)) continue
        const known = classesOf(cssPath)
        const used = new Map<string, string>()
        const propRe = new RegExp(`(?<![.\\w$])${ident}\\.([A-Za-z_][A-Za-z0-9_]*)\\b`, 'g')
        const bodyReplaced = next.replace(propRe, (whole, prop: string) => {
          if (!known.has(prop)) return whole
          let alias = used.get(prop)
          if (alias === undefined) {
            alias = `__c${counter++}`
            used.set(prop, alias)
          }
          return alias
        })
        if (used.size === 0) continue
        const withoutImport = bodyReplaced.replace(full, '')
        const stillReferenced = new RegExp(`(?<![.\\w$])${ident}(?![\\w$])`).test(
          withoutImport.replaceAll(/\/\/.*$/gm, '').replaceAll(/\/\*[\s\S]*?\*\//g, ''),
        )
        const named = [...used.entries()].map(([prop, alias]) => `${prop} as ${alias}`).join(', ')
        const replacement = stillReferenced
          ? `import ${ident}, { ${named} } from ${quote}${spec}${quote}`
          : `import { ${named} } from ${quote}${spec}${quote}`
        next = bodyReplaced.replace(full, replacement)
        changed = true
      }
      return changed ? { code: next, map: null } : null
    },
  }
}

/** Preserves CSS emission for .module.css files whose JS bindings were constant-folded away. */
function keepCssModules(): Plugin {
  return {
    name: 'keep-css-modules',
    apply: 'build',
    enforce: 'post',
    transform(_code, id) {
      if ((id.split('?')[0] ?? id).endsWith('.module.css')) {
        return { code: _code, map: null, moduleSideEffects: 'no-treeshake' }
      }
      return null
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
    foldCssModuleMaps(),
    keepCssModules(),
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
