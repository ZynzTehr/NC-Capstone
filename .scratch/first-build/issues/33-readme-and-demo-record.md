# 33: README and demo record

**What to build:** A README at the repository root that lets a stranger understand the site, run it, check it and know its limits. It gives the demonstration address and says plainly what was not verified. A reader can copy each command and get the result the README states.

**Blocked by:** 27, 28

**Status:** needs-info

**Phase:** 3

**Verify:** 1

**Decision references:** spec Solution, Name and configuration, Build, check and deploy, Risks and Limits, Testing Decisions (the "Cannot be verified" column), Scope control. `docs/stack.md`. `docs/adr/0002-plain-react-on-vite-plus.md`. PRD Build plan and Privacy and service boundaries. Product invariant 8.

- [ ] Named check: the README's commands run as written. Each one is run in a clean clone after a frozen install, and its result is recorded in this ticket.
- [ ] The file is `README.md` at the repository root. It is written under the README rule in `.agents/AGENTS.md`, with no emojis.
- [ ] It says what the site is: free, no account, no stored data, no AI, and that it never moves money, files an application or decides eligibility.
- [ ] It gives the run steps: the pinned Node version, the frozen install, the Playwright browser download, `pnpm check` and `pnpm check:deployed`.
- [ ] It gives the demonstration address, which matches `siteUrl` in `app.config.ts`, and repeats the line "demonstration build, fictional examples, not yet reviewed for public use".
- [ ] It says that deploying is one script run only on the owner's word, and that nothing deploys on push.
- [ ] It says the hosting project must not be deleted while printed sheets may exist, because sheets carry its address.
- [ ] It records the departure from the PRD: React and TypeScript on Vite+ in place of Next.js, with a link to decision record 0002.
- [ ] Its limits section lists what this build cannot verify: browser extensions and browser features that read the page; whether official services work without a phone or account; a phone discarding the background tab during a handoff; reader comprehension; real issuer terms; printing on library equipment; host logs beyond a manual look; browser session restore on shared machines; link rot after release; other screen readers; Firefox; whether a person's card matches; agency acceptance; a real phone-free process.
- [ ] Its limits section also says that content is checked by hand, that there is no live monitoring, and that a wrong device date can misjudge freshness.
- [ ] Outside `README.md`, `docs/`, `.scratch/` and root Markdown files, the working name appears only in `app.config.ts`. The name check still passes.
- [ ] Every fact in the README is true of the commit it ships with. No fee, phone number, address or deadline appears in it.

## To fill in at Gate 2

- What the demo record is, where it is kept and what it holds. The spec names it and does not describe it.
- The exact commands, copied from `package.json` as it stands at Gate 2.
- The limits that tickets 29 to 32 add, such as the withdrawn state in a browser.
- Whether the Dec 9 shrink applies: run steps, checks, address and limits only.
