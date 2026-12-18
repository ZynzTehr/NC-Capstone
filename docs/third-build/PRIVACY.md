# Keeping work private and recoverable

## The choice a person sees

Ask **“Whose device is this?”** once in context, at first personal entry or when a person chooses Keep a copy. Let them keep working immediately. No required question on the cover or while browsing a lesson. Make device choice changeable from Keep a copy. Never infer ownership. Do not persist the answer.

| Choice | First action | What survives closing |
| --- | --- | --- |
| **My own phone or computer** | Offer a private encrypted browser save with a separate opt-in and a passphrase. Keep paper and return codes available. | Only a successfully saved encrypted plan or a copy the person keeps. Explicit unlock is required. |
| **A shared or borrowed device** | “Write down what I need.” Offer a short list, optional print and a visible Clear my work action. Warn about the printer queue and collecting every page. Keep code off by default. | No app-created device copy. The person controls any paper or code they choose to take. |
| **Keep working** or undecided | Same protection as shared. No nagging. Keep a copy stays available in the plan. | No automatic recovery. |

Both choices get every planning tool, Wren, learning route, editing, update, print and return. Offer the same manual fallback without a printer or camera. A device choice grants no extra permissions. Keep code off until chosen. A return code may reveal financial details. Show what it includes and excludes before making one. Never call a code encrypted unless the approved codec actually provides encryption.

**First-use line for memory mode** — “Closing or reloading this page clears your work. Keep a copy if you want to come back.” Adapt the existing required warning and tests to reflect the active mode. When a confirmed save is current, explain that closing locks the copy. If an edit is pending or saving failed, show the risk of losing the latest changes. Repeat the short consequence near first entry and in the copy flow. Do not rely on a dialog appearing at the last moment.

### User-owned recovery

Offer the existing return words and QR workflow to everyone. Show “Open a plan” from Start. Review the date, balances and items to restore. Explain anything omitted and let the person cancel before replacing current work. Keep earlier code versions readable. A new payment, fee or occurrence type needs a versioned round trip or an explicit, safe omission and a paper fallback. Wren questions, uploaded images, camera frames and transient form drafts stay out. Preview, print cancellation and a normal page visit never mark the plan as saved.

**Owner decision.** Implement [opt-in encrypted browser saving](PRIVATE-SAVE.md) only after “My own device” and explicit consent. The frozen fixture’s automatic tab recovery and startup probe are prohibited. Never use sessionStorage. Save only reviewed plan changes. Shared, skipped, declined and practice modes remain memory-only. No access on initial load. Opening, updating or deleting a saved record requires its own authorized path. Update all public privacy wording and all three layers of verification together.

## Loss prevention

| Event | Required behavior |
| --- | --- |
| Move between guide screens, ask Wren, preview, cancel print, dismiss a clean sheet | Preserve the work. Restore focus and scroll. Do not show a leave warning for ordinary navigation. |
| Dirty item editor closes | “Discard your changes?” with **Keep editing** focused and **Discard changes** secondary. Escape keeps edits. Discard only this draft. |
| App-controlled reset, clear, destructive replacement or Reload on the error page | Use the app’s accessible modal. Use “Leave without a copy?” only for work without a copy. For a current encrypted save, say “Clear this tab and lock your saved plan?” For newer unsaved changes, explain that the last saved version will remain. Name the precise loss. **Keep working** is the initial focus. **Keep a copy first** opens the copy flow and returns safely. **Clear my work** or **Reload and clear** must name the destructive action. No window alert, confirm or prompt. A failed copy never proceeds to clear. |
| Browser refresh, Close tab, keyboard reload or navigation leaving the document | Preserve the conditional native `beforeunload` safeguard in [leave-rules.ts](../../src/app/leave-rules.ts). The browser may show generic text, ignore a request, or skip the event on mobile. The page cannot replace it with a custom modal. Do not trap keys, disable Back, push fake history or present two warnings for one in-app action. |
| Hidden while switching apps | Keep work while the document lives. Do not equate visibility loss with consent to clear or save. The OS can discard a page. |
| Confirmed Clear, `pagehide` or restored page from back/forward cache | Preserve existing clear semantics. Reset the session, pending edits, device choice, pending trial, Wren context, selected files, camera, practice and sensitive UI. A restored page returns to a clean Start. Drop keys and invalidate pending writes. Keep an encrypted record locked unless the person explicitly deleted it. Do not claim to erase paper, print queues, downloads or browser history. |

[MDN’s browser guidance](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event) explains the limits on the browser prompt. At the base commit only nonempty sessions arm it. For a verified, current encrypted save, do not claim that all work will disappear. Keep the warning for unsaved session work and failed or pending writes. Do not silently expand that rule to Wren, ZIP or unrelated input. Use immediate copy and safe in-app navigation for drafts. Test the empty, draft and reviewed states separately.

## Three production protections to keep

The frozen visual fixture is deliberately outside the app. Its storage code, inline markup, download paths, embedded data and script loader cannot serve as the production implementation. The controls exercise uses local files for inspection. Neither exercise is evidence that production passed an audit.

1. **Source checks.** Keep [Vite rules](../../vite.config.ts), [source bans](../../scripts/source-bans.ts), model dependency restrictions and negative tests. Permit localStorage only in the consent-gated encrypted adapter described above. No sessionStorage, cookies, IndexedDB, cache, service worker, telemetry, remote Wren, concealed persistence or app requests. Never put answers or finances in routes, queries, hashes, history, filenames, logs, error details or navigation parameters. Keep the current tightly limited QR, print and explicit link paths. No broad ignore rule for the guide.
2. **Production headers and export.** Preserve [policy.ts](../../scripts/policy.ts), [vercel.json](../../vercel.json) and [export checks](../../scripts/export-checks.ts) together. Keep default, connect, form, worker, object, base and embedding restrictions. Only the existing same-origin resource kinds are allowed. No inline scripts/styles, remote fonts, dynamic remote icons, data URLs, blob exceptions or extra origins. A person can deliberately open an approved external destination through the existing [external link](../../src/design/primitives/external-link.tsx) pattern. No prefetch, embedded third party or personal parameters.
3. **Browser audits.** Extend the [seeded audit](../../e2e/11-privacy-security-and-a11y.spec.ts), [guard tests](../../e2e/privacy-guard.ts) and their fixtures for every screen, modal and new action. Run the actual built exports in Chromium and WebKit. Exercise zero storage access outside the approved save cases, encrypted round trips, lock, failure, deletion, both choices, skip, switch, dirty exit, Back, reload, persisted return, denied permission, Wren clarification, code, print, clear and no-work cases. Inspect request destinations and request contents, storage, browser history, console, violations, tab behavior and seeded input leakage. Keep failing negative controls effective. Report unsupported probes by engine. Do not present “unsupported” as a pass.

## The art is a real engineering constraint

At the base commit `scripts/source-bans.ts` restricts images and font loading outside the film. `scripts/export-checks.ts` rejects general CSS asset URLs, font-face declarations, imports, unexpected output paths and extra chunks. The first-load ceiling is 345,000 compressed bytes. Landing media is limited to 16,000,000 bytes per file and 30,000,000 total. The reference contains four TTF files. Dropping the art into the current public directory will not meet the contract.

- Start with an inventory of exact file hashes and output sizes. Measure existing headroom. Reuse approved local assets where byte equivalent. Prefer a predeclared, typed same-origin manifest of immutable guide art, vetted local WOFF2 conversions if needed, and reviewed components for decorative SVG and Wren. Retain licenses, document conversions and compare font metrics and images. Use safe CSS classes and the existing font loading pattern only as approved.
- A proposed separate `out/guide/` manifest would require explicit review of source restrictions, exporter, type and byte limits, tests and browser allowlists as one change. No wildcard origin, extension-only exception, arbitrary path, hidden lazy bundle, raised limit or relabeling guide art as film. If approval is pending, implement the shell, control states and tests with allowed materials, flag visual differences and keep all checks active.
- The requests for allowed local assets must not encode a person’s choices. Verify the same deterministic media set and order independent of chapter, hardship, income, location or balances. Confirm bounded transfer on a slow phone. If the budget or privacy contract fails, report the exact measurement and proposal before widening it.
- Keep `docs/third-build`, source snapshots, tests, fixtures, comparison viewer and captured images entirely outside `out` and product imports. Test accidental inclusion, unknown media, modified resources, forbidden URLs, a model dependency and a storage read as failures.

The ship decision requires evidence for all three layers on the implemented revision. A passing local baseline is only a starting point. A deployed header claim also needs separate verification on an authorized deployment.
