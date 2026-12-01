# 11: Verification skill

**What to build:** A skill, which is a file of instructions an agent follows, at `.agents/skills/verify-app/`. It records how an agent launches the sealed export, drives it in a browser and saves evidence to the ignored `artifacts/` folder. After this ticket, the agents that build and review the remaining tickets use it to look at the running site, and Gates 2 and 3 use it for evidence. The owner starts this ticket. An unattended run never claims it.

**Blocked by:** 10

**Status:** needs-info

**Phase:** 3

**Verify:** 1

**Decision references:** spec Who Does What; spec Planned tickets (the ticket 11 paragraph); spec Build, check and deploy (`serve-out`, `artifacts/`); spec Testing Decisions (seam B, evidence files); `docs/stack.md` Rules that follow; review finding F80.

- [ ] The skill lives at `.agents/skills/verify-app/SKILL.md` and is tracked in the repository. It is the only skill under `.agents/` that is tracked.
- [ ] The skill is written with the toolkit's skill for creating a skill (F80), on the owner's start.
- [ ] It tells an agent to build the export, then serve `out/` through `scripts/serve-out` with the headers from the header file. It never points at the development server, because that server injects inline code.
- [ ] It tells an agent to drive the site by role and label, as the browser suites do, and to save screenshots, PDFs and reports under `artifacts/` only.
- [ ] It names no network step, no deploy, no new dependency and no credential. It reads only `src/`, `e2e/`, `scripts/`, `out/` and the root config files, and never `MyNewAgent/`.
- [ ] It does not contain the working name. It refers to the product as the site and reads the name from `app.config.ts`.
- [ ] Named check, the skill's own proof run: one pass through the instructions against the phase 1 build that ends with saved evidence under `artifacts/`. The ticket records the commit, the commands run and the evidence file paths.
- [ ] `pnpm check` still passes after the skill is added, the name check included.

## To fill in at Gate 2

- The exact name of the toolkit skill that F80 refers to, and the owner's word to use it.
- The exact launch command and port for `serve-out`, copied from ticket 02 as built.
- The list of evidence a proof run must save: which screens, at which widths, and the file names.
- Whether the proof run uses the phase 1 commit, as the spec says, or the commit current on the day the owner starts the ticket.
- The Status this ticket takes when made ready. The spec says `ready-for-human`.
