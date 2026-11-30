---
status: superseded by 0002
---

# One static document on the Pages Router

The whole app is one HTML document exported as static files. It is built on the Next.js Pages Router with `next build --webpack`, and screens switch in memory with the URL fragment naming the current screen. Two requirements drive this. Nothing a person types may leave the page, so the site runs under a policy that allows scripts from its own origin only and no network calls at all. And all of a person's work lives in memory, so nothing may ever cause a full page reload. Decided on 2026-11-29 from the Next.js 16.4.6 documentation and source. The facts and sources are in `docs/stack.md`.

## Considered options

- **App Router, one document.** This is the router Next.js steers new projects to. Every exported page carries inline executable scripts, so the policy would need a hash for each script in each file, recomputed on every build. Its router also replaces the browser's history functions and reloads the page for a history entry whose state is not its own.
- **Several static routes joined by links.** Moving between routes uses `fetch`, which the no-network policy blocks. When such a fetch fails, the router falls back to a full page load, and that would wipe the person's work on a weak connection.
- **Pages Router with the default bundler.** Since 16.4 the default bundler inlines an executable bootstrap script into every page, which breaks the script policy.

## Consequences

- The build depends on the `--webpack` option. Next.js recommends its default bundler, so a later major version may change or remove this option. Revisit at Next.js 17.
- The app owns navigation. It never uses `next/link` or `next/router` to change screens, and it writes its own history entries.
- The app supplies its own 404 and error pages, because the built-in ones use inline styles.
- The Pages Router is the older of the two routers. The Next.js documentation calls it "still supported and being improved".
- None of this was confirmed by running a build. The experiments in `docs/stack.md` do that in tickets 01 and 02, and name the fallback for each.
