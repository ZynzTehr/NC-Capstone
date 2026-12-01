# 02: Privacy guard and first deployment

**What to build:** The privacy protections that every later ticket is built under, and the first public address. A person who opens the site at its address gets one page with the site's name, a visible line that says it is a demonstration build, and nothing that stores or sends anything. The browser enforces a Content-Security-Policy that the host sends as a response header. Lint and a source scan stop storage, network, address and outside-link code from being written. One shared fixture, the privacy guard, wraps every browser test from now on and checks requests, the address, `history.state`, storage and the console after each step. A test fails the check when the dependency list changes. One script deploys the tested `out/` folder on the owner's word, and `pnpm check:deployed` reads the headers back from the live address. This ticket also runs stack experiments 2, 3 and 4.

**Blocked by:** 01

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** 2bb89d209606af02bd356abb1516cb5d7adaeac0

**Phase:** 1

**Verify:** 3

**Decision references:** spec: Revised Plan; Stack (the dependency lists, WebKit, the four experiments); One static document (the state object, the static `404.html`); Privacy by construction (the table, the policy, the guard, the seeded journey, the header file); Name and configuration; Build, check and deploy (the header file, `serve-out`, the deploy script, `check:deployed`, the demonstration line and no-index tag); Open Points rows on the deploy project name and on `Referrer-Policy`; Testing Decisions; Risks and Limits rows on entered data, framing, the host and supply chain. `docs/stack.md`: Decisions (Policy, Hosting, Lint and format), Rules that follow (deploying), Experiments rows 2, 3 and 4. `CONTEXT.md`: Stack (Deployment), Key decisions on the demonstration notice and on hosting. `DESIGN.md`: Layout (the line at the foot of every screen), Words. PRD: FR01, FR07, FR08, the section Privacy and service boundaries, AC1, AC9. `.agents/rules/product-invariants.md`: 5, 6, 7, 8. Ticket 01: `scripts/policy.ts`, `serve-out`, the export checks, the smoke test. Review round 2: F94, F95, F117.

- [x] The named check passes: `pnpm check` runs the e2e suite `privacy-guard` (file `e2e/privacy-guard.spec.ts`), and every browser test file imports `test` and `expect` from `e2e/privacy-guard.ts`, or from `e2e/accessibility-fixture.ts` once ticket 06 adds it, which itself takes `test` and `expect` from `e2e/privacy-guard.ts` and from nowhere else. So the guard applies to every later browser test.
- [x] The named check passes: a planted violation fails lint. `scripts/planted-violations.test.ts` and `scripts/source-bans.test.ts` plant every form in the Bans section and each one is caught.
- [x] The named check passes: the allowlist test `no-model-sdk` (file `scripts/no-model-sdk.test.ts`) is green and fails when a row A2 to A9 is planted.
- [x] The named check passes: `pnpm check:deployed` reads the policy back from the production address, on the document, on each first-load asset and on a path that does not exist, and exits 0.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Experiment 2 is recorded in `docs/stack.md` under `## Results`: for each ban row, whether Oxlint or the source scan holds it.
- [x] Experiment 3 is recorded there: the production address returns the policy on HTML and on assets and sets no cookie, by `pnpm check:deployed`, and the owner has opened the address in a private window. If the host does not serve the headers, the ticket stops and asks the owner, with Cloudflare Pages and a `_headers` file as the recommendation.
- [x] Experiment 4 is recorded there: the WebKit project starts and runs the smoke test, or the fallback under WebKit was taken.
- [x] The request that needs `img-src 'self'` is recorded there. If no request needs it, the ticket asks the owner before changing the policy.
- [x] The export check from ticket 01 passes on `out/404.html`, and that result is recorded as the second half of experiment 1.
- [x] `public/vercel.json` reaches `out/vercel.json` on every build with no `seal-export` script. `CONTEXT.md` and `docs/stack.md` are corrected where they say the file is generated. If the build does not copy it, the ticket adds `scripts/seal-export.ts`, which copies it after each build, and the `check` script calls it straight after `vp build`.
- [x] `app.config.ts` holds the real `siteUrl`, and `scripts/deploy-config.ts` holds the project name. Both come from the owner. Neither uses the working name.
- [x] The deploy script ran only on the owner's word in the current conversation, and the Done note quotes the hash it deployed.
- [x] The owner has turned the Vercel toolbar off for the project and confirmed that Web Analytics and Speed Insights are off, before the first deploy. The Done note records the owner saying so.
- [x] The live document shows the demonstration line and carries the no-index tag.
- [x] No agent read, typed, stored or passed a Vercel credential. The script passes no token.
- [x] Nothing in `src/` was given an exemption from a ban. The bans do not apply to `e2e/` or `scripts/`.
- [x] An adversarial review by several reviewers is recorded in the ticket, with each finding and its outcome, and the owner has signed the ticket off.

## Owner inputs, needed before the deploy steps

Everything in this ticket up to the deploy can be built and checked without these. The ticket stops before `siteUrl` is set and asks the owner for both.

| Input | Rule |
|---|---|
| The Vercel project name | Chosen and created by the owner. Neutral, and not the working name |
| The production address | An `https` origin with no trailing slash, as the host shows it for that project |

Before the first deploy the owner also signs the Vercel command-line tool in on this machine, turns the toolbar off, and keeps Web Analytics and Speed Insights off. The account's data preference about AI training is the owner's setting.

## Target files

| File | Change |
|---|---|
| `public/vercel.json` | New. The header file |
| `public/404.html` | New. The static 404 document |
| `index.html` | Add the no-index tag and the demonstration line |
| `app.config.ts` | Set `siteUrl` |
| `scripts/policy.ts` | Add the constants under Fixed strings |
| `scripts/serve-out.ts` | Read the headers from `out/vercel.json` |
| `scripts/header-file.test.ts` | New. Rows H1 to H3 |
| `scripts/serve-out.test.ts` | New. Rows H4 to H9 |
| `scripts/no-model-sdk.test.ts` | New. Rows A1 to A10 |
| `scripts/source-bans.ts` | New. The scan |
| `scripts/source-bans.test.ts` | New. The scan rows of B1 to B40, and rows T1 to T3 |
| `scripts/planted-violations.test.ts` | New. The Oxlint rows of B1 to B40 |
| `scripts/deployed-checks.ts` | New. Pure checks of fetched responses |
| `scripts/deployed-checks.test.ts` | New. Rows D1 to D14 |
| `scripts/check-deployed.ts` | New. Reads the live site |
| `scripts/out-hash.ts` | New. The hash of `out/` |
| `scripts/stamp-check.ts` | New. Writes the pass stamp |
| `scripts/deploy-preflight.ts` | New. Pure refusal rules |
| `scripts/deploy-preflight.test.ts` | New. Rows P1 to P10 |
| `scripts/deploy-config.ts` | New. `export const vercelProject: string` |
| `scripts/deploy.ts` | New. The deploy script |
| `e2e/seeds.ts` | New. The seed list and its forms |
| `e2e/privacy-guard.ts` | New. The fixture |
| `e2e/privacy-guard.spec.ts` | New. Rows G1 to G30 |
| `e2e/smoke.spec.ts` | Import `test` from the guard. Add rows S1 to S3 |
| `playwright.config.ts` | Add the WebKit project |
| `vite.config.ts` | Add the Oxlint ban rules |
| `package.json` | The scripts below |
| `.gitignore` | Add the line `zz-planted.*` |
| `docs/stack.md`, `CONTEXT.md` | The results and the corrections named in the criteria |

## Fixed strings

```ts
// scripts/policy.ts, added to the constant from ticket 01
export const REFERRER_POLICY = 'no-referrer'
export const DEMONSTRATION_LINE = 'demonstration build, fictional examples, not yet reviewed for public use'
export const NOINDEX_TAG = '<meta name="robots" content="noindex" />'
export const NOT_FOUND_HEADING = 'Page not found'
```

The header file is `public/vercel.json`, exactly this:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
        },
        { "key": "Referrer-Policy", "value": "no-referrer" }
      ]
    }
  ]
}
```

The file sets `Referrer-Policy: no-referrer`. This is the spec's recommended reading, as a second guard behind the link component, and the tier 3 review of this ticket settles it. The file holds no other key.

`index.html` gains two lines. The tag goes in the head, after the viewport tag. The paragraph goes in the body, straight after `<div id="root"></div>`:

```html
<meta name="robots" content="noindex" />
```

```html
<p id="demonstration-notice">demonstration build, fictional examples, not yet reviewed for public use</p>
```

The line is written in the document and not rendered by a script, so it shows before the app starts, and `check:deployed` can read it. Ticket 06 styles it as part of the foot of every screen.

`public/404.html` is exactly this. It has no stylesheet and no script, and it does not hold the name:

```html
<!doctype html>
<html lang="en" translate="no">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Page not found</title>
  </head>
  <body>
    <h1>Page not found</h1>
    <p>This address is not part of the site.</p>
    <p><a href="/">Go to the start page</a></p>
    <p>demonstration build, fictional examples, not yet reviewed for public use</p>
  </body>
</html>
```

## package.json scripts

The `check` script from ticket 01 gains the WebKit run and the stamp. These scripts are added or changed:

```json
{
  "test:e2e": "playwright test --project=chromium",
  "test:webkit": "playwright test --project=webkit",
  "check": "vp check src e2e scripts app.config.ts vite.config.ts playwright.config.ts && vp test run && vp build && node scripts/check-export.ts && playwright test --project=chromium && (playwright test --project=webkit || echo 'WEBKIT: the failures above are reported in the ticket and do not fail the check') && node scripts/stamp-check.ts",
  "check:deployed": "node scripts/check-deployed.ts",
  "deploy:site": "node scripts/deploy.ts"
}
```

The deploy script is named `deploy:site` because `pnpm deploy` is a pnpm command of its own.

## serve-out and the header file

`serve-out` now takes its headers from `out/vercel.json` and no longer imports the policy constant.

- At start it exits with code 1 and a message when `out/vercel.json` does not exist or is not valid JSON.
- It supports one shape only: a `headers` list with exactly one entry whose `source` is `/(.*)`. Any other key, entry or source makes it exit with code 1, so the file cannot grow a rule that the tests do not serve.
- Every response, a 404 and a 405 included, carries each header in that entry, plus `Cache-Control: no-store`.
- A request for `/vercel.json` gets the 404 response.
- Everything else is as ticket 01 wrote it.

The pure part is exported for the unit test: `export function readHeaderFile(text: string): { key: string; value: string }[]`, which throws on an unsupported shape.

## Bans

These are the closed lists. A ban applies to every `.ts`, `.tsx` and `.css` file under `src/`, test files included. No ban applies to `e2e/`, `scripts/` or the root config files, which must read storage and make requests to do their work. There is no exemption comment: `oxlint-disable` and `eslint-disable` are themselves banned in `src/` (row B40).

### How a row is held

Each row has one mechanism, decided by experiment 2 in this order.

1. Rows marked "scan only" are held by the source scan.
2. For every other row, configure the Oxlint rule named for its group and plant each form of the row. Oxlint holds the row only when every planted form makes `vp lint` exit with an error. Otherwise the scan holds the row and the Oxlint rule for that row is removed from the config.
3. The ticket records the result for each row in `docs/stack.md`.

The scan is `scripts/source-bans.ts`:

```ts
export type BanHit = { id: string; path: string; line: number; text: string }
/** Every ban the scan holds that this file breaks. path is relative to the repository root, with forward slashes. */
export function findBans(path: string, text: string): BanHit[]
/** The import specifiers in a file: static imports, re-exports, import() and require(). */
export function importSpecifiers(text: string): string[]
```

The scan reads raw text, so a banned form inside a comment or a string also fails. `scripts/source-bans.test.ts` plants each scan-held form through `findBans` with an invented path, and then runs `findBans` over every real file under `src/`, skipping any file whose name starts with `zz-planted.`, and expects no hit.

`scripts/planted-violations.test.ts` proves each Oxlint-held form. For each one it writes a file named `zz-planted.ts` or `zz-planted.tsx` at the path the row needs, runs `vp lint <that file>`, expects a non-zero exit, and deletes the file in a `finally` block. The cases run one after another, not in parallel. `.gitignore` ignores `zz-planted.*`, so a crashed run cannot be committed.

### Group 1: banned global names, everywhere in `src/`

Oxlint rule: `no-restricted-globals` for the bare name, with `no-restricted-properties` for the same name read from `window`, `globalThis`, `self` or `document`. Each row has two planted forms: the bare one shown, and the same call written on `window.`.

| Row | Name | Bare planted form | Scan pattern if Oxlint does not hold it |
|---|---|---|---|
| B1 | `localStorage` | `localStorage.setItem('a', 'b')` | `/\blocalStorage\b/` |
| B2 | `sessionStorage` | `sessionStorage.setItem('a', 'b')` | `/\bsessionStorage\b/` |
| B3 | `indexedDB` | `indexedDB.open('a')` | `/\bindexedDB\b/` |
| B4 | `openDatabase` | `openDatabase('a', '1', 'a', 1)` | `/\bopenDatabase\b/` |
| B5 | `caches` | `caches.open('a')` | `/\bcaches\s*\./` |
| B6 | `cookieStore` | `cookieStore.set('a', 'b')` | `/\bcookieStore\b/` |
| B7 | `BroadcastChannel` | `new BroadcastChannel('a')` | `/\bBroadcastChannel\b/` |
| B8 | `fetch` | `fetch('/a')` | `/\bfetch\s*\(/` |
| B9 | `XMLHttpRequest` | `new XMLHttpRequest()` | `/\bXMLHttpRequest\b/` |
| B10 | `WebSocket` | `new WebSocket('wss://a.invalid')` | `/\bWebSocket\b/` |
| B11 | `EventSource` | `new EventSource('/a')` | `/\bEventSource\b/` |
| B12 | `WebTransport` | `new WebTransport('https://a.invalid')` | `/\bWebTransport\b/` |
| B13 | `RTCPeerConnection` | `new RTCPeerConnection()` | `/\bRTCPeerConnection\b/` |
| B14 | `Worker` and `SharedWorker` | `new Worker('/a.js')` | `/\bnew\s+(Shared)?Worker\b/` |
| B15 | `importScripts` | `importScripts('/a.js')` | `/\bimportScripts\b/` |
| B16 | `Image` | `new Image().src = '/a'` | `/\bnew\s+Image\b/` |
| B17 | `navigator`, which covers beacons, the clipboard, service workers, storage and sharing | `navigator.sendBeacon('/a')` | `/\bnavigator\s*\./` |
| B18 | `showSaveFilePicker`, `showOpenFilePicker`, `showDirectoryPicker` | `showSaveFilePicker()` | `/\bshow(SaveFile\|OpenFile\|Directory)Picker\b/` |
| B19 | `open`, as `window.open` | `window.open('/a')`. This row has the `window.` form only | `/\b(window\|globalThis\|self)\s*\.\s*open\b/` |
| B20 | `eval` | `eval('1')` | `/\beval\s*\(/` |
| B21 | `console` | `console.log('a')` | `/\bconsole\s*\./` |

In a table cell `\|` stands for the regular expression's `|`.

### Group 2: banned member and attribute forms, everywhere in `src/`

These are scan only. A form is planted through `findBans`.

| Row | What is banned | Planted form | Scan pattern |
|---|---|---|---|
| B22 | `document.cookie` | `document.cookie = 'a=b'` | `/\.cookie\b/` |
| B23 | `window.name`, which outlives a page load | `window.name = 'a'` | `/\b(window\|globalThis\|self)\s*\.\s*name\b/` |
| B24 | The clipboard and copy commands | `document.execCommand('copy')` | `/\.clipboard\b/` and `/\bexecCommand\b/` |
| B25 | Downloads | `<a download="a.txt">` and `URL.createObjectURL(blob)` | `/\bdownload=["'{]/`, `/\.download\b/` and `/\bcreateObjectURL\b/` |
| B26 | File upload | `<input type="file" />` | `/type\s*=\s*["'{]+\s*["']?file\b/` |
| B27 | A later request for code | `import('./a')` | `/\bimport\s*\(/` |
| B28 | Server actions and form posts | `'use server'`, `<form action="/a">`, `<button formAction={a}>`, `<form method="post">` | `/["']use server["']/`, `/\b(action\|formAction\|method)=["'{]/` |
| B29 | Markup built from text | `el.innerHTML = a`, `dangerouslySetInnerHTML` | `/\b(innerHTML\|outerHTML\|insertAdjacentHTML\|dangerouslySetInnerHTML\|srcdoc\|srcDoc)\b/` and `/\bdocument\s*\.\s*write(ln)?\b/` |
| B30 | Inline styles | `<p style={{ color: 'red' }}>` | `/\bstyle=["'{]/` |
| B31 | Elements that load a resource | `<img src="/a" />`, `<iframe>`, `<script>`, `<link>` | `/<(img\|picture\|source\|video\|audio\|iframe\|embed\|object\|script\|link\|style\|base\|meta)[\s/>]/` and `/\b(srcSet\|ping)\s*=/` |
| B32 | In `.css` files: images, imports and fonts | `background: url(/a.png)` | `/url\(/`, `/@import/`, `/@font-face/`, `/image-set\(/` |
| B33 | Contact links | `'mailto:a@a.invalid'` | `/\b(mailto\|tel\|sms):/` |

The attribute patterns of B25, B28 and B30, and of B39 below, match an attribute as the formatter writes it: the name, `=` with no space on either side, then a quote or a brace. `vp check` fails a file in `src/` that is not formatted, so an attribute cannot be written any other way. An assignment or a comparison is formatted with spaces round the operator, so ordinary TypeScript such as `income.method === 'cash'`, `const method = 'cash'`, `const action = {}`, `event.target === el` and `target = 'start'` gives no hit.

### Group 3: the address and history

| Row | What is banned | Where | Planted form | Mechanism |
|---|---|---|---|---|
| B34 | The globals `history`, `location` and `navigation` | Every file under `src/` outside `src/ui/shell/` | `history.pushState({}, '')` and `location.assign('/a')` in `src/ui/screens/zz-planted.ts` | Oxlint `no-restricted-globals` in an override for those paths, with the `window.` forms by `no-restricted-properties`. Scan pattern: `/\b(history\|location\|navigation)\s*\.\s*(?!(?:test\.)?tsx?\b)[A-Za-z_$]/`. The lookahead skips a file name such as `history.ts` in an import path |
| B35 | Any use of `history` in the shell other than `history.state` and the two calls in B36 | `src/ui/shell/` | `history.go(-1)` | Scan only. Every match of `/\bhistory\s*\.\s*(?!(?:test\.)?tsx?\b)([A-Za-z_$]+)/` must capture `state`, `pushState` or `replaceState`. The lookahead skips the file names `history.ts`, `history.tsx`, `history.test.ts` and `history.test.tsx`, so an import path or a path in a comment is not a hit |
| B36 | A history write that passes an address | `src/ui/shell/` | `history.pushState(state, '', '/a')` and `history.replaceState(state, '', '#a')` | Scan only. Every line that holds `pushState(` or `replaceState(` must match `/history\.(pushState\|replaceState)\([^,()]+, ''\)\s*;?\s*$/`. The state argument is one plain expression and the call sits on one line |
| B37 | Any use of `location` in the shell other than a reload, and any use of `navigation` | `src/ui/shell/` | `location.href = '/a'` | Scan only. Every match of `/\blocation\s*\./` must be followed by `reload()`. `/\bnavigation\s*\./` has no allowed form |

### Group 4: outside links

These are scan only.

| Row | What is banned | Where | Planted form | Scan pattern |
|---|---|---|---|---|
| B38 | A written address of another origin | Every file under `src/` outside `src/packages/content/` | `'https://a.invalid/'` and `'//a.invalid/x'` | `/https?:/i` and `/["'\x60]\/\/[A-Za-z0-9]/` |
| B39 | A raw anchor, and the attributes that open a tab | Every file under `src/` other than `src/ui/parts/external-link.tsx` | `<a href={x}>` and `<span target="_blank">` | `/<a[\s>]/` and `/\b(target\|rel)=["'{]/` |
| B40 | A lint exemption comment | Every file under `src/` | `// oxlint-disable-next-line` | `/\b(oxlint\|eslint)-disable/` |

`src/ui/parts/external-link.tsx` does not exist yet. Ticket 07 builds it, and the ban already names its path.

### Group 5: import boundaries

Oxlint rule: `no-restricted-imports`, in one override per folder. If a planted form passes lint, the scan holds that row with `importSpecifiers`, by resolving each relative specifier against the file's folder. A file named `*.test.ts` may also import `vite-plus/test` in every row.

| Row | Files | May import | Planted form |
|---|---|---|---|
| I1 | `src/packages/domain/**` | Relative paths that stay inside `src/packages/domain/`. Nothing else: no package, no `node:` module, no `.css` | `import 'react'`, `import '../content/x'`, `import 'node:fs'` |
| I2 | `src/packages/content/**` | Relative paths inside `src/packages/content/`, and `app.config`. From `src/packages/domain/` only `import type` of the names `LocalDate` and `DateValue` | `import { apply } from '../domain'`, `import type { Session } from '../domain'`, `import 'react'` |
| I3 | `src/packages/sheets/**` | Relative paths inside `src/packages/`, and `app.config`. No `react`, no `src/ui/`, no `.css` | `import 'react'`, `import '../../ui/parts/x'` |
| I4 | `src/ui/**` and `src/main.tsx` | Relative paths inside `src/`, `app.config`, `react`, `react/jsx-runtime`, `react-dom` and `react-dom/client` | `import 'lodash'`, `import '../../../scripts/policy'` |
| I5 | Every file under `src/` | Nothing under `e2e/`, `scripts/` or `docs/`, no `.json` file, and no package other than the four in I4 | `import '../../docs/product/x.json'` |

### Rules for the test files

| Row | Rule | Held by |
|---|---|---|
| T1 | `@playwright/test` is imported only by `e2e/privacy-guard.ts` and `playwright.config.ts`. Every `e2e/*.spec.ts` imports `test` and `expect` from `./privacy-guard.ts` or from `./accessibility-fixture.ts`, and from no other file. `e2e/accessibility-fixture.ts`, which ticket 06 adds, must import `test` and `expect` from `./privacy-guard.ts` and from nowhere else, and must not import `@playwright/test`. The rule about that file applies once the file exists. From ticket 06 on, every `e2e/*.spec.ts` imports `test` and `expect` from `./accessibility-fixture.ts` only, and a spec that imports them from `./privacy-guard.ts` is reported. Ticket 06 changes this case to hold that | A case in `scripts/source-bans.test.ts` that reads `e2e/` |
| T2 | The option `autoCheck` is written only in `e2e/privacy-guard.ts` and `e2e/privacy-guard.spec.ts` | The same |
| T3 | The option `extraPaths` is written only in `e2e/privacy-guard.ts`, `e2e/privacy-guard.spec.ts` and `e2e/smoke.spec.ts` | The same |

## The dependency allowlist test

`scripts/no-model-sdk.test.ts` is the suite `no-model-sdk`. It is the one check for AI packages. It reads `package.json`, `pnpm-lock.yaml` and the list of tracked files, and holds these rules as constants written in the test:

```ts
const RUNTIME = ['react', 'react-dom']
const DEVELOPMENT = [
  'vite-plus', '@vitejs/plugin-react', 'typescript', '@types/node',
  '@types/react', '@types/react-dom', '@playwright/test', '@axe-core/playwright',
]
const MODEL_PACKAGES = [
  'openai', 'anthropic', 'ai', 'cohere-ai', 'ollama', 'replicate', 'groq-sdk', 'together-ai',
  'llamaindex', 'langchain', 'onnxruntime-web', 'onnxruntime-node',
]
const MODEL_SCOPES = [
  '@anthropic-ai/', '@ai-sdk/', '@google/generative-ai', '@google/genai', '@mistralai/', '@langchain/',
  '@huggingface/', '@xenova/', '@azure/openai', '@aws-sdk/client-bedrock', '@tensorflow/',
]
```

- The keys of `dependencies`, sorted, equal `RUNTIME` exactly.
- Every key of `devDependencies` is in `DEVELOPMENT`.
- `package.json` has no `optionalDependencies`, `peerDependencies`, `bundledDependencies` or `bundleDependencies` key.
- `package.json` has no `overrides`, `resolutions` or `pnpm.overrides` key. If ticket 01 added one on the owner's word, the test instead expects exactly that object, copied from ticket 01's Done note.
- Every version in both blocks matches `^\d+\.\d+\.\d+$`. A range, a tag, a URL, a git address, a file path and an alias all fail.
- No package name in `pnpm-lock.yaml` equals an entry of `MODEL_PACKAGES` or starts with an entry of `MODEL_SCOPES`.
- `git ls-files` lists no file whose name is `.env` or starts with `.env.`, other than `.env.example`.

The pure part is one function, `allowlistProblems(pkg: unknown, lockText: string, trackedFiles: string[]): string[]`, so each row can be planted without touching the real files. A change to this test is always a tier 3 ticket.

## The privacy guard

`e2e/privacy-guard.ts` is the fixture every browser test runs under.

```ts
// e2e/privacy-guard.ts
import { test as base, expect } from '@playwright/test'

export type Guard = {
  /** Runs the body as a named step, then check(). */
  step(name: string, body: () => Promise<void>): Promise<void>
  /** Every problem seen so far and found now. Empty when clean. Each entry is '<code>: <detail>'. */
  problems(): Promise<string[]>
  /** Fails the test when problems() is not empty, and prints every entry. */
  check(): Promise<void>
}

export const test = base.extend<{ guard: Guard; autoCheck: boolean; extraPaths: string[] }>({
  autoCheck: [true, { option: true }],
  extraPaths: [[], { option: true }],
  guard: [async ({ context, page, baseURL, autoCheck, extraPaths }, use) => { /* below */ }, { auto: true }],
})
export { expect }
```

- The fixture is automatic, so it runs for every test whether or not the test names `guard`.
- It sets up its listeners and its route before the test body runs.
- After the test body it calls `check()`, unless `autoCheck` is false. Only the self-tests in `e2e/privacy-guard.spec.ts` set it to false, and they assert on `problems()`.
- A journey calls `guard.step` for each step, so the checks run after each step and not only at the end.
- `extraPaths` lists paths that a test expects to be answered 404. Only the 404 test and the self-tests use it.

Ticket 06 adds `e2e/accessibility-fixture.ts`, whose `test` extends the `test` exported here and which exports this file's `expect` again, and moves the spec files to import from it. Rule T1 allows that as this ticket writes it. Ticket 06 then tightens the T1 case in `scripts/source-bans.test.ts`, so that every spec file imports from the accessibility fixture and from no other file. That is a change to a rule for the test files. It changes no check in the guard's tables, and every browser test still runs under the guard.

### What the guard checks

The base origin is the origin of `baseURL`. The app page is the page the fixture gives the test.

Requests, for every request in the browser context, taken from `context.on('request')` and `context.on('response')`:

| Code | A problem when |
|---|---|
| `request-other-host` | The request's origin is not the base origin. The guard aborts every such request through `context.route`. One kind is allowed and is not a problem: the main-frame navigation of a page that the app page opened. It is still aborted |
| `request-method` | The method is not `GET` |
| `request-query` | The URL has a query string |
| `request-body` | The request has a body |
| `request-path` | The request is to the base origin and its path is not `/`, not `/favicon.ico`, not a file that exists under `out/`, and not in `extraPaths`. A request to another host is never a `request-path` problem. Every other request row applies to it |
| `request-referer` | The request has a `referer` header. This includes the allowed navigation to another host |
| `request-cookie` | The request has a `cookie` header |
| `response-status` | The status is not 200. A 404 is allowed for `/favicon.ico` and for a path in `extraPaths` |
| `response-policy` | A same-origin response's `content-security-policy` header does not equal `CONTENT_SECURITY_POLICY` |
| `response-referrer-policy` | A same-origin response's `referrer-policy` header is not `no-referrer` |
| `response-set-cookie` | A response has a `set-cookie` header |
| `websocket` | The app page opened a WebSocket |
| `download` | The app page started a download |

The address and history, read from the app page at each check:

| Code | A problem when |
|---|---|
| `url` | `page.url()` is not the base origin followed by `/`. A page still on `about:blank` is skipped |
| `history-state` | `history.state` is neither `null` nor an object whose keys are exactly `app`, `screen` and `load`, where `app` is `true`, `screen` matches `^[a-z][a-z-]{0,39}$` and `load` matches `^[A-Za-z0-9_-]{8,64}$` |

These three keys are the state object the spec describes: the marker, the screen id and the page-load id, which is a random value made at startup. Ticket 06 writes its history entries in this shape. Until then `history.state` is `null`.

The storage surfaces. This is the closed list the guard reads at each check, on the app page:

| Code | Surface | A problem when |
|---|---|---|
| `storage-cookie` | `document.cookie`, and `context.cookies()` for every origin | Either is not empty |
| `storage-local` | `localStorage` | `length` is not 0 |
| `storage-session` | `sessionStorage` | `length` is not 0 |
| `storage-indexeddb` | `indexedDB.databases()` | The list is not empty |
| `storage-cache` | `caches.keys()` | The list is not empty |
| `storage-service-worker` | `navigator.serviceWorker.getRegistrations()`, and `context.serviceWorkers()` | Either is not empty |
| `storage-window-name` | `window.name` | It is not the empty string |
| `storage-opfs` | The entries of `navigator.storage.getDirectory()` | There is any entry |

A surface that the browser does not offer is skipped for that browser and named in the test output. The clipboard cannot be read without a permission prompt, so it is held by ban B24 alone.

The console and the policy:

| Code | A problem when |
|---|---|
| `console` | The app page logged a message of type `error` or `warning` |
| `page-error` | The app page threw an uncaught error |
| `policy-violation` | A `securitypolicyviolation` event fired. The guard listens through `page.addInitScript` and exposes the events to itself with `page.exposeBinding` |

Seeds:

| Code | A problem when |
|---|---|
| `seed` | Any form of any seed appears in a request URL, a request header value, a request body, the page URL, the JSON text of `history.state`, the page title, a key or value of any storage surface above, or the text of any console message |

The proof is structural: the rules above hold whatever a person types. Seed matching is a second net.

### Seeds

```ts
// e2e/seeds.ts
export type Seed = { kind: 'amount' | 'text'; typed: string }

/** Values no page would contain. Every amount and free-text value a browser test types is listed here. */
export const seeds: Seed[] = [
  { kind: 'amount', typed: '731.19' },
  { kind: 'amount', typed: '268.43' },
  { kind: 'text', typed: 'SEED-LABEL-KQ7' },
]

/** The forms searched for: as typed, percent-encoded, base64 of its UTF-8 bytes, and for an amount its integer cents. */
export function seedForms(seed: Seed): string[]
```

`seedForms` of `731.19` returns `731.19`, `NzMxLjE5` and `73119`. Its percent-encoded form equals the typed form, so it is not repeated. `seedForms` of `268.43` returns `268.43`, `MjY4LjQz` and `26843`, for the same reason. `seedForms` of `SEED-LABEL-KQ7` returns `SEED-LABEL-KQ7` and `U0VFRC1MQUJFTC1LUTc=`. The search is a case-sensitive substring match.

Nothing can be typed in this ticket, so the seeded journey types no seed yet. Each later ticket that adds a field adds a step to the journey that types a seed into it, and adds any new seed to this list. Adding a seed or a step is not a change to the guard. A change to a check in the tables above is always a tier 3 ticket.

### The suite

`e2e/privacy-guard.spec.ts` holds three groups.

1. The seeded journey: one test named `seeded journey`. In this ticket it has one step, which opens `/` and checks. Later tickets add steps.
2. The reload check: open `/`, reload, and see the level 1 heading again with every storage surface empty.
3. The self-tests, with `autoCheck` false: each one plants one violation from the test itself and expects `problems()` to hold an entry with the row's code. They prove the guard can fail.

## WebKit

`playwright.config.ts` gains `{ name: 'webkit', use: { ...devices['Desktop Safari'] } }`.

Experiment 4 passes when `playwright test --project=webkit e2e/smoke.spec.ts` starts WebKit and the test runs to a result. `pnpm check` then runs the suites on WebKit after Chromium. A failure that only WebKit shows is printed, is reported in the ticket that sees it, and does not fail `pnpm check`.

If WebKit does not start on this machine, take the fallback: remove the WebKit project, the `test:webkit` script and the WebKit clause of the `check` script, and record in `docs/stack.md` that the suites run on Chromium only and that Safari is covered by the hand pass at each gate.

## The pass stamp

This settles review finding F95: the deploy script can tell that the `out/` folder it uploads is the one `pnpm check` passed.

- `scripts/out-hash.ts` exports `outHash(dir: string): string`. It walks every file under the folder, skips a top-level `.vercel` folder, sorts the files by their relative path with forward slashes, and returns the SHA-256 hex digest of each path, a zero byte, the file's bytes and a zero byte, in that order.
- `scripts/stamp-check.ts` is the last step of `pnpm check`, so it runs only when every step before it passed. It writes `artifacts/check-pass.json` as `{ "commit": "<git rev-parse --short HEAD>", "dirty": <true when git status --porcelain is not empty>, "outHash": "<outHash('out')>", "at": "<ISO time>" }`.
- `artifacts/` is ignored by git, so the stamp is local and never committed.

## The deploy script

`scripts/deploy.ts` runs as `pnpm deploy:site`, only on the owner's word in the current conversation. Nothing deploys on push. An agent never runs it to see whether it works.

The refusal rules are a pure function, so each can be tested:

```ts
// scripts/deploy-preflight.ts
export type Preflight = {
  porcelain: string                 // git status --porcelain
  head: string                      // git rev-parse --short HEAD
  siteUrl: string
  vercelProject: string
  documentHtml: string | null       // out/index.html, or null when missing
  notFoundHtml: string | null       // out/404.html
  headerFileText: string | null     // out/vercel.json
  stamp: { commit: string; dirty: boolean; outHash: string } | null
  outHash: string                   // outHash('out') now
}
/** Every reason to refuse. Empty when the deploy may go ahead. */
export function refusals(input: Preflight): string[]
```

The steps, in order:

1. Gather the `Preflight` values and call `refusals`. If the list is not empty, print every reason and exit with code 1. Nothing is uploaded. The reasons are:
   - the tree is dirty: `porcelain` is not empty;
   - `siteUrl` is the placeholder `https://site.invalid`, or does not match `^https:\/\/[a-z0-9.-]+$`;
   - `vercelProject` is empty;
   - `out/index.html` is missing, or its `build-commit` meta content does not equal `head` exactly. A content ending in `-dirty` never equals it;
   - `out/vercel.json` is missing, or `readHeaderFile` throws, or its `Content-Security-Policy` value does not equal `CONTENT_SECURITY_POLICY`, or its `Referrer-Policy` value does not equal `REFERRER_POLICY`;
   - `out/index.html` does not hold `DEMONSTRATION_LINE` or does not hold a robots meta tag with `noindex`;
   - `out/404.html` is missing or does not hold a robots meta tag with `noindex`;
   - the stamp is missing, or its `commit` is not `head`, or its `dirty` is true, or its `outHash` is not the current `outHash`. The message tells the owner to run `pnpm check` on this commit first.
2. Run `node scripts/check-content.ts` through `execFileSync`. That script does not exist yet. Ticket 07 writes it and adds this call here. If it exits with an error, print `check-content failed, nothing was uploaded` and exit with code 1. Until then this step is a comment that names ticket 07.
3. Upload with `vercel deploy ./out --prod --yes --project <vercelProject>`, run through `execFileSync` with the arguments as a list. The script passes no token and reads no credential. If the command exits with an error, print its output and exit with code 1. If the installed tool does not accept `--project`, stop and ask the owner. Do not link the folder or change the command.
4. Run `node scripts/check-deployed.ts --commit <head>`.
5. Append one line to `artifacts/deploy-log.jsonl`: `{ "at": "<ISO time>", "commit": "<head>", "result": "pass" or "fail", "deployment": "<the address the upload printed>" }`.
6. If step 4 failed, print `THE DEPLOYED BUILD FAILED ITS CHECK`, then the commit of the last line in the log whose result is `pass`, or `no earlier deploy passed`, then the rollback steps: check out that commit, run `pnpm check`, and run `pnpm deploy:site`. Exit with code 1.

This settles review finding F94 as the spec has it. The script does not roll back by itself. It names the last hash that passed, and redeploying that commit is the rollback, on the owner's word.

## check:deployed

`scripts/check-deployed.ts` reads the live site with Node's `fetch`. It is the only script in this ticket that touches the network apart from the upload, and it is never part of `pnpm check`.

- The address is `siteUrl` from `app.config.ts`. The script exits with code 1 when it is the placeholder.
- The expected commit is the value after `--commit`, or the output of `git rev-parse --short HEAD` when the flag is not given.
- Every request is a `GET` with `redirect: 'manual'`, and no cookie or credential is sent.
- It prints one line per check, `PASS` or `FAIL` with the reason, and exits with code 1 when any check failed.

The checks are pure functions over what was fetched:

```ts
// scripts/deployed-checks.ts
export type Fetched = { url: string; status: number; headers: Record<string, string>; body: string }  // header names in lower case
export function documentProblems(doc: Fetched, expectedCommit: string): string[]
export function assetProblems(asset: Fetched): string[]
export function notFoundProblems(res: Fetched): string[]
```

`documentProblems`, on `GET <siteUrl>/`, reports each of these:

- the status is not 200;
- `content-type` does not start with `text/html`;
- `content-security-policy` does not equal `CONTENT_SECURITY_POLICY`;
- `referrer-policy` is not `no-referrer`;
- a `set-cookie` header is present;
- the body has no `build-commit` meta tag whose content equals the expected commit;
- the body does not hold `DEMONSTRATION_LINE`;
- the body has no robots meta tag with `noindex`;
- the `<html>` tag does not carry `translate="no"`;
- the body holds `vercel.live`, `/_vercel/insights` or `/_vercel/speed-insights`, which would mean the toolbar or an analytics script is on.

`assetProblems`, on each path from `firstLoadAssets` of that document, reports a status other than 200, a missing or different policy header, and a `set-cookie` header.

`notFoundProblems`, on `GET <siteUrl>/no-such-page-check-deployed`, reports a status other than 404, a missing or different policy header, a `set-cookie` header, a body without `NOT_FOUND_HEADING`, and a body with no robots meta tag with `noindex`.

## Experiments 2, 3 and 4

| # | Question | Pass | If it fails |
|---|---|---|---|
| 2 | Can Oxlint express every ban? | Recorded row by row, as How a row is held says | The scan holds each row Oxlint cannot. This is a fallback, not a stop |
| 3 | Are the headers served? | `pnpm check:deployed` exits 0 against the production address, and the owner has opened the address in a private window with no login | The ticket stops and asks the owner. The recommendation is Cloudflare Pages with a `_headers` file |
| 4 | Does Playwright's WebKit start on this macOS? | The WebKit smoke test runs to a result | Chromium only, with Safari covered by the hand pass at each gate. This is a fallback, not a stop |

Also record which request needs `img-src 'self'`. The expected answer is the browser's own request for `/favicon.ico`, which `serve-out` answers 404. If that request makes Chromium log a console error, the guard reports it, and the ticket stops and asks the owner. The recommendation in that case is to ship one small `public/favicon.ico`.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| G1 | The seeded journey: open `/` under the guard | `problems()` is empty. The address is the base origin followed by `/`. `history.state` is `null`. From ticket 06 it is `{ app: true, screen: 'start', load }`, and ticket 06 changes this assertion |
| G2 | Open `/`, then reload | The level 1 heading shows again. Every storage surface is empty. `problems()` is empty |
| G3 | Self-test: the page runs `localStorage.setItem('k', 'v')` | A `storage-local` problem |
| G4 | Self-test: the page runs `sessionStorage.setItem('k', 'v')` | A `storage-session` problem |
| G5 | Self-test: the page runs `document.cookie = 'k=v'` | A `storage-cookie` problem |
| G6 | Self-test: the page opens an IndexedDB database named `k` | A `storage-indexeddb` problem |
| G7 | Self-test: the page runs `caches.open('k')` | A `storage-cache` problem |
| G8 | Self-test: the page sets `window.name = 'k'` | A `storage-window-name` problem |
| G9 | Self-test: the page creates a file named `k` in the origin private file system | A `storage-opfs` problem |
| G10 | Self-test: the page runs `history.pushState({ app: true, screen: 'start', load: 'abcdefgh' }, '')` | No problem. This is the allowed shape |
| G11 | Self-test: the page runs `history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')` | A `history-state` problem |
| G12 | Self-test: the page runs `history.pushState({ app: true, screen: 'Start Screen', load: 'abcdefgh' }, '')` | A `history-state` problem |
| G13 | Self-test: the page runs `history.pushState(null, '', '/a')`, and again with `'#a'` and with `'?a=1'` | A `url` problem each time |
| G14 | Self-test: the test opens `/?x=1` | A `request-query` problem |
| G15 | Self-test: the page adds a `<form method="post" action="/">` and submits it | The policy blocks it, and the guard reports `policy-violation` |
| G16 | Self-test: the page runs `fetch('/')` | The policy blocks it, and the guard reports `policy-violation` |
| G17 | Self-test: the page adds `<img src="https://other.invalid/p.png">` | The policy blocks it, and the guard reports `policy-violation` |
| G18 | Self-test: the test itself navigates the app page to `https://other.invalid/` | The request is aborted. A `request-other-host` problem |
| G19 | Self-test: the page runs `open('https://other.invalid/a', '_blank', 'noopener,noreferrer')` | The new page's request is aborted and is not a `request-other-host` problem. There is no `request-referer` problem and no `request-path` problem, though the path `/a` is not a file under `out/` |
| G20 | Self-test: the test opens `/no-such-page` with `extraPaths` empty | A `request-path` problem and a `response-status` problem |
| G21 | Self-test: the same path with `extraPaths` set to `['/no-such-page']` | No problem |
| G22 | Self-test: the page runs `console.error('x')`, and then `console.warn('x')` | A `console` problem each time |
| G23 | Self-test: the page throws an uncaught error | A `page-error` problem |
| G24 | Self-test: the page runs `sessionStorage.setItem('k', 'SEED-LABEL-KQ7')` | A `storage-session` problem and a `seed` problem |
| G25 | Self-test: the page runs `history.pushState({ app: true, screen: 'start', load: 'NzMxLjE5' }, '')` | A `seed` problem, because the load id is the base64 form of `731.19` |
| G26 | Self-test: the page sets `document.title = 'Cost 73119'` | A `seed` problem, from the integer cents form |
| G27 | Self-test: the test opens `/?q=SEED-LABEL-KQ7` | A `request-query` problem and a `seed` problem |
| G28 | `seedForms` for each of the three seeds | The lists written under Seeds, exactly |
| G29 | A test with `autoCheck` left true whose body plants G3 | The test fails in the fixture's teardown. The self-test runs it with `test.fail()` |
| G30 | The seeded journey on the WebKit project | The same result as G1, or the row is recorded as not run under the experiment 4 fallback |
| S1 | The smoke test from ticket 01, now under the guard | Passes with `problems()` empty |
| S2 | Open `/` | The text of `DEMONSTRATION_LINE` is visible, and the head holds a robots meta tag with `noindex` |
| S3 | Open `/no-such-page` with `extraPaths` set to `['/no-such-page']` | Status 404. The heading `Page not found` shows. The link `Go to the start page` goes to `/`. The policy header is present. The robots tag is present. The export check found no inline code in `out/404.html` |
| H1 | `public/vercel.json` parsed as JSON | Deep-equals the object under Fixed strings, with its policy value equal to `CONTENT_SECURITY_POLICY` and its other value equal to `REFERRER_POLICY` |
| H2 | `readHeaderFile` on that file's text | Two entries: `Content-Security-Policy` and `Referrer-Policy` with those values |
| H3 | `readHeaderFile` on a file with two `headers` entries, on one whose `source` is `/assets/(.*)`, on one with an added `redirects` key, and on text that is not JSON | Throws each time |
| H4 | `serve-out` started with no `out/vercel.json` | Exits with code 1 and a message |
| H5 | `GET /` on `serve-out` | Status 200 with both headers and `Cache-Control: no-store` |
| H6 | `GET /no-such-page` | Status 404, the body of `out/404.html`, and both headers |
| H7 | `GET /vercel.json` | Status 404 |
| H8 | `POST /` | Status 405 with both headers |
| H9 | `GET /../package.json`, and the same with `%2e%2e` | Status 404. No file outside `out/` is served |
| A1 | The real `package.json`, `pnpm-lock.yaml` and tracked files | `allowlistProblems` is empty |
| A2 | `dependencies` with `zod` added | A problem |
| A3 | `dependencies` with `react-dom` removed | A problem |
| A4 | `devDependencies` with `eslint` added | A problem |
| A5 | A version of `^19.0.0`, of `latest`, and of `npm:other@1.0.0` | A problem each time |
| A6 | An `optionalDependencies` block, and a `peerDependencies` block | A problem each time |
| A7 | An `overrides` block, and a `pnpm.overrides` block | A problem each time, unless it is the exact object ticket 01 recorded |
| A8 | A lockfile text that names the package `openai`, and one that names `@anthropic-ai/sdk` | A problem each time |
| A9 | A tracked file named `.env`, and one named `.env.local` | A problem each time |
| A10 | A tracked file named `.env.example`, and a lockfile that names `react-aria` | No problem |
| B1 to B21 | Each row's bare form and its `window.` form, planted in `src/ui/zz-planted.ts` | Each form is caught by the row's one mechanism |
| B22 to B33 | Each planted form, through `findBans` with the path `src/ui/screens/x/x.tsx`, or `src/ui/styles/x.css` for B32; then `if (income.method === 'cash')`, `const method = 'cash'`, `const action = {}` and `el.style.color` at the first path | One hit with the row's id for each form. No hit |
| B34 | `history.pushState({}, '')` and `location.assign('/a')` in `src/ui/screens/zz-planted.ts` | Caught. The same text at `src/ui/shell/zz-planted.ts` is not caught by B34. If the scan holds the row, `import { pushEntry } from '../shell/history.ts'` at `src/ui/screens/x/x.tsx` gives no hit |
| B35 | `history.go(-1)` and `history.back()` at `src/ui/shell/x.ts`; `history.state`, `// src/ui/shell/history.ts`, `import { pushEntry } from './history.ts'` and `import './history.test.ts'` at the same path | Two hits. No hit |
| B36 | `history.pushState(state, '', '/a')`, `history.replaceState(state, '', '#a')` and a `pushState` call split over two lines, at `src/ui/shell/x.ts`; `history.pushState(state, '')` at the same path | Three hits. No hit |
| B37 | `location.href = '/a'`, `location.assign('/a')` and `navigation.navigate('/a')` at `src/ui/shell/x.ts`; `location.reload()` at the same path | Three hits. No hit |
| B38 | `'https://a.invalid/'` at `src/ui/parts/x.tsx`; the same text at `src/packages/content/x.ts` | One hit. No hit |
| B39 | `<a href={x}>` and `target="_blank"` at `src/ui/screens/x/x.tsx`; the same text at `src/ui/parts/external-link.tsx`; `if (event.target === el)` and `target = 'start'` at the first path | Two hits. No hit. No hit |
| B40 | `// oxlint-disable-next-line` at `src/ui/x.ts` | One hit |
| I1 | A file in `src/packages/domain/` that imports `react`, one that imports `../content/x`, and one that imports `node:fs` | Each is caught |
| I2 | A file in `src/packages/content/` that imports `apply` from `../domain`, one that imports the type `Session` from `../domain`, and one that imports the type `LocalDate` from `../domain` | The first two are caught. The third is not |
| I3 | A file in `src/packages/sheets/` that imports `react`, and one that imports from `src/ui/` | Each is caught |
| I4 | A file in `src/ui/` that imports `lodash`, and one that imports `scripts/policy` | Each is caught |
| I5 | A file under `src/` that imports a `.json` file from `docs/product/` | Caught |
| T1 | An `e2e/x.spec.ts` text that imports from `@playwright/test`; one that imports `test` from `./other-fixture.ts`; one that imports `test` and `expect` from `./accessibility-fixture.ts`; an `e2e/accessibility-fixture.ts` text that imports `test` from `@playwright/test`; one that imports `test` and `expect` from `./privacy-guard.ts` | Reported. Reported. Not reported. Reported. Not reported. Ticket 06 adds the case of a spec that imports `test` from `./privacy-guard.ts`, which is reported from then on |
| T2 | An `e2e/x.spec.ts` text that holds `autoCheck` | The rule reports it |
| T3 | The real `src/` and `e2e/` trees | No hit from any ban or rule |
| D1 | `documentProblems` on a response that meets every rule | Empty |
| D2 | The same with status 401, as a login wall returns | A problem |
| D3 | The same with no `content-security-policy` header | A problem |
| D4 | The same with a policy that adds `'unsafe-inline'` to `script-src` | A problem |
| D5 | The same with `referrer-policy` missing | A problem |
| D6 | The same with a `set-cookie` header | A problem |
| D7 | The same with a `build-commit` content of another hash, and of the expected hash followed by `-dirty` | A problem each time |
| D8 | The same with the demonstration line removed, and with the robots tag removed | A problem each time |
| D9 | The same with `translate="no"` removed | A problem |
| D10 | The same with `https://vercel.live/_next-live/feedback/feedback.js` in the body | A problem |
| D11 | `assetProblems` on a clean asset; on one with status 404; on one with no policy header | Empty. A problem. A problem |
| D12 | `notFoundProblems` on a clean 404 response | Empty |
| D13 | `notFoundProblems` on a response with status 200 and the index document, as a host with a single-page fallback returns | A problem |
| D14 | `notFoundProblems` on a 404 with no policy header, and on one whose body lacks the heading | A problem each time |
| P1 | `refusals` on a `Preflight` that meets every rule | Empty |
| P2 | `porcelain` of ` M src/main.tsx` | One reason: the tree is dirty |
| P3 | `siteUrl` of `https://site.invalid`, and of `https://example.org/path` | A reason each time |
| P4 | `vercelProject` of the empty string | A reason |
| P5 | A document whose `build-commit` is another hash, one whose content is `head` followed by `-dirty`, and a missing document | A reason each time |
| P6 | A header file whose policy differs by one directive, one with no `Referrer-Policy`, and a missing header file | A reason each time |
| P7 | A document without the demonstration line, and one without the robots tag | A reason each time |
| P8 | A missing `out/404.html` | A reason |
| P9 | No stamp; a stamp for another commit; a stamp with `dirty` true; a stamp whose `outHash` differs | A reason each time, and each names `pnpm check` |
| P10 | `outHash` on a temporary folder, before and after one byte of one file changes, and before and after a top-level `.vercel` folder is added | The hash changes. The hash does not change |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on 30aa4ee (369 unit tests before the last pass and more after it, the export checks, 52 Chromium browser tests); `check:deployed` passed on the document, both assets and a missing path at 24f91f6, the commit the address serves; matrix: G1 to G46 in `e2e/privacy-guard.spec.ts`, S1 to S3 in `e2e/smoke.spec.ts`, H1 to H9, A1 to A11, B1 to B46, I1 to I5, T1 to T4, D1 to D14 and P1 to P10 in the test files under `scripts/`, all tested; review: two adversarial rounds by reviewer agents on opus, each finding checked by a second reviewer. Round 1 found 3 blockers and 10 concerns, all fixed in 074a17a. Round 2 found three evasions through an event's view, an element's `ownerDocument` and string-built names, and false positives on authored text. The owner decided on 2026-11-30 that the static bans are a tripwire for plain use, that obfuscated access is left to the runtime guard and to diff review, and that there is no third round; 30aa4ee narrows the word bans to code forms, allows `print()`, and adds bans B45 and B46. Owner's sign-off given on that basis. Experiments: 2, Oxlint holds B1 to B21 and B34 and the scan holds the rest and the import boundaries; 3, the headers are served and the owner's private-window check passed; 4, WebKit starts. Owner's actions on 2026-11-30: project `first-week-home` created by the first deploy, address https://first-week-home.vercel.app, toolbar off, Web Analytics and Speed Insights off, `img-src` removed from the policy as no request needed it. WebKit-only failures that do not fail the check: G9 (storage API refused on a local address), G19 (a Referer on a popup navigation) and G46. unverified: the live address serves 24f91f6, not the latest commit, until the next deploy; G19 means ticket 07 must confirm that Safari sends no Referer from the link component.
