# 31: Privacy and no-AI audit on the finished build

**What to build:** Proof, on the finished build, that nothing a person types leaves the page or is kept, and that the site works with no AI of any kind. The seeded journey from ticket 02 is run over every screen, with every other host aborted and model domains blocked. A security audit then reads the build against the product invariants.

**Blocked by:** 27, 28, 29, 30

**Status:** needs-info

**Phase:** 3

**Verify:** 3

**Decision references:** spec Privacy by construction, Build, check and deploy, Testing Decisions (AC1 and AC9 rows), and the Open Points row on "the demo build". PRD FR07, FR08, AC1, AC9, Privacy and service boundaries. Product invariants 5, 6, 7 and 8. `docs/stack.md` Policy.

- [ ] The browser suite `privacy-audit` under `e2e/` passes inside `pnpm check`. It runs against the sealed export of the commit under test and visits every screen in ticket 06's screen table.
- [ ] Every amount and free-text value the journey types is a seed, including `731.19`, `268.43` and `SEED-LABEL-KQ7`.
- [ ] After every step the suite looks for each seed as typed, as integer cents, percent-encoded and in base64, in every request, the URL, `history.state`, storage and the console.
- [ ] Model domains are blocked for the whole journey, and every core function still completes: money, requests, direct assistance, print, update and paper re-entry.
- [ ] The blocked model domains are `api.openai.com`, `api.anthropic.com`, `generativelanguage.googleapis.com`, `api.mistral.ai`, `api.cohere.com`, `api.groq.com`, `openrouter.ai` and `api-inference.huggingface.co`.
- [ ] The allowlist test `no-model-sdk` passes: the runtime dependencies are exactly `react` and `react-dom`, and every development dependency is on the spec's approved list.
- [ ] A security audit against the nine product invariants is written into this ticket, with one line per invariant: holds, or the defect found.
- [ ] This ticket changes no lint rule, guard check, allowlist entry or policy value. A needed change stops the ticket and asks the owner.
- [ ] The tier 3 review by several reviewers reports no blocker, and the owner signs off.
- [ ] `privacy-audit` is repeated against the live address at Gate 3, after the deploy. That run is recorded in ticket 35.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | The seeded journey over every screen, with other hosts aborted and model domains blocked | Every core function completes. No function is lost |
| E2 | Every request made during the journey | A same-origin static GET with no query string and no seed in any form |
| E3 | The address and `history.state` after each step | The address is the origin alone. The state holds only the marker, a screen id and the page-load id |
| E4 | Every storage surface on ticket 02's closed list after each step | Zero writes |
| E5 | A reload with seeded work in memory | Start is shown with nothing kept, as the start screen explains |
| E6 | Clear my work with seeded work in memory | The session is empty. The screen says clearing does not reach printed copies, printer queues, downloads or browser history |
| E7 | An outside link opened from seeded work | No Referer, the exact register address, a new tab, and no action record created |

## To fill in at Gate 2

- The owner's word on the model domain list above.
- The ordered list of screens and states the journey visits, from the screens that exist at Gate 2 and after.
- Who reads the host's request logs by hand, and where that look is recorded. Host logs beyond a manual look stay unverified.
- The reviewers for the tier 3 review, and whether repository text may be sent to another vendor's command line.
