---
trigger: always_on
---

# Product invariants

These hold in every change to this product. Each one is checkable. When a change would break one, stop and ask the owner.

1. Money is an `Amount`: known integer cents, or unknown, not entered, or not applicable with no number. No floats and no defaulting an amount to zero; dollars exist only in the formatter. An unknown input makes the result partial, never complete.
2. Cash, card and bank stay separate. Unavailable or unknown-access card funds, bank money the person has not chosen to count, expected pay, pending or unissued benefits and pending checks never enter a usable total. Expected pay enters the day figures from the day it can be used, never before and never the usable total, only when its amount and day are known and it lands in a pocket: cash pay into cash, direct deposit into a counted bank account; any other pay is listed, not counted, and says why. Every figure that counts expected pay says so and says where to remove it. A payment route that is unknown or needs a bank or another way stays unresolved; a cost set to Bank only is paid from a counted bank pocket, and stays unresolved when none is counted; never assign any of them to cash. (Changed by the owner on 2026-12-04 for ticket 46, and on 2026-12-07 for ticket 64: expected pay counts in day figures.)
3. Original, proposed and effective terms are separate records. Effective terms apply once, only to matching occurrences inside their dates. An offer or an acceptance alone changes nothing.
4. The Dana and Renee tables in `docs/product/PRD.md` and acceptance checks 3, 5, 7 and 11 are test oracles. A failing expectation is a defect or a question for the owner, never an edit to the expected value.
5. Nothing a person enters reaches a URL, network request, log, analytics, or error report. State lives in memory by default and a reload loses it; only an explicit, opt-in AES-GCM encrypted local save on a personal device (`private-save`) may touch `localStorage` under one audited key, and shared or undecided sessions remain strictly memory-only. No API route, server action or form post receives user content. (Updated by owner decision on 2026-12-14, `docs/adr/0005-post-capstone-consolidation.md`.)
6. No model SDK, AI client or AI credential in dependencies, code or environment.
7. External links go through the one link component: new tab, no referrer, no opener, no user data in the address, and opening one changes no status.
8. The product name comes from one exported value in `app.config.ts`. Outside `docs/`, `.scratch/` and root Markdown files, the working name appears nowhere else.
9. Dates are local calendar dates. The plan end date stays fixed on return unless the person extends it.
