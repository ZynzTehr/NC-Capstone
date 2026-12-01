# 11: Verification skill

**What to build:** A skill, which is a file of instructions an agent follows, at `.agents/skills/verify-app/`. It records how an agent launches the sealed export, looks at it in a browser and saves evidence to the ignored `artifacts/` folder. After this ticket, the agents that build and review the remaining tickets use it to look at the running site, and Gate 3 uses it for evidence. The owner starts this ticket by naming the toolkit's skill for creating a verification skill in the current conversation. An unattended run never claims it, because that skill runs only when the owner names it.

**Blocked by:** 10

**Status:** ready-for-human

**Phase:** 3

**Verify:** 1

**Decision references:** spec: Who Does What (the skill is the one tracked part of `.agents/`); Planned tickets (the ticket 11 paragraph); Build, check and deploy (`serve-out`, the header file, `artifacts/`); Testing Decisions (seam B, evidence files); `docs/stack.md` Rules that follow (test the policy only against `out/` served as static files). `.agents/rules/product-invariants.md`: 5, 8. Review finding F80. `.gitignore`, which already un-ignores `SKILL.md` and `features/` of this folder and nothing else in it.

Gate 2 closed without this skill, so its evidence was gathered by hand. This ticket is built against the code as it is now: `scripts/serve-out.ts` reads `PORT` from the environment (default 4173), serves `out/` with the headers of `out/vercel.json`, and answers 404 from `out/404.html`. `out/index.html` carries `<meta name="build-commit" content="<short hash>">`, with `-dirty` after the hash when the tree had uncommitted changes. `playwright.config.ts` starts its own `serve-out` on port 4173 with `reuseExistingServer: false`, so the check fails while anything else holds 4173. The screens a person reaches without typing are `start`, `examples` (titled `Try a fictional example`, the chooser that Start opens), `picture`, `week-sheet` and `sheet`. They are named in `src/ui/shell/screen-ids.ts`. Gate 2 has closed, so only Gate 3 and the remaining tickets use the skill. The exact path list in the second criterion states what becomes tracked, because `LOCAL-RULES.md` and two rule files are tracked as well.

## Acceptance criteria

- [ ] The skill is `.agents/skills/verify-app/SKILL.md`, with a feature map in `.agents/skills/verify-app/features/` of exactly three files: `README.md`, `example-and-sheet.md` and `typed-entry.md`. No other file is added to the skill folder, and the `.gitignore` is not changed.
- [ ] `git check-ignore -q <path>` exits 1 (not ignored) for each of the four files, and `git status --short -uall` lists each as untracked, ready for the coordinator's commit. The four files are the only paths under `.agents/` that become tracked besides the three tracked today (`LOCAL-RULES.md`, `rules/product-invariants.md`, `rules/authored-content.md`). No ignored path is force-added.
- [ ] The owner named the toolkit's skill for creating a verification skill in the current conversation before the work started, and the Done note quotes the owner's line. The text of the skill is written fresh from this repository. No sentence, heading or file of the toolkit is copied into the four files. The four files do not name the toolkit, any other skill, or any file under `.agents/` other than their own folder.
- [ ] The frontmatter and sections of `SKILL.md` are exactly those under "The skill, in full" below, with every command and every fixed string value for value. The level-2 headings are, in this order: `## What this is`, `## Rules`, `## Doctor`, `## Launch`, `## Drive`, `## Evidence`, `## Cleanup`, `## What this cannot show`, `## Feature map`. The drive script of this ticket sits in `SKILL.md` under `## Drive` as one fenced `js` block, character for character.
- [ ] The skill tells an agent to serve `out/` only through `node scripts/serve-out.ts` with `PORT=4180`, and never to point a browser at `vp dev`, `vp preview` or any other server. It gives the reason: the development server injects inline code, so the policy cannot be judged there.
- [ ] The skill drives by role and label only, and saves screenshots, PDFs and reports under `artifacts/verify/` only.
- [ ] The skill names no network step beyond requests to `127.0.0.1`, no deploy, no push, no new dependency and no credential. It reads only `src/`, `e2e/`, `scripts/`, `out/`, its own output under `artifacts/verify/` and the root configuration files `app.config.ts`, `package.json`, `playwright.config.ts` and `vite.config.ts`. It never reads `MyNewAgent/`.
- [ ] None of the four files holds the working name in any form that `scripts/name-check.ts` searches for (joined, spaced, hyphenated or underscored, in any letter case). The skill calls the product "the site" and the script reads the name from `app.config.ts`.
- [ ] Named check, the proof run: the steps under "Proof run" were followed on the commit that is HEAD on the day, with the owner present, and the Done note records the commit, the commands run in order and the paths of the evidence files. Every file in the Evidence table exists, `report.json` says `"ok": true`, and the Doctor commands were run first and passed.
- [ ] After the proof run the cleanup was run: nothing listens on port 4180, and the evidence files are still on disk.
- [ ] `vp run check` passes after the four files exist, with the name check inside it. The Done note records the run's commit and exit code. While the four files are untracked the tree counts as dirty, so this run rebuilds `out/` with a `-dirty` build commit and writes a pass stamp marked dirty. The Done note says so, and the coordinator runs `vp run check` again after committing the four files, before any deploy.
- [ ] The proof run changed no tracked file other than adding the four files, and changed `out/` only when the Doctor said to rebuild or through the final `vp run check`, which always rebuilds it. The Done note says which of the two happened and that `vp run check` ran last, because a rebuild makes an earlier pass stamp stale.

## Target files

| File | Change |
|---|---|
| `.agents/skills/verify-app/SKILL.md` | New. The skill, as written below |
| `.agents/skills/verify-app/features/README.md` | New. The index of the feature map |
| `.agents/skills/verify-app/features/example-and-sheet.md` | New. The proof path and its evidence |
| `.agents/skills/verify-app/features/typed-entry.md` | New. How to drive the entry screens with typed input |
| `artifacts/verify/drive.mjs` | Written by the agent from the skill's text during the proof run. Ignored by git. Not a deliverable |

## The skill, in full

The implementer writes these files in their own words around the fixed parts. Everything marked as a command, a path, a label or a count is fixed. Sentences that carry no fixed part may be phrased freely, in plain short sentences with no emojis.

### `SKILL.md` frontmatter

```yaml
---
name: verify-app
description: Launch the sealed static export of the site, look at it in a browser by role and label, and save screenshots, a PDF and a report under artifacts/verify. Use to see a change working, to gather evidence for a gate, or to check what a person would see on a screen.
---
```

### `SKILL.md` body, section by section

1. **What this is.** The site is a static export in `out/`. This skill looks at that export the way a person would and writes evidence. It does not replace `vp run check`, does not edit `e2e/`, and never deploys. The page title ends with ` - ` and the name in `app.config.ts`. That is the only place the name is read.
2. **Rules**, as a short list:
   - Look only at `out/` served by `serve-out`. The development server injects inline code, so it can show a page that the policy would block.
   - Read only `src/`, `e2e/`, `scripts/`, `out/`, your own output under `artifacts/verify/` and the root configuration files `app.config.ts`, `package.json`, `playwright.config.ts` and `vite.config.ts`. Write only under `artifacts/verify/`.
   - No request leaves `127.0.0.1`. No deploy, no push, no install, no credential.
   - Type only the fictional values of the examples. Never type a real person's figures, and never put a typed value in a file name or in the report.
3. **Doctor.** Run these, in this order, from the repository root. Each is read only. Stop at the first line that does not pass and follow its fix.

   | Command | Passes when | If not |
   |---|---|---|
   | `test -f out/index.html && echo built` | prints `built` | Build: `vp run build`, then run Doctor again from the top |
   | `grep -o 'name="build-commit" content="[^"]*"' out/index.html` and `git rev-parse --short HEAD` | the content equals the hash, or equals the hash followed by `-dirty` | A different hash means `out/` is stale: `vp run build`, then run Doctor again. A `-dirty` build is fine for looking and is never evidence for a gate |
   | `lsof -nP -iTCP:4180 -sTCP:LISTEN` | prints nothing | Something else holds the port. Do not stop it. Report which command holds it and stop |
   | `node -e "import('@playwright/test').then((m) => console.log(m.chromium.executablePath()))"` then `test -x "<that path>" && echo browser` | prints `browser` | Stop and tell the owner that the Playwright Chromium is missing. Installing it is a new download, which needs the owner's word |

   The skill adds this note under the table: a rebuild changes `out/`, so the pass stamp from `vp run check` no longer matches it. The deploy script then refuses until `vp run check` runs again. The skill never runs the deploy script.
4. **Launch.** Start `PORT=4180 node scripts/serve-out.ts` as a background process of the agent's own session and keep its handle. It is ready when it has printed `serve-out listening on http://127.0.0.1:4180`. Then run `curl -sI http://127.0.0.1:4180/`: the answer is `200` and holds the `Content-Security-Policy` and `Referrer-Policy` lines of `out/vercel.json`. Port 4180 is used and not 4173 because `playwright.config.ts` owns 4173 and fails when a server already holds it.
5. **Drive.** Save the script in "The drive script" below as `artifacts/verify/drive.mjs` and run `node artifacts/verify/drive.mjs` from the repository root. It uses the Chromium that `@playwright/test` already provides, so it adds no dependency. To look at anything else, copy the script, keep its header and its checks, and change only the steps. Find controls by role and accessible name, as `e2e/*.spec.ts` does: `getByRole('button', { name: '<label>', exact: true })` and `getByRole('heading', { level: 1, name: '<heading>' })`. Do not use selectors by class, by text position or by coordinate. Read labels from the screen's code under `src/ui/screens/` and from `e2e/support/typed-dana.ts`. Name a screen's screenshot `<screen id>-<width>.png`, with the screen id from `src/ui/shell/screen-ids.ts`, or `<screen id>-<state>-<width>.png` when one screen is shown in more than one state. Fix the clock with `page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))` before the first page load, as the suites do.
6. **Evidence.** The script writes to `artifacts/verify/<build commit>/`, where `<build commit>` is the `build-commit` value of `out/index.html`. A rerun on the same build overwrites the same names. State the proof standards: use the real controls, not a code path around them; save the screen before and after each action that matters; read side effects from the report (requests, console lines, headers), not from memory; a figure on screen is read from the page and compared with the PRD's tables, never copied from this skill. Gate evidence names the commit, the build commit, the command list and the files, and says what was not looked at. A file that is not on disk is not evidence.
7. **Cleanup.** Stop the one process started in Launch, by its handle. If the handle is lost, run `lsof -nP -tiTCP:4180 -sTCP:LISTEN`, confirm with `ps -p <pid> -o command=` that the command is `node scripts/serve-out.ts`, and only then stop that pid. Never stop a process by its name. Then run `lsof -nP -iTCP:4180 -sTCP:LISTEN` and confirm it prints nothing. Cleanup never deletes `artifacts/verify/`. Run `vp run check` only after cleanup, because the check starts its own server.
8. **What this cannot show.** The skill names these so nobody records them as passed: Safari and Firefox (the script runs Chromium only, and `page.pdf` works only there), keyboard order and spoken names (the suites and the owner's hand passes own those), real paper and real phones, and 200 percent zoom. Page counts are recorded, not judged: compare them with the cap that the ticket in hand states.
9. **Feature map.** A short paragraph that points to `features/README.md`.

### The drive script

`artifacts/verify/drive.mjs`, written by the agent from this text, value for value. It was run against the export at commit d4d7953 before this ticket was written, and wrote the files in the Evidence table.

```js
// artifacts/verify/drive.mjs: looks at the exported site in a browser and saves evidence. Run from the repository root.
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { name } from '../../app.config.ts'

const port = process.env.PORT ?? '4180'
const origin = `http://127.0.0.1:${port}`
const built = /name="build-commit" content="([^"]+)"/.exec(readFileSync('out/index.html', 'utf8'))?.[1] ?? 'unknown'
const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
const policy = JSON.parse(readFileSync('out/vercel.json', 'utf8')).headers[0].headers.find(
  (header) => header.key === 'Content-Security-Policy',
).value
const dir = `artifacts/verify/${built}`
mkdirSync(dir, { recursive: true })

const problems = []
const steps = []
const requests = []
const consoleLines = []
let pdfPages = null
let documentPolicyMatches = null

const VIEWPORTS = [
  { label: '360', width: 360, height: 740 },
  { label: '1280', width: 1280, height: 800 },
]

const browser = await chromium.launch()
try {
  for (const viewport of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } })
    const page = await context.newPage()
    page.on('request', (request) => requests.push(request.url()))
    page.on('console', (message) => consoleLines.push(`${message.type()}: ${message.text()}`))
    page.on('pageerror', (error) => consoleLines.push(`pageerror: ${error.message}`))
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    const heading = (text) => page.getByRole('heading', { level: 1, name: text })
    const press = (label) => page.getByRole('button', { name: label, exact: true }).click()
    const shot = async (step) => {
      const file = `${dir}/${step}-${viewport.label}.png`
      await page.screenshot({ path: file, fullPage: true })
      const title = await page.title()
      if (!title.endsWith(` - ${name}`)) problems.push(`${step} ${viewport.label}: title is not "<screen> - ${name}"`)
      steps.push({ step, viewport: viewport.label, title, file })
    }
    try {
      const response = await page.goto(`${origin}/`)
      if (viewport.label === '360') documentPolicyMatches = response?.headers()['content-security-policy'] === policy
      await heading('What do you need today?').waitFor({ timeout: 5000 })
      await shot('start')
      await press('Try a fictional example')
      await heading('Try a fictional example').waitFor({ timeout: 5000 })
      await shot('examples')
      await press("Load Dana's example")
      await heading('Will my money last?').waitFor({ timeout: 5000 })
      await shot('picture')
      await press('My week sheet')
      await heading('My week sheet').waitFor({ timeout: 5000 })
      await shot('week-sheet')
      await press('Preview and print')
      await page.getByRole('button', { name: 'Print this sheet' }).waitFor({ timeout: 5000 })
      await shot('sheet')
      if (viewport.label === '360') {
        await page.emulateMedia({ media: 'print' })
        const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
        writeFileSync(`${dir}/sheet.pdf`, pdf)
        pdfPages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
      }
    } catch (error) {
      problems.push(`${viewport.label}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`)
    }
    await context.close()
  }
} finally {
  await browser.close()
}

const offOrigin = requests.filter((url) => !url.startsWith(`${origin}/`))
if (built !== head && built !== `${head}-dirty`) problems.push(`out/ was built from ${built}, HEAD is ${head}`)
if (offOrigin.length > 0) problems.push(`requests off ${origin}: ${offOrigin.length}`)
if (consoleLines.length > 0) problems.push(`console or page errors: ${consoleLines.length}`)
if (documentPolicyMatches !== true) problems.push('the document did not carry the policy from out/vercel.json')
if (pdfPages === null) problems.push('no PDF was written')
const report = { built, head, origin, steps, requests: requests.length, offOrigin, consoleLines, documentPolicyMatches, pdfPages, problems, ok: problems.length === 0 }
writeFileSync(`${dir}/report.json`, `${JSON.stringify(report, null, 2)}\n`)
console.log(`${report.ok ? 'ok' : 'PROBLEMS'}: ${dir}/report.json`)
for (const problem of problems) console.log(`  ${problem}`)
process.exitCode = report.ok ? 0 : 1
```

The script exits 1 and names each problem when: a heading or button is not found within 5 seconds; a title does not end with ` - ` and the name; any request leaves `http://127.0.0.1:<port>/`; any console message or page error occurs; the document at 360 wide lacks the exact policy of `out/vercel.json`; `out/` was built from a commit other than HEAD (a `-dirty` suffix is allowed); no PDF was written. It does not judge the PDF page count.

### `features/README.md`

An index that says what the map is for and lists the two feature files with one line each:

- `example-and-sheet.md`: Start, the fictional example, the money picture, the week sheet screen and its preview, written to PDF. This is the proof run.
- `typed-entry.md`: the entry screen with typed fictional input, which is the only path that exercises typed fields.

It also states: a proof that covers one entry point is incomplete when the map lists others, and a feature file is changed in the same ticket that changes the screen it describes.

### `features/example-and-sheet.md`

The four headings below, in this order, each filled as stated.

- `## Sub-features`: the five screens of the proof (Start, the examples screen titled `Try a fictional example`, the money picture, My week sheet, Sheet preview) and the PDF of the preview.
- `## How to get to it (user POV)`: press `Try a fictional example`, then `Load Dana's example`. The heading `Will my money last?` is focused. Press `My week sheet`, then `Preview and print`. The `Print this sheet` button shows. Nothing is pressed after that. The skill never presses `Print this sheet`.
- `## Driving it with drive.mjs`: the table of steps below, then the command `node artifacts/verify/drive.mjs`, then the Evidence table of this ticket.
- `## Gotchas`: the clock is fixed, so day labels read Day 1, Tue Dec 1 and the first short day reads `Day 11, Fri Dec 11` at `−$7 short`, with `−$37 short` at the end of Day 14 (the PRD's Dana table); a different figure on the page is a defect to report, never a value to change in a test. Navigation is in memory with no address change, so the address stays `http://127.0.0.1:4180/` on every screen. `page.pdf` writes the print layout only when the media is `print`, and the script sets that after the last screenshot. Only Chromium writes a PDF. If a label in the script no longer matches the screen, the run stops with that step named in `problems`: report it as a defect of the skill, read the new label from the screen's code under `src/ui/screens/`, and change the script text and the feature file in the ticket that changed the screen.

| Step | Control or heading, by role and name | Title after it |
|---|---|---|
| start | heading level 1 `What do you need today?` | `Start - <name>` |
| examples | button `Try a fictional example`, then heading `Try a fictional example` | `Try a fictional example - <name>` |
| picture | button `Load Dana's example`, then heading `Will my money last?` | `Will my money last? - <name>` |
| week-sheet | button `My week sheet`, then heading `My week sheet` | `My week sheet - <name>` |
| sheet | button `Preview and print`, then button `Print this sheet` | `Sheet preview - <name>` |

### `features/typed-entry.md`

The same four headings.

- `## Sub-features`: the entry screen `enter`, with its cash and card balances, pay, withdrawals and costs.
- `## How to get to it (user POV)`: from Start, the same buttons a person presses to reach the entry screen. The agent reads the exact labels from `src/ui/screens/start/` and `src/ui/screens/enter/`, and does not guess them.
- `## Driving it with drive.mjs`: copy `drive.mjs` to `artifacts/verify/drive-entry.mjs`, replace the steps, and take every label and value from `e2e/support/typed-dana.ts` (`typeBalances`, `typePay`, `addCost`, `typeDana`, `DANA_COSTS`). Type only those fictional values. Write each label and value into the new script's own steps, found by role and name as `typed-dana.ts` finds them; do not import `e2e/` helpers, because they run only under the test runner. Start by pressing `Work on my money` on `start`, as `e2e/enter-balances.spec.ts` does. After `typeDana`, press `Review my money picture`, then read the money picture. Save four screenshots, full page: `enter-filled-360.png` and `enter-filled-1280.png` (the entry screen after `typeDana` and before Review) and `picture-typed-360.png` and `picture-typed-1280.png` (the money picture after Review). Use the same two viewports, the fixed clock and the report checks as `drive.mjs`, and write the report as `report-entry.json` in the same folder. Run each viewport in a fresh browser context. Expect `−$37 short` at the end of Day 14 and `Day 11, Fri Dec 11` at `−$7 short`, the same as the loaded example. Do not save a screenshot of a field while a value is typed into it under a name that holds that value.
- `## Gotchas`: the first entry of Dana by hand is 27 field entries (the suites record it in `artifacts/entry-count.txt`, which the skill does not read; the ceiling for the agreed sheet is 40). Nothing typed reaches storage, the address, history state, the title or the console, so the report's `consoleLines` must stay empty and a typed figure must not appear in the report. Unreviewed typing is dropped when the document is left. Keyboard order is not checked by this skill.

## Proof run

Run after the four files exist. The owner is present. Nothing here is a deploy, a push or an install.

1. From the repository root, run the Doctor commands of the skill in order. Record each output line.
2. If Doctor says to rebuild, run `vp run build`, then Doctor again from the top.
3. Launch: `PORT=4180 node scripts/serve-out.ts` in the background, then `curl -sI http://127.0.0.1:4180/`.
4. Save the script from the skill to `artifacts/verify/drive.mjs` and run `node artifacts/verify/drive.mjs`. It must print `ok: artifacts/verify/<build commit>/report.json`.
5. Open each PNG and the PDF. Confirm by looking: the start screen shows the heading `What do you need today?`; the picture shows `Day 11, Fri Dec 11` and `−$7 short`; the sheet preview shows the plan line `Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)`; the PDF has 4 pages for Dana at every HEAD, because no ticket adds a default box for a session with no request, and the proof run ticks no other box. A different page count or figure is recorded as a defect, not corrected, and the Done note names the page count and the HEAD.
6. Cleanup as in the skill, and confirm the evidence files are still on disk.
7. Run `vp run check`. Record the commit and exit code.

### Evidence table

All paths are under `artifacts/verify/<build commit>/`. The proof run on the day uses HEAD, so the folder is named by that commit. At the time of writing the export on disk is d4d7953, and a trial of the script there wrote exactly these files.

| File | What it shows | Held to |
|---|---|---|
| `start-360.png`, `start-1280.png` | Start at 360 by 740 and 1280 by 800 | heading `What do you need today?`, title `Start - <name>` |
| `examples-360.png`, `examples-1280.png` | The examples screen with the two load buttons | heading `Try a fictional example` |
| `picture-360.png`, `picture-1280.png` | Dana's money picture | heading `Will my money last?`; `−$37 short` at the end of Day 14; first short day `Day 11, Fri Dec 11` at `−$7 short` |
| `week-sheet-360.png`, `week-sheet-1280.png` | The sheet chooser | heading `My week sheet` |
| `sheet-360.png`, `sheet-1280.png` | The sheet preview | title `Sheet preview - <name>`; a `Print this sheet` button |
| `sheet.pdf` | The print layout of Dana's preview, Letter | 4 pages, the cap of Dana's default boxes, at every HEAD; see proof step 5 |
| `report.json` | The run's checks | `"ok": true`, `"problems": []`, `"offOrigin": []`, `"consoleLines": []`, `"documentPolicyMatches": true`, `"pdfPages": 4` |

That is 12 files: 10 PNG, 1 PDF, 1 JSON.

## Readings

| Reading | Default taken |
|---|---|
| Which commit the proof run uses. The spec says the phase 1 build | The commit that is HEAD on the day the owner starts the ticket. The repository allows no worktree, so an old build cannot be made beside the current one, and the agents that use the skill need it to work on the app as it is. The phase 1 screens (start, examples, the example, the sheet) are still the screens the proof walks |
| The port | 4180, with `PORT=4180`. 4173 belongs to the Playwright check, which refuses to start when 4173 is busy |
| How the agent drives | A short Node script on the Playwright that is already a dev dependency, saved by the agent to `artifacts/verify/drive.mjs`. It is not kept in the skill folder because the `.gitignore` tracks only `SKILL.md` and `features/` there. Its text lives in `SKILL.md`. No dependency is added |
| Viewports | 360 by 740 and 1280 by 800. The 320 width and 200 percent text belong to the accessibility fixture of the suites |
| The clock | Fixed to 2026-12-01 at noon local time, as the suites do, so the day labels match the PRD tables |
| Where evidence goes and how it is named | `artifacts/verify/<build commit>/`, by the commit in `out/index.html`. A rerun on the same build overwrites. A `-dirty` build gets a `-dirty` folder and is never gate evidence |
| Browser | Chromium only, because `page.pdf` works only there. WebKit, Firefox, VoiceOver, a phone and paper stay hand checks and the skill says so |
| The feature map | Three files: the index, the example and sheet path that the proof run walks, and a typed-entry file that points to the suites' own helpers for labels rather than copying them, so it cannot drift |
| PDF page count | Recorded in the report, not asserted. The cap for Dana's default boxes is 4 |
| Status | `ready-for-human`, as the spec says. The skill for creating a verification skill runs only when the owner names it |
| Port busy or Chromium missing | The skill stops and reports. It stops no process it did not start and downloads nothing |
| The step and file name for the chooser screen | `examples`, the screen id, so every screenshot name follows the one rule `<screen id>-<width>.png` |
| The typed-entry run's files | `enter-filled-<width>.png`, `picture-typed-<width>.png` and `report-entry.json` in the same evidence folder, with labels copied into its own script and no import of `e2e/` helpers |
| The proof run's PDF page count after later tickets grow the sheet | Compared with 4, the cap of Dana's default boxes, and named in the Done note. The skill never asserts a count |
| How the ignore check is written | `git check-ignore -q <path>` expecting exit 1, because `-v` also prints the line of a negating pattern for `SKILL.md` |
| The final `vp run check` while the four files are untracked | Run as the proof run's last step. It rebuilds `out/` with a `-dirty` commit and writes a dirty pass stamp, so the coordinator runs it again after committing the four files |

## Questions for the owner

None blocks the ticket. The owner confirms or changes the Readings above, and names the toolkit's skill for creating a verification skill when starting it.
