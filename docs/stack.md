# Stack

The decisions for the first build. The owner replaced the first stack on 2026-11-30, and this file was rewritten the same day. The only fact checked on this machine is that Vite+ 1.2.0 is installed and offers `dev`, `check`, `lint`, `fmt`, `test`, `build` and `preview`. Nothing here was verified by running a build. Tickets 01 and 02 run the experiments below and record the results.

## Decisions

| Layer | Decision | Why | Revisit when |
| --- | --- | --- | --- |
| Framework | React and TypeScript, with no framework router | The app is one document with no server or routes. Its only pictures, films and font belong to the opening page (ADR 0004) | None expected |
| Build | Vite+, the `vp` command, building static files into `out/` from one hand-written `index.html` | One tool for build, tests, lint and format. A Vite build links its script and stylesheet as files, so a strict policy needs no hashes | Experiment 1 fails. Fallback is plain Vite with Vitest |
| Navigation | Screens switch in memory. The app writes its own history entries with a state object and no address | Nothing is requested after the first load, Back and Forward cannot cause a reload, and the address never changes | None expected |
| Policy | A response header from the host: `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; img-src 'self'; media-src 'self'; font-src 'self'` | A `<meta>` policy cannot carry `frame-ancestors`. The last three directives were added on 2026-12-07 for the opening page, and allow files from the site's own address only | An inline script or style appears in the build |
| Hosting | Vercel, auto-deployed on pushes to `main` through root `vercel.json` and `scripts/vercel-build.ts`, with manual CLI upload via `vp run deploy:site` | Pushing to `main` is the explicit deploy act (other branches do not deploy). Response headers live in `public/vercel.json` and root `vercel.json` | Fallback is Cloudflare Pages with a `_headers` file |
| Styling | Plain CSS with CSS Modules and custom properties, the system font stack, and no image, film or font file outside `public/landing/` (ADR 0004) | Print needs hand-written `@media print`, and `style-src 'self'` rules out inline styles | None expected |
| Unit tests | Vitest, through `vp test` | Vite+ bundles it | None expected |
| Browser tests | Playwright with Chromium required and WebKit best-effort, plus `@axe-core/playwright` | It records and aborts requests, reads storage, fixes the clock, emulates print and writes PDFs | None expected |
| Lint and format | Oxlint and Oxfmt, through `vp check` | Vite+ bundles them | Experiment 2 fails |

See `docs/adr/0002-plain-react-on-vite-plus.md`.

## Rules that follow

For the scaffold in ticket 01:

- The scaffold is written by hand, because the folder is not empty.
- `index.html` holds no inline script, no inline style and no `style` attribute. It carries `translate="no"`.
- Vite's `build.outDir` is `out`. Asset inlining is turned off, so no file is embedded as a `data:` address.
- An agent that meets a dependency build script reports what the script does and waits, and the owner allows it by name.
- Test the policy only against `out/` served as static files. The development server injects inline code.

For deploying:

- Pushing to `main` runs `node scripts/vercel-build.ts` on Vercel (clean tree check, `check-content`, `build`, `check-export`, and removal of `out/vercel.json`). Pushes to other branches do not deploy.
- Manual fallback: `vercel deploy ./out --prod --project <name>`. Without a project name the address is named after the `out` folder.
- Only the production address is public. A preview address and the per-deployment address the command prints both sit behind a Vercel login.
- The Vercel toolbar is turned off for the project. Web Analytics and Speed Insights stay off.
- Vercel logs each request's path, query string and user agent, and collects the IP address. The app is one document, so those logs show `/` and asset paths only.
- The free plan's terms allow deployed content to be used for AI model training unless the account opts out under Team Settings, Data Preferences. That setting is the owner's.

For accessibility checks:

- The shared accessibility fixture also checks, in every cell it visits, that no control name repeats inside one group, that an aria-label contains its visible text, that each error is tied to and beside its field, that nothing is fixed or sticky, that no text is clipped and that no live region is assertive. e2e/support/a11y-table.ts lists every screen by state, and scripts/a11y-coverage.ts fails when a cell is not visited.

## Experiments

A failed experiment 1 or 3 stops its ticket, which asks the owner with the last column as the recommendation. A failed experiment 2 or 4 takes its fallback and reports it in the ticket.

| # | Ticket | Question | Pass | If it fails |
| --- | --- | --- | --- | --- |
| 1 | 01 | Does the build hold inline script or style? | `out/index.html` and `out/404.html` hold none, and the site runs under the policy with no violation | Plain Vite with Vitest |
| 2 | 02 | Can Oxlint express every ban in the spec's privacy table? | A planted violation of each ban fails `vp check` | A source-scan test under Vitest holds the bans Oxlint cannot |
| 3 | 02 | Are the headers served? | The production address returns the policy on HTML and assets, opens in a private window, and sets no cookie | Cloudflare Pages with `_headers` |
| 4 | 02 | Does Playwright's WebKit start on this macOS? | A WebKit smoke test runs | Chromium only, with Safari covered by the hand pass at each gate |

## Results

### Experiment 1 (ticket 01), 2026-11-30

- Vite+ 1.2.0 (Vitest 5.0.4, TypeScript 7.0.2). Result: pass.
- `out/` holds `index.html`, `assets/index-CjAp4MB-.js` and `assets/index-Cw6YeqfL.css`. `out/404.html` came with ticket 02.
- `scripts/check-export.ts` reports no inline script, no `<style>` element and no `style` attribute in any `.html` file, and nothing in the stylesheet.
- The Chromium smoke test loads the site under the policy from `serve-out` with no `securitypolicyviolation` event, no console error and no request outside `http://127.0.0.1:4173`.
- Setup note: `@vitejs/plugin-react` brought in a second `vite` copy, which broke the type check. The Vite+ guide's `overrides` block in `pnpm-workspace.yaml` fixes it, with the owner's approval on 2026-11-30. TypeScript 7.0.2 passes the check.

### First-load size baseline (ticket 01), 2026-11-30

Gzip level 9, limit 200,000 bytes.

| File | Gzip bytes |
| --- | --- |
| `out/index.html` | 295 |
| `out/assets/index-CjAp4MB-.js` | 67,464 |
| `out/assets/index-Cw6YeqfL.css` | 125 |
| Total | 67,884 |

### Experiment 1, second half (ticket 02), 2026-11-30

- `out/404.html` exists, copied from `public/404.html`. `scripts/check-export.ts` reports no inline script, no `<style>` element, no `style` attribute and no event handler in it. Result: pass.
- `public/vercel.json` reaches `out/vercel.json` byte for byte on every `vp build`, so there is no `seal-export` script. `CONTEXT.md` said the file was generated, and was corrected.

### Experiment 2 (ticket 02), 2026-11-30

Each row was planted in `src/` and run through `vp lint`. Oxlint 1.x as bundled in Vite+ 1.2.0 has `no-restricted-globals`, `no-restricted-properties` and `no-restricted-imports`, and `lint.overrides` with `files` globs works from `vite.config.ts`.

| Rows | Held by | Note |
| --- | --- | --- |
| B1 to B18, B20, B21 | Oxlint | `no-restricted-globals` for the bare name, `no-restricted-properties` for the `window.`, `globalThis.`, `self.` and `document.` forms. Every planted form fails `vp lint` on that rule (`scripts/planted-violations.test.ts`) |
| B19 | Oxlint | `no-restricted-properties` for `window.open`, `globalThis.open`, `self.open` |
| B34 | Oxlint | An override on `src/**` turns the three address names on, and an override on `src/ui/shell/**` leaves them off |
| B22 to B33, B35 to B40 | Source scan | Scan only by the ticket's table. `scripts/source-bans.ts` |
| I1 to I5 | Source scan | Oxlint's patterns (`['**', '!./**']`) caught every planted form, but cannot tell `../x` inside the folder from `../x` outside it, so they would reject a legal import in a nested folder. They also cannot express the I2 exception for `import type` of two names. The scan resolves each relative path against the file's folder |

### Review fixes (ticket 02), 2026-12-01

- Scan-only rows added or widened: B41 (a file under `src/` that is not `.ts`, `.tsx`, `.css` or `.d.ts` fails closed), B1, B2, B3, B5, B6 and B17 as bare tokens, B22 as the bare token `cookie`, B23 for `.name =` and `defaultView`, B28 `.submit(`, B31 `createElement` of img, form, link, script or iframe, B42 `Reflect.get` and `Reflect.apply`, B44 a holder or `document` used with a computed key, and in the shell `window` only as `addEventListener` or `removeEventListener`. Outside the shell the address names `history`, `location` and `navigation` are bare-token hits (B34), and inside it every use must match an allowed form (B35 to B37). `import.meta.glob` and `import.meta.url` are I5 hits.
- Oxlint now also bans the holders `window`, `self`, `globalThis`, `top`, `parent` and `frames` outside the shell, and its overrides cover `.mts`, `.cts`, `.js`, `.jsx`, `.mjs` and `.cjs`.
- `scripts/tree-state.ts` counts ignored files under `public/`, `src/`, `index.html` and the config files, and files hidden with `skip-worktree`, as a dirty tree, for the build-commit tag, the pass stamp and the deploy preflight.
- The guard watches every page of the context, checks every main-frame URL and every `pushState` and `replaceState` write as it happens, searches wrapped and URL-safe base64 forms of each seed (`seedSearchForms`; `seedForms` and G28 are unchanged), reports a rejected handler as `guard-error`, and has a planted case for every code.

- Final pass, owner's decision of 2026-11-30: the static bans are a tripwire for plain use. They match code forms (a dot, a bracket, an optional chain or an assignment after the name), so authored text such as "a benefits navigator" or "no cookie" passes. Access built from string pieces, or reached through an event or an element, cannot be proved by a text scan. It is left to the runtime guard and to diff review, and a reviewer treats a string-built property name under `src/` as a blocker.
- `window.print()` and `print()` are allowed under `src/ui/`, in both the lint settings and the scan. Ban B45 covers `ownerDocument`, `nativeEvent`, `.view` and `.constructor.constructor`. B42 also covers `Reflect.set`, `Reflect.defineProperty` and the `Object` descriptor and define calls. B46 bans the DOM type names `Document`, `Window`, `HTMLElement` and `Element` under `src/packages/`.

### Experiment 3 (ticket 02)

Passed on 2026-11-30 at commit 24f91f6. The first deploy created the project `first-week-home`, and the production address is <https://first-week-home.vercel.app>. `check:deployed` passed on the document, both assets and a missing path: the policy header is served on each, no cookie is set, and the document carries the build commit. The private-window check is the owner's.

### Experiment 4 (ticket 02), 2026-11-30

Playwright's WebKit (the `webkit-2388` build in the local cache) starts on this macOS, and the smoke tests run to a pass on it. The WebKit project stays. WebKit-only differences are listed in the ticket's Done note.

### The request that needs `img-src 'self'` (ticket 02), 2026-11-30

No request needed it. The guard recorded every request the built page makes in Chromium and in WebKit: the document, one script and one stylesheet, and nothing else. Neither browser requested `/favicon.ico`, and neither logged a console error. The owner removed the allowance from the policy on 2026-11-30.

### The allowance returns, narrower (ticket 59, stage C), 2026-12-07

The opening page (ADR 0004) has pictures, films and one font. On 2026-12-07 the owner said "yes, change the policy", and the policy gained `img-src 'self'; media-src 'self'; font-src 'self'` at its end. Nothing else in it changed: no `data:`, no `blob:`, no other address, and `default-src 'none'` still blocks everything not named. `public/vercel.json` and `scripts/policy.ts` carry the same string, and row LX9 (`scripts/header-file.test.ts`) pins both. Two checks changed with it, with the same word: serve-out answers byte ranges for a `.mp4` (WebKit will not play a film from a server that cannot), and the privacy guard allows a `206` response for a `.mp4` under `/landing/` and for nothing else (self-test G52). The guard still fails any console warning and any request outside the export.

### What is under `public/landing/` (ticket 59, stage C), 2026-12-07

- Pictures, from the owner's four stills of 2026-12-06 (2752 by 1536, made in Gemini; the prompts are in ticket 59 and the assets log). The steel door is the opening picture; the street door was not used. Each is encoded with `cwebp -q 78 -m 6` at 2048 and at 1024 wide: `door-ajar` 47,670 and 13,754 bytes, `library-doors` 76,136 and 27,260, `library-room` 95,228 and 37,904. The limits are 250,000 and 90,000 (rows LX3, LM6). The masters stay out of the repository. The reading room shows small sign-shaped objects and four or five monitors where the list asked for three; it is used, and noted for the owner's read.
- The poster font Anton, one latin subset of 12,004 bytes, loaded with the `FontFace` API from the still chunk, because the export check forbids `@font-face` and `url(` in a stylesheet. Anton is under the SIL Open Font License 1.1 (copyright 2020 The Anton Project Authors). The licence text, read on 2026-12-07 from the Google Fonts repository (`ofl/anton/OFL.txt`), is kept beside this file as `docs/licences/anton-OFL.txt`.
- No film is in the folder yet. A slot for each film is built: it appears when its file is in the folder at the next build, with no change to the code, and until then its act shows its still.
- Encoding for the films, when they come: `ffmpeg -i source.mp4 -t 5 -an -vf scale=1920:-2 -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart NAME-1080.mp4`, and `scale=960:-2` with `-crf 30` for the 540 file. The limits are 2,500,000 and 800,000 bytes.
- The export check holds the kinds and sizes (rows LX3 to LX7): outside `out/landing/` no image, film or font file (brand files aside); inside it only `.webp`, `.mp4` and `.woff2`; no file over 2,500,000 bytes; the folder at 10,000,000 or less. (Superseded by the 2026-12-09 walk film limits below.)
- Test browser: headless Chromium on a Mac prints a "GPU stall due to ReadPixels" warning at the first WebGL canvas of each browser process, on its default OpenGL backend, and the guard fails any console warning. `playwright.config.ts` starts the Chromium project with `--use-angle=metal` on macOS, which prints nothing. It changes the test browser's graphics backend and nothing the guard reads.

### The opening page reworked (ticket 59, rework), 2026-12-08 (superseded below)

After a focus test the owner reworked the opening: the door opens instead of shutting, a walk into the light leads to a suburban library, a move toward its doors leads through warm light into the reading room. Files, all AI-made (About's credit line still holds), from the session's media log (`.scratch/first-build/team/landing-2026-12-09/LOG.md`):

- `door-open-1080.mp4` 1,083,065 bytes and `door-open-540.mp4` 179,847: the steel door opening, dust rising, 5 s, H.264, no sound, faststart. `door-open-first` (the poster, 121,826 at 2048 and 35,472 at 1024) and `door-open-last` (the end still, 89,758 and 29,902) are its first and last frames.
- `suburb-library` at 2048 and 1024: 152,430 and 67,878 bytes. The 2048 file was re-encoded from the master with `cwebp -q 56 -m 6` (the media log's file was 249,732 bytes, just under the 250,000 limit); at the same viewing size the foliage and lawn show no visible loss against the `-q 78` encode.
- `library-doors` at 2048 and 1024 (130,980 and 34,980) is now the same building's doors in daylight; the dusk doors it replaced are gone. `library-room` is as it was.
- Removed, no longer used: `door-shut-1080.mp4`, `door-shut-540.mp4`, `door-shut-last` (both sizes), `door-ajar` (both sizes), and the film made for the dusk doors, `library-open-1080.mp4` and `library-open-540.mp4`. They stay in git history. A film of the daylight doors opening has not been made: when it is, it goes in under the same `library-open` names and the manifest takes it with no change to the code (it plays between the doors and the room, and the scroll alone does the cross until then).
- Folder total 2,071,274 bytes (3,693,502 before). No limit was raised: every file is inside its limit, and the landing's own chunks are inside theirs.
- The zoom through the open door, the move toward the closed doors and the cross through warm light are done in code (`landing-film.ts`, `landing-motion.tsx`): a scale and a shift of the stills, and the light of `light-canvas.tsx` spread across the screen.

### The walk film: what is under `public/landing/` now (ticket 59, walk film), 2026-12-09

On 2026-12-09 the owner replaced the second half of the opening page with one continuous walk film: the sidewalk with the library to the side, the walk up the path, the oak doors opening and the reading room. Files under `public/landing/` (all AI-made, as About states; folder total 8,975,640 bytes):

- `door-open-1080.mp4` (1,083,065 bytes) and `door-open-540.mp4` (179,847 bytes), with `door-open-first` (121,826 at 2048; 35,472 at 1024) and `door-open-last` (89,758 at 2048; 29,902 at 1024).
- `library-walk-1080.mp4` (5,637,959 bytes) and `library-walk-540.mp4` (1,274,689 bytes), with `library-walk-first` (250,790 at 2048; 88,896 at 1024) and `library-walk-last` (121,740 at 2048; 49,692 at 1024).
- `anton-latin.woff2` (12,004 bytes), unchanged.
- Removed: `suburb-library`, `library-doors` and `library-room` (both 2048 and 1024 stills). They stay in git history.
- Export limits in `scripts/export-checks.ts` (raised on the owner's word of 2026-12-08): 2048 stills 260,000 bytes (was 250,000); 1024 stills 90,000 bytes (unchanged); 1080 films 6,000,000 bytes (was 2,500,000); 540 films 1,400,000 bytes (was 800,000); single file under `out/landing/` 6,000,000 bytes (was 2,500,000); folder total 10,000,000 bytes (unchanged). These replace the stage C limits above.

### The third-party licences file (ticket 60, 2026-12-08)

`public/third-party-licences.txt` is served from the site's root and lists each package and font whose code or outlines are shipped in `out/`: react, react-dom, scheduler, qrcode, dijkstrajs, jsqr, gsap, the Anton poster font and Atkinson Hyperlegible Bold (the wordmark outlines), each with its exact version, licence name, copyright line and full licence text. It is generated by `node scripts/write-third-party-licences.ts` from `node_modules` (each package's own licence file, with jsQR's NOTICE file if it ever ships one), from the font file's own name table and from `docs/licences/anton-OFL.txt` and `docs/licences/atkinson-hyperlegible-OFL.txt`. gsap ships no licence file, so its entry holds its `package.json` `license` field word for word and the address it names as plain text. `scripts/third-party-licences.test.ts` fails when the committed file differs from a regeneration, when a package in `package.json` `dependencies` or in the module list of a production build (so a dependency of a dependency is found, at each version it takes) has no entry, when a copyright line in the code of a shipped package is not in the file (qrcode's entry also lists the two holders named in the header of `lib/core/qrcode.js`), when a package that a style sheet or an emitted asset takes has neither an entry nor a stated reason, and when a font file under `public/` has no entry. After a dependency change, run the script and commit the file. About links to it (a new tab).

### The withdrawn-state export (ticket 29)

- A second export, `artifacts/withdrawn-export/`, is built by `vp run build:withdrawn` with a test register that marks four records withdrawn. It is served on port 4175 (port 4174 is used by `scripts/lab-run.ts`) for the `stale-and-withdrawn` suite only and carries a `test-register` meta tag. `check-export` fails when `out/` carries that tag, and the deploy script uploads `out/` alone.

## Sources

Ticket 01 relied on the Vite+ guide page "Local CLI" (`local-cli.md`, the overrides for `vite` and `vitest`), read on 2026-11-30 from the copy shipped in the installed `vite-plus` 1.2.0 package (`node_modules/vite-plus/docs/guide/`), and on the output of `vp --help` and `vp toolchain vitest` the same day. No Vite documentation page was read. The Vercel and Cloudflare sources from the first version of this file still apply: <https://vercel.com/docs/cli/deploy>, <https://vercel.com/docs/project-configuration/vercel-json>, <https://vercel.com/docs/vercel-toolbar>, <https://vercel.com/legal/terms> and <https://developers.cloudflare.com/pages/configuration/headers/>.
