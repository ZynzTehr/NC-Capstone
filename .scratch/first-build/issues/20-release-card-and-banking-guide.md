# 20: Release-card and banking guide

**What to build:** One authored, printable guide on two screens: Get my remaining balance and Do I want a bank account?. A person reads questions to ask about getting a release card balance back, sees two reviewed program examples with their sources, and reads questions for comparing bank accounts. Nothing is typed except the editable question for unknown terms. The guide opens no account, closes no card and starts no transfer.

**Blocked by:** 07, 09

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Content register, Sheets and print, Module layout (`cardGuide(today)`), Scope control (the Dec 6 shrink); `DESIGN.md` Screens (sketch w6), States, Print; PRD "See what money can be used", FR01, FR10, AC10, AC11; authored-content rules 1 to 4 and 6.

- [ ] `cardGuide(today)` in `src/packages/content/` returns the guide. The register holds one guide record and two card example records, JPY8 and Release Pay, each with id, version, owner, primary source, checked date, review status, applicability and tier. Both examples start as current guidance, checked 2026-11-25.
- [ ] Card examples have no cents fields, so no fee from content can reach a calculation.
- [ ] No place or brand input selects an example. Both are shown as examples, each with its issuer, version, scope, source and checked date.
- [ ] An example whose status is historical lead, unknown or conflict shows its questions and its official source and no rate.
- [ ] A stale example shows the warning and the official source in place of its rates. The stale question list keeps its text and adds the warning.
- [ ] The JPY8 example keeps the before-use provision and the cancellation provision apart, as the PRD words them. It names no branch and no request-by-mail procedure.
- [ ] The Release Pay example links the official request page and lists delivery, bank, verification and timing questions. It does not say a request can be mailed.
- [ ] The unknown-terms question is editable and starts as: "How can I get my entire remaining balance without issuer fees?".
- [ ] The guide says a pending check is not usable cash, recommends no universal cash-out order and guarantees no fee waiver.
- [ ] The banking screen says an account is optional and separate from the site, lists the comparison topics the PRD names, and links the CFPB checklist and the Bank On directory through `ExternalLink`. It makes no approval guarantee.
- [ ] The guide prints on ticket 09's layout. Its balance-return questions and banking questions are week sheet sections that are off unless selected.
- [ ] Named checks: unit `card-evidence` and e2e `card-guide` pass in `pnpm check`.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | An unmatched card, or no verified no-fee option | Useful questions print, with no invented mail or bank access |
| E2 | The JPY8 example | A mailed check for declining the agreement, requested by phone before any card use, is shown apart from the remaining-balance check after cancellation |
| E3 | The JPY8 teller withdrawal | A $0 issuer fee, with third-party charges, acceptance and limits to check |
| E4 | The Release Pay example | No-cost check or ACH requests online or by phone, with the official request page linked |
| E5 | An example record marked conflict or historical lead | Questions and source only, no rate |
| E6 | A same-state or same-brand input | Selects no example and no fee |
| E7 | Day 31 after the checked date | The warning and the official source replace the rates |

## To fill in at Gate 2

- The fixed strings: the find-my-terms questions, both example texts and the banking questions, drafted from the PRD's text only.
- The record ids, and the agreement id, version and date fields for each example.
- The two screen ids and preconditions, from ticket 06's table as built.
- Whether the Dec 6 shrink applies, which makes both examples static authored blocks.
