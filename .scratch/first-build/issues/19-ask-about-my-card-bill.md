# 19: Ask about my card bill

**What to build:** The Ask about my card bill screen. A person reaches it from Start with nothing else done, says what kind of bill it is, and types the amount due and the day it is due. For a current card bill from the card's own issuer the screen then opens the request: the payment the person will ask for, wording they can edit, an optional general reason, the questions to ask, and a printed sheet. The person records what the issuer said, one of eight statuses, and only the status Confirmed changes the money picture. The screen says that an offer is not effective relief and that the debt is still owed. A bill that is not from the card's original issuer, an old, dormant, collector, court-related or uncertain debt, and any other bill do not open the request wording: they keep their facts and show the two official CFPB links or general questions, with no instruction to acknowledge or pay. The same ticket carries the request on paper: the return values hold it, the return block prints it as one numbered line, a session rebuilt from them has the same forecast, and the requests section of the week sheet (created by ticket 17) gains the card bill lines. The wording, the reasons and the questions it prints are the register record `hardship-request`.

**Blocked by:** 15, 16, 17, 18

**Status:** done

**Phase:** 3

**Verify:** 2

**Claimed by:** claude@local, 2026-12-10

**Baseline:** f053d6f0d7951525332f8eb3fdd6bccfce208b62

**Decision references:** spec: Requests (hardship request); Sheets and print (the sheets list, the week sheet's sections, the return block table, worked branches); Shared parts and accessibility; Content register (fixed strings, freshness, the banned-phrase test, official URLs only in `content`); Privacy by construction (the seeded journey); Open Points (the eight statuses; bracket words; dates outside the plan; other bills; an unknown through date and a second request; a cost that has a request; what sets the Day 1 lock). Owner decisions of 2026-12-01: 2, 3, 7, 9, 10 and 17. `DESIGN.md`: Screens (Ask about my card bill, sketch w5), Words, States, Print, Interaction and accessibility. PRD: FR01, FR04b, FR06, AC4, AC5, AC8, the Renee fixture. `.agents/rules/authored-content.md`: 1, 2, 4, 6 and 7. `.agents/rules/product-invariants.md`: 1, 3, 4, 5 and 7. Tickets: 05 (`ReturnValues`), 14 and 15 (the parts, `entry-form.ts`, the draft slot), 16 (the return-values pattern for a request, the rule for which request a screen shows), 17 (`TextArea`, `focusField`, the request holder and `dropWork`, `HeldInputs`, the requests section and its box, the locked-cost mechanism, `returnLineNumbers`, the content record union, `TemplateHead`, `isStale` and `links.ts`), 18 (the commands, `hardshipQuestionIds`, the four Renee sessions), 23 (the week sheet and the return block).

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The register this ticket extends is the one ticket 17 leaves: the 59 California records (`california` and the 58 counties), `somewhere-else` and `timing-request`. This ticket's record `hardship-request` is the 62nd. Ticket 17 waits for 39 and 40, so this ticket waits for them through it.
- The old rows R1 to R10 of `route-content.test.ts` are retired by ticket 40 in favour of RG1 to RG11. The four rows under Changed tests are read as RG1 (extended), RG9 (extended), RG10 and RG11 (extended).
- The California records are checked `2026-12-03`, so they are not stale at `2026-12-26`. A clock before `2026-12-03` for the shipped register sees them dated after the clock, so a row that reads the shipped register uses `2026-12-03` or later.

- [x] The screen `card-bill` is registered in `screens.ts` with the title `Ask about my card bill` and `canShow: () => true`. A person with nothing in memory opens it from Start, and Start shows the entry `Ask about a card bill` (already in `startEntries`, and in rows S1 and S17 of `e2e/start.spec.ts`).
- [x] The bill is entered on this screen: kind, who it is from (for a card minimum), the amount due or `I don't know`, the day it is due or `Date not known`, and how it can be paid. Saving it sends `addCost` or `editCost`, whatever the kind.
- [x] Only a `currentCardMinimum` cost of the original issuer opens the request. Saving it also sends `addHardshipRequest` with every worksheet question unanswered. Every other answer opens no request: an issuer that is not the original or not known, an old, dormant, collector, court-related or uncertain debt (state `help`: facts kept and the two CFPB links), and an `otherBill` (state `other`: general questions only and no link).
- [x] The typed answers on a request are the payment asked for, the status, the confirmed payment with its from and through dates, up to two reported fees or catch-up amounts, and the confirmation date. Everything else is a printed question or a fixed line.
- [x] The call or message wording is a `TextArea`, editable, with a default. An optional general reason is one choice from a fixed list. Neither is stored in the session: both are held in memory beside the screen and reach the printed sheet only. The wording is limited to 600 characters and 12 lines by the `TextArea` that ticket 17 created.
- [x] The eight statuses are offered in the order `drafted`, `asked`, `pending`, `offered`, `accepted`, `confirmedEffective`, `refused`, `noAnswer`, each with its meaning. The tags `[DRAFTED]`, `[ASKED]`, `[PENDING]`, `[OFFERED]`, `[ACCEPTED]`, `[CONFIRMED]`, `[REFUSED]` and `[NO ANSWER]` are the same on screen and on paper, from one word map in `domain/words.ts`.
- [x] The eight worksheet questions (dates, required payments, interest, fees, restrictions, credit reporting, later catch-up terms, confirmation) use the ids of `hardshipQuestionIds` from ticket 18, in that order. They print as a table with a blank answer column. A `CheckList` of their short topic words records which still have no answer.
- [x] Only status Confirmed changes the money picture. Drafted, asked, pending, offered, accepted, refused and no answer keep the original minimum and all work. Refused and no answer also offer food help, which opens Choose my assistance route.
- [x] The debt-owed note is one fixed string in `content`, shown on the screen, the request sheet and the week sheet's requests section. It never calls a lower minimum forgiveness and promises no free relief, credit score result or permission to stop paying.
- [x] The links on this screen come only from the register: the helper `linksFor` returns link objects that are identical (`===`) to the ones in the template record, and the browser test proves that every `href` on every state of the screen is in `registerAddresses()` (a helper this ticket adds). Each link is directly followed by one `Link not working?` line, which `ExternalLink` writes, so the state `request` shows one and the state `help` shows two.
- [x] A date outside the plan, or with no plan at all, is typed in a `DateField`. A date inside the plan is picked from the day list. `Date not known` is a choice wherever the field allows an unknown.
- [x] A saved request locks its cost as ticket 18 says, through the locked-cost mechanism that ticket 17 created. On the entry screen the cost's row shows a fixed note and a button `Open Ask about my card bill` in place of its amount, date, kind and issuer controls and its `Remove` button. `Change` stays, and the label and the way to pay stay editable. The entry screen still maps `costHasHardshipRequest` to a message beside the cost's label, as a backstop. A plan start before the bill's date is explained, not left as "change that cost first".
- [x] A zero buffer is worded: when the figure at the end of the plan is exactly $0 for a branch, the screen and the paper print the line `Nothing is left over at the end of this plan. A cost I have not listed would leave me short.` after it.
- [x] Which bill and request the screen shows after Back and Forward is fixed by the rule under Which bill the screen shows. A request is one per session, `subject.costId` is held once in the shell's holder and not per history entry, and Rows S1 to S12 pass.
- [x] The request prints on ticket 09's layout as its own sheet (kind `hardshipRequest`, one preview screen). The section `requests` of the week sheet, which ticket 17 created, gains the card bill lines and the worked branches for a request with no answer. The return block gains one numbered line for the card bill request, after any timing request lines. A request sheet that carries plan dates (it has a `branches` section) fixes Day 1 when printed, as a filled week sheet does.
- [x] `ReturnValues` gains the optional field `hardshipRequest`. `toReturnValues` keeps the line of a one-time cost the request names even when its date is marked paid, and `returnLineNumbers` (ticket 17) gains the number of the card bill line. `fromReturnValues` rebuilds the request through `apply`. The round trip holds for the four Renee sessions of ticket 18 and for each of the eight statuses, and Renee's Day 9 end return of $45 reproduces −$5 on Day 14.
- [x] `TextArea` was created by ticket 17 and `CheckList` by ticket 23. This ticket reuses both as they are.
- [x] The privacy guard's seeded journey gains five seeds, one for each new typed value, and passes. Nothing typed reaches storage, the address, `history.state`, the page title, the console or an error message, and no error message carries a typed value.
- [x] Printed page caps hold: Dana's filled week sheet with the default boxes stays at 4 pages, Renee's filled week sheet with the box `Requests and their terms` ticked and a request prints on at most 5 pages, and the request sheet prints on at most 2. A combination of this box with another ticket's added box is covered by no approved cap, and no row asserts one. If a cap is missed the ticket stops and asks the owner instead of cutting text.
- [x] Typing held for this screen (the draft and the wording) counts as work: the Clear screen offers to clear while it is held, `dropWork` empties it on a leave, on a restored page and on an accepted clear, and it does not turn on the browser's leave-page prompt.
- [x] No fixed string breaks the authored-content rules: the banned-phrase test walks the new record and strings and finds nothing, and no text string of the new record holds a digit.
- [x] Named check: browser suite `card-bill-journey` (file `e2e/card-bill-journey.spec.ts`) passes in `vp run check` with both Renee rows (original and pending, then confirmed), a case for `otherBill` and a case for a card minimum that is not from the original issuer, under the privacy guard and the accessibility fixture.
- [x] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values are literals from the PRD's Renee table, or worked by hand in this ticket with the arithmetic shown. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. Every change to a frozen contract is an addition. If a row cannot pass without a rename, a removal or a change of meaning, the ticket stops and asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Build in two steps

The ticket stays one ticket. It is built in two steps, and each step ends with `vp run check` green and a commit.

1. **Step 1** is everything under `src/packages/` with its unit tests: the content record, the strings and `hardshipTemplate` (rows M1 to M14); the domain words, `hardship-branch.ts` and the return values (rows HW1 to HW8, V1 to V9 and N1 to N16); and the sheets and the week sheet changes (rows Q1 to Q26). It meets the acceptance criteria on the eight statuses and their tags, the eight worksheet questions, only status Confirmed changing the money picture, the debt-owed note, `ReturnValues` and its round trip, the request sheet and the week sheet lines (their unit rows), and the banned-phrase walk.
2. **Step 2** is everything under `src/ui/` and `e2e/`: the holder and `memory.tsx` (rows H1, H2, H6 and DW3), the registry, the state, form and words files of the screen (rows S1 to S12, L1, B1 to B18, T1 to T20, U1 and U2, and E1 to E8 through the form), the screen itself, the preview, Clear and entry-screen wiring (rows H7 to H11, H14, H15 and X1 to X6), the Start rows, the seeds, and the browser rows (J1 to J29, K1, K2, L2, P1 to P4 and Z19). It meets the remaining acceptance criteria.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/words.ts` | Add `hardshipStatusWords`, `hardshipStatusMeanings`, `hardshipStatusOrder`, `hardshipTopicWords`, `hardshipTag`, `describeHardshipRequest` |
| `src/packages/domain/hardship-branch.ts` | New. `HardshipInputs`, `hardshipInputs`, `hasWorkedBranch`, `endsAtZero` |
| `src/packages/domain/return-values.ts` | Add `ReturnHardship`, the optional `hardshipRequest`, the keep-line condition, the rebuild step, and `hardship` in `returnLineNumbers` |
| `src/packages/domain/index.ts` | Add `export * from './hardship-branch'` after the `hardship` line that ticket 18 adds |
| `src/packages/domain/words.test.ts` | Add rows HW1 to HW8 |
| `src/packages/domain/hardship-branch.test.ts` | New. Rows V1 to V9 |
| `src/packages/domain/return-values.test.ts` | Add rows N1 to N16 |
| `src/packages/content/types.ts` | Add `HardshipRecord`, `HardshipReason`, `HardshipQuestion`, `HardshipView`. `ContentRecord` gains `\| HardshipRecord` (`TemplateHead` is ticket 17's type) |
| `src/packages/content/strings.ts` | Add the fixed strings under Content, with `hardshipWordingMaxLength` and `hardshipWordingMaxLines` |
| `src/packages/content/records/hardship-template.ts` | New. `hardshipTemplateRecord` (the register imports it; `index.ts` does not export it) |
| `src/packages/content/hardship.ts` | New. `hardshipTemplate(today, from?)` |
| `src/packages/content/register.ts` | Append `hardshipTemplateRecord` to the list, after the records already in it |
| `src/packages/content/validate-register.ts` | Adds `case 'hardshipTemplate'` to the `switch` in `validateRegister` that ticket 17 built, and the private `hasEmptyHardshipText(record: HardshipRecord): boolean`. The case is described under Content |
| `src/packages/content/index.ts` | Add `export * from './hardship.ts'` |
| `src/packages/content/route-content.test.ts` | Changed assertions, listed under Changed tests |
| `src/packages/content/hardship-content.test.ts` | New. Rows M1 to M14 |
| `src/packages/sheets/hardship-request.ts` | New. `HardshipWording`, `hardshipRequestSheet`, `hardshipBranchRows`, `hardshipSummaryBlocks` |
| `src/packages/sheets/week-sheet.ts` | Add `figuresOf`, the hardship blocks of the section `requests` (ticket 17 created the section, `hasRequest` and `factsWith`), `versionsText`, `noVersionsText`, and the card bill line of the return block |
| `src/packages/sheets/index.ts` | Export the new names |
| `src/packages/sheets/hardship-request.test.ts` | New. Rows Q1 to Q18 |
| `src/packages/sheets/week-sheet.test.ts` | Add rows Q19, Q19b and Q20 to Q26. No existing expectation changes |
| `src/ui/shell/card-bill-slot.ts`, `card-bill-slot.test.ts` | New. The holder. Rows H1, H2 and H6 |
| `src/ui/shell/memory.tsx` | Add `cardBill` to `WorkHolders` and one line to `dropWork` (ticket 17 created both), add `useCardBill` |
| `src/ui/shell/memory.test.ts` | Add row DW3 |
| `src/ui/shell/screens.ts` | Register `card-bill` |
| `src/ui/shell/resolve-entry.test.ts` | The row that lists the registered screens gains `card-bill`, and one `canShow` check. No expectation is removed |
| `src/ui/screens/card-bill/card-bill-state.ts`, `card-bill-state.test.ts` | New. `billOf`, `modeOf`, `linksFor`. Rows S1 to S12 and L1 |
| `src/ui/screens/card-bill/card-bill-form.ts`, `card-bill-form.test.ts` | New. The drafts and the pure functions. Rows B1 to B18 and T1 to T20 |
| `src/ui/screens/card-bill/card-bill-words.ts`, `card-bill-words.test.ts` | New. Every fixed string of the screen. Rows U1 and U2 |
| `src/ui/screens/card-bill/card-bill.tsx`, `card-bill.module.css` | New. `CardBill` |
| `src/ui/screens/preview/build-sheet.ts`, `build-sheet.test.ts` | Build the `hardshipRequest` kind from `held.hardshipWording`, create the private function `weekSheetVersions(options: WeekSheetOptions, session: Session, printDate: LocalDate): ContentVersion[]` with its `hardship-request` clause, and pass its result as the footer `versions` of the week sheet. Rows H7 to H11 |
| `src/ui/screens/preview/preview.tsx` | Put `hardshipWording` in the `held` object, lock Day 1 for a request sheet with branches |
| `src/ui/screens/clear/clear.tsx` | `clear.tsx` adds the term `cardBill.holds()` to the `other` argument of `holdsWork` that ticket 17 created, after the term `request.holds()`. Rows H14 and H15 |
| `src/ui/screens/enter/entry-form.ts`, `entry-form.test.ts` | Add `'hardship'` to `CostLockKind` and the hardship cost to `lockedByRequest`. Map `costHasHardshipRequest` and the plan-start case. Rows X1 to X6 |
| `src/ui/screens/enter/costs-section.tsx`, `enter.tsx` | The `hardship` entry of `LOCK_WORDS`, and the `navigate` choice in `onOpenRequest` |
| `e2e/seeds.ts`, `e2e/privacy-guard.spec.ts` | Five seeds, row G28's pinned list, the seeded journey steps (row Z19) |
| `e2e/start.spec.ts` | Rows S1 and S17: the button list gains `Ask about a card bill` after `Start food assistance`, and the loop of S17 gains `['Ask about a card bill', 'Ask about my card bill']`. No other expectation changes |
| `e2e/support/register-addresses.ts` | New. `registerAddresses(): string[]`, every `url` of every link of every record of `register` that has the key `links` (the record `timing-request` has none and adds none), imported from `src/packages/content/register.ts` |
| `e2e/support/typed-card-bill.ts` | New. Helpers that type the bill and the answers |
| `e2e/card-bill-journey.spec.ts` | New. Rows J1 to J29 (with J3b), K1, K2, L2 and P1 to P4 |

Nothing else changes. The money picture, the food screens, the Start screen, the copy-by-hand screen, `ExternalLink` and the error screen keep their code. The print-or-copy line before an outside link keeps owner decision 10 (it shows when the session has a plan and balances), which replaces the sentence in ticket 23 about extending it to work with no plan.

## Content

All of this is in `src/packages/content/`. It follows the record rules of the Content register. Official URLs are written here and nowhere else.

### The record

`types.ts` gains these. `ContentRecord`, the union that ticket 17 created, gains `| HardshipRecord` and reads `RouteRecord | TimingTemplateRecord | HardshipRecord` after this ticket. `TemplateHead` is ticket 17's type and is used here as it is. A hardship record is told apart by `kind === 'hardshipTemplate'`.

```ts
export type HardshipReason = { id: string; text: string }
export type HardshipQuestion = { id: string; text: string }
export type HardshipRecord = RecordMeta & {
  kind: 'hardshipTemplate'
  title: string
  intro: string[]
  /** Lines joined by one newline. The person can edit all of it. */
  defaultWording: string
  reasons: HardshipReason[]
  /** One for each id of hardshipQuestionIds in the domain, in the same order. */
  questions: HardshipQuestion[]
  otherBill: { heading: string; intro: string; questions: string[] }
  help: { notOriginalLine: string; notCurrentLine: string; heading: string; lines: string[] }
  /** Link ids of this record. cardLink is the guidance shown on the request. helpLinks are shown for a bill that does not open it. */
  cardLink: string
  helpLinks: string[]
}
export type HardshipView =
  | {
      view: 'ready'
      head: TemplateHead
      /** The stale warning, or null. A stale template keeps its text and adds the warning. */
      warning: string | null
      title: string
      intro: string[]
      defaultWording: string
      reasons: HardshipReason[]
      questions: HardshipQuestion[]
      otherBill: HardshipRecord['otherBill']
      help: HardshipRecord['help']
      cardLink: OfficialLink
      helpLinks: OfficialLink[]
      sourceIndex: OfficialLink[]
    }
  | { view: 'withdrawn'; head: TemplateHead; notice: string; sourceIndex: OfficialLink[] }
```

`records/hardship-template.ts` exports `hardshipTemplateRecord`:

| Field | Value |
|---|---|
| `kind`, `id`, `version` | `'hardshipTemplate'`, `hardship-request`, `1` |
| `owner`, `checked`, `withdrawn` | `project owner`, `2026-11-25`, `false` |
| `tier`, `status` | `entryOnly`, `directoryEntry`. The record carries no local step or rate, so a stale one keeps its text and adds the warning. The pair satisfies the existing tier and status rule |
| `applicability` | `{ state: null, county: null, facility: null, program: 'credit card hardship request', channels: [] }` |
| `primarySource` | `cfpb-payment-difficulty` |
| `links` | `{ id: 'cfpb-payment-difficulty', label: 'CFPB payment difficulty guidance', url: 'https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/' }` and `{ id: 'cfpb-debt-collection', label: 'CFPB debt collection help', url: 'https://www.consumerfinance.gov/consumer-tools/debt-collection/' }`. Both addresses are the PRD's |
| `cardLink`, `helpLinks` | `cfpb-payment-difficulty`; `['cfpb-payment-difficulty', 'cfpb-debt-collection']` |
| `title` | `Ask about my card bill` |
| `intro` | `Ask my card's issuer for a temporary lower minimum payment on a current card bill.` / `I contact the issuer myself, through its official channels. This site does not send, negotiate or file anything.` / `The issuer decides. A lower minimum is not guaranteed.` |
| `defaultWording` | `I am contacting you about my credit card account. I am having trouble paying the full minimum right now.` + newline + `I would like to ask for a temporary lower minimum payment. The amount I can pay is on my sheet.` + newline + `Please tell me the dates it would apply, any fees or interest, and how the account would be reported. Please confirm the terms.` |
| `reasons` | `incomeLower`: `My income is lower than it was.` `incomeNotStarted`: `My income has not started yet.` `unexpectedCost`: `I have an unexpected cost.` |
| `questions` | `dates`: `On what dates does the lower payment start and end?` `requiredPayments`: `What payment is required on each due date while the lower payment applies?` `interest`: `Does interest still build up while the lower payment applies?` `fees`: `Will any fee be added during or after the lower payment? Ask for each amount and its date.` `restrictions`: `Are there limits on using the card while the lower payment applies?` `creditReporting`: `How will the account be reported to the credit bureaus while the lower payment applies?` `catchUp`: `When the lower payment ends, what is owed then, and by what date?` `confirmation`: `Will the issuer confirm these terms in writing or in my online account, and on what date?` |
| `otherBill` | heading `Questions to ask about this bill`; intro `This site has no steps or official links for other kinds of bills. These questions work for most bills.`; questions `Who is this bill from, and how do I reach them using the contact details on the bill?` / `What is the total due, and by what date?` / `Can a smaller or later payment be arranged, and what would it cost?` / `What happens if a payment is late?` / `Can the terms be sent to me in writing?` |
| `help` | `notOriginalLine`: `The request wording on this page is for my card's original issuer. This bill is from someone else, or I do not know who it is from, so the wording is not offered.` `notCurrentLine`: `The request wording on this page is for a current card bill. It is not offered for this kind of bill.` `heading`: `Official help with this bill`. `lines`: `The Consumer Financial Protection Bureau publishes official guidance on credit card bills that are hard to pay and on debt collection. These are official starting points.` / `This site does not tell me whether to pay, answer or respond to a bill. The bill is kept as I entered it and still counts in my money picture.` |

No text string of the record holds a digit. The questions are written for a call or a message to a card issuer and name no fee, deadline, office or phone.

`validateRegister` gains `case 'hardshipTemplate'` in the `switch` that ticket 17 built, after the shared checks. The case pushes, in this order: `linkMissing` for each id in `[cardLink, ...helpLinks]` that is not an `id` in `links` (`{ kind: 'linkMissing', id, linkId }`, once for each distinct missing id); `tierStatusMismatch`, by the shared rule that ticket 17 wrote; and `emptyText`. `hasEmptyHardshipText` is true when any of these is blank after trimming (`blank` as in the file): `title`, each line of `intro`, `defaultWording`, each reason's `text`, each question's `text`, `otherBill.heading`, `otherBill.intro`, each line of `otherBill.questions`, `help.notOriginalLine`, `help.notCurrentLine`, `help.heading`, each line of `help.lines`, each link's `label`; or when `reasons`, `questions`, `otherBill.questions`, `help.lines` or `intro` is empty. A true result adds `{ kind: 'emptyText', id }`. All imports inside `src/packages/content/` keep the `.ts` extension, as the files there do, because `scripts/check-content.ts` runs them under Node.

### Strings added to `strings.ts`

These are plain exports, so the sheets and the screens read the same words, and the banned-phrase walk covers them.

| Name | Text |
|---|---|
| `notReliefHeading` | `An offer is not effective relief` |
| `notReliefLines` | `An offer, or my agreeing to one, changes nothing in my money picture.` / `My money picture changes only when I report that the issuer confirmed the payment and its dates.` / `Until then, the original minimum stays in the picture.` |
| `debtOwedNote` | `The lower minimum changes this payment only. The remaining card debt is still owed. A lower minimum is not forgiveness. This site does not promise free relief, a credit score result, or permission to stop paying while a request is pending.` |
| `unknownTermsLine` | `Interest, fees and credit effects are not known. Ask the issuer to confirm later payments.` |
| `zeroBufferLine` | `Nothing is left over at the end of this plan. A cost I have not listed would leave me short.` |
| `staleHardshipWarning` | `These links and questions were last checked on {date}. That is more than 30 days ago. The official pages may have changed.` |
| `withdrawnHardshipNotice` | `This request wording is closed to new use on this site. The official sources are listed below.` |
| `hardshipWordingMaxLength` | the number 600 |
| `hardshipWordingMaxLines` | the number 12 |

### `hardshipTemplate`

```ts
// src/packages/content/hardship.ts
export function hardshipTemplate(today: ContentDate, from: Register = register): HardshipView | null
```

It returns null when no record in `from` has `kind` `hardshipTemplate`. For a withdrawn record it returns the `withdrawn` view with the notice and `sourceIndexOf(record)` (ticket 17's `links.ts`: the primary source first, then the rest in record order). Otherwise it returns the `ready` view. `warning` is `staleHardshipWarning` with `{date}` replaced by `longDate(checked)` when `isStale(record.checked, today)` (ticket 17's function in `dates.ts`), and null otherwise (day 30 is current, day 31 is stale). The file holds no number of days and no copy of the source-index ordering. `cardLink` and `helpLinks` are `linkOf(record, id)` for each id (ticket 17's `links.ts`), so `view.cardLink === record.links[0]`. `head.checkedLine` is `checkedLine` with `{date}` replaced. `linkOf` throws with the message `<record id>: link <link id> is not in the record` for an id that no entry of `links` holds. Views are told apart by their keys (`'reasons' in view` is a `ready` view, `'notice' in view` a `withdrawn` one), never by reading `.view`, because the static ban B45 flags that text.

### Changed tests

| File | Row | Change |
|---|---|---|
| `route-content.test.ts` | RG1 (extended) | The list of ids gains `hardship-request` after the ids the register already holds (it then has 62), and the primary sources gain `cfpb-payment-difficulty`. In the loop `tier` is `entryOnly` and `status` is `directoryEntry` for `hardship-request`, as for `somewhere-else` |
| `route-content.test.ts` | RG9 (extended) | The addresses RG9 reads (the records that are not `california` and not a county) gain the two CFPB addresses above, and the count of distinct addresses goes from 2 to 4 |
| `route-content.test.ts` | RG10 | Unchanged: the new record holds no digit |
| `route-content.test.ts` | RG11 (extended) | `checkContent('2026-12-26')` also reports `hardship-request` as stale with `daysOld` 31 (three `stale` problems in all, in register order), and `checkContent('2026-11-20')` also reports it as `checkedAfterToday` (62 in all). `checkContent('2026-12-25')` is still empty. In both rows the `ids` list holds the 62 ids of the register: the 59 California records, `somewhere-else`, `timing-request` and `hardship-request` |

## Domain

### Words, added to `words.ts`

The same words are used on screen and on paper.

```ts
export const hardshipStatusOrder: HardshipStatus[] = [
  'drafted', 'asked', 'pending', 'offered', 'accepted', 'confirmedEffective', 'refused', 'noAnswer',
]
export const hardshipStatusWords: Record<HardshipStatus, string> // the tag word, in capitals
export const hardshipStatusMeanings: Record<HardshipStatus, string>
export const hardshipTopicWords: Record<(typeof hardshipQuestionIds)[number], string>
export function hardshipTag(status: HardshipStatus): string // '[' + word + ']'
export function describeHardshipRequest(block: ReturnHardship, plan: PlanWindow): string // the value of the numbered return line
```

| Status | Word | Meaning |
|---|---|---|
| `drafted` | `DRAFTED` | `I prepared the questions. Nothing has been sent.` |
| `asked` | `ASKED` | `I asked the issuer.` |
| `pending` | `PENDING` | `The issuer said it is considering my request.` |
| `offered` | `OFFERED` | `The issuer named terms.` |
| `accepted` | `ACCEPTED` | `I agreed to the terms the issuer offered.` |
| `confirmedEffective` | `CONFIRMED` | `The issuer confirmed the payment and its dates.` |
| `refused` | `REFUSED` | `The issuer said no.` |
| `noAnswer` | `NO ANSWER` | `I have stopped waiting for an answer.` |

`hardshipTopicWords` maps `dates` to `Dates`, `requiredPayments` to `Required payments`, `interest` to `Interest`, `fees` to `Fees`, `restrictions` to `Restrictions`, `creditReporting` to `Credit reporting`, `catchUp` to `Later catch-up terms` and `confirmation` to `Confirmation`. The status and topic keys are exactly those of their types, so a missing one is a compile error.

`describeHardshipRequest(block, plan)` is the value of the card bill request's numbered line on the return block. It joins these eight parts with `; `, in this order, with the labels of the blank week sheet's rows for a card bill request (so the blank sheet and the filled sheet use the same words):

1. `Status: ` and `hardshipTag(status)`, for example `Status: [CONFIRMED]`.
2. `Proposed payment: ` and the amount (`I don't know` when it is unknown).
3. `Confirmed payment, and paid or not: ` and the amount, then ` (paid)` or ` (not paid)`. With no confirmed terms the amount is `None` and the part reads `None (paid)` or `None (not paid)` by the block's `paid`.
4. `Confirmed from day: ` and `dayLabel(plan, from)`, or `None` with no confirmed terms.
5. `Confirmed through day: ` and `dayLabel(plan, through)`, `I don't know` for an unknown day, or `None` with no confirmed terms.
6. `Confirmed on: ` and `dayLabel(plan, confirmedOn)`, `I don't know` for an unknown day, or `None` with no confirmed terms.
7. One part for each reported extra, `Reported fee or catch-up amount, and day: ` and the amount, ` on ` and the day label (`I don't know` for an unknown amount or day), or one part `Reported fee or catch-up amount, and day: None` when there are none.
8. `Questions still unanswered: ` and the topic words of `unknownTerms` joined by `, `, or `None`.

It prints the stored values and adds no "not in effect" wording; that wording belongs to the summary blocks of the section `requests`. It uses the `formatAmount` and `dayLabel` that the other describe functions of `words.ts` use.

### Worked branches, `hardship-branch.ts`

```ts
export type HardshipInputs = {
  /** The forecast input the session gives now, so only status Confirmed has confirmed terms. */
  now: ForecastInput
  /** The same with no confirmed terms. */
  original: ForecastInput
  /** The same, as if the issuer confirmed the proposed payment on the request's own occurrence. Null when it cannot be built. */
  proposed: ForecastInput | null
}
export function hardshipInputs(session: Session): HardshipInputs | null
/** True for the statuses with no answer that changes the plan: drafted, asked, pending, offered, accepted. */
export function hasWorkedBranch(status: HardshipStatus): boolean
/** True when the end figure is exactly 0 cents, complete or partial. False for unavailable and none. */
export function endsAtZero(result: ForecastResult): boolean
```

`hardshipInputs` returns null when the session has no request, no plan or no snapshot, or when the request's cost is not in `costs`. Otherwise `now` is `toForecastInput(session)`, `original` is `now` with `confirmedTerms` set to `[]`, and `proposed` is `now` with `confirmedTerms` set to one entry `{ costId, from: date, through: { kind: 'known', date }, payment: cents, extras: [] }` when the request's `proposed` is known and the cost's schedule is `once` with a known date, where `date` is that date and `cents` the proposed payment. Otherwise `proposed` is null. The functions copy and never change the session. A proposed payment is used as the person typed it and is never compared with the cost's amount (ticket 18, Row T3).

### Return values, `return-values.ts`

Additions only. The existing types, lines and rules are unchanged.

```ts
/** The hardship request, on the line of its cost. Paper has no way to say "not entered", so a proposed amount or an
 *  extra's amount of kind notEntered is written as unknown. */
export type ReturnHardship = {
  line: number // the line of the COST the request names. Not the number the block prints; `returnLineNumbers(values).hardship` gives that
  status: HardshipStatus
  proposed: Amount // known or unknown
  confirmed: ConfirmedHardship | null
  /** True when the cost's one date is marked paid. False when the cost has no date. */
  paid: boolean
  extras: ReportedExtra[] // up to two
  unknownTerms: HardshipQuestionId[]
}
// added to ReturnValues
  hardshipRequest?: ReturnHardship // absent when the session has no request
```

`toReturnValues`:

- Ticket 16's private function `keepsLine(session, costId)` returns true when `findTimingRequest(session, costId)` is defined, and a one-time cost with a known date keeps its line when that date is marked paid in that case. This ticket changes its body to also return true when `session.hardshipRequest?.costId` equals the cost id, so the two conditions are joined with "or" in that one place. A cost no request names keeps ticket 05's rule. A cost with a request has exactly one line, so line numbers and the order of the other lines are as before.
- `hardshipRequest` is added with a conditional spread, so the key is absent and never `undefined`, and only when the session has a request whose cost is a one-time cost. Its `line` is that cost's line, `paid` is whether the cost's date is in its `paid` list, and `proposed`, `confirmed`, `extras` and `unknownTerms` are deep copies with `notEntered` written as `unknown`. The confirmed terms are copied whatever the status, because the session keeps them when the status moves away. A request on a daily cost, which no screen can create, is left out.

`fromReturnValues` runs this step after the timing request blocks of ticket 16 and before the still-owed answers of ticket 26 and the withdrawals. Every command goes through the local `send`:

1. A block whose `line` is in `rejectedLines` (the cost lines that `addCost` rejected, ticket 16's local set) is skipped with no error of its own. A block whose line is in neither `idOfLine` (ticket 16's local map from line numbers to created ids) nor `rejectedLines` reports `unknownCost` on `values.hardshipRequest.line` and ends.
2. Send `addHardshipRequest` with the cost id and `terms` `{ proposed, unknownTerms, reportedExtras: extras, confirmed }`.
3. Unless the status is `drafted`, send `setHardshipStatus` with it.
4. When `paid` is true: the cost must have a known date, else the block reports `notAnOccurrence`. Send `markPaid` for that date.
5. The first rejection of the block is reported on the block's `line` and the block ends. The existing rules about errors, order and `lockDayOne` hold: when any error was collected there is no session.

The rebuilt request has the paper's fields. `unknownTerms` come back in the order of `hardshipQuestionIds`.

`returnLineNumbers` (ticket 17, in `return-values.ts`) gives every printed number after the cost lines. This ticket extends it: the `Pick` of its parameter gains `'hardshipRequest'`, and its result type gains `hardship: number | null`, which is `9 + costs.length + timing.length` when `values.hardshipRequest` is present and null otherwise. `next` becomes `9 + costs.length + timing.length + (hardship === null ? 0 : 1)`. Renee's confirmed session (cost lines 9 and 10, no timing request) gives `{ timing: [], hardship: 11, next: 12 }`, and Dana's example gives `{ timing: [], hardship: null, next: 13 }`. The block's own `line` stays the line of its cost, as its comment says.

## Sheets

### Words that are not content

`src/packages/sheets/hardship-request.ts` holds the sheet words that no ticket fixes elsewhere:

| Name | Text |
|---|---|
| `requestSheetTitle` | `My card bill request` |
| `branchHeadings` | `original`: `With the original minimum`. `proposed`: `If the issuer confirms my proposed payment`. `confirmed`: `With the confirmed payment` |
| `originalStays` | `The original minimum stays in my plan.` |
| `noPlanYet` | `Enter my balances to see what this does to my plan.` |
| `allAnswered` | `Every question has an answer.` |
| `notInEffect` | ` (not in effect)` |
| `amountNotEntered` | `Not entered yet` |

The file also holds two private helpers. `amountText(amount: Amount): string` is `formatAmount(amount)` for a known or unknown amount (`I don't know` for unknown) and `amountNotEntered` for `notEntered`; it never throws for those three kinds. `dateText(plan: PlanWindow | null, date: LocalDate): string` is `dayLabel(plan, date)` with a plan and `formatDate(date)` followed by `, ` and the four-digit year without one (the form `Wed Dec 9, 2026`, as `withYear` in `week-sheet.ts` writes it; `withYear` is private there, so this file writes its own).

### Functions

```ts
export type HardshipWording = { text: string; reasonId: string | null }
export type BranchRow = { heading: string; endLabel: string; end: MoneyText; firstShort: string; zeroBuffer: boolean }
export function hardshipBranchRows(session: Session): BranchRow[]
export function hardshipSummaryBlocks(session: Session): Block[]
export function hardshipRequestSheet(session: Session, wording: HardshipWording | null, input: { siteUrl: string; printDate: string }): SheetModel | null
```

`week-sheet.ts` gains `export function figuresOf(session: Session, result: ForecastResult): WeekSheetFigures | null` (null when `toReturnValues(session)` is null), which `weekSheetFigures` now calls with `forecast(toForecastInput(session))`. Ticket 17 created the private `factsWith(session: Session, result: ForecastResult): Facts | null` and `export function hasRequest(session: Session): boolean`, which is true for a timing request or for the hardship request. `figuresOf` and `weekSheetFigures` call `factsWith`; nothing else about `factsOf` changes. `factsWith` keeps the field `session` that ticket 17 added to `Facts`.

`hardshipBranchRows(session)`: `[]` when `hardshipInputs(session)` is null. For status `confirmedEffective` one row with heading `branchHeadings.confirmed`, from `now`. For every other status a row with `branchHeadings.original`, from `original`, and, when `hasWorkedBranch(status)` and `proposed` is not null, a second row with `branchHeadings.proposed`. Each row's `endLabel`, `end` and `firstShort` are the three figures of `figuresOf` for that input's forecast, so they carry their "does not include" lines. `zeroBuffer` is `endsAtZero` of that forecast.

`hardshipSummaryBlocks(session)` returns, for a session with a request, in this order:

1. `fields`, heading `Card bill request`, rows: `Status` with a `tag` cell of the status word; `Bill` with the cost's label; `Minimum due` with the cost's amount (`amountText`); `Due on` with `dateText` of the cost's one date (`No date yet` when the date is unknown); `Proposed payment` (`amountText` of the request's `proposed`); `Confirmed payment`; `Confirmed from`; `Confirmed through`; `Confirmed on`; then one `Fee or catch-up amount` row for each extra, or one row with `None reported`. The three confirmed rows read `None yet` when there are no confirmed terms; with terms, `Confirmed payment` is `amountText` of the payment, the day rows are `dateText` of each date, and an unknown through or confirmation day reads `I don't know`. When terms exist and the status is not `confirmedEffective`, each of the four confirmed rows (payment, from, through, on) ends with `notInEffect`. An extra reads `<amountText>; <dateText>` with `I don't know` for an unknown amount or day.
2. `paragraph` of each of `notReliefLines`, then `paragraph` `debtOwedNote` and `paragraph` `unknownTermsLine`.
3. For each `BranchRow`: `fields` with the heading and two rows, the row labelled with `endLabel` holding a `money` cell and the row `First short day` holding a text cell; then, when `zeroBuffer`, `paragraph` `zeroBufferLine`. For a status of `refused` or `noAnswer`, `paragraph` `originalStays` follows. When there is a request and no plan or snapshot, one `paragraph` `noPlanYet` instead of the rows.
4. One `paragraph`: `Questions still unanswered: ` and the topic words of `unknownTerms` joined by `; `, or `allAnswered` when there are none.

`describeHardshipRequest` (see Domain) is the one place the card bill request's printed words are built for the return block. The sheets package builds the numbered line from it, as the week sheet part below says.

`hardshipRequestSheet` returns null when `hardshipTemplate(printDate)` is null or `withdrawn`, when the session has no request, or when the request's cost is not in `costs`. Otherwise the sheet is `kind` `hardshipRequest`, `title` `requestSheetTitle`, `fictional` true when `session.fictional` is not null, `pages` null, footer `{ siteUrl, printDate, versions: [{ id: 'hardship-request', version }] }`, and these sections, all with `boxed` false and `copyByHand` false:

| Id | Heading | Blocks |
|---|---|---|
| `request` | `Request` | `paragraph` `head.checkedLine`; the `warning` as a `paragraph` when it is not null; `fields` with `Status` (tag), `Bill`, `Minimum due`, `Due on` as in the summary; then one `paragraph` for each non-empty line of the wording; then, when the reason id names a reason, `paragraph` `Reason I may give: ` and its text |
| `terms` | `notReliefHeading` | `paragraph` of each `notReliefLines`; `fields` with `Proposed payment` and the confirmed and fee rows as in the summary; `paragraph` `debtOwedNote`; `paragraph` `unknownTermsLine` |
| `branches` | `What this does to my plan` | The branch blocks of step 3. This section is left out when the session has no plan or no snapshot |
| `questions` | `Questions to ask the issuer` | `table`, caption `Questions still unanswered`, columns `Question` and `What the issuer said`, one row for each id of `unknownTerms` in the order of `hardshipQuestionIds`: the question text and a blank cell. With no unanswered question, `paragraph` `allAnswered` |
| `sources` | `sourcesHeading` | `source` for `cardLink` (its label and address), then `paragraph` `You contact the issuer through its official channels. This site does not send or negotiate.` |
| `notes` | `My notes` | `writeIn` `The day I asked, and how:` 1 line; `writeIn` `What the issuer said:` 3 lines |

The wording is `wording.text` when `wording` is not null and `defaultWording` of the view otherwise. It is split on newlines, each line trimmed, and a line with nothing left is skipped. A `wording` whose text is empty after trimming gives no wording paragraph. A date prints through `dateText` (the plan is `session.plan`). No function here reads a clock, and none writes a typed value anywhere but the model it returns.

### The week sheet

- `WeekSheetSection` already holds `'requests'` (ticket 17), and ticket 17 built the section when `options.sections` has `'requests'` and `hasRequest(session)` is true. This ticket appends `hardshipSummaryBlocks(session)` to its blocks, after the timing request blocks and the `weekClosing` paragraph of ticket 17. The heading stays `Requests`. A session with only a card bill request has these blocks alone and no closing paragraph. With no request the section is left out, so a sheet for Dana is the sheet ticket 23 built. The section `requests` is position 5 of the table `Print order of the sections` below: after `firstGap` and before `actionSummaries` and `applicationSummary`.
- `linesOf` adds, after the timing request lines of ticket 17 and before the unnumbered `Source versions` and `Check` rows, one numbered line when `values.hardshipRequest` is present: `{ number: String(returnLineNumbers(values).hardship), label: 'Card bill request for line <k>, <label of cost line k>', value: describeHardshipRequest(block, plan) }`, where `k` is `values.hardshipRequest.line`. It stays in the one `returnBlock` section, so the copy-by-hand text carries it through `toPlainText`. The line prints whether or not the `requests` box is ticked. `checkLine` and `weekSheetFigures` are unchanged by a card bill request.
- This ticket creates `export const noVersionsText = 'None used on this sheet'` and `export function versionsText(versions: readonly ContentVersion[]): string` in `week-sheet.ts` (`<id>, version <n>` for each, joined by `; `, and `noVersionsText` with none), and exports both from `sheets/index.ts`. The `Source versions` row of the return block reads `versionsText` of the final footer's `versions`: `linesOf` takes the list as a second parameter, `returnLines(session, versions = [])` takes it as an optional second parameter, and `weekSheet` passes `footer.versions`. With an empty list the row reads `None used on this sheet`, as before. The footer `versions` of a week sheet that carries the section `requests` for a card bill request include `{ id: 'hardship-request', version }`, built by `weekSheetVersions`, which this ticket creates in `build-sheet.ts` (see the Preview part). Ticket 20 appends its entry after this one and ticket 22 appends route versions in `weekSheet`.
- The page caps are the table `Page caps` below. Dana's default sheet is 4 pages. Renee's sheet with a request and the box `Requests and their terms` ticked is at most 5. A combination of this box with another ticket's box is covered by no approved cap, and no row asserts one.

**Print order of the sections.** `weekSheet` builds a section only when its id is in `options.sections` (and its own condition holds), and always in this order, whatever order the person ticked:

| Position | Section id | Heading printed | Built when | Created by |
|---|---|---|---|---|
| 1 | `plan` | (as today) | always | existing |
| 2 | `balances` | Balances and plan dates | ticked | existing |
| 3 | `costs` | Costs and day by day | ticked | existing |
| 4 | `firstGap` | First gap and payment limits | ticked | existing |
| 5 | `requests` | `Requests` | ticked and `hasRequest(session)` | 17 (timing blocks), 19 adds the hardship blocks |
| 6 | `actionSummaries` | `Action summaries` | ticked and at least one chosen record | 22 |
| 7 | `applicationSummary` | Facts for an official application | ticked | existing |
| 8 | `balanceReturnQuestions` | per ticket 20 | ticked and `guide` present | 20 |
| 9 | `bankingQuestions` | per ticket 20 | ticked and `guide` present | 20 |
| 10 | `returnBlock` | To continue on the website | ticked | existing |
| 11 | `handwriting` | Notes by hand | ticked | existing |

Section ids in a built model never repeat. A test states a section id list as a subsequence of this table.

**The printed return block (one numbering).** Lines are built in this order, all inside the one section `returnBlock`, inside the one `numbered` block, then the two unnumbered rows. `C` is `values.costs.length`, `T` the number of blocks in `values.timingRequests` (0 when the field is absent), `H` is 1 when `values.hardshipRequest` is present and 0 otherwise.

| Number | Label | Value | Created by |
|---|---|---|---|
| 1 to 8 | as today | as today | existing |
| 9 to 8+C | the cost's label | `describeCost` | existing |
| 9+C+i | `Request for line <k>, <label of cost line k>` | `describeTimingRequest(block, plan)` | 17 |
| 9+C+T (only when H is 1) | `Card bill request for line <k>, <label of cost line k>` | `describeHardshipRequest(block, plan)` | 19 |
| 9+C+T+H+j | `actionLabel(entry, from)` | `describeAction(entry, plan)` | 22 |
| unnumbered | `Source versions` | `versionsText` of the model's final footer versions | 19 (the row and the function), 20 and 22 feed the list |
| unnumbered | `Check` | `End of plan, <day>: <figure with its lines>. First short day: <text>.` | existing |

No two numbered lines on one sheet share a number, except the existing line 7 rows for several withdrawals. The numbers come from `returnLineNumbers`. Request lines print whether or not the `requests` box is ticked, because they are return values. The copy-by-hand view is `toPlainText` of the return block, so it carries every numbered line and both unnumbered rows.

**Page caps.** Letter paper, Chromium PDF.

| Sheet and the boxes ticked | Cap | Status |
|---|---|---|
| Dana's filled week sheet, default boxes, no request | 4 | existing, asserted (row P1) |
| Dana's filled week sheet, default boxes plus `Requests and their terms` | 5 | owner approved, asserted by ticket 17 |
| Renee's filled week sheet, default boxes plus `Requests and their terms`, one card bill request | 5 | this ticket's limit (the owner's 5 applied to Renee), asserted by row P2 |
| Dana's filled week sheet, default boxes plus `Action summaries` with both example records | 5 | owner approved, asserted by ticket 22 |
| Dana's filled week sheet, default boxes plus both guide boxes | 7 | owner approved, asserted by ticket 20 |
| Card bill request sheet | 2 | this ticket, asserted by row P3 |
| Balance guide part, bank guide part | 4, 2 | ticket 20 |
| A combination of two or more added boxes | none | no approved cap; no row asserts one |

If a measured count is above its cap, the ticket stops and asks the owner and cuts no text.

**Sheet identity.**

| Sheet kind | Built by | `fictional` | Sections `copyByHand` | `Copy by hand instead` offered | Locks Day 1 on print |
|---|---|---|---|---|---|
| `weekSheet` | existing, extended by 17, 19, 20, 22 | `session.fictional !== null` | only `returnBlock` | yes | yes |
| `timingRequest` | 17 | `session.fictional !== null` | none | no | no |
| `hardshipRequest` | 19 | `session.fictional !== null` | none | no | yes when it holds a `branches` section, else no |
| `cardGuide` | 20 | false | none | no | no |
| `assistanceWorksheet` | 21 | false | none | no | no |

## Shell

### The holder, `card-bill-slot.ts`

No React import. It follows `entry-slot.ts`.

```ts
export type CardBillSlot = { draft: CardBillDraft; session: Session }
export type CardBillHolder = {
  readDraft: () => CardBillSlot | null
  writeDraft: (slot: CardBillSlot) => void
  readWording: () => HardshipWording | null
  writeWording: (wording: HardshipWording) => void
  /** Empties the wording alone. */
  dropWording: () => void
  /** True when a draft or wording is held. */
  holds: () => boolean
  /** Empties both the draft and the wording. */
  drop: () => void
}
export function createCardBillHolder(): CardBillHolder
```

`memory.tsx` creates the card bill holder once with `useState(createCardBillHolder)`, adds it to `WorkHolders` as `cardBill` and adds `holders.cardBill.drop()` as the last line of `dropWork` (ticket 17 created both), and `useCardBill(): CardBillHolder` returns it. The leave rules (`pagehide`, a restored page) and the Clear screen therefore empty the card bill draft and wording through `useDropEntryDraft()`, with no change to their signatures. `useEntryDraft().drop` still empties the entry slot alone. The card bill draft is not session work: it does not turn on the browser's leave-page prompt, and the foot's `Clear my work` still needs session work. A later ticket that adds a holder adds one member to `WorkHolders` and one line to `dropWork`.

`Subject.costId` keeps its type. Its comment now reads `a cost id, for request and card-bill`.

### The registry

`screens.ts` gains `'card-bill': { id: 'card-bill', title: 'Ask about my card bill', canShow: () => true, Component: CardBill }`. The `resolve-entry` test that lists the registered screens gains `card-bill` in its sorted list and in its name, after the ids that ticket 17 added.

### The preview

- `build-sheet.ts`: the type `HeldInputs` that ticket 17 created gains the optional field `hardshipWording?: HardshipWording | null`. `buildSheet` keeps its four parameters, and the fourth is `held: HeldInputs = noHeld`. In the inner `build`, `subject.kind === 'hardshipRequest'` calls `hardshipRequestSheet(session, held.hardshipWording ?? null, input)` and returns its result (null when the sheet cannot be built), before the line that returns null for every kind but a route card and the food checklist. `canBuild` passes `noHeld`, so `sheetCanShow` is true only when a request and its cost exist and the template is not withdrawn. `copyCanShow` is false for this kind, because it has no `copyByHand` section. For `weekSheet` and not `copy`, this ticket creates the private function `weekSheetVersions(options: WeekSheetOptions, session: Session, printDate: LocalDate): ContentVersion[]` in `build-sheet.ts` and passes its result as the `versions` of the footer (today it is `[]`). It has one clause: when `options.sections` has `'requests'` and `session.hardshipRequest` is not null it adds `{ id: 'hardship-request', version }` from `hardshipTemplate(printDate)` when that is not null. Otherwise it returns `[]`. It never lists `timing-request`, because a week sheet prints none of that record's words. The footer `versions` it returns is the list the week sheet's footer and its `Source versions` row both print.
- `preview.tsx` calls `useCardBill()` once at the top with the other hooks and puts `hardshipWording: readWording()` in the `held` object that the `useState` initializer builds and passes as the fourth argument, so a later edit does not change an open preview. `filled` is `sheet.kind === 'weekSheet' || sheet.sections.some((section) => section.id === 'branches')`. A request sheet that shows the branches therefore sends `lockDayOne` before printing and on a print from the browser's own menu, because it carries the plan's days and end. A request sheet with no plan locks nothing, and ticket 17's request sheet has no section `branches` and locks nothing.
- One sheet subject is held for every `sheet` entry. After Back or Forward across two previews the preview shows the sheet chosen last.

### Clear

`holdsWork(session, draft, other = false)` is ticket 17's function. `clear.tsx` passes `request.holds() || cardBill.holds()` as the third argument, so a typed request draft (ticket 17's holder reports `holds()`) and the card bill draft or wording each make the Clear screen offer to clear. A later ticket that adds a holder appends its own term with `||`. The two existing arguments mean what they did.

## Parts

`TextArea` was created by ticket 17 (`src/ui/parts/text-area.tsx`), and `CheckList` by ticket 23. This ticket uses both as they are. It passes the `TextArea` the `id` `wording`, `maxLength` `hardshipWordingMaxLength` and `maxLines` `hardshipWordingMaxLines`: the part keeps the first 600 characters and the first 12 lines of what is typed or pasted, drops a further line as it is typed, and shows no error message for the cap. It adds nothing to either part.

## Screen

### Which bill the screen shows

The screen is `card-bill`, title `Ask about my card bill`, precondition: nothing. It never shows more than one bill and one request. The rule, in `card-bill-state.ts`:

```ts
export type CardBillMode = 'form' | 'request' | 'help' | 'other'
export function billOf(session: Session, subjectCostId: string | null): DatedCost | null
export function modeOf(session: Session, bill: DatedCost | null): CardBillMode
export function linksFor(mode: CardBillMode, view: Extract<HardshipView, { view: 'ready' }>): OfficialLink[]
```

`billOf` takes the first rule that gives a cost:

1. `session.hardshipRequest` is not null: the cost it names, when it is in `costs`.
2. `subjectCostId` names a cost whose kind is one of `currentCardMinimum`, `otherBill`, `oldDormant`, `collector`, `courtOrdered` or `uncertain`.
3. The first cost, in `costs` order, with kind `currentCardMinimum`, issuer `original` and a `once` schedule.
4. The first cost with kind `currentCardMinimum` and a `once` schedule, whatever its issuer.
5. Null.

A cost of any other kind, a cost that is gone, and a daily card minimum are never chosen by rules 2 to 4. `modeOf`: `request` when the session has a request; null bill is `form`; kind `otherBill` is `other`; a `currentCardMinimum` with issuer `original` and no request is `form`, prefilled; any other bill (issuer `other` or `unknown`, or kind `oldDormant`, `collector`, `courtOrdered` or `uncertain`) is `help`. `linksFor` returns `[view.cardLink]` for `request`, `view.helpLinks` for `help`, and `[]` for `form` and `other`.

Nothing else is held: the request is one for the session, and `subject.costId` is held once in the shell's holder, not once for each history entry. After Back or Forward the screen shows the bill the rule gives for the session and the `costId` held now. A `costId` held from another screen (a timing request's cost, or a cost that was cleared) is ignored by rule 2 when its kind is not one of the six, so no stale cost is chosen.

### The draft and the pure functions, `card-bill-form.ts`

No React import. It imports `CostDraft`, `costInputOf`, `errorSummary`, `newCostDraft` and `FieldError` from `entry-form.ts`, and the parts' value types.

```ts
export type BillDraft = {
  id: CostId | null // null for one not saved yet
  kind: CostKind | null // null means not chosen
  issuer: 'original' | 'other' | 'unknown' | null
  amount: MoneyDraft
  due: DayDraft // none, day, other or unknown
  permitted: PermittedMethod | null
  assigned: AssignedPocket
}
export type ExtraDraft = { key: string; amount: MoneyDraft; on: DayDraft }
export type TermsDraft = {
  proposed: MoneyDraft
  status: HardshipStatus
  unknownTerms: string[] // ids, in hardshipQuestionIds order
  confirmedPayment: MoneyDraft
  confirmedFrom: DayDraft
  confirmedThrough: DayDraft
  confirmedOn: DayDraft
  extras: ExtraDraft[]
}
export type CardBillDraft = { bill: BillDraft; terms: TermsDraft }
export function toCardBillDraft(session: Session, bill: DatedCost | null): CardBillDraft
export type BillResult =
  | { ok: true; session: Session; commands: Command[]; costId: CostId }
  | { ok: false; errors: FieldError[] }
export type TermsResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }
export function submitBill(draft: BillDraft, session: Session): BillResult
export function submitTerms(draft: TermsDraft, session: Session): TermsResult
export function nextExtraKey(extras: ExtraDraft[]): string
```

`toCardBillDraft` builds the bill part from `bill` (kind, issuer null when `notApplicable`, `draftOfAmount`, the date as a day when the session's plan holds it and as `other` otherwise, `unknown` for no date, permitted, assigned), or a blank one when `bill` is null: `kind` null, `issuer` null, a blank amount, `due` `{ kind: 'none' }` with a plan and `{ kind: 'other', date: '' }` with none, `permitted` null, `assigned` `unassigned`. It builds the terms part from `session.hardshipRequest`: `proposed` from `draftOfAmount`, `status`, `unknownTerms`, the confirmed fields from `confirmed` (blank amount, `{ kind: 'none' }` for from and `{ kind: 'unknown' }` for through and confirmed-on when there is none), and one `ExtraDraft` for each reported extra with keys `x1`, `x2`. With no request the terms are blank: `proposed` blank, status `drafted`, `unknownTerms` all eight ids, the confirmed fields as above and no extras. `nextExtraKey` is `x` and one more than the highest number in the list, never one already in it.

#### `submitBill`

Checks, in this order; every failing check adds its error, and nothing is sent while any fails.

| Field id | Check | Message |
|---|---|---|
| `c:bill:kind` | `kind` is null | `Choose what kind of bill this is.` |
| `c:bill:issuer` | `kind` is `currentCardMinimum` and `issuer` is null | `Choose who the bill is from.` |
| `c:bill:amount`, `c:bill:permitted` | The checks of `costInputOf` on a `CostDraft` built from the draft (the amount's parse messages and `Choose how this can be paid.`). The date is checked below, not by it | as `entry-form.ts` words them |
| `c:bill:on` | With a plan: `due` is `none`; or `other` with an empty date | `Choose the day, or choose Date not known.`; `Enter the date.` |

With no plan an `other` date that is empty means the date is not known and is not an error. The `CostDraft` has `when` `once` with the picked or typed day, or `noDate` when the date is unknown, the fixed label of the kind, and `key` `bill`, so its error fields are the `c:bill:` ids. When the date check fails, the `CostDraft` is built with `when` `noDate`, so `costInputOf` still reports the amount and the way to pay. The label is `billLabels[kind]` of `card-bill-words.ts` (`Credit card minimum` for `currentCardMinimum`, `Another bill` for `otherBill`, `Old or dormant debt` for `oldDormant`, `Collector debt` for `collector`, `Court-related debt` for `courtOrdered` and `Debt, not sure` for `uncertain`); no label is typed. `card-bill-form.ts` imports `billLabels` from `card-bill-words.ts`. It also defines its own private `dayDraftOfDate(plan, date)` with the same behaviour as the private one in `entry-form.ts`: a `day` draft when the plan holds the date, an `other` draft otherwise.

When every check passes, the commands are, in order:

1. `editCost` for `draft.id` when it is not null, else `addCost`, with the input `costInputOf` builds.
2. When the kind is `currentCardMinimum` and the issuer is `original` and the session has no request: `addHardshipRequest` with the cost's id and `terms` `{ proposed: { kind: 'notEntered' }, unknownTerms: [...hardshipQuestionIds], reportedExtras: [], confirmed: null }`. The id of a new cost is `'c' + session.nextId`.

They are run through `apply` on a copy of the session. A rejection is returned as one error: `dateBeforePlanStart` and `dateInvalid` on `c:bill:on` (`This date is before Day 1. Choose Day 1 or later.` and `Enter a real date.`), `amountInvalid` on `c:bill:amount` (`Enter an amount from $0 to $999,999.99.`), `assignmentNotPermitted` on `c:bill:assigned` (`This bill cannot be paid from that pocket. Choose again.`), and every other kind on `c:bill:kind` (`This could not be saved. Check this part and try again.`). `costHasHardshipRequest` cannot arise here, because the form is open only when there is no request. The result's `session` is the last accepted session and `costId` the saved cost's id.

#### `submitTerms`

Runs only while the session has a request. Checks in this order; each failing check adds its error:

| Field id | Check | Message |
|---|---|---|
| `proposed` | The amount does not parse | the parse messages of `entry-form.ts` |
| `confirmed:payment` | The draft's status is `confirmedEffective` and the payment is blank, or does not parse, or is `I don't know` | `Enter the confirmed payment.` or the parse message |
| `confirmed:from` | Status `confirmedEffective` and `none`; or an `other` date that is empty | `Choose the day the confirmed payment starts.`; `Enter the date.` |
| `confirmed:through` | Status `confirmedEffective` and `none`; or an `other` date that is empty with a plan | `Choose the last day, or choose End date not known.`; `Enter the date.` |
| `confirmed:on` | An `other` date that is empty with a plan | `Enter the date.` |
| `extra:<key>:amount` | For each extra: the amount is blank, or does not parse | `Enter the amount, or choose I don't know.` or the parse message |
| `extra:<key>:on` | For each extra: `none`; or `other` and empty with a plan | `Choose the day, or choose Date not known.`; `Enter the date.` |

With no plan an `other` date that is empty means not known for `confirmed:through`, `confirmed:on` and an extra's day, and means missing for `confirmed:from`. The confirmed fields are read only while the draft's status is `confirmedEffective`. For any other status the `confirmed` sent is a copy of the stored `confirmed`, so what is hidden never changes it and is never checked.

When every check passes, `terms` is `{ proposed, unknownTerms, reportedExtras, confirmed }`, `unknownTerms` in `hardshipQuestionIds` order. `confirmed` for status Confirmed is `{ confirmedOn, from, through, payment }`, where an `unknown` day or an empty `other` day with no plan is `{ kind: 'unknown' }` and a day is `{ kind: 'known', date }`. The commands are:

- When the status is `confirmedEffective` and differs from the stored one: `editHardshipRequest` first when the terms changed, then `setHardshipStatus`.
- When the status is another one and differs: `setHardshipStatus` first, then `editHardshipRequest` when the terms changed.
- When the status is unchanged: `editHardshipRequest` when the terms changed.
- When nothing changed: no command, and the session is the same object.

"The terms changed" means `normalizedTerms(terms)` differs by value from the stored `proposed`, `unknownTerms`, `reportedExtras` and `confirmed`. A rejection is returned as one error: `amountInvalid` with field `proposed` on `proposed` and with field `payment` on `confirmed:payment` (`Enter an amount from $0 to $999,999.99.`), `dateInvalid` on `confirmed:from`, `confirmed:through` or `confirmed:on` by its field (`Enter a real date.`), `rangeReversed` on `confirmed:through` (`The last day is before the first day.`), `extraInvalid` on `extra:<key>:amount` or `extra:<key>:on` by the extra's index (the key of that extra, with the messages above), `confirmationMissing` on `confirmed:payment` (`Enter the confirmed payment and the day it starts.`), and every other kind on `status` (`This could not be saved. Check this part and try again.`).

### The words, `card-bill-words.ts`

Every fixed string of the screen is exported from this file, except the ones that live in `content` or in `domain/words.ts`. It holds, value for value:

| Name | Text |
|---|---|
| `kindOptions` | An `as const` array of `currentCardMinimum`, `otherBill`, `oldDormant`, `collector`, `courtOrdered`, `uncertain`, in that order. Each option is labelled by `costKindWords` (so the radio for `collector` reads `Debt with a collector`, for `courtOrdered` `Court-ordered payment` and for `uncertain` `Not sure`) |
| `kindLegend`, `kindHint` | `What kind of bill is it?`; `Only a current card bill from my card's own issuer opens the request wording. For any other answer the facts stay, and general questions or official help show.` |
| `issuerLegend` | `Who the bill is from`, options from `issuerWords` in the order original, other, unknown |
| `amountLabelCard`, `amountLabelOther` | `Minimum payment due`; `Amount due` |
| `dueLabel`, `dueOtherOption`, `dueOtherField`, `dueUnknown` | `Day it is due`; `A date outside the plan`; `Date it is due`; `Date not known` |
| `dueNoPlanLabel`, `dueNoPlanHint` | `Date it is due`; `Leave this empty if I do not know the date.` |
| `permittedLegend`, `assignedLegend`, `assignedHint` | `Can be paid by` (options from `permittedWords`); `Paid from` (options from `assignedWords`, shown only for `either`); `One pocket pays the whole bill.` |
| `saveBill`, `changeAnswers` | `Save this bill`; `Change my answers` |
| `sectionBill`, `lockedLine` | `About this bill`; `The bill is fixed while the request exists. To change the bill, remove the request first.` |
| `removeRequest`, `removeAsk`, `removeYes`, `removeKeep` | `Remove this request`; `Remove the request and what I wrote about it? The bill stays.`; `Yes, remove it`; `Keep it` |
| `sectionAsk`, `proposedLabel`, `proposedHint` | `What I will ask for`; `Payment I will ask for`; `The lower minimum I want to ask for. This site does not compare it with the bill.` |
| `wordingLabel`, `wordingHint` | `What I will say or write`; `Change these words as I like. Do not add my name or my account number. Up to 600 characters and 12 lines.` |
| `reasonLegend`, `reasonHint`, `reasonNone` | `A reason to give, if I choose to (optional)`; `Pick a general reason, or none. Do not write personal history here.`; `I would rather not give a reason` |
| `questionsHeading` | `Questions to ask the issuer` |
| `sectionAnswer`, `statusLegend` | `What answer did I receive?`; `Where this request stands` |
| `unknownLegend`, `unknownHint` | `Questions I still have no answer to`; `Untick a question when the issuer has answered it.` |
| `confirmedHeading` | `What the issuer confirmed` |
| `confirmedPaymentLabel`, `confirmedFromLabel`, `confirmedThroughLabel`, `confirmedOnLabel` | `Confirmed payment`; `Starting on`; `Through`; `Confirmed on` |
| `throughUnknown`, `onUnknown`, `outsideOption` | `End date not known`; `Date not known`; `A date outside the plan` |
| `extrasHeading`, `extrasHint` | `Fees or catch-up amounts the issuer named`; `Add one only if the issuer named it. Up to two.` |
| `extraLegend`, `extraAmountLabel`, `extraDayLabel`, `extraAdd`, `extraRemove` | `Fee or catch-up amount`; `Amount`; `Day it is due`; `Add a fee or catch-up amount`; `Remove this fee or catch-up amount` |
| `effectHeading`, `effectNote`, `effectEmpty` | `What this does to my money picture`; `These figures use what I last saved.`; `Enter my balances to see what this does to my money picture.` |
| `enterButton`, `pictureButton` | `Enter money and costs`; `Show my money picture` |
| `printButton`, `saveTerms`, `savedLine` | `Print questions and terms`; `Save my answers`; `Saved.` |
| `foodHelpLine`, `foodHelpButton` | `If money is short while I wait, official food help can start now. It does not depend on this request.`; `Start food assistance` |
| `officialLine` | `The Consumer Financial Protection Bureau suggests contacting the issuer early and explaining what I can afford and for how long.` |
| `lockedNote`, `openHere` | `This bill has a card bill request, so it cannot be removed here, and its amount, date, kind and issuer are fixed.`; `Open Ask about my card bill` |
| `openHereFor` | A function: `Open Ask about my card bill for ` followed by the label of the cost. It is the accessible name of the `openHere` button, so two locked rows never share one name |
| `backToStart` | `Back to start` |
| `screenTitle` | `Ask about my card bill` (the heading of every state; the registry title is the same text) |
| `billLabels` | Holds only the six kinds of `kindOptions`: `currentCardMinimum` `Credit card minimum`, `otherBill` `Another bill`, `oldDormant` `Old or dormant debt`, `collector` `Collector debt`, `courtOrdered` `Court-related debt`, `uncertain` `Debt, not sure`. `submitBill` reads it for the cost label. It is typed `Record<(typeof kindOptions)[number], string>` so a missing kind is a compile error |
| `confirmedFromDateField`, `confirmedThroughDateField`, `confirmedOnDateField` | `Date it starts`; `Last date`; `Date confirmed`. The label of the typed date of `outsideOption` with a plan |
| `unknownNoPlanHint` | `Leave this empty if I do not know the date.` The hint of the `DateField` of `confirmed:through`, `confirmed:on` and an extra's day when the session has no plan. `confirmed:from` has no hint. (Same words as `dueNoPlanHint`.) |
| `extraDateField` | `Date it is due`. The label of an extra's typed date when it is chosen with `outsideOption` |

The options of `StatusChoice` `reason` are the choice `none` (label `reasonNone`) first, then the view's reasons in record order. With no plan, a day field is a bare `DateField` whose label is the field's own label (`confirmedFromLabel`, `confirmedThroughLabel`, `confirmedOnLabel`, `extraDayLabel`); with a plan it is a `DayPicker` with that label and `otherDate` `{ optionLabel: outsideOption, fieldLabel: <the matching DateField label above> }`. `amountLabelCard` labels `c:bill:amount` when the kind is `currentCardMinimum`, and `amountLabelOther` otherwise, including before a kind is chosen.

No string carries a typed value, and none holds a link address.

### Layout by mode

The page heading is `screenTitle`, through `ScreenHeading`, in every view and state, and the page title is the registry's. The screen reads the device date once, in a `useState` initializer: `hardshipTemplate(todayLocal())`. It reads the session from the store and the held bill from `subject.costId`.

**All modes.** After the heading, `head.checkedLine`, then `warning` in bold Ink when it is not null (the text is kept, as for a stale template). A `withdrawn` view shows the heading, `head.checkedLine`, the notice in bold Ink, `SourceIndex` of its `sourceIndex` and `backToStart`, and nothing else. A null view shows the heading and `backToStart`. Views are told apart by their keys (`'reasons' in view` is a `ready` view, `'notice' in view` a `withdrawn` one), never by reading `.view`, because the static ban B45 flags that text.

**Form.** `intro`; the heading `sectionBill` (level 2); `StatusChoice` `c:bill:kind`; `StatusChoice` `c:bill:issuer` only when the kind is `currentCardMinimum`; `MoneyField` `c:bill:amount` with `I don't know`; the due day (a `DayPicker` `c:bill:on` with `dueOtherOption` and `dueUnknown` when the session has a plan, and a `DateField` `c:bill:on` with `dueNoPlanHint` when it has none); `StatusChoice` `c:bill:permitted`; `StatusChoice` `c:bill:assigned` only for `either`; an error summary (`errorSummary(count)`) in a polite live region, empty until a save fails; the primary button `saveBill`; `backToStart`. Changing the kind clears the issuer when it is not a card minimum. Changing `permitted` sets `assigned` to `unassigned`. An answer that depends on another is cleared when either changes, and an error shown for a field is cleared when that field changes.

**Request.** In this order:

1. `intro`.
2. The heading `sectionBill`, then the bill's lines (see Bill lines), `lockedLine`, and the text button `removeRequest`. Pressing it replaces the button with `removeAsk`, a button `removeYes` and a button `removeKeep`, and moves focus to `removeKeep`. `removeKeep` restores the button and moves focus to it. `removeYes` sends `removeHardshipRequest`; the form mode then shows with the bill's values, and focus moves to `c:bill:kind`.
3. The heading `notReliefHeading`, each of `notReliefLines`, `debtOwedNote` and `unknownTermsLine`, each a paragraph.
4. The heading `sectionAsk`; `MoneyField` `proposed` with `I don't know`; `TextArea` `wording` (`maxLength` `hardshipWordingMaxLength`, `maxLines` `hardshipWordingMaxLines`); `StatusChoice` `reason` with `reasonNone` and the view's reasons; the heading `questionsHeading` (level 3) and an ordered list of the eight question texts.
5. The heading `sectionAnswer`; `StatusChoice` `status` with the eight options in `hardshipStatusOrder`, each labelled `<tag> <meaning>`; `CheckList` `unknownTerms` with the eight topic words; when the draft's status is `confirmedEffective`, the heading `confirmedHeading` (level 3), `MoneyField` `confirmed:payment` (no `I don't know`), the day field `confirmed:from`, the day field `confirmed:through` with `throughUnknown`, and the day field `confirmed:on` with `onUnknown`; the heading `extrasHeading` with `extrasHint`, one group for each extra (legend `extraLegend`, `MoneyField` `extra:<key>:amount` with `I don't know`, the day field `extra:<key>:on` with `onUnknown`, and the button `extraRemove`) and the button `extraAdd` while there are fewer than two. `extraAdd` appends an `ExtraDraft` with key `nextExtraKey(extras)`, a blank typed amount (`{ text: '', choice: 'typed' }`) and day `{ kind: 'none' }`. The confirmed day field `confirmed:on` shows the label `confirmedOnLabel`, the confirmed fields hold `{ kind: 'none' }` for `confirmed:from` and `{ kind: 'unknown' }` for `confirmed:through` and `confirmed:on` when nothing is stored. A day field is a `DayPicker` with a plan (other option `outsideOption`) and a `DateField` with none. Removing an extra moves focus to `extraAdd`. Adding one moves focus to its amount.
6. The heading `effectHeading`, `effectNote`, then for each `BranchRow` of `hardshipBranchRows(session)`: its heading, the `endLabel` with `ProjectedAmount` of `end`, the line `First short day: ` and `firstShort`, and `zeroBufferLine` when `zeroBuffer`. With no plan or snapshot the paragraph `effectEmpty` and the button `enterButton` instead.
7. An error summary in a polite live region and an `output` that reads `savedLine` after a save; the primary button `printButton`; the button `saveTerms`; the button `pictureButton` when `toForecastInput(session)` is not null.
8. When the saved status is `refused` or `noAnswer`: `foodHelpLine` and the button `foodHelpButton`, which calls `navigate('routes')`.
9. `officialLine`, then the `ExternalLink` (`plain`) for each link of `linksFor('request', view)`, then `SourceIndex` of `sourceIndex`.
10. `backToStart`.

**Help.** `intro` is not shown. The heading `sectionBill` and the bill's lines; `notOriginalLine` when the kind is `currentCardMinimum` (the issuer is not the original), otherwise `notCurrentLine`; the heading `help.heading`, each of `help.lines`; one `ExternalLink` (`plain`, no `text`) for each link of `linksFor('help', view)`; `changeAnswers`; `SourceIndex` of `sourceIndex`; `backToStart`. `changeAnswers` shows the form with the bill's values and moves focus to `c:bill:kind`.

**Other.** The heading `sectionBill` and the bill's lines; the heading `otherBill.heading`; `otherBill.intro`; an ordered list of `otherBill.questions`; `changeAnswers`; `backToStart`. No link, no `SourceIndex` and no print button.

**Bill lines.** A list of: the label; `Minimum payment due: ` or `Amount due: ` and `formatAmount`; `Due: ` and the day label (`dayLabel` with a plan, otherwise the date and year, `No date yet` with none; a daily bill reads `Every day from <day label>` and ` through <day label>` or ` through plan end`); `Can be paid by: ` and the permitted word; `Paid from: ` and the assigned word; and, for a card minimum, `Bill from: ` and the issuer word.

`card-bill.module.css` uses the tokens and spacing of `enter.module.css`: one column, no fill colour of its own, no transition, and a polite live region for the summary. Nothing in it is wider than 320px.

### What the buttons do

- `saveBill`: `submitBill`. On a failure the errors show beside their fields, the first field with an error takes focus through `focusField` of ticket 17 (a radio group takes focus on its first radio) and the summary reads `errorSummary(count)`. On success the commands are sent in order through the store's `dispatch`, then `navigate('card-bill', { costId })`, which remounts the screen, moves focus to the heading and shows the mode the new session gives.
- `saveTerms` and `printButton`: `submitTerms`. On a failure as above. On success the commands are sent in order; `saveTerms` then shows `savedLine` and keeps the screen, and `printButton` calls `navigate('sheet', { sheet: { kind: 'hardshipRequest', ref: null } })`.
- The wording and the reason are written to the holder as they change with `writeWording`, except that a wording equal to the view's `defaultWording` with no reason calls `dropWording` instead. When the screen opens the wording starts as the held text, or `defaultWording` when none is held, and the reason as the held reason id, or none. The reason choice has the value `none` for `reasonNone` and the reason's id for the others.
- `savedLine` is cleared when any field changes.
- Choosing a status in `StatusChoice` `status` sets the draft's `status` and sets `confirmedPayment`, `confirmedFrom`, `confirmedThrough` and `confirmedOn` back to the values `toCardBillDraft(session, bill)` gives for the saved request, and clears any error shown on those four fields. So typing in the confirmed fields and then choosing another status drops what was typed, and a status chosen again shows the stored terms (Reading A14). `proposed`, the extras and `unknownTerms` are not touched by a status change.
- The `TextArea` `wording` shows `wording` text as held and sends nothing to the session. A blank wording is allowed: it prints no wording paragraph.
- The draft is written to the holder with the session object it was built from, on every change. When the screen opens it uses the held draft when its session is the current session object, and builds a new one otherwise. A draft survives Back and Forward inside one page load, is rebuilt after any accepted command, and is dropped with the document.
- `foodHelpButton`, `enterButton`, `pictureButton` and `backToStart` call `navigate` for `routes`, `enter`, `picture` and `start`.

## My week sheet screen

Ticket 17 created the box `Requests and their terms` (value `requests`) with the functions `sectionOptionsFor(session)` and `startSectionsFor(session)`. Its gate is `hasRequest(session)`, which is true for a timing request and for the card bill request alike, so it shows and starts ticked for Renee's session. This ticket changes nothing in `week-sheet.tsx`.

The chooser list is the checkbox group `What prints on my sheet`. Its order is not the print order. `SECTION_OPTIONS` holds the static entries; `sectionOptionsFor` inserts `requests` directly after `firstGap` when `hasRequest(session)` is true, and a held choice is filtered through it when the screen opens and again in `preview`, so a tick for a box that is not shown is ignored.

| Order | Box label (exact) | Value | Shown when | Starts ticked | Ticket |
|---|---|---|---|---|---|
| 1 | Balances and plan dates | `balances` | always | yes | existing |
| 2 | Costs and the day-by-day table | `costs` | always | yes | existing |
| 3 | First gap and payment restrictions | `firstGap` | always | yes | existing |
| 4 | Requests and their terms | `requests` | `hasRequest(session)` | yes, when shown | 17 |
| 5 | Return values, to continue on the website | `returnBlock` | always | yes | existing |
| 6 | Handwriting space | `handwriting` | always | yes | existing |
| 7 | Facts for an official application (money on hand, not income) | `applicationSummary` | always | no | existing |
| 8 | Questions about getting my card balance back | `balanceReturnQuestions` | always | no | 20 |
| 9 | Questions about bank accounts | `bankingQuestions` | always | no | 20 |
| 10 | Action summaries (what I wrote down on Record what happened) | `actionSummaries` | the session has a record | no | 22 |

A row written by this ticket asserts the named boxes and their order, and a total only for a stated session: with ticket 23's boxes and ticket 17's, a session with no request has 6 boxes and a session with a request has 7. Tickets 20 and 22 add their boxes after these.

## Entry screen

`entry-form.ts` gains the case `costHasHardshipRequest` in `rejectionError`, after the case `costHasRequest` of ticket 17: an error on `c:<key>:label` with the message `This bill has a card bill request. Its amount, date, kind and who it is from cannot change here. Open Ask about my card bill and remove the request first.` It is a backstop: the locked row draws no amount, date, kind or issuer control and no `Remove`, so the screen cannot produce the rejection from its own controls, and rows X1 to X4 prove it with drafts built by hand. Because every row with an error opens, the field is on the page. The case `dateBeforePlanStart` from `setPlan` with no stored plan keeps its message unless the session's request names a cost dated before the new Day 1: then the error is on `start` and reads `The card bill is dated before this Day 1. Open Ask about my card bill and remove the request, or choose an earlier Day 1.`

Ticket 17 created the locked-cost mechanism: `CostLockKind` and `lockedByRequest(session): ReadonlyMap<CostId, CostLockKind>` in `entry-form.ts`, the props `locked` and `onOpenRequest` and the constant `LOCK_WORDS` in `costs-section.tsx`, and their use in `enter.tsx`. A locked cost shows a fixed line and a button in place of its amount, date, kind and issuer controls and its `Remove` button. This ticket adds to it:

- `entry-form.ts`: `'hardship'` joins `CostLockKind`, and the cost named by `session.hardshipRequest` is in `lockedByRequest` with the value `'hardship'`.
- `costs-section.tsx`: `LOCK_WORDS` gains `hardship: { note: lockedNote, open: openHere, openName: openHereFor }`, where `lockedNote`, `openHere` and `openHereFor(label)` are exported by `card-bill-words.ts`. `Change` stays, and the label and the way to pay stay editable.
- `enter.tsx`: the `onOpenRequest` handler becomes `(costId) => navigate(locked.get(costId) === 'hardship' ? 'card-bill' : 'request', { costId })`.

A cost never has both locks, because a timing request needs a voluntary household cost and a card bill request needs a card minimum or another bill, and tickets 16 and 18 reject the overlap.

## Seeds

`e2e/seeds.ts` gains, in this order after the seeds already there, `{ kind: 'amount', typed: '318.24' }`, `{ kind: 'amount', typed: '142.65' }`, `{ kind: 'amount', typed: '227.18' }`, `{ kind: 'amount', typed: '605.37' }` and `{ kind: 'text', typed: 'SEED-BILL-V6' }`. Their cents forms are `31824`, `14265`, `22718` and `60537`, each of five digits, and no seed's form is contained in another seed's form. The pinned list of row G28 in `privacy-guard.spec.ts` gains, as its last five entries: `['318.24', 'MzE4LjI0', '31824']`, `['142.65', 'MTQyLjY1', '14265']`, `['227.18', 'MjI3LjE4', '22718']`, `['605.37', 'NjA1LjM3', '60537']` and `['SEED-BILL-V6', 'U0VFRC1CSUxMLVY2']`.

The seeded journey, after its existing steps (it ends on the preview of the week sheet), presses `Back to start`, presses `Ask about a card bill`, chooses `Credit card minimum` and `The card's issuer`, types `318.24` in the minimum, picks the second day of the day list, chooses `Cash only` and presses `Save this bill` (step `type the bill`). It types `142.65` in `Payment I will ask for`, replaces the wording with `SEED-BILL-V6`, chooses `[CONFIRMED] The issuer confirmed the payment and its dates.`, types `227.18` as the confirmed payment, picks the second day for `Starting on`, chooses `End date not known` for `Through`, presses `Add a fee or catch-up amount`, types `605.37` and chooses `Date not known` for its day, presses `Save my answers` (step `type the answers`), then presses `Print questions and terms`, presses `Print this sheet` (`window.print` is the stub the journey set), presses the browser's Back and expects the wording field to hold `SEED-BILL-V6` (step `print the request`). The guard is checked after each step. The page shows the seeds on the screen and the preview, and not in the address, the title, `history.state`, storage or any request. It calls `a11y.check('card-bill/empty')`, `a11y.check('card-bill/filled')` and `a11y.check('sheet/filled')` at the matching points.

## I/O and edge cases

Amounts are dollars as the PRD prints them. "Renee" is the PRD's Renee: $150 cash and no card on Day 1 (Tue 2026-12-01), a 14 day plan, Essentials $10 every day (cash only), and a Credit card minimum of $40 on Day 9 (Wed 2026-12-09), cash only, kind current card minimum, issuer original. "Day N end" is the combined figure at the end of Day N, and Day N is 2026-12-N. The cash ledger equals combined on every day and the card ledger is `none`. Rows E1 to E8 are asserted in `card-bill-form.test.ts`: the test builds the session from the commands the screen sends (`submitBill`, `submitTerms` and the entry screen's commands) and reads `forecast`. E1, E2, E5, E6 and E8 also run in the browser, as J2, J4, J25, J26 and J28. Without a request the end of Day N is $150 − $10 × N, less $40 from Day 9: Day 8 $70, Day 9 $20, Day 10 $10, Day 11 $0, Day 12 −$10, Day 13 −$20, Day 14 −$30. A confirmed $15 on Day 9 only gives Day 9 $45 (150 − 90 − 15), then Day 10 $35, Day 11 $25, Day 12 $15, Day 13 $5, Day 14 −$5. "The four sessions" are `reneeDraftedSession`, `reneeConfirmedSession`, `reneeConfirmedFromDay15Session` and `reneeReturnDay9EndSession` of ticket 18, and `reneeExampleSession` is Renee with no request. Rows HW, V, N, Q, M, U, DW, H, S, B, T, L1 and X are unit tests. Rows J, K, L2, P and Z run in the browser at 360 by 740 with the clock fixed at 2026-12-01 noon and `window.print` stubbed, except row J12, which fixes the clock at 2026-12-26 noon. Rows P1 to P4 write a PDF, so they run in Chromium only, as the other print rows do.

### The PRD's Renee table

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Renee with a request, the status in turn `drafted`, `asked`, `pending`, `offered`, `accepted`, `refused` and `noAnswer`, with confirmed terms stored in each | Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first short day Day 12 (2026-12-12) at −$10, Day 11 is $0. Every day is complete. `hardshipBranchRows` has the row `With the original minimum` with end `−$30 short` |
| E2 | Renee, the status `confirmedEffective`, $15 confirmed from Day 9 through Day 9 | Day 9 end $45, Day 13 end $5, Day 14 end −$5, first short day Day 14 at −$5. The screen shows `debtOwedNote`. The $40 is not charged as well |
| E3 | A collector or a court-related debt | No request. State `help`: the facts are kept, the two CFPB links show, and nothing tells the person to acknowledge or pay |
| E4 | An `otherBill` | State `other`: the five general questions, no link, no print button |
| E5 | Renee with a $50 card, access Available, and the minimum marked `Needs a bank or another way`, entered through the screen | Day 8 end $120 and complete (150 + 50 − 80). Day 9 end $70 (150 + 50 − 90 − 40) and Day 14 end $20 (200 − 140 − 40), each partial with the line `payment method unresolved: Credit card minimum`. The cash ledger is complete: $60 on Day 9 and $10 on Day 14. The cost is listed as unresolved with why `needsBankOrOther` |
| E6 | Renee, status `confirmedEffective`, $15 from Day 15 (2026-12-15) through Day 21 (2026-12-21), typed in `DateField`s | Day 9 end is $20, unchanged. Day 13 −$20, Day 14 −$30, first short day Day 12 at −$10 |
| E7 | `reneeReturnDay9EndSession` through the paper | Days 9 to 14 end $45, $35, $25, $15, $5, −$5. It subtracts $50 for Days 10 to 14 (45 − 5 × 10) and charges neither Day 9 minimum again |
| E8 | Renee with cash $155 and the status `pending` with a proposed $15 | `With the original minimum`: end `−$25 short` (155 − 140 − 40) and first short day `Day 12, Sat Dec 12, −$5 short` (155 − 120 − 40). `If the issuer confirms my proposed payment`: end `$0` (155 − 140 − 15) and first short day `none inside this plan`, and `zeroBufferLine` follows that row only. Row V9 holds the same figures |

### The bill form (`card-bill-form.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| B1 | `emptySession`; the draft: kind `currentCardMinimum`, issuer `original`, amount `40`, `due` `{ kind: 'other', date: '2026-12-09' }`, permitted `cash` | ok. `commands` is `[addCost { label: 'Credit card minimum', amount known 4000, schedule once on known 2026-12-09, permitted cash, assigned cash, kind currentCardMinimum, issuer original }, addHardshipRequest { costId: 'c1', terms { proposed notEntered, unknownTerms the eight ids in order, reportedExtras [], confirmed null } }]`. `costId` is `c1`. The session has one cost and a request with status `drafted`. `toForecastInput` is null |
| B2 | Renee's plan and balances in the session, the same draft with `due` `{ kind: 'day', date: '2026-12-09' }` | The same commands. The session's forecast is E1's |
| B3 | Kind `currentCardMinimum`, issuer `other` | ok. `commands` is one `addCost` with issuer `other`. No request. `modeOf` is `help` |
| B4 | Kind `currentCardMinimum` with issuer `unknown`; then, in turn, kind `collector`, `courtOrdered`, `oldDormant` and `uncertain` | Each ok with one `addCost` and no request. The labels are `Collector debt`, `Court-related debt`, `Old or dormant debt` and `Debt, not sure`, the issuer is `notApplicable` for the last four, and `modeOf` is `help` for every case |
| B5 | Kind `otherBill` | ok. One `addCost`, label `Another bill`, issuer `notApplicable`. `modeOf` is `other` |
| B6 | Kind null | One error, `c:bill:kind`, `Choose what kind of bill this is.` The session is the same object |
| B7 | Kind `currentCardMinimum` with issuer null | One error, `c:bill:issuer`, `Choose who the bill is from.` |
| B8 | Amount `abc` | `c:bill:amount`, `Enter an amount in dollars, such as 12 or 12.50.` Nothing is sent |
| B9 | A plan in the session; `due` `{ kind: 'none' }` | `c:bill:on`, `Choose the day, or choose Date not known.` |
| B10 | A plan; `due` `{ kind: 'other', date: '' }` | `c:bill:on`, `Enter the date.` With no plan the same draft is accepted and the cost's date is unknown |
| B11 | Permitted null | `c:bill:permitted`, `Choose how this can be paid.` |
| B12 | A plan from 2026-12-01; `due` typed `2026-11-30` | `c:bill:on`, `This date is before Day 1. Choose Day 1 or later.` The session is the same object |
| B13 | Amount `I don't know` and `due` `{ kind: 'unknown' }` | ok. The cost has amount `unknown` and no date, and the request is added. With a plan and balances the forecast lists the cost in `unscheduled` and every day is partial with `costDateMissing` |
| B14 | Permitted `either` with `assigned` `card`, then permitted `otherOrBank` | The first stores `assigned` `card`. The second stores `unassigned` |
| B15 | `reneeExampleSession` (c2 is the card minimum, no request); `toCardBillDraft(session, billOf(session, null))` | Kind `currentCardMinimum`, issuer `original`, amount `$40`, `due` `{ kind: 'day', date: '2026-12-09' }`, permitted `cash`. Submitted unchanged: `commands` is `[editCost c2, addHardshipRequest c2]` and the cost keeps id `c2` |
| B16 | A failing draft, any of B6 to B12 | `ok` false and the session object is unchanged. Every typed value stays in the draft |
| B17 | Two errors at once (kind null and amount `abc`) | Two errors, in the order of the table, and `errorSummary(2)` reads `2 things to fix. Nothing was saved yet.` |
| B18 | Renee with the label of every kind of cost in the list of B4 | No label is built from typed text, and no error message holds a typed value |

### The terms form (`card-bill-form.test.ts`)

Rows T start from `reneeDraftedSession`: proposed $15, unknown terms none, no extras, status `drafted`, a plan from 2026-12-01.

| Row | Input or state | Expected outcome |
|---|---|---|
| T1 | `toCardBillDraft(reneeDraftedSession, c2)` terms | `proposed` `$15`, status `drafted`, `unknownTerms` `[]`, confirmed fields blank and none, no extras. A session with no request gives the blank terms with all eight ids |
| T2 | Status `pending`, nothing else changed | `commands` is `[setHardshipStatus pending]` |
| T3 | Status `confirmedEffective`, payment `15`, from Day 9 picked, through Day 9 picked, confirmed on Day 2 picked | `commands` is `[editHardshipRequest { proposed known 1500, unknownTerms [], reportedExtras [], confirmed { confirmedOn known 2026-12-02, from 2026-12-09, through known 2026-12-09, payment 1500 } }, setHardshipStatus confirmedEffective]`. The forecast is E2's |
| T4 | Status `confirmedEffective`, payment blank; then the payment draft with `choice` `unknown` (the screen's payment field offers no such choice, so only a unit test builds it) | `confirmed:payment`, `Enter the confirmed payment.` for each. Nothing is sent |
| T5 | Status `confirmedEffective`, from `none` | `confirmed:from`, `Choose the day the confirmed payment starts.` |
| T6 | Status `confirmedEffective`, through `none`; then through `unknown` | `confirmed:through`, `Choose the last day, or choose End date not known.` for the first. The second is accepted |
| T7 | Through Day 8, from Day 9 | `rangeReversed` from `apply`: one error on `confirmed:through`, `The last day is before the first day.` The session is the same object |
| T8 | T3 with through `unknown` | ok. Day 8 end $70 and complete. Day 9 to Day 14 end $45, $35, $25, $15, $5, −$5, each partial with the one line `does not include: the end date of the confirmed payment for Credit card minimum` (ticket 18, F7) |
| T9 | T3 with one extra: amount `5`, day Day 9 | `reportedExtras` is `[{ amount known 500, on known 2026-12-09 }]`. Day 9 to Day 14 end $40, $30, $20, $10, $0, −$10, every day complete |
| T10 | T3's draft with one extra on Day 9, its amount blank; then the same with `I don't know` ticked | `extra:x1:amount`, `Enter the amount, or choose I don't know.` for the first. The second is accepted: Day 9 to Day 14 are partial with the one line `does not include: a fee or catch-up amount for Credit card minimum, amount or date not known`, and Day 8 is complete |
| T11 | An extra with its day `none`; then `unknown` | `extra:x1:on`, `Choose the day, or choose Date not known.` for the first. The second is accepted |
| T12 | T3 saved, then the status `refused` with the confirmed fields left as typed | `commands` is `[setHardshipStatus refused]`. The stored confirmed terms are unchanged. The forecast is E1's. Then status `confirmedEffective` again with no new typing: `commands` is `[setHardshipStatus confirmedEffective]` and the forecast is E2's |
| T13 | Status `refused` while the hidden confirmed fields hold a payment of `abc` | ok. The hidden fields are not checked and not sent |
| T14 | `unknownTerms` `['fees', 'dates']` | Sent as `['dates', 'fees']`. Unticking one question leaves the other seven |
| T15 | The proposed payment `50` on the $40 minimum | ok. Stored as $50. The forecast does not change and no figure compares the two |
| T16 | Status `confirmedEffective`, payment `15`, from `2026-12-15` typed, through `2026-12-21` typed | ok, and the forecast is E6's. With no plan, an empty typed through reads as not known and is accepted |
| T17 | A third extra | `nextExtraKey` gives `x3` after `x1` and `x2` and never reuses `x2` after it is removed. The screen offers no add button at two |
| T18 | Nothing changed | `commands` is `[]` and `session` is the same object |
| T19 | A status of `confirmedEffective` stored with the confirmed terms of T3, the draft moved to `refused` and its hidden payment cleared to blank, then saved | `commands` is `[setHardshipStatus refused]`. The stored confirmed terms are kept, because the hidden fields are not read |
| T20 | `apply` rejects a command for a kind the form never meets (a forced `hardshipTermInvalid`) | One error on `status`, `This could not be saved. Check this part and try again.` |

### Which bill the screen shows (`card-bill-state.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| S1 | `emptySession`, no `costId` | `billOf` is null and `modeOf` is `form`, blank |
| S2 | `reneeExampleSession`, no `costId` | `billOf` is `c2`, `modeOf` is `form`, and the draft holds the bill's values (B15) |
| S3 | `reneeDraftedSession` | `billOf` is `c2` and `modeOf` is `request` |
| S4 | An `oldDormant` cost `c1` and `costId` `c1` | `billOf` is `c1` and `modeOf` is `help` |
| S5 | An `otherBill` cost `c1` and `costId` `c1` | `modeOf` is `other` |
| S6 | A `currentCardMinimum` cost with issuer `other`, no `costId` | Rule 4 gives it and `modeOf` is `help` |
| S7 | `costId` `c9` with no such cost and no other bill | `billOf` is null and `modeOf` is `form` |
| S8 | `costId` `c1` naming Dana's Food (kind `everyday`) | The cost is ignored. `billOf` is null |
| S9 | A request on `c2` and `costId` naming another cost `c3` of kind `otherBill` | Rule 1 wins: `billOf` is `c2` |
| S10 | Renee's session plus an `otherBill` cost `c3`, no request. `navigate('card-bill', { costId: 'c3' })`, then `navigate('routes')`, then Back, then Forward, then Back. Then `addHardshipRequest` is applied on `c2` and the screen is shown again with the same held `costId` `c3` | After the navigations the held `costId` is still `c3`, so `billOf` is `c3` and `modeOf` is `other` each time the screen is shown, whatever the history position. After the request on `c2` exists, `billOf` is `c2` and `modeOf` is `request` for the same held `costId`. `Subject` is read from the one holder (`emptySubject` has `costId` null, and `navigate` merges into it), and no history entry holds a bill |
| S11 | A daily card minimum cost only | Ignored by rules 2 to 4: `billOf` is null |
| S12 | Two card minimums: `c1` with issuer `other` first and `c2` with issuer `original` second, no request, no `costId` | Rule 3 gives `c2`, so the template is not hidden behind a bill that cannot use it |

### The words and the branches (`words.test.ts`, `hardship-branch.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| HW1 | `hardshipStatusOrder` | The eight statuses in the order of the Words table |
| HW2 | `hardshipStatusWords` and `hardshipTag` | `[DRAFTED]`, `[ASKED]`, `[PENDING]`, `[OFFERED]`, `[ACCEPTED]`, `[CONFIRMED]`, `[REFUSED]`, `[NO ANSWER]`, each literal written in the test |
| HW3 | `hardshipStatusMeanings` | The eight strings of the Words table, written as literals |
| HW4 | `hardshipTopicWords` | Has exactly the keys of `hardshipQuestionIds`, with the eight words of the Words section |
| HW5 | `describeHardshipRequest` of `reneeConfirmedSession`'s block and its plan | `Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: Day 2, Wed Dec 2; Reported fee or catch-up amount, and day: None; Questions still unanswered: None` |
| HW6 | The block of `reneeDraftedSession`, each of the eight statuses in turn, with no confirmed terms | Part 1 reads the literal of HW2 for the status. The confirmed parts read `Confirmed payment, and paid or not: None (not paid)`, `Confirmed from day: None`, `Confirmed through day: None` and `Confirmed on: None` |
| HW7 | The confirmed block with the through day unknown, then with the confirmed-on day unknown; and a block with two extras, one of `$5` on Day 9 and one of an unknown amount on an unknown day, and `unknownTerms` `['fees', 'dates']` | `Confirmed through day: I don't know`; `Confirmed on: I don't know`. Two parts `Reported fee or catch-up amount, and day: $5 on Day 9, Wed Dec 9` and `Reported fee or catch-up amount, and day: I don't know on I don't know`, then `Questions still unanswered: Dates, Fees` |
| HW8 | A block with an unknown proposed payment and `paid` true on the one date | `Proposed payment: I don't know` and `Confirmed payment, and paid or not: None (paid)`. No part holds `not in effect` |
| V1 | `hardshipInputs(reneeDraftedSession)` | `now` and `original` deep-equal `reneeOriginal`. `proposed` deep-equals `reneeOriginal` with `confirmedTerms` `[{ costId: 'c2', from: '2026-12-09', through: known 2026-12-09, payment: 1500, extras: [] }]`, which equals `reneeConfirmed15` |
| V2 | `hardshipInputs(reneeConfirmedSession)` | `now` deep-equals `reneeConfirmed15`, and `original` deep-equals `reneeOriginal` |
| V3 | The session with no request; with no plan; with no snapshot | null for each |
| V4 | A request whose proposed payment is unknown; and one whose cost has no date | `proposed` is null. `now` and `original` are built |
| V5 | `hasWorkedBranch` for the eight statuses | True for `drafted`, `asked`, `pending`, `offered`, `accepted` and false for `confirmedEffective`, `refused`, `noAnswer` |
| V6 | `endsAtZero` of a result that ends `complete` at 0, `partial` at 0, `complete` at 100, `unavailable` and `none` | true, true, false, false, false |
| V7 | `hardshipBranchRows(reneeDraftedSession)` | Two rows. `With the original minimum`: `endLabel` `End of plan, Day 14, Mon Dec 14`, `end` `−$30 short`, `firstShort` `Day 12, Sat Dec 12, −$10 short`, `zeroBuffer` false. `If the issuer confirms my proposed payment`: end `−$5 short`, `firstShort` `Day 14, Mon Dec 14, −$5 short`, `zeroBuffer` false |
| V8 | `hardshipBranchRows` of `reneeConfirmedSession`, of the same with status `refused`, and with status `pending` and a proposed $15 | One row `With the confirmed payment`, end `−$5 short`. Then one row `With the original minimum` with end `−$30 short`. Then the two rows of V7 |
| V9 | Renee with cash $155 and the request pending with proposed $15 | Original row: end `−$25 short` (155 − 140 − 40), `firstShort` `Day 12, Sat Dec 12, −$5 short`, `zeroBuffer` false. Proposed row: end `$0` (155 − 140 − 15), `firstShort` `none inside this plan`, `zeroBuffer` true. The first short day of the original is the day the running figure first drops below zero: 155 − 10 × 12 − 40 = −5 on Day 12 |

Row Q10 repeats the figures of E8 on the sheet.

### Return values (`return-values.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| N1 | `toReturnValues(reneeConfirmedSession)` | `planStart` 2026-12-01, 14 days, `countedOn` 2026-12-01, cash known 15000, card `notApplicable`, `cardAccess` null. Two cost lines: 9 Essentials (known 1000, daily first 2026-12-01 last `planEnd`, cash, cash, `everyday`, `notApplicable`) and 10 Credit card minimum (known 4000, once 2026-12-09, cash, cash, `currentCardMinimum`, `original`). `hardshipRequest` is `{ line: 10, status: 'confirmedEffective', proposed known 1500, confirmed { confirmedOn known 2026-12-02, from 2026-12-09, through known 2026-12-09, payment 1500 }, paid false, extras [], unknownTerms [] }` |
| N2 | `toReturnValues(reneeReturnDay9EndSession)` | `countedOn` 2026-12-09, cash known 4500. Two cost lines: 9 Essentials daily from 2026-12-10 through plan end, and 10 Credit card minimum once 2026-12-09, which keeps its line though it is marked paid. `hardshipRequest.paid` is true and `line` is 10 |
| N3 | N2's session through the round trip | `fromReturnValues` is ok. The rebuilt `c2` has `paid` `['2026-12-09']`. The forecast, compared by the suite's `normalize` rule (ids replaced by labels), equals `forecast(reneeReturnDay9End)`: Days 9 to 14 end $45, $35, $25, $15, $5, −$5. The session is locked (`dayOneLocked` true) |
| N4 | The four sessions through the round trip | Each is ok and its forecast equals the original's by `normalize`. `toReturnValues` of the rebuilt session deep-equals the values before, with `countedTime` null |
| N5 | `toReturnValues(reneeExampleSession)`, `danaExampleSession` and every session of the existing suite | No `hardshipRequest` key. Every existing row passes unchanged |
| N6 | For each of the eight statuses, a request with proposed $15, one extra of an unknown amount on Day 9, `unknownTerms` `['fees']` and confirmed terms stored, through the round trip | Each is ok. The status, the proposed amount, the confirmed terms, the extras and the unknown terms are those before. The forecast equals the original's by `normalize` |
| N7 | A request on a cost with no date (`once`, `on` unknown) | The cost has a line with `noDate`, `paid` is false, and the round trip holds |
| N8 | A request with a proposed amount of `notEntered` and an extra of `notEntered`, then the round trip | The values hold `unknown` for both. The rebuilt request holds `unknown`, and the forecast is the same, because an amount that is not known is not subtracted |
| N9 | A request on a paid original ($40 paid on Day 9, status `refused`, no confirmed terms), then the round trip | The line is kept, the block says `paid` true with `confirmed` null, and the rebuilt cost is marked paid on Day 9 |
| N10 | The block's `line` set to 9 (Essentials, a daily everyday cost) | Not ok. One error on line 9, `hardshipKindNotAllowed`. No session |
| N11 | The block's `line` set to 99; the cost on line 10 given issuer `other`; status `confirmedEffective` with `confirmed` null | One error each, on the block's line: `unknownCost` on line 99, `hardshipIssuerNotAllowed` on line 10, `confirmationMissing` on line 10 |
| N12 | `paid` true on a cost with no date | One error on the block's line, `notAnOccurrence` |
| N13 | A block for a cost line that `addCost` rejected (an empty label) | One error, on that cost's line, `labelEmpty`. The request adds none |
| N14 | `hardshipRequest` left out of the values; and a request on a daily card minimum | The first is ok with no request. For the second `toReturnValues` has no `hardshipRequest` key |
| N15 | `returnLineNumbers(toReturnValues(reneeConfirmedSession))` | `{ timing: [], hardship: 11, next: 12 }` |
| N16 | `returnLineNumbers(toReturnValues(danaExampleSession))`, and the same for a values object with `hardshipRequest` left out | `{ timing: [], hardship: null, next: 13 }` for both |

### The sheets (`hardship-request.test.ts`, `week-sheet.test.ts`)

The footer in these rows is `{ siteUrl: 'https://site.invalid', printDate: '2026-12-02', versions: [] }`. The default wording is the record's.

| Row | Input or state | Expected outcome |
|---|---|---|
| Q1 | `hardshipRequestSheet(reneeDraftedSession, null, input)` | `kind` `hardshipRequest`, title `My card bill request`, `fictional` true (the four sessions stand on `reneeExampleSession`, which is an example), `pages` null, footer versions `[{ id: 'hardship-request', version: 1 }]`. Section ids in order: `request`, `terms`, `branches`, `questions`, `sources`, `notes`. None is `boxed` or `copyByHand` |
| Q2 | The `request` section of Q1 | `paragraph` `Official sources checked November 25 2026.`, then `fields` with `Status` a `tag` cell `DRAFTED`, `Bill` `Credit card minimum`, `Minimum due` `$40`, `Due on` `Day 9, Wed Dec 9`, then three paragraphs, the three lines of the default wording, with no reason paragraph |
| Q3 | The same with `wording` `{ text: 'First line\n\n  Second line  ', reasonId: 'incomeLower' }` | Two wording paragraphs, `First line` and `Second line`, then `Reason I may give: My income is lower than it was.` An unknown `reasonId` gives no reason paragraph. A text of only spaces gives no wording paragraph |
| Q4 | The `terms` section of Q1 | Heading `An offer is not effective relief`. The three `notReliefLines`. `fields`: `Proposed payment` `$15`, `Confirmed payment` `None yet`, `Confirmed from` `None yet`, `Confirmed through` `None yet`, `Confirmed on` `None yet`, `Fee or catch-up amount` `None reported`. Then `debtOwedNote` and `unknownTermsLine` as paragraphs |
| Q5 | The `branches` section of Q1 | Heading `What this does to my plan`. `fields` `With the original minimum`: `End of plan, Day 14, Mon Dec 14` a money cell `−$30 short`, `First short day` `Day 12, Sat Dec 12, −$10 short`. `fields` `If the issuer confirms my proposed payment`: `−$5 short` and `Day 14, Mon Dec 14, −$5 short` |
| Q6 | `reneeConfirmedSession` | `terms` rows: `Confirmed payment` `$15`, `Confirmed from` `Day 9, Wed Dec 9`, `Confirmed through` `Day 9, Wed Dec 9`, `Confirmed on` `Day 2, Wed Dec 2`. `branches` holds one `fields` block, `With the confirmed payment`, end `−$5 short`, first short day `Day 14, Mon Dec 14, −$5 short` |
| Q7 | `reneeConfirmedSession` with the status `refused` | The four confirmed rows read `$15 (not in effect)`, `Day 9, Wed Dec 9 (not in effect)`, `Day 9, Wed Dec 9 (not in effect)` and `Day 2, Wed Dec 2 (not in effect)`. `branches` holds `With the original minimum` end `−$30 short`, then the paragraph `The original minimum stays in my plan.` |
| Q8 | Confirmed with the through date unknown | The through row reads `I don't know`. The `branches` end is a money cell `−$5 short` with the line `does not include: the end date of the confirmed payment for Credit card minimum`, and the first short day text ends `(does not include: the end date of the confirmed payment for Credit card minimum)` |
| Q9 | Confirmed with one extra of $5 on Day 9 and one of an unknown amount and an unknown day | Two `Fee or catch-up amount` rows: `$5; Day 9, Wed Dec 9` and `I don't know; I don't know`. The end figure carries the line `does not include: a fee or catch-up amount for Credit card minimum, amount or date not known` |
| Q10 | Renee with cash $155, pending, proposed $15 (V9) | After the `If the issuer confirms my proposed payment` rows the paragraph `Nothing is left over at the end of this plan. A cost I have not listed would leave me short.` follows, and it does not follow the original minimum rows |
| Q11 | The `questions` section with `unknownTerms` all eight | A `table`, caption `Questions still unanswered`, columns `Question` and `What the issuer said`, eight rows in the order of `hardshipQuestionIds`, each the question text and a blank cell. With `['fees']` one row. With none, the paragraph `Every question has an answer.` |
| Q12 | The `sources` and `notes` sections | `sources` holds a `source` block with the label `CFPB payment difficulty guidance` and the PRD's first address, and the paragraph `You contact the issuer through its official channels. This site does not send or negotiate.` `notes` holds `writeIn` `The day I asked, and how:` with 1 line and `What the issuer said:` with 3 |
| Q13 | A session with no plan and no snapshot and a request on a once cost dated 2026-12-09; then the same session with a plan from 2026-12-01 and no snapshot | For both, `hardshipRequestSheet` has no `branches` section and `hardshipSummaryBlocks` holds the paragraph `Enter my balances to see what this does to my plan.` in place of the branch rows. `Due on` reads `Wed Dec 9, 2026` for the first and `Day 9, Wed Dec 9` for the second. `weekSheet` of either session is null, because it has no return values, so the paragraph never reaches a printed week sheet |
| Q14 | A withdrawn record passed as the register, a session with no request, a request on a cost that is gone | `hardshipRequestSheet` is null in each |
| Q15 | The status of each of the eight | The `Status` tag cell holds the word of `hardshipStatusWords`, and the sheet prints it in brackets |
| Q16 | A stale record at `2026-12-26` | `request` begins with the checked line, then the warning paragraph with `November 25 2026`. The rest of the text is unchanged |
| Q17 | Any request sheet | No function read a clock, the session is not changed, and the model holds no word of the typed wording outside the `request` section |
| Q18 | `hardshipSummaryBlocks` of `reneeDraftedSession` | Blocks in order: the `fields` `Card bill request`, three `notReliefLines` paragraphs, `debtOwedNote`, `unknownTermsLine`, the two branch blocks, and, because the fixture has no unknown term, the paragraph `Every question has an answer.` |
| Q19 | `weekSheet` of `reneeConfirmedSession` with sections `balances`, `costs`, `firstGap`, `requests`, `returnBlock`, `handwriting` | Section ids in order: `plan`, `balances`, `costs`, `firstGap`, `requests`, `returnBlock`, `handwriting`, a subsequence of the print order table. `requests` holds the summary blocks of Q18 for a confirmed request |
| Q19b | `weekSheet` of `reneeConfirmedSession` (a session with only a card bill request) with `requests` ticked | The `requests` section holds the hardship blocks of Q18 and no timing request block and no `weekClosing` paragraph |
| Q20 | `weekSheet` of Dana with `requests` in the sections | No `requests` section. The sheet equals the one without the option, section for section |
| Q21 | The `returnBlock` of Q19 | One numbered line `11` after the cost lines 9 and 10, with the label `Card bill request for line 10, Credit card minimum` and the value `Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: Day 2, Wed Dec 2; Reported fee or catch-up amount, and day: None; Questions still unanswered: None`. Then the unnumbered `Source versions` and `Check` rows. The number is `returnLineNumbers(values).hardship` |
| Q22 | `reneeReturnDay9EndSession` | Line 11 reads `Card bill request for line 10, Credit card minimum` and its value holds `Confirmed payment, and paid or not: $15 (paid)`. The check line reads `End of plan, Day 14, Mon Dec 14: −$5 short. First short day: Day 14, Mon Dec 14, −$5 short.` and is the line the session without the request gives |
| Q23 | `toPlainText` of the Q19 sheet with only `returnBlock` | The text holds the line `11. Card bill request for line 10, Credit card minimum: Status: [CONFIRMED]; ...` with the value of Q21, before `Source versions` and `Check` |
| Q24 | The part labels of Q21's value (`Status`, `Proposed payment`, `Confirmed payment, and paid or not`, `Confirmed from day`, `Confirmed through day`, `Confirmed on`, `Reported fee or catch-up amount, and day`, `Questions still unanswered`) | Equal, in that order, the blank week sheet's `Status` row and the seven rows of its block `If it is a card bill request`, so the blank sheet and the filled sheet agree |
| Q25 | Renee's week sheet with `requests` ticked and the footer versions `[{ id: 'hardship-request', version: 1 }]` | The `Source versions` row reads `hardship-request, version 1`. Dana's default sheet reads `None used on this sheet` |
| Q26 | `versionsText` of `[]`, of one version and of two | `None used on this sheet`; `<id>, version <n>`; the two joined by `; ` |

### Content (`hardship-content.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| M1 | `validateRegister()` with the shipped register | `[]` |
| M2 | The record `hardship-request` | `version` 1, `checked` `2026-11-25`, `owner` `project owner`, `withdrawn` false, `tier` `entryOnly`, `status` `directoryEntry`, `primarySource` `cfpb-payment-difficulty`, links as the Content table gives, in that order |
| M3 | The two addresses | Written as literals in the test: `https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/` and `https://www.consumerfinance.gov/consumer-tools/debt-collection/` |
| M4 | `hardshipTemplate('2026-12-02')` | A `ready` view, `warning` null, `cardLink` identical (`===`) to the record's first link, `helpLinks` identical to both, `sourceIndex` with the primary source first, eight questions whose ids equal `hardshipQuestionIds` in order, three reasons with the ids of the Content table |
| M5 | Day 30 and day 31 after the checked date (`2026-12-25`, `2026-12-26`) | Null warning, then the warning with `November 25 2026` and the text of the view unchanged |
| M6 | A withdrawn copy of the record | The `withdrawn` view with the notice, the source index and no questions. A register with no such record gives null |
| M7 | A planted record with a blank question, a missing link id in `helpLinks`, a bad address, a duplicate id | One problem each: `emptyText`, `linkMissing`, `badUrl`, `duplicateId` |
| M8 | Every text string of the record | Holds no digit |
| M9 | `debtOwedNote`, `notReliefLines`, `zeroBufferLine`, `unknownTermsLine` | Equal the literals of the Content table. `findBannedPhrases` finds nothing in any. The note holds `still owed` and `not forgiveness` and none of `forgiv` outside `not forgiveness` |
| M10 | The banned-phrase test row B15 of `banned-phrases.test.ts` | Walks the new record and strings and finds nothing |
| M11 | No text of the record says to acknowledge, answer or pay a bill | Checked with the B12 and B13 patterns and with the words `acknowledge`, `admit`, `settle` and `pay off`, none of which appears |
| M12 | The exports of `index.ts` | Include `hardshipTemplate`, `debtOwedNote`, `notReliefLines`, `zeroBufferLine`, `hardshipWordingMaxLength`, `hardshipWordingMaxLines`, and not `hardshipTemplateRecord` |
| M13 | `checkContent('2026-12-26')` and `('2026-11-20')` | As the Changed tests table says |
| M14 | `defaultWording` | Has three lines, is under `hardshipWordingMaxLength` characters and `hardshipWordingMaxLines` lines, and holds no name, phone or address |

### The screen's own words (`card-bill-words.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| U1 | Every string exported from `card-bill-words.ts`, and every sheet word of `hardship-request.ts` (`requestSheetTitle`, the three `branchHeadings`, `originalStays`, `noPlanYet`, `allAnswered`, `notInEffect`) | `findBannedPhrases` finds nothing in any, and none holds `http` or a typed value |
| U2 | The status labels the screen builds, `<tag> <meaning>` for the eight | Each is the literal `[DRAFTED] I prepared the questions. Nothing has been sent.` and its seven siblings, written in the test, and the tag in each is the one `hardshipTag` gives |

### The holder and the shell

| Row | Input or state | Expected outcome |
|---|---|---|
| H1 | `createCardBillHolder()` | `readDraft` and `readWording` are null and `holds` is false. After `writeDraft`, `holds` is true. After `drop`, both read null and `holds` is false |
| H2 | `writeWording` then `dropWording`; and `writeDraft` and `writeWording` then `dropWording` | `readWording` is null after `dropWording`. In the second case `readDraft` still holds the draft and `holds` is true |
| H4 | `dropWork` with all the holders after a draft and wording were held in the card bill holder | The card bill holder is empty; this is row DW3 of `memory.test.ts` |
| H5 | Every existing row of `leave-rules.test.ts` | Pass with no edit |
| H6 | The holder after an accepted `clear` through the Clear screen's `clearWork` | Both holders are empty |
| H7 | `buildSheet` with `{ kind: 'hardshipRequest', ref: null }`, `reneeDraftedSession`, and `held` `{ ...noHeld, hardshipWording: <a wording> }` | A sheet whose `request` section holds the wording lines |
| H8 | The same with a session that has no request | `sheetCanShow` is false and `build` returns null |
| H9 | `copyCanShow` for the request sheet | False |
| H10 | `buildSheet` for a week sheet with `requests` ticked and a hardship request | `weekSheetVersions` gives `[{ id: 'hardship-request', version: 1 }]`, and the footer versions are that list. With `requests` not ticked they are `[]` |
| H11 | The request sheet for a session with a plan and balances, and for one with neither, through `filled` of the preview | `filled` is true for the first (the `branches` section exists) and false for the second |
| H14 | Every existing row of `clear-work.test.ts` | Pass with no edit |
| H15 | The Clear screen with only the card bill wording held; and with only a request draft held (ticket 17's holder) | Each offers to clear, and `dropWork` empties both. Neither turns on the leave-page prompt |

### The entry screen (`entry-form.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| X1 | The draft of `reneeDraftedSession` with the card minimum's amount changed to `50`, submitted (a draft built by hand, because the locked row draws no amount control) | One error on `c:c2:label` with the message of the Entry screen section. The session is the same object |
| X2 | The same with the date changed; with the kind changed; with the issuer changed | The same error each time |
| X3 | The draft with the label changed to `Card minimum`, or the can-be-paid-by changed | ok. Ticket 18's rows L6 and L11 hold |
| X4 | `lockedByRequest(reneeDraftedSession)`, and `submitEntry` of the draft of `reneeDraftedSession` with `c2` taken out of it | `lockedByRequest` holds `c2` with the value `'hardship'`. `submitEntry` is not ok: `removeCost` is rejected with `costHasHardshipRequest` and the one error is on `c:c2:label`. The screen never builds such a draft, because it renders no `Remove` for `c2` (row J20), so the error is a backstop |
| X5 | A session with no plan and a request on a cost dated 2026-12-09, a draft with Day 1 `2026-12-10` | One error on `start` with the plan-start message of the Entry screen section |
| X6 | The same with Day 1 `2026-12-01` | ok. `setPlan` is accepted and the cost keeps its date |

### The screen in the browser (`e2e/card-bill-journey.spec.ts`)

Every state a row visits is checked with the accessibility fixture, with these labels: `card-bill/empty` (the form, J1), `card-bill/filled` (the request, J4, and the `other` state, J10), `card-bill/error` (J13 and J14), `card-bill/partial` (J27), `card-bill/outside-link` (the `help` state, J8), `card-bill/stale` (J12), `sheet/filled` and `sheet/after-print` (J15), `week-sheet/filled` (J22) and `enter/filled` (J20). The checks run at 320px, at 1280px and at 200 percent text, as the fixture does, and the rows are run at 360 by 740 for the layout.

| Row | Input or state | Expected outcome |
|---|---|---|
| J1 | From Start with nothing done: `Ask about a card bill`, then Renee's bill: `Credit card minimum`, `The card's issuer`, `40`, the date typed `2026-12-09` (no plan, so a `DateField`), `Cash only`, `Save this bill` | The heading `Ask about my card bill` is focused. The request state shows: the bill lines `Credit card minimum`, `Minimum payment due: $40`, `Due: Wed Dec 9, 2026`, the three lines of the default wording in the `TextArea`, `An offer is not effective relief`, the status `[DRAFTED] I prepared the questions. Nothing has been sent.` chosen, the eight topic boxes ticked, and `Enter my balances to see what this does to my money picture.` |
| J2 | After J1: choose `[PENDING] The issuer said it is considering my request.`, press `Save my answers`, then `Enter money and costs`: Day 1 left at 2026-12-01, cash `150`, `No card`, a cost Essentials `10` every day from Day 1 through plan end, `Cash only`, and Review | The money picture shows `−$30 short` at the end and `Day 12, Sat Dec 12` with `−$10 short` (Renee, original and pending). Day 9 end $20 |
| J3 | After J2: press Back twice (the picture to the entry screen, then to Ask about my card bill) | The request state shows with the status `[PENDING]` chosen and one branch row, `With the original minimum`, end `−$30 short`. The second row is not there, because the proposed payment is still blank |
| J3b | After J3: type `15` for `Payment I will ask for`, press `Save my answers`, then `Show my money picture` | The branch rows now hold a second row, `If the issuer confirms my proposed payment`, end `−$5 short`, `First short day: Day 14, Mon Dec 14, −$5 short`. The picture is unchanged: it still reads `−$30 short` at the end |
| J4 | After J3b: press Back to the card bill screen, choose `[CONFIRMED] The issuer confirmed the payment and its dates.`. The confirmed fields appear. Type `15`, pick `Day 9, Wed Dec 9` for `Starting on` and for `Through`, press `Save my answers`, then `Show my money picture` | The picture shows `−$5 short` at the end and `Day 14, Mon Dec 14` with `−$5 short`. The card bill screen shows `debtOwedNote` and `With the confirmed payment`. This and J2 are the two Renee rows |
| J5 | After J4: press Back to the card bill screen, choose `[REFUSED] The issuer said no.` and press `Save my answers`, then `Show my money picture` | `foodHelpLine` and the button `Start food assistance` show. The picture is back to `−$30 short` and the Day 12 first short day. The confirmed fields are hidden and the confirmed terms are still stored (row T12) |
| J6 | After J5: press Back to the card bill screen and press `Start food assistance` | The route chooser `Choose my assistance route` is shown. The session is kept |
| J7 | The loaded Renee example: Start, `Try a fictional example`, `Load Renee's example`, `Back to start`, `Ask about a card bill` | The strip reads FICTIONAL. The form is open and holds the example's bill: kind `Credit card minimum`, issuer `The card's issuer`, amount `$40`, the day `Day 9, Wed Dec 9`, `Cash only`. `Save this bill` opens the request, and the picture still reads `−$30 short` |
| J8 | A bill of kind `Credit card minimum` with `Someone else` as the issuer, and then `I don't know` | The `help` state: `notOriginalLine`, the heading `Official help with this bill`, the lines, two links `CFPB payment difficulty guidance (opens the official site in a new tab)` and `CFPB debt collection help (opens the official site in a new tab)`, and `Change my answers`. No `TextArea`, no print button |
| J9 | Kinds `Debt with a collector` and `Court-ordered payment`, and `Old or dormant debt` and `Not sure` | Each shows `notCurrentLine` and the two links, keeps its amount and date in the bill lines, and shows no instruction to acknowledge or pay |
| J10 | Kind `Another bill`, amount `20`, a date, `Cash only` | The `other` state: `Questions to ask about this bill`, its intro, the five questions as a list, `Change my answers`, and no link on the page |
| J11 | `Change my answers` in the help state, then the kind `Credit card minimum` and issuer `The card's issuer`, `Save this bill` | The same cost is edited (it keeps its id) and the request opens |
| J12 | The clock at 2026-12-26 noon, the form saved | The warning `These links and questions were last checked on November 25 2026. That is more than 30 days ago. The official pages may have changed.` shows below the checked line in bold, and every other text is still shown |
| J13 | Press `Save this bill` with nothing chosen | The form stays. `Choose what kind of bill this is.` shows beside the kind, the summary reads `1 thing to fix. Nothing was saved yet.`, focus moves to the first radio of the kind, and nothing else is cleared |
| J14 | A confirmed save with an empty payment | `Enter the confirmed payment.` shows beside the payment, focus moves there, and the other typed values stay |
| J15 | Press `Print questions and terms` on a saved request | The sheet preview opens with the title `My card bill request`, the `request`, `terms`, `questions`, `sources` and `notes` sections, the footer `Versions: hardship-request v1` and `Self-prepared and user-reported`. Print is called once. The after-print line reads `If nothing printed, your work is still here.` The session is kept |
| J16 | J15 with the print cancelled | Same: the stub returns, the neutral line shows, the session and the request are kept |
| J17 | J15 for Renee with a plan and balances | `lockDayOne` ran before the print call: the plan's Day 1 on the entry screen is fixed with `These dates are fixed because a sheet was printed with them.` A request sheet typed with no plan locks nothing |
| J18 | A request typed with no plan and no balances is printed | The sheet has no `branches` section and prints `Wed Dec 9, 2026` for the date |
| J19 | Type wording `Please call me on weekdays`, choose the reason `My income is lower than it was.`, press Back from the preview | The `TextArea` holds the wording and the reason is chosen. The `textarea` has `rows` 6, `maxlength` 600, `autocomplete` off and `spellcheck` false, and typing 601 characters keeps 600, and typing a 13th line keeps 12 lines (no message shows). Typed text that was never saved survives Back and Forward and is gone after a `pagehide` and `pageshow` with `persisted` true and after `Clear my work now` |
| J20 | The entry screen after a request exists | The Credit card minimum row shows `lockedNote` and a button `Open Ask about my card bill` (accessible name `Open Ask about my card bill for Credit card minimum`), has no `Remove` button and has no amount, date, kind or issuer control. `Change` is there, and the label and the way to pay can be edited and saved. The button opens Ask about my card bill, which shows the request |
| J21 | `Remove this request`, then `Keep it`; then `Remove this request`, `Yes, remove it` | `Keep it` restores the button and focuses it. `Yes, remove it` shows the form with the bill's values and focus on the kind. The money picture is the original's. The bill stays on the entry screen |
| J22 | My week sheet for Renee with a request | The box `Requests and their terms` is ticked, directly after `First gap and payment restrictions`, with the others of ticket 23. The preview holds the section `Requests`. The copy-by-hand view holds line 11 of row Q21 |
| J23 | My week sheet for Dana, who has no request | The box is not shown, and the sheet is the same as before |
| J24 | `Ask about a card bill` is shown on Start in list order | It sits third, as `startEntries` says. The earlier keyboard rows that tab from Start still reach their targets. Rows S1 and S17 of `start.spec.ts` list `Ask about a card bill` after `Start food assistance`, and S17's loop gains `['Ask about a card bill', 'Ask about my card bill']` |
| J25 | Renee typed from Start with the minimum marked `Needs a bank or another way`, then on the entry screen cash `150`, a card of `50` marked `Available`, and Essentials `10` every day, `Cash only`, and Review | The picture shows `$20` at the end of the plan with the line `payment method unresolved: Credit card minimum`, lists Credit card minimum under `Payment method unresolved`, and its cash pocket stays complete (E5) |
| J26 | Renee with a request: choose `[CONFIRMED]`, payment `15`, `Starting on` `A date outside the plan` with `2026-12-15` typed in `Date it starts`, `Through` `A date outside the plan` with `2026-12-21` typed in `Last date`, save, `Show my money picture` | The picture reads `−$30 short` at the end and `Day 12, Sat Dec 12` with `−$10 short`, and Day 9 is still $20 (E6) |
| J27 | Status `[CONFIRMED]` saved with `Through` set to `End date not known`, on Renee with a plan and balances | The effect row `With the confirmed payment` shows `−$5 short` with the line `does not include: the end date of the confirmed payment for Credit card minimum` (T8). The screen is in the state `partial` |
| J28 | Renee typed as in J1 and J2 but with cash `155`, status `[PENDING]`, `Payment I will ask for` `15`, saved, then `Show my money picture` and Back | The effect block shows the row `With the original minimum` with `−$25 short` and `First short day: Day 12, Sat Dec 12, −$5 short`, and the row `If the issuer confirms my proposed payment` with `$0` and `First short day: none inside this plan`, and the line `Nothing is left over at the end of this plan. A cost I have not listed would leave me short.` appears once, after the second row only (E8). The picture is unchanged by the request: it reads `−$25 short` at the end |
| J29 | Status `[CONFIRMED]` on Renee with a plan: payment blank, `Starting on` left at `Choose a day`, `Through` set back to `Choose a day` (it starts at `End date not known`), `Confirmed on` left at `Date not known`, one extra added with its amount blank and its day left at `Choose a day` (a new extra starts so), then `Save my answers` | Five errors, each beside its field with the message of rows T4, T5, T6 and T10 and T11, in screen order (`Enter the confirmed payment.`, `Choose the day the confirmed payment starts.`, `Choose the last day, or choose End date not known.`, `Enter the amount, or choose I don't know.`, `Choose the day, or choose Date not known.`). The summary reads `5 things to fix. Nothing was saved yet.`. Focus is on the first field with an error, the confirmed payment, and everything typed is kept. Each error is gone when its own field changes. `a11y.check('card-bill/error')` passes |
| K1 | The request state, no plan, at 360px, by the keyboard alone: the distinct stops from the heading | `Remove this request`, `Amount in dollars`, `I don't know`, `What I will say or write`, `I would rather not give a reason`, `[DRAFTED] I prepared the questions. Nothing has been sent.`, `Dates`, `Required payments`, `Interest`, `Fees`, `Restrictions`, `Credit reporting`, `Later catch-up terms`, `Confirmation`, `Add a fee or catch-up amount`, `Enter money and costs`, `Print questions and terms`, `Save my answers`, `CFPB payment difficulty guidance (opens the official site in a new tab)`, `Back to start`, `Clear my work`, `Blank sheet to print`, `About and limits`. Every stop has a ring. WebKit uses Alt+Tab |
| K2 | J1, J2 and J4 by the keyboard alone at 360px | Every control is reached and used, the radio groups with the arrow keys, and the picture shows `−$5 short` at the end |
| L1 | `linksFor('request', view)`, `linksFor('help', view)`, `linksFor('form', view)`, `linksFor('other', view)` | Identical (`===`) to the record's link objects: the first is `[cardLink]`, the second `helpLinks`, the others `[]`. No other function in the screen builds a link |
| L2 | Every `a[href]` in the states `form`, `request`, `help`, `other`, the stale state and the preview | The `href` set of each state is exactly the addresses that `linksFor` gives for it, and every `href` is in `registerAddresses()`. Each link is directly followed by one `Link not working?` line, so the state `request` shows one and the state `help` shows two. `form` and `other` have none. Each link has `target` `_blank`, `rel` `noopener noreferrer` and no query. `SourceIndex` writes the same addresses out |
| P1 | Dana's filled week sheet, default sections | 4 pages, as before |
| P2 | Renee's example with a request, the default sections and `Requests and their terms` ticked | At most 5 pages. The Done note records the count |
| P3 | The request sheet of Renee with the default wording and eight questions | At most 2 pages, with no table row, section or word split across pages. A second case prints the longest allowed wording, 12 lines of 49 characters each (588 characters and 11 line breaks, 599 in all), and is also at most 2 pages |
| P4 | The request sheet in print media at letter size | The strip and the footer are present, the footer holds `Self-prepared and user-reported` and `Versions: hardship-request v1`, and nothing depends on colour |
| Z19 | The seeded journey | As the Seeds section says. The guard reports no request beyond same-origin static GETs, no storage write, the origin as the address, and no seed in `history.state` or the title |

## Not in this ticket

- The money picture does not name the request, and no button on it opens this screen. A person reaches the screen from Start, from the entry screen's `Open Ask about my card bill`, or with Back.
- A request sheet for a timing request, the timing request's lines and the screen `request` are ticket 17's. The requests section is shared: this ticket writes the hardship blocks.
- The next official step is ticket 22's. This ticket creates `versionsText` and the `Source versions` row's reading of the footer list. Ticket 22 appends the route versions of the records it chooses to that list.
- Re-entry of the request block from paper is ticket 27's. It fills its form field by field and never parses the copy-by-hand text.
- What happens to an unpaid past minimum at an update, and the question for a saved withdrawal dated on the day of a new count, are ticket 26's. `replaceSnapshot` is unchanged.
- The withdrawn state of the template in a browser is ticket 29's second export. Row M6 covers the view in a unit test.
- Where the card guide's questions go is ticket 20's. It adds its own holder to `dropWork`.

## Readings

The spec, the PRD, the design and the owner's decisions do not settle these. The ticket is built on the default. The owner can confirm or change any of them before the ticket is claimed.

| Id | Choice | Default taken |
|---|---|---|
| A1 | Where the bill is typed | On this screen, with a fixed label for each kind. No label is typed, so no name can enter a label. The Enter screen can still edit the label |
| A2 | One screen for the form and the request | One screen, with four states from the session: `form`, `request`, `help`, `other`. Saving the bill moves a card minimum of the original issuer into `request` |
| A3 | Which bill the screen picks | The rule under Which bill the screen shows. A second bill is entered on the Enter screen. A daily card minimum is not offered the request, because a request names one occurrence |
| A4 | How a bill that cannot use the wording is kept | As a cost, so it stays in the money picture as the person entered it. The screen never tells the person to acknowledge, answer or pay it |
| A5 | `otherBill` | General questions only, with no link and no printed sheet, until the owner names a source (Open Points) |
| A6 | The status of the new record | `directoryEntry` at tier `entryOnly`, because it carries no local step or rate. A stale record keeps its text and adds the warning. The owner can raise it to `currentGuidance` when the sources are confirmed |
| A7 | The checked date of the record | 2026-11-25, the PRD's date, until the owner stamps it |
| A8 | The generic reasons | Three: `My income is lower than it was.`, `My income has not started yet.` and `I have an unexpected cost.`, with the choice `I would rather not give a reason`. The owner reads them at the gate |
| A9 | The default wording, the three intro lines and the eight questions | As the Content table writes them. They name no fee, deadline, office or phone. The owner reads them at the gate |
| A10 | Where the typed wording and the reason are kept | In a holder in memory, never in the session, so the session keeps the types frozen in ticket 03. They reach the paper through the preview only, and the copy-by-hand view and the return values never hold them |
| A11 | The wording of a zero buffer | `Nothing is left over at the end of this plan. A cost I have not listed would leave me short.`, after a branch whose end is exactly $0. It does not say safe or covered |
| A12 | What the worked branch shows | The end figure and first short day with the original minimum and, for a request with no answer, as if the issuer confirmed the proposed payment on that one occurrence. It is a scenario from the person's own number, and nothing is inferred from the two minimums. It is not shown for refused and no answer |
| A13 | Which statuses have a worked branch | `drafted`, `asked`, `pending`, `offered` and `accepted`. An offer or an acceptance is still not effective, so each keeps the original minimum as the figure that counts |
| A14 | Confirmed terms hidden under another status | The confirmed fields show only for status Confirmed. For any other status the stored confirmed terms are kept untouched and printed with `(not in effect)`. A change typed in them and not saved is not kept when the status moves |
| A15 | Removing a request | A two-step confirmation on the screen, because it clears the typed terms. The bill stays |
| A16 | Which fields the unknown-terms list holds when a request is created | All eight, in the order of `hardshipQuestionIds`. Each is unticked when the person has an answer |
| A17 | A request sheet fixes Day 1 | Yes, when it carries the branches, because it prints the plan's days and end. Owner decision 7 is written for the week sheet; the same reason applies |
| A18 | The footer version and the `Source versions` row | The footer lists `hardship-request` for the request sheet and for a week sheet that prints the requests section. The row `Source versions` lists the same versions as the footer (`hardship-request, version 1`), through `versionsText` |
| A19 | The print-or-copy line before a link with no plan | Not shown, as owner decision 10 says (a plan and balances). Ticket 23's sentence about extending it to work with no plan is replaced by that decision |
| A21 | The ticket's blockers | 15, 16, 17 and 18. Ticket 16 is added because both tickets change `return-values.ts` and `apply.ts`'s cost lock. Ticket 17 is added because this ticket reuses its `TextArea`, `focusField`, request holder and `dropWork`, `HeldInputs`, requests section and box, locked-cost mechanism, `returnLineNumbers`, record union, `TemplateHead`, `isStale` and `links.ts` |
| A22 | The locked cost on the entry screen | `Remove` is not shown for it, a fixed note and a button that opens this screen are, and its amount, date, kind and issuer controls are not drawn (a draft built by hand with a change is refused beside the label, rows X1 to X4). The label, the way to pay and the paid marks stay free, as ticket 18 says |
| A23 | The seeds | Four amounts (`318.24`, `142.65`, `227.18`, `605.37`) and one text (`SEED-BILL-V6`), one for each new typed value. Their cents forms are five digits so a build number is not likely to match them |
| A24 | `holdsWork` and the leave prompt | A card bill draft or wording makes the Clear screen offer to clear, like the entry draft and a request draft. It does not turn on the browser's leave prompt, as the owner decided for unreviewed typing |
| A25 | A request typed with no plan | Allowed, as the spec says. The dates print with the year, there is no worked branch, and entering balances later fills the plan. A bill dated before the later Day 1 is explained on the entry screen |
| A26 | The two CFPB links | Both the PRD's. The Equifax forbearance page the PRD also lists is not an official source and is not linked |
| A27 | The five general questions for another bill, and the two lines of the help block | Written out in the Content table. They name no fee, deadline, office or phone, and the help block says only that the Bureau publishes official guidance, which the two page titles support. The owner reads them at the gate |
| A28 | The order of the reason choices | `I would rather not give a reason` first, then the three reasons in record order. The first is chosen when the screen opens |
| A29 | What a status change does to typed confirmed fields | Choosing a status puts the four confirmed fields back to the saved values and leaves the proposed payment, the extras and the unanswered questions as typed |
| A30 | How a missing proposed payment reads on paper | `Not entered yet` on the request sheet and the week sheet's requests section. In the return block it is written as `I don't know`, because paper has no way to say not entered. `I don't know` is also what part 2 of the numbered return line reads for a missing proposed payment |
| A31 | The labels of the typed dates outside the plan | `Date it starts`, `Last date`, `Date confirmed` and `Date it is due`, with a fixed hint `Leave this empty if I do not know the date.` where an unknown date is allowed and no plan exists |
| A32 | How a typed input reaches `buildSheet` | As an optional field of ticket 17's `HeldInputs` (`hardshipWording`), not as a parameter |
| A34 | The accessible name of the open button on a locked bill | `Open Ask about my card bill for <label>`, a fixed string, because several controls would share one name otherwise |
| A35 | How the card bill request prints in the return block | One numbered line of eight labelled parts, using the labels of the blank week sheet's rows for a card bill request, after any timing request lines and before any action lines |

## Comments

- Deferred 2026-12-03: the owner cut this ticket for now to reach the Dec 10 end ("approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."). Its acceptance check reads unverified at Gate 3 until it is built.
- Done 2026-12-10: Built in two steps on `second-build` (`1857de4` Step 1, `7c27b5d` Step 2). Review: PASS (independent Tier 2 review `3ca04464`, 0 blockers; 4 non-blocking nits noted). Owner approvals applied on 2026-12-10: four `wording-audit-3f` UI wording updates (`Keep this bill`, `Keep my answers`, `These figures use the answers last kept.`, `This did not work. Check this part and try again.`), Resume Code v1 frozen (`encodeResume` refuses `hardshipRequest !== undefined`), Ticket 64 counted-pay disclosure on `CardBill`, `hardshipRequestSheet`, and `week-sheet.ts`, `FIRST_LOAD_LIMIT_BYTES` raised to `330,000` (measured `327,117 B` gzip), and `P3` longest-wording (12 lines × 49 chars = 599 chars) cap approved at 3 pages (default wording stays at 2 pages, 12pt print type, unsplit sections, zero cut text). Row coverage: `src/packages/domain/words.test.ts` (HW1–HW8), `src/packages/domain/hardship-branch.test.ts` (V1–V9), `src/packages/domain/return-values.test.ts` (N1–N16), `src/packages/content/hardship-content.test.ts` (M1–M14), `src/packages/content/route-content.test.ts` (RG1, RG9, RG10, RG11), `src/packages/sheets/hardship-request.test.ts` (Q1–Q18), `src/packages/sheets/week-sheet.test.ts` (Q19, Q19b, Q20–Q26), `src/ui/shell/card-bill-slot.test.ts` (H1, H2, H6), `src/ui/shell/memory.test.ts` (DW3/H4), `src/ui/screens/card-bill/card-bill-words.test.ts` (U1, U2), `src/ui/screens/card-bill/card-bill-state.test.ts` (S1–S12, L1), `src/ui/screens/card-bill/card-bill-form.test.ts` (B1–B18, T1–T20, E1–E8), `src/ui/screens/preview/build-sheet.test.ts` (H7–H11), `src/ui/screens/clear/clear-work.test.ts` (H14, H15), `src/ui/screens/enter/entry-form.test.ts` (X1–X6), `e2e/card-bill-journey.spec.ts` (J1–J29 incl. J3b, K1, K2, L2, P1–P4; PDF pages measured: P1 Dana 4 no-code / 5 default with resumeCode, P2 Renee 5, P3 request sheet 2 default / 3 longest 599-char wording), `e2e/privacy-guard.spec.ts` & `e2e/support/seeded-journey.ts` (Z19, G28 +5 seeds), `e2e/start.spec.ts` (S1, S17, S21, S24). Full `vp run check` passed 9/9: lint 712 formatted / 647 files clean, 202 unit files (3,568 passed, 4 skipped, 1 todo), 327,117 B gzip (32 export files), Chromium 1,516 passed (7 skipped), WebKit 1,479 passed (44 skipped), a11y coverage verified. Unverified in browser until Ticket 29: `card-bill/withdrawn` (proved at unit seam in M6; second export built in Ticket 29). Open owner source-read in Ticket 32: `hardship-request` checked date stays `2026-11-25`.
