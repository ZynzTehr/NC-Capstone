---
trigger: model_decision
description: "Apply when creating or changing assistance routes, request templates, card program examples, worksheets, or any wording a person using the site will read."
---

# Authored content

1. Every route, template and card example is a record with id, version, owner, primary source, checked date, review status, applicability (state, county or facility, program, channel) and tier (maintained guide or entry-only).
2. Never infer. No fee, deadline, channel, office or phone number enters content unless a cited primary source states it for that exact applicability; otherwise mark it unknown and ask the owner. California food assistance uses verified statewide California routes (`BenefitsCal.com`, `GetCalFresh.org`, CDSS county office finder, dated CalFresh income reference, printable blank food checklist and worksheet) plus `211`, Feeding America, and national `USA.gov` starting points rather than hand-maintained per-county files. (Updated by owner decision on 2026-12-14, `docs/adr/0005-post-capstone-consolidation.md`.)
3. The JSON files in `docs/product/` are research ledgers: never import them and never ship them. The only card examples are JPY8 and Release Pay.
4. Conflicting or historical fees never reach a calculation. Content more than 90 days past its checked date shows the warning and the official source in place of detailed steps or rates, backed by a weekly link-health and freshness check. (Updated by owner decision on 2026-12-14, `docs/adr/0005-post-capstone-consolidation.md`.)
5. Fictional people stay labelled Fictional on screen and on paper.
6. Wording promises nothing. Submitted is not accepted; opening a link is not filing; a deferral is not savings; a zero buffer is not safe; a lower minimum is not forgiveness. Make no approval or fee-waiver claim, and never tell someone to acknowledge or pay a disputed debt. Never say that a person qualifies or does not qualify. An eligibility line may only compare the person's own entered numbers with an official limit, names that limit's source and effective date, and says that only the agency decides. (Changed by the owner on 2026-12-05 for ticket 51.)
7. No field asks for a name, birth date, address, SSN, card number, case number, credential or upload.
