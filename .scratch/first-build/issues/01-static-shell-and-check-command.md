# 01: Static shell and check command

**What to build:** The first page of the site and the one command that checks it. A person who opens the built site sees one page with the site's name as its heading. Nothing else is on it yet. The owner and every later ticket get `pnpm check`: lint, a format check, types, unit tests, the static export into `out/`, a check that the export holds no inline code, a first-load size assertion, and a browser smoke test that loads the export under the Content-Security-Policy. This ticket also writes the scaffold by hand, the name check, the `build-commit` meta tag, `serve-out`, and runs stack experiment 1.

**Blocked by:** None

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** f8029223207cb6cb9d606e386f1d186d33a804b3

**Phase:** 1

**Verify:** 1

**Decision references:** spec: Revised Plan; Stack; One static document (the `translate` mark, the closed address); Module layout (the frozen contracts, ticket 01); Privacy by construction (the policy string); Name and configuration; Build, check and deploy; Testing Decisions (seam B); Risks and Limits rows on the stack change and on the first-load budget. `docs/stack.md`: Decisions, Rules that follow (the scaffold), Experiments row 1, Sources. `docs/adr/0002-plain-react-on-vite-plus.md`. `DESIGN.md`: Type (one system font stack), Performance (first load no larger than 200 KB). `CONTEXT.md`: Stack, Conventions. PRD: FR07, AC1 (no storage, no model SDK). `.agents/rules/product-invariants.md`: 5, 6, 8. Review round 2: F85, F105, F117.

- [x] The files under Target files exist with the content written in this ticket, and no other file is added outside `node_modules/`, `out/` and `artifacts/`.
- [x] The named check passes: `pnpm check` runs, in this order, lint and the format check and types (`vp check` on the listed paths), the unit tests, the export (`vp build` into `out/`), the export checks with the size assertion (`node scripts/check-export.ts`) and the browser smoke test on the export (`e2e/smoke.spec.ts` on Chromium). It exits 0. It makes no request to any host but `127.0.0.1`.
- [x] `vp run check` gives the same result as `pnpm check`.
- [x] Types are part of the check. A planted type error in a temporary file under `src/` makes `pnpm check` fail, and the file is removed again. If `vp check` does not fail on it, `tsc --noEmit` is added to the `check` script straight after `vp check`, and the Done note says so.
- [x] Accessibility lint is on as errors. A planted `<img>` with no `alt` in a temporary `.tsx` file under `src/` makes `pnpm check` fail, and the file is removed again.
- [x] Experiment 1 is run and recorded: every `.html` file in `out/` holds no inline script, no `<style>` element and no `style` attribute, and the smoke test loads the site under the policy with no violation. The result is written into `docs/stack.md` under a new heading `## Results`. If experiment 1 fails, the ticket stops and asks the owner, with plain Vite and Vitest as the recommendation.
- [x] The size assertion passes, and the baseline is recorded in `docs/stack.md` under `## Results` and in the Done note: the gzip bytes of the document, of each script and stylesheet, and the total.
- [x] The name check passes, and the working name appears in no tracked or new file other than `app.config.ts`, files under `docs/` and `.scratch/`, and root Markdown files.
- [x] `out/index.html` carries `<meta name="build-commit" content="...">` with the short hash of HEAD, followed by `-dirty` when the tree has uncommitted changes.
- [x] The runtime dependencies are exactly `react` and `react-dom`. The development dependencies are a subset of `vite-plus`, `@vitejs/plugin-react`, `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@playwright/test` and `@axe-core/playwright`. Every version in `package.json` is exact, with no `^` and no `~`. `pnpm-lock.yaml` is committed.
- [x] No dependency build script ran without the owner allowing it by name. If the install stops on one, the ticket reports what the script does and waits.
- [x] `docs/stack.md` Sources lists the Vite+ and Vite documentation pages this ticket relied on, each with the date read.
- [x] `CONTEXT.md` is corrected in two lines: the Toolchain line gives the `check` script in full, and the Conventions line on file naming reads "lowercase with hyphens; unit tests beside the code as `*.test.ts`; browser tests in `e2e/` as `*.spec.ts`".
- [x] The Done note lists the installed version of each dependency, the Node and pnpm versions, and every place where the installed Vite+ names an option differently from this ticket.

## Setup, outside the check

These steps need the network. They run once, before `pnpm check`, and are never part of it.

1. Write `package.json` as given below, without the dependency blocks.
2. Add the dependencies with exact versions: `vp add --save-exact react react-dom`, then `vp add --save-exact -D vite-plus@1.2.0 @vitejs/plugin-react typescript @types/node @types/react @types/react-dom @playwright/test @axe-core/playwright`. Each package other than `vite-plus` takes its latest release on the day. These ten packages are approved with the spec. Any other package needs the owner's word.
3. If `@vitejs/plugin-react` reports an unmet `vite` peer, follow the way the Vite+ guide documents for it. If that way adds a key to `dependencies` or `devDependencies`, or an `overrides` block, stop and ask the owner first, and record the answer in the Done note.
4. From then on, install with the frozen lockfile: `vp install --frozen-lockfile`.
5. Download the browsers: `pnpm exec playwright install chromium webkit`.

The scaffold is written by hand. `vp create` and `vp migrate` are not run, because the folder is not empty.

## Target files

| File | Holds |
|---|---|
| `package.json` | The package fields and scripts below |
| `pnpm-lock.yaml` | Written by the install |
| `tsconfig.json` | The compiler options below |
| `vite.config.ts` | The build, lint, format and unit test settings below, and the document plugin |
| `playwright.config.ts` | The browser test settings below |
| `app.config.ts` | `name` and `siteUrl`. Frozen at the end of phase 1 |
| `index.html` | The one document |
| `src/env.d.ts` | One line: `/// <reference types="vite-plus/client" />` |
| `src/main.tsx` | The entry script |
| `src/ui/shell/app.tsx` | The `App` component for this ticket |
| `src/ui/styles/global.css` | The global stylesheet |
| `src/ui/styles/print.css` | The print stylesheet |
| `scripts/policy.ts` | The policy string as one constant |
| `scripts/serve-out.ts` | The static server for `out/` |
| `scripts/export-checks.ts` | Pure functions for the export checks |
| `scripts/export-checks.test.ts` | Unit tests for them |
| `scripts/check-export.ts` | Runs the export checks and the size assertion on `out/` |
| `scripts/name-check.ts` | Pure functions for the name check |
| `scripts/name-check.test.ts` | The name check |
| `e2e/smoke.spec.ts` | The smoke test |

`.gitignore` already ignores `node_modules/`, `out/` and `artifacts/` and is not changed. `public/` is not created here. Ticket 02 adds it.

The global and print stylesheets sit in `src/ui/styles/`. A screen's own styles are CSS Modules beside its component, from ticket 06 on.

Scripts under `scripts/` are run by Node directly, as `node scripts/<file>.ts`. They use only syntax Node can strip, and every relative import in `scripts/`, `e2e/` and the root config files is written with its `.ts` extension.

## package.json

```json
{
  "name": "nc-capstone",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@12.23.0",
  "engines": { "node": "26.9.0" },
  "scripts": {
    "dev": "vp dev",
    "lint": "vp check src e2e scripts app.config.ts vite.config.ts playwright.config.ts",
    "fix": "vp check --fix src e2e scripts app.config.ts vite.config.ts playwright.config.ts",
    "test:unit": "vp test run",
    "build": "vp build",
    "check:export": "node scripts/check-export.ts",
    "test:e2e": "playwright test --project=chromium",
    "serve-out": "node scripts/serve-out.ts",
    "check": "vp check src e2e scripts app.config.ts vite.config.ts playwright.config.ts && vp test run && vp build && node scripts/check-export.ts && playwright test --project=chromium"
  }
}
```

The `dependencies` and `devDependencies` blocks are added by the install. `pnpm check` means the script `check`. Lint, format and types read only the paths the script names, so no local folder outside them is ever read.

## tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "types": ["node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src", "e2e", "scripts", "app.config.ts", "vite.config.ts", "playwright.config.ts"]
}
```

There is one `tsconfig.json`. There are no path aliases.

## app.config.ts

This is the frozen contract of ticket 01: two named exports, both strings, with these names and meanings.

```ts
// app.config.ts

/** The site's name. This is the only place it is written. */
export const name: string = '<the working name given in the first line of the spec>'

/** The one public address: an https origin with no trailing slash, path, query or fragment.
 *  This placeholder cannot resolve. Ticket 02 sets the real address. */
export const siteUrl: string = 'https://site.invalid'
```

`app.config.ts` imports nothing. Titles, headers, sheet headers and authored text read these two values and never repeat them.

## index.html

```html
<!doctype html>
<html lang="en" translate="no">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>%APP_NAME%</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

The file holds no inline script, no `<style>` element, no `style` attribute and no icon link. The token `%APP_NAME%` is replaced at build time, so the name is not written here.

## The source files

```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/styles/global.css'
import './ui/styles/print.css'
import { App } from './ui/shell/app'

const root = document.getElementById('root')
if (root === null) throw new Error('root element missing')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

```tsx
// src/ui/shell/app.tsx
import { name } from '../../../app.config'

export function App() {
  return (
    <main>
      <h1>{name}</h1>
    </main>
  )
}
```

```css
/* src/ui/styles/global.css */
:root {
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
```

```css
/* src/ui/styles/print.css */
@media print {
  :root {
    background: #fff;
    color: #000;
  }
}
```

Ticket 06 replaces `App` with the shell and builds the base styles. This ticket adds no other component, style or screen.

## vite.config.ts

```ts
// vite.config.ts
import { execFileSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite-plus'
import { name } from './app.config.ts'

const LINT_PATHS_NOTE = 'Lint, format and types read only the paths named in the package scripts.'

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

/** The short hash of HEAD, with -dirty when the tree has uncommitted changes. */
function buildCommit(): string {
  const hash = git('rev-parse', '--short', 'HEAD')
  return git('status', '--porcelain') === '' ? hash : `${hash}-dirty`
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** Writes the name into the document and adds the build-commit meta tag. */
function documentValues(): Plugin {
  return {
    name: 'document-values',
    transformIndexHtml(html) {
      return {
        html: html.replaceAll('%APP_NAME%', escapeHtml(name)),
        tags: [{ tag: 'meta', attrs: { name: 'build-commit', content: buildCommit() }, injectTo: 'head' }],
      }
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [react(), documentValues()],
  build: {
    outDir: 'out',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    sourcemap: false,
    modulePreload: { polyfill: false },
  },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: false,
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
    rules: {
      // the accessibility rules listed under "Accessibility lint", each set to 'error'
    },
  },
})
```

Remove the unused `LINT_PATHS_NOTE` constant if lint reports it. It is here only to state the rule.

Decisions this file fixes:

- The output folder is `out/`, emptied on each build.
- Asset inlining is off, so no file is embedded as a `data:` address.
- There is no source map in the export.
- The module preload polyfill is off, because it would put a `fetch` call in the bundle.
- The build target is Vite's default. The supported browsers are the ones it covers.
- There is one entry, `index.html`. No dynamic `import()` is written anywhere, so nothing is requested after the first load.
- Unit tests run under Vitest in the Node environment. They are found by the explicit glob over `src/` and `scripts/`, and they import `test`, `expect` and `describe` from `vite-plus/test`.
- Formatting is Oxfmt with no semicolons, single quotes, a 120 character line and trailing commas.
- Lint is Oxlint with the plugins listed, with the correctness and suspicious categories as errors, and with warnings failing the check.
- The build fails when `git` cannot give a hash.

Option names follow Vite+ 1.2.0 as its help text and guide give them. Where the installed version names an option differently, use its name for the same setting and record the difference in the Done note. No setting may be dropped for this reason. If a setting has no equivalent, stop and ask the owner.

### Accessibility lint

Each of these `jsx-a11y` rules is set to `'error'` in `lint.rules`, written as `'jsx-a11y/<rule>'`:

`alt-text`, `anchor-has-content`, `anchor-is-valid`, `aria-activedescendant-has-tabindex`, `aria-props`, `aria-role`, `aria-unsupported-elements`, `autocomplete-valid`, `click-events-have-key-events`, `heading-has-content`, `html-has-lang`, `iframe-has-title`, `img-redundant-alt`, `label-has-associated-control`, `lang`, `media-has-caption`, `mouse-events-have-key-events`, `no-access-key`, `no-aria-hidden-on-focusable`, `no-autofocus`, `no-distracting-elements`, `no-noninteractive-tabindex`, `no-redundant-roles`, `no-static-element-interactions`, `prefer-tag-over-role`, `role-has-required-aria-props`, `role-supports-aria-props`, `scope`, `tabindex-no-positive`.

A rule name that the installed Oxlint does not know is left out and named in the Done note.

## playwright.config.ts

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  outputDir: 'artifacts/test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/serve-out.ts',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
```

Browser tests always run against `out/` served by `serve-out`. They never run against `vp dev` or `vp preview`, because a development server injects inline code. Ticket 02 adds the WebKit project.

## scripts/policy.ts

```ts
// scripts/policy.ts
/** The Content-Security-Policy, copied from the spec. Changing it is a tier 3 change. */
export const CONTENT_SECURITY_POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
```

This ticket copies the string and does not decide it. Ticket 02 puts the same string in the header file and makes `serve-out` read the header file.

## serve-out

`scripts/serve-out.ts` serves `out/` as static files with Node's `http` module. It has no dependency.

- It listens on `127.0.0.1`, on the port in the `PORT` environment variable, or 4173 when that is not set.
- At start it exits with code 1 and a message when `out/index.html` does not exist. Otherwise it prints `serve-out listening on http://127.0.0.1:<port>`.
- It answers `GET` and `HEAD` only. Any other method gets status 405.
- The query string is ignored when the file is looked up.
- `/` serves `out/index.html`. Any other path serves the file at that path under `out/`. There is no directory index and no fallback to `index.html`.
- A path that leaves `out/` after it is decoded and resolved, and a path that names no file, get status 404. The body is `out/404.html` when that file exists, and the plain text `Not found` when it does not.
- The `Content-Type` comes from the extension: `.html` is `text/html; charset=utf-8`, `.js` is `text/javascript; charset=utf-8`, `.css` is `text/css; charset=utf-8`, `.json` is `application/json`, `.ico` is `image/x-icon`, `.txt` is `text/plain; charset=utf-8`. Anything else is `application/octet-stream`.
- Every response, a 404 and a 405 included, carries `Content-Security-Policy` with the value of `CONTENT_SECURITY_POLICY`, and `Cache-Control: no-store`.
- It sets no cookie and writes no log file.

## The export checks and the size assertion

`scripts/export-checks.ts` holds pure functions. `scripts/check-export.ts` reads `out/`, calls them, prints the result and exits with code 1 on any problem.

```ts
// scripts/export-checks.ts
export const FIRST_LOAD_LIMIT_BYTES = 200_000

/** Problems in one built HTML file. Empty when clean. */
export function inlineProblems(file: string, html: string): string[]

/** Problems in one built stylesheet. Empty when clean. */
export function cssProblems(file: string, css: string): string[]

/** The root-relative paths the document loads first, in document order with no repeats. */
export function firstLoadAssets(html: string): string[]
```

`inlineProblems` reports each of these, with the file name in the message:

- a `<script>` element with no `src` attribute;
- a `<script>` element with a `src` attribute and content that is not whitespace;
- a `<style>` element;
- a `style` attribute on any element;
- an attribute whose name starts with `on`, such as `onclick`;
- the text `javascript:`;
- the text `data:`;
- a `<base>` element;
- a `<meta>` element with an `http-equiv` attribute;
- a `src` or `href` on a `<script>` or `<link>` element that is not root-relative, meaning it does not start with one `/` followed by a character other than `/`.

`cssProblems` reports the text `url(`, the text `@import` and the text `@font-face`. The build ships no image and no font.

`firstLoadAssets` returns the `src` of every `<script>` element and the `href` of every `<link>` element whose `rel` is `stylesheet` or `modulepreload`.

`check-export.ts` does this:

1. It fails when `out/index.html` does not exist.
2. It runs `inlineProblems` on every `.html` file in `out/`, at any depth, and `cssProblems` on every `.css` file. Ticket 02 adds `404.html`, and this step then covers it with no change.
3. It fails when `out/` holds a file ending in `.map`.
4. It takes `firstLoadAssets(out/index.html)` and fails when a listed file does not exist.
5. It gzips the document and each listed file with `zlib.gzipSync` at level 9 and adds up the byte lengths.
6. It prints one line per file with its gzip bytes, then the total and the limit.
7. It fails when the total is above 200,000 bytes. 200 KB means 200,000 bytes.

On an overrun the ticket stops, and the owner decides what is cut. `pnpm check` asserts the size only. The timing budgets in `DESIGN.md` are measured by the lab run at the gates.

`scripts/export-checks.test.ts` has one case for each bullet under `inlineProblems` and `cssProblems`, one clean document that returns no problem, and one case showing that `firstLoadAssets` returns a script, a stylesheet and a module preload in document order with no repeats.

## The name check

The name check is the one check for the working name. It is a unit test, so `pnpm check` runs it.

```ts
// scripts/name-check.ts
/** True for a path the name may appear in. */
export function isExempt(path: string): boolean

/** The forms of the name that are searched for, in lower case. */
export function needles(name: string): string[]

/** True when the path or the text holds any form of the name. */
export function holdsName(path: string, text: string, name: string): boolean
```

- `isExempt` is true for `app.config.ts`, for a path that starts with `docs/` or `.scratch/`, and for a path with no `/` that ends in `.md`. It is false for every other path.
- `needles` lowers the name, splits it on whitespace into words, and returns the words joined with nothing, with one space, with a hyphen and with an underscore, without repeats.
- `holdsName` lowers the path and the text, turns every run of whitespace in the text into one space, and returns true when either holds a needle.

`scripts/name-check.test.ts` does this:

1. It tests the three functions with the invented name `Zed Quill`, so the test file does not hold the working name. The cases: the four joined forms each match; a match is found when the two words are split across a line break; a match is found in a path; `Zed` alone does not match; and each rule of `isExempt` holds.
2. It imports `name` from `../app.config.ts` and fails when the trimmed name is shorter than 3 characters.
3. It lists the files with `git ls-files --cached --others --exclude-standard -z`, which gives tracked files and new files that are not ignored. It skips a listed file that no longer exists on disk.
4. For each file that is not exempt it reads the file. A file with a zero byte in its first 8,000 bytes is treated as binary, and only its path is checked. The test fails with the list of every path that holds the name.

The package name is `nc-capstone`. No file name, test name, comment or commit message written by this ticket holds the working name.

## The smoke test

`e2e/smoke.spec.ts` imports `test` and `expect` from `@playwright/test`, `name` from `../app.config.ts` and `CONTENT_SECURITY_POLICY` from `../scripts/policy.ts`. Ticket 02 moves it onto the privacy guard. It has one test, which loads `/` and asserts all of this:

- The document response has status 200 and a `content-security-policy` header equal to `CONTENT_SECURITY_POLICY`.
- The `<html>` element has `lang="en"` and `translate="no"`.
- The page title equals `name`, and the one level 1 heading has the text `name`.
- The `build-commit` meta tag's content matches `^[0-9a-f]{7,40}(-dirty)?$`, and its hash part equals the output of `git rev-parse --short HEAD`.
- The computed `font-family` of the root element contains `system-ui`, which shows that the stylesheet loaded under the policy.
- No `securitypolicyviolation` event fired. The test adds the listener with `page.addInitScript` before the page loads.
- No console message of type `error` was logged and no page error was thrown.
- Every request the page made was a `GET` to `http://127.0.0.1:4173`.

These are the values for this ticket. Ticket 06 changes two of the assertions: the page title equals `Start - <name>`, and the one level 1 heading has the text `What do you need today?`. Ticket 06 also deletes `src/ui/styles/global.css` and `src/ui/shell/app.tsx`. The `font-family` assertion then holds through the `html` rule in `src/ui/styles/base.css`. No value in this ticket changes.

## Experiment 1

The question is whether the build holds inline script or style. It passes when step 2 of `check-export.ts` reports nothing and the smoke test passes. Record under `## Results` in `docs/stack.md`: the date, the Vite+ version, pass or fail, and the list of files in `out/`.

`docs/stack.md` names `out/404.html` in this experiment. That file does not exist until ticket 02, which records the same result for it.

If the experiment fails, do not work around it with a hash, a nonce or a weaker policy. Stop and ask the owner. The recommendation is plain Vite with Vitest.

## Comments

- Done 2026-11-30: `vp run check` exit 0 (5/5 tasks; lint, format and types clean on 14 files; 25 unit tests; export checks on 3 files; Chromium smoke test), rerun by the coordinator on 4056138; review: none (Verify 1); experiment 1 passed; first load 67,884 B gzip of 200,000 (document 295, script 67,464, stylesheet 125). Installed: react 19.3.1, react-dom 19.3.1, vite-plus 1.2.0, @vitejs/plugin-react 6.3.0, typescript 7.0.2, @types/node 26.6.11, @types/react 19.3.3, @types/react-dom 19.3.0, @playwright/test 1.65.1, @axe-core/playwright 4.14.1; Node 26.9.0, pnpm 12.23.0. Owner's decisions on 2026-11-30: the Vite+ guide's `overrides` block in `pnpm-workspace.yaml` (vite and vitest 5.0.4 pointed at the Vite+ copies), `react/react-in-jsx-scope` and `import/no-unassigned-import` turned off, TypeScript 7 kept. `vp check` fails a planted type error, so no `tsc --noEmit` was added. No dependency build script ran. Vite+ option names matched the ticket; unverified: WebKit not run (ticket 02), network traffic during the check not captured beyond the smoke test's own requests, Sources lists only the Vite+ guide page read from the installed package.
