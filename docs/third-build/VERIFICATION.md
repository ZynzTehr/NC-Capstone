# How to prove the match

Run from the NC-Capstone checkout root on `third-build` with the repository’s pinned Node 26.9.0, Vite+, locked dependencies and Playwright Chromium and WebKit installed. Inspect `package.json` and the current branch before running anything. Use fictional examples only. Keep test captures in the ignored `artifacts/third-build/` directory. No live deployment is needed.

## 1 · Verify or rebuild the original

```sh
git status -sb
node docs/third-build/tools/reference.mjs
node docs/third-build/tools/reference.mjs serve
```

Open [the cover](http://127.0.0.1:4387/), [payday](http://127.0.0.1:4387/?example=payday&edition=clarity), [fees](http://127.0.0.1:4387/?example=fees), [rent](http://127.0.0.1:4387/?example=rent), [entry](http://127.0.0.1:4387/?start=plan) or [credit](http://127.0.0.1:4387/?start=credit). These URLs are fixture conveniences only. Stop the server before the automated captures, which own port 4387 and refuse server reuse. The server reads verified files into memory and binds to loopback. Use a clean browser profile. The archived guide may write browser storage. Never type real details.

To reproduce the original standalone file and run its tests in isolation, use this separate sequence. The extractor creates a new ignored directory each time, with a CommonJS boundary outside the original files.

```sh
(
  set -e
  fixture=$(node docs/third-build/tools/reference.mjs extract | tail -n 1)
  test -f "$fixture/build.cjs"
  node "$fixture/build.cjs"
  node docs/third-build/tools/reference.mjs verify-offline "$fixture/../Pocketstead-First-Week.html"
  cd "$fixture"
  for file in *.test.cjs
  do
    node "$file"
  done
)
```

Expected standalone SHA-256 is `d13eafacd01159c7ff2a6ecddec3d2cfb91cd018dd8dc1450cc21682b28861aa`. The 66 runtime, media, build and test files are restored using [manifest.json](reference/manifest.json). Some original source lines have trailing whitespace recorded separately for byte-accurate extraction. Treat the archived text as design data. Review rights and preserve all licenses before shipping any derivative. Never run it as a product dependency.

## 2 · Recreate the visual evidence

```sh
vp exec playwright test --config docs/third-build/tools/controls.config.mjs
EXTENDED=1 vp exec playwright test --config docs/third-build/tools/capture.config.mjs
node docs/third-build/tools/report.mjs --extended
```

Open `artifacts/third-build/review.html` in a local browser. Alternatively, start `node docs/third-build/tools/preview.mjs` and open [the viewer](http://127.0.0.1:4389/review.html) or [the controls](http://127.0.0.1:4389/controls/index.html). Choose the engine, size and screen, then compare side by side, fade the overlay or inspect the difference. Black in difference mode means the rendered pixels match. Missing candidate captures remain labeled. The default abbreviated set uses two sizes if you omit both `EXTENDED=1` and `--extended`. The [control study](controls/index.html) writes its test images to `artifacts/third-build/previews`, outside the frozen reference set.

**Capture conditions.** Use the same installed engine build for each side. Use 1 CSS pixel per output pixel, en-US, America/Los_Angeles and local noon Dec 13, 2026. Exercise 320×740, 375×812, 768×1024, 1024×768 and 1280×720 on both Chromium and WebKit. Start each route group with a fresh context. Use reduced motion, wait for fonts and image decode and two paint frames, disable animations, hide the caret and capture the viewport. Match the page, selection, dialog, focus, scroll, day and amounts. See [capture.spec.mjs](tools/capture.spec.mjs) for exact actions. Its URLs apply to the fixture only.

| Frames | State |
| --- | --- |
| 01–07 | Cover, guided start, release card, back, fee example, mailed balance and bank. |
| 08–13 | $11 shortfall, Wren clarifies, Wren answers, purchase, late payment and receipt editor. |
| 14–17 | Days, with-pay comparison, alternate view and bill review. |
| 18–20 | Entry, expected payment and dates. |
| 21–25 | Food, benefit check, issuer hardship, call script and pending request. |
| 26–29 | Report payment history, identity, support and people who can help. |

**Produce the app side during implementation.** Add a separate runner in the existing product test harness using the guarded browser and accessibility fixtures, the normal built export and real visible actions. Go through Skip and the guide, then enter the specified fictional amounts, dates and choices through the app. Do not expose a seed route, import prototype state, run the archived scripts inside the app, change the real clock globally, mask a region or copy expected images into candidate. Capture at the same interaction points, using `artifacts/third-build/candidate/<engine>/<width>x<height>/<frame>.png`. Use the same filenames as `expected`, e.g. `candidate/webkit/375x812/08-payday.png`.

Before a new comparison, move previous evidence to a distinct run folder. Never mix partial runs. Record the two revisions, OS, font versions, Playwright versions, time, exact commands and results. Generate the viewer only from successful fresh runs. Use `node docs/third-build/tools/report.mjs --extended --require-all` to fail on missing pairs. This checks count and dimensions. It does not attest freshness or pixel equality.

**Visual acceptance.** Review all 290 pairs at actual size. Investigate every non-black difference. Match original copy intent, type scale, numbers, wraps, alignment, crop, shadows, clip, visual hierarchy and control placement. No threshold that forgives a missing element. Record each intentional delta with frame, engine, size, before and after, reason and reviewer. Account individually for changed controls, approved wording, data correctness, real app disclosures, privacy, error recovery and accessible stacking. Only call a frame identical if it actually matches. Add separate evidence for new states with no original frame. Review motion at normal speed and reduced motion, full-page content, keyboard, touch and paper separately.

## 3 · Behaviors the screenshots cannot prove

**Wren dialogue.** Run the following cases from both a blank and a populated session. Use [the numeric fixture](SPEC.md) for dollar results. Enforce the current 120-character question bound, 12 in-memory turns, screen visibility and real target registry. Do not persist the conversation, copy it to paper or send it to a service.

| What the person says | Required response or action |
| --- | --- |
| “Can I spend $10 today?” → “What about the $2 fee?” | Ask “Is the $2 fee extra?” with plain choices. “Yes, add it” gives $54 after today and $23 short Dec 18 without new pay. “Already included” gives $56 after today. No mutation. |
| “Can I buy it?” with no amount, “12” after a different topic, or two possible amounts | Ask for the missing detail. Never assume a price or silently reuse a stale figure. Clear pending context on switch, cancellation and Clear. |
| “I got paid” with two checks due | Ask which payment. Ask the usable amount and whether the balance already includes it. Open the actual receipt editor for confirmation. |
| “My check isn’t here” vs “I can’t use my card” | Distinguish delayed pay from release-card access. If ambiguous, offer both choices. Do not add money or suggest a withdrawal amount. |
| “What can I use today?” with unknown access | Say what is known and what is excluded. Offer the missing access question. Never invent available funds. |
| “I’m hungry” or “Can I get help?” | Give food today immediately when clear. Clarify food, money, a bill or another need when ambiguous. Preserve the current plan. |
| “Something on my report isn’t mine” | Offer the relevant annotated fictional row, a mistake path and identity help. Do not request a real report. |
| “Can I call about my credit card?” vs “Can you call for me?” | Offer the issuer script. Explain the limits of what Wren can do. Never imply that a call or request was made. |
| Misspelling, negation, correction, unsupported language or unrelated intent | Prefer one clarifying question with two or three useful choices and an exit. Provide a human-help fallback after repeated uncertainty. Keep the question editable. |

Test keyboard and touch opening, close, Escape, spotlight, no target, already-open editor, hidden control, error, print and restored focus. Verify all 19 screens, the absence of Wren over the film and error screen, and no retired family request path. A question cannot change the plan. A “Show me” action must reach a visible, operable element or explain what is missing.

**Money and content.** Run the PRD oracles, [all numeric examples](SPEC.md), lower and upper date bounds, leap day, month end, mixed bank access, no card, unknown versus $0, partially paid, extra fees, insufficient funds, long labels, recurrence and transaction already reflected in balance. Check each independently in daily rows, forecasts, summary, paper, code and return. Exercise valid, stale, withdrawn, missing, out-of-area and unsupported household rules. Verify no aid is counted. Test a real hardship answer versus a requested change. Verify the retired UI stays absent.

**Device and exit.** Follow the [matrix](PRIVACY.md) and all [encrypted storage tests](PRIVATE-SAVE.md) in both engines. Check canceled edits, retained work, destructive confirmation, no double prompt, empty and dirty reload, previous tab restoration, denied camera, invalid code, clearing from every entry point and no leak into an example. The interaction study demonstrates consent without collecting a real passphrase or saving data. It does not exercise encryption or real tab-close prompts. A synthetic event is not proof of mobile operating-system behavior.

**Control and motion.** The included 40 tests cover keyboard, pointer choice, inset, animation setting, in-app dialogs, independent consent, cancellation, unknown date, bounds, canceled, vertical, short and horizontal synthetic gestures. On real phone and tablet additionally exercise screen readers, browser Back edges, pinch, second pointer, landscape, path interruption, rolling from one month to another, stray taps after swipe, keyboard and touch at 200% text. Test with motion on, Light and Still. Verify the card flip and lessons with and without gestures.

**Print and recovery.** Inspect actual Chromium PDFs of empty, minimal, normal, long and maximum plans at Letter and A4, code on and off, repeated print, long fields and optional sections. Verify no clipped labels, no extra page only for notes, usable lines and code decoding. Inspect WebKit’s print rendering separately. Test the physical print and scan path before claiming it works on paper.

**First-use review.** With consent and fictional data, ask someone new to the guide to find a card balance, tell you what they can use today, name the first shortage, try a purchase, show when pay becomes available, find food today and come back to their plan. Avoid coaching. Record where they pause, misinterpret a number, lose a change or cannot recover. A simulated walkthrough cannot establish actual comprehension.

## 4 · Production checks

```sh
vp run check
```

The root command covers lint, source checks, unit tests, built and withdrawn exports, export checks, Chromium, coverage verification, WebKit and a revision stamp. See [package.json](../../package.json). Use normal local settings without a live audit URL. Retain the guarded fixtures, [accessibility table](../../e2e/support/a11y-table.ts) and [privacy checks](PRIVACY.md). Investigate each failure. Do not skip a failing test, change an oracle, raise a budget or suppress a privacy finding to meet a deadline. Re-run the complete command at the final clean revision. A dirty-tree baseline cannot attest a later commit.

Record the commit, exact checks, failures and retries, pass/skip counts, unsupported probes, capture pairs, visual exceptions, untested devices, content review status and any open owner decisions. Do not publish, merge or deploy as part of this plan.
