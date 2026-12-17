---
status: accepted
---

# Post-capstone architecture consolidation

After Demo Day, the repository is consolidated onto Build 3's tactile guide inside the existing React 19, TypeScript, and Vite+ static application. This record supersedes `0003-tailwind-for-layout-scaffolding.md` and `0004-landing-page-assets-and-motion.md`, and preserves `0002-plain-react-on-vite-plus.md`'s static document and in-memory navigation model. Decided by the owner on 2026-12-14.

## Locked decisions

1. **Front door.** Drop the three-act opening video film (`src/ui/landing/`, `public/landing/`, `LandingGate`, `gsap`). The site opens directly on the Build-3 denim-pocket cover (`Start`). Move `anton-latin.woff2` into `public/guide/` and remove the "made with an AI tool" opening-page disclosure from `About`.
2. **Entry flow.** Drop the legacy `guided/` interview wizard. Build 3's progressive `enter` checklist is the single money-entry flow.
3. **California food assistance (Option A).** Replace the 58 hand-maintained county files, `recheck-california.ts`, and Census ZIP lookup table with verified statewide California routes (`BenefitsCal.com`, `GetCalFresh.org`, CDSS county office finder, dated CalFresh income reference, printable blank food checklist and worksheet), `211`, Feeding America, and national `USA.gov` starting points. County-by-county cards return only if a California reentry organization partners to maintain them.
4. **Freshness policy.** Update `.agents/rules/authored-content.md` (Rule 4) from a 30-day cliff to a 90-day review window backed by a weekly GitHub Actions link-health and freshness workflow.
5. **Navigation.** Keep in-memory `/` routing (`history.ts` + `Shell.tsx`) with zero router dependency, zero Vercel SPA rewrite complexity, and zero shared-computer browser history footprint.
6. **AI boundary.** No runtime AI chat. Zero AI SDKs, zero backend proxy, and zero API keys in shipped code (`connect-src 'none'` preserved). Offline/CI AI is permitted strictly for non-user-data authoring or link-drift triage whose diffs require human review before merge.
7. **Wren's role.** Consolidate the two competing Wren knowledge stores (`answers/` and `wren-guide-knowledge.ts`) into one lazy-loaded topic-keyed store. Reframe Wren as a context-first screen guide, live deterministic plan calculator, inline glossary, instant topic filter, and honest handoff to vetted free human help (`211`, `LawHelp.org` / `LawHelpCA.org`, `CFPB`, `NFCC`).
8. **Invariant 5 and Build-1 CSS bans.** Update Product Invariant 5 to state the shipped privacy contract honestly: memory-only by default, opt-in AES-GCM local save only on a personal device after explicit consent, and zero user financial input in URLs, logs, analytics, error reports, or network requests. Lift Build 1's CSS `url()` and `@font-face` ban (`B32`) strictly for root-relative `/guide/` paths, enforced by `vercel.json` CSP (`img-src 'self'; font-src 'self'`) and `scripts/export-checks.ts`. Keep strict `style-src 'self'` with no `'unsafe-inline'`.
9. **Branch hygiene.** Retire historical build branches (`second-build`, `third-build`, `integrate/first-build`, `plan/first-build`, `setup/foundation`) only on explicit owner confirmation, and work from short-lived feature branches into `main`.

## Consequences

- Runtime dependencies drop from five to four (`react`, `react-dom`, lazy `qrcode`, lazy `jsqr`). Development dependencies drop `tailwindcss` and `@tailwindcss/vite`.
- All six custom Vite byte-squeezing build plugins (`foldCssModuleMaps`, `keepCssModules`, `qrCoreOnly`, `esmReactInterop`, `shortenCssVars`, `gsapLicenceBanner`) are removed; route-level `React.lazy` splitting replaces byte-squeezing hacks (`<= 110 KB` gzip initial load, `<= 60 KB` gzip per lazy feature chunk).
- Standard `@font-face` (`fonts.css`) and CSS `background-image: url('/guide/...')` (`surfaces.css`) replace JS `FontFace` loading, DOM `<MaterialBackdrop>` stacks, and eager 21-image `<GuidePreloader>`.
- The codebase converges on one shell (`GuideHeader` + `GuideSpread` / `PaperPage`), one Build-3 token palette in `tokens.css`, `<= 400`-line component/stylesheet modules, and enforced boundaries across `src/domain/`, `src/content/`, `src/sheets/`, `src/design/`, `src/app/`, and `src/features/`.
- Oxlint handles AST global/property bans while `scripts/source-bans.ts` stays focused on import boundaries and non-AST checks; 71 Playwright specs consolidate into 11 journey, security, motion, and accessibility suites with `check:fast` (`< 60s` Chromium PR loop) and `check` (full Chromium + WebKit release gate).
