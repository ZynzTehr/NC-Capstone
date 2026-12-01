# 37: Penetration test of the finished site

**What to build:** An attack on the finished site the way an outsider would make it, with the results recorded. The site is static files with no backend, so the attack surface is what a person can type, what the page will run or load, what the host serves, and what the dependencies bring in. The test runs against the built export and, with the owner's word, against the demonstration address. It is authorized testing of the owner's own site only. The owner asked for it on 2026-12-01.

**Blocked by:** 31

**Status:** needs-info

**Phase:** 3

**Verify:** 3

**Decision references:** the owner's request of 2026-12-01; spec Privacy by construction, One static document, Build, check and deploy; `docs/stack.md` (the Policy row and the rules for deploying); product invariants 5, 6 and 7; tickets 02 and 31.

- [ ] Every field a person can type into is attacked with script and markup, on screen and on every sheet, preview and copy-by-hand text that prints it. Nothing typed is ever run or parsed as markup.
- [ ] The security policy is attacked: inline script, an outside script, a form post, a frame, a base address, a navigation to another host. Each is refused, on the built export and on the demonstration address.
- [ ] The host is checked for what it exposes: headers on every kind of response, the error page, files that should not be served, and a directory listing.
- [ ] The dependencies are checked for known vulnerabilities, without adding a dependency and without sending project details to an outside service.
- [ ] Each finding is recorded with its steps, its severity and what was done about it. A finding that needs a code change is fixed in the ticket that owns the code, and the check runs again.
- [ ] Nothing in this ticket attacks any site other than the owner's own, and nothing in it is destructive.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | A cost label holding a script element | Shown as text on every screen and sheet. No script runs and no request is made |
| E2 | The demonstration address loaded inside a frame on another page | Refused by the policy |
| E3 | A request for a path that does not exist | The error page, with the policy header and no cookie |

## To fill in at Gate 2

- The full list of typed fields and of the places each one is shown or printed.
- The payload list, and how a test proves that nothing ran.
- The policy attacks, one row each, for the export and for the demonstration address, and which need the owner's word because they touch the live site.
- The host checks, one row each.
- How the dependency check is run offline or without project details leaving the machine.
- The form of the findings record and where it is kept.
