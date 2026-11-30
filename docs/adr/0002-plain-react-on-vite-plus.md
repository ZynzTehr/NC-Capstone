---
status: accepted
---

# Plain React on Vite+, with no router and no fragment

The app is one hand-written `index.html` and a React and TypeScript bundle built by Vite+ into static files. Screens switch in memory. History entries carry a state object and no address, so the address is always the origin. This replaces record 0001. Decided by the owner on 2026-11-30, the day before the build.

Two requirements still drive the design. Nothing a person types may leave the page, so the site runs under a policy that allows scripts from its own origin only and no network calls. All of a person's work lives in memory, so nothing may cause a full page reload.

## Considered options

- **Next.js on the Pages Router, record 0001.** It met both requirements only with a list of banned framework features, a build flag that the next major version may remove, and two tickets of experiments to prove that the export holds no inline script and that the router leaves Back alone. The design used none of the framework's routing, data or image features.
- **A fragment naming the current screen.** Record 0001 kept one. Nothing read it, every page load opens Start, and it made the screen ids public. The spec review raised it twice.

## Consequences

- The PRD names Next.js. This record departs from it on the owner's word.
- The app owns navigation with `history.pushState` and a state object. There is no router library.
- Vite+ is new and was chosen with one day to spare. Ticket 01 proves a build that passes the policy before anything else is built. Plain Vite with Vitest is the fallback.
- None of this was confirmed by running a build. `docs/stack.md` lists the experiments.
