# 20: Release-card and banking guide

**What to build:** Start now shows Check release-card terms, and it opens two screens. Get my remaining balance holds questions to ask a card company about getting a release card balance back, one question the person can reword, two reviewed program examples (JPY8 and Release Pay) with their issuer, scope, agreement, source and checked date, and a plain statement that a pending check is not money they can use. Do I want a bank account? says an account is optional and separate from this site, lists the comparison questions, and links the CFPB checklist and the Bank On directory. Each screen prints its own part of the guide on ticket 09's layout, and the two parts are also optional sections of the week sheet, off unless ticked. The guide opens no account, closes no card and starts no transfer. It recommends no order for taking money out, promises no fee waiver and guarantees no approval. Past 30 days from its checked date the guide shows a warning, and a stale example shows the warning and its official source in place of its terms. An example marked historical lead, unknown or conflict shows its questions and its source and no terms. Nothing the guide says reaches a calculation.

**Blocked by:** 07, 09, 17, 18, 19

**Status:** done

**Phase:** 3

**Verify:** 2

**Claimed by:** claude@local, 2026-12-10

**Baseline:** 5952d2ce0b713eeba1b24ebe34e60b179d9cd9e5

**Decision references:** spec: Revised Plan; Content register (the record rules, the two card examples, freshness, the banned-phrase test, the last bullets on fields and official URLs); Sheets and print (the sheets list, the week sheet's sections, the off-unless-selected sections); Module layout (`cardGuide(today)`, frozen contracts and what counts as an addition); Privacy by construction (the seeded journey); PRD: "See what money can be used" (the release-card paragraphs), FR01, FR03 (a pending request, transfer or unusable check adds no cash), FR10, AC10 (stale and conflicting fees, a same-state or same-brand mismatch), AC11. `DESIGN.md`: Words; Screens (Get my remaining balance, Do I want a bank account?, sketch w6); States (Empty, Filled, Stale content, After print, Outside link); Print; Interaction and accessibility. `.agents/rules/product-invariants.md`: 1, 2, 5, 7. `.agents/rules/authored-content.md`: 1 to 7. Ticket 07: the register, `ExternalLink`, `SourceIndex`, the banned-phrase test. Ticket 09: `SheetModel`, `SheetView`, the preview. Ticket 23: `weekSheet`, the My week sheet screen. Tickets 17 and 19: the pieces listed under Pieces from earlier tickets.

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The register this ticket extends is the one tickets 40 and 17 leave: the California records, `somewhere-else`, `timing-request` and `hardship-request`. Nothing else in this ticket names a record that is removed.
- Rows that count the register's records or list its ids (the box on the register and row R1) are rewritten in place. A row that fixes a clock reads a date on or after `2026-12-03` when it reads the shipped register.

- [x] `cardGuide(today, from?)` exists in `src/packages/content/card-guide.ts` with the signature and rules in the Functions section, and `index.ts` exports it with the new strings and types.
- [x] The register appends three records after the 62 it holds (`california`, the 58 California counties, `somewhere-else`, `timing-request` and `hardship-request`), in this order: `card-guide`, `jpy8`, `release-pay`. It then holds 65: `california`, the 58 California counties, `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay`. The three new records are value for value as written under The records. Each has id, version, owner, primary source, checked date, review status, applicability and tier. Each example starts as current guidance, checked `2026-11-25`.
- [x] Card examples hold no number but `version`. No fee, rate or amount from content can reach a calculation, and `src/packages/content/` imports nothing from `domain`.
- [x] No place or brand input selects an example. `cardGuide` takes a date and a register and nothing else. Both examples are shown as examples, each with its issuer, scope, agreement, source and checked date.
- [x] An example whose status is `historicalLead`, `unknown` or `conflict` shows its notice, its questions and its official source and no terms. A stale example shows the warning and its official source in place of its terms and its questions. The guide's own question list keeps its text when stale and adds the warning. Day 30 after the checked date is current and day 31 is stale.
- [x] The JPY8 example keeps the before-use provision and the cancellation provision apart, as the PRD words them. It names no branch and no request-by-mail procedure.
- [x] The Release Pay example links the official Release Pay address that the PRD gives and lists delivery, bank, verification and timing questions. It does not say a request can be mailed.
- [x] The question for unknown terms is a text area that starts as `How can I get my entire remaining balance without issuer fees?`. It is held in memory only, survives Back and Forward, and is dropped when the document is left, when a stored copy of the page is restored, and when `Clear my work now` is accepted. A held question makes the Clear screen offer to clear, as any holder of unsaved typing does.
- [x] The balance screen says a pending request, transfer or unusable check adds no cash, recommends no order for taking money out and promises no fee waiver. The bank screen says an account is optional and separate from this site, lists the eight comparison topics the PRD names, links the CFPB checklist and the Bank On directory through `ExternalLink`, and makes no approval promise.
- [x] `card-guide` and `bank` are registered screens with the titles and bodies in the Screens section. Start shows `Check release-card terms` after `Ask about a card bill` and before `Try a fictional example`. The entry already exists in `src/ui/screens/start/start-entries.ts` (id `card-terms`, label `Check release-card terms`, description `Balance-return options and bank-account questions.`, `to: 'card-guide'`) and is shown once the screen is registered. That file is not changed.
- [x] `cardGuideSheet` and the two week sheet sections follow The sheets section. The balance part prints on at most 4 pages, the bank part on at most 2, and a Dana week sheet with both new sections ticked on at most 7. With neither ticked the week sheet is the one ticket 23 shipped, on at most 4 pages. These are the caps in the table under Page caps. No row asserts a cap for a combination of this ticket's boxes with another ticket's box. If a measured count is over its cap, the ticket stops and asks the owner and cuts no authored text.
- [x] Printing a guide part does not lock the plan dates. Printing a week sheet does, as before.
- [x] Every address on a screen or sheet of this ticket comes from a register link object. No address is typed under `src/ui/` or `src/packages/sheets/`, tests there included, because the static ban B38 flags any `https:` outside `src/packages/content/`. Tests in those folders read each address from `register`. A test proves the sheet addresses are register addresses (row P9), and rows B4 and B10 prove that every outside `href` on the two screens is in `registerAddresses()`.
- [x] `card-evidence` (file `src/packages/content/card-evidence.test.ts`) and `card-guide` (file `e2e/card-guide.spec.ts`) pass in `vp run check`, with the unit files and edited suites named in Target files.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] The seeded journey in `privacy-guard` types the new seed `SEED-ASK-M9` into the question and still passes. The seed list and its pinned forms are updated.
- [x] Expected values in tests are literals from the PRD, from this ticket's strings or plain sums of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. The only existing expectations this ticket edits are the ones listed under Changes to existing tests.
- [x] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. Every change to an earlier file is an addition, apart from the expected-value edits listed under Changes to existing tests. If a row cannot pass without a rename, a removal or a change of meaning, the ticket stops and asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Holds |
|---|---|
| `src/packages/content/types.ts` | Changed: `CardGuideRecord`, `CardExampleRecord`, `Provision`, the views, five new `Problem` kinds. `ContentRecord` gains `| CardGuideRecord | CardExampleRecord` |
| `src/packages/content/card-guide-strings.ts` | New: the fixed strings under Words |
| `src/packages/content/card-guide.ts` | New: `cardGuide` |
| `src/packages/content/records/card-guide.ts`, `records/jpy8.ts`, `records/release-pay.ts` | New: the three records |
| `src/packages/content/register.ts` | Changed: the three records are appended |
| `src/packages/content/validate-register.ts` | Changed: two cases, `cardGuide` and `cardExample`, added to the `switch` that ticket 17 created |
| `src/packages/content/index.ts` | Changed: re-exports `card-guide.ts` and `card-guide-strings.ts`. It still leaves out `banned-phrases.ts` and the three record files |
| `src/packages/content/card-evidence.test.ts` | New: unit suite `card-evidence`, rows E1 to E7, U1 to U13 and V1 to V4 |
| `src/packages/content/route-content.test.ts` | Changed: the edits under Changes to existing tests |
| `src/packages/sheets/card-guide.ts` | New: `cardGuideSheet`, `balanceQuestionsSection`, `bankQuestionsSection`, `printedQuestion`, `GuidePart`, `GuideInput` |
| `src/packages/sheets/card-guide.test.ts` | New: rows P1 to P12 |
| `src/packages/sheets/week-sheet.ts` | Changed: two section ids, the optional `guide` option |
| `src/packages/sheets/week-sheet.test.ts` | Changed: rows K1 to K6 added |
| `src/packages/sheets/index.ts` | Changed: re-exports |
| `src/ui/parts/sheet-view.tsx` | Changed: which sections may break between rows |
| `src/ui/shell/question-slot.ts`, `question-slot.test.ts` | New: the question holder, row Q1 |
| `src/ui/shell/memory.tsx` | Changed: adds `question` to `WorkHolders` and to `dropWork`, and `useGuideQuestion` |
| `src/ui/shell/memory.test.ts` | Changed: row DW4 added |
| `src/ui/shell/screens.ts` | Changed: registers `card-guide` and `bank` |
| `src/ui/shell/resolve-entry.test.ts` | Changed: the edit under Changes to existing tests, and row Q10 |
| `src/ui/screens/clear/clear.tsx`, `clear-work.test.ts` | Changed: the `other` argument that tickets 17 and 19 give `holdsWork` (`request.holds() || cardBill.holds()`) gains `|| question.holds()`. Row Q11 |
| `src/ui/screens/card-guide/card-guide.tsx`, `bank.tsx`, `example-block.tsx`, `card-guide.module.css` | New: the two screens and the example block |
| `src/ui/screens/card-guide/guide-question.ts`, `guide-question.test.ts` | New: the two question helpers, rows Q4 and Q5 |
| `src/ui/screens/preview/build-sheet.ts`, `build-sheet.test.ts`, `preview.tsx` | Changed: build the `cardGuide` kind and the guide sections, add the field `guideQuestion` to `HeldInputs`, add the guide clause to `weekSheetVersions`, read the held question. Rows Q6 to Q9 and Q8b |
| `src/ui/screens/week-sheet/section-options.ts`, `section-options.test.ts` | Changed: two more entries in `SECTION_OPTIONS`, and rows SO1, SO2 and SO5 of ticket 17 read eight entries |
| `e2e/card-guide.spec.ts` | New: browser suite `card-guide`, rows B1 to B15 and B17 to B20 |
| `e2e/start.spec.ts`, `e2e/seeds.ts`, `e2e/privacy-guard.spec.ts` | Changed: the edits under Changes to existing tests, and the seeded journey step |

## Pieces from earlier tickets

This ticket builds none of these. It uses each as the named ticket wrote it.

| Piece | Ticket | Used for |
|---|---|---|
| The register, `ExternalLink`, `SourceIndex`, the banned-phrase test, `routes` | 07 | The records, every outside link, the strings walk |
| `SheetModel`, `SheetView`, the preview | 09 | Every guide sheet |
| `ContentRecord` as a union, the `validateRegister` switch, `isStale` in `dates.ts`, `linkOf` and `sourceIndexOf` in `links.ts`, `TemplateHead` | 17 | The two new record kinds and their views |
| `TextArea` in `src/ui/parts/text-area.tsx` | 17 | The question field, used as it is |
| `WorkHolders` and `dropWork` in `memory.tsx`, `memory.test.ts` rows DW1 and DW2, and `holdsWork(session, draft, other)` in `clear-work.ts` | 17 | The question holder joins the drop |
| `HeldInputs` and `noHeld` in `build-sheet.ts` | 17 | The held question |
| `SECTION_OPTIONS`, `sectionOptionsFor` and `startSectionsFor` in `section-options.ts` | 17 | The two new boxes |
| The `other` argument in `clear.tsx` (its term `cardBill.holds()`), `versionsText` and `noVersionsText` in `week-sheet.ts`, `filled` in `preview.tsx`, `e2e/support/register-addresses.ts`, the Start entry `Ask about a card bill`, the screen `card-bill` and the private `weekSheetVersions` in `build-sheet.ts` | 19 | The Clear screen, the `Source versions` row, the print lock rule, the address proof, Start and the registered screens lists, and the footer versions |
| The fixture session `reneeDraftedSession` | 18 | Row Q8b |
| `weekSheet`, the My week sheet screen | 23 | The two optional sections |

## Words

The fixed strings, exported from `src/packages/content/card-guide-strings.ts` so the banned-phrase test reads them. `{date}` is replaced with `longDate(checked)`. Existing constants such as `checkedLine`, `sourcesHeading` and `linkNotWorking` are reused and not repeated here. The record text is under The records.

| Constant | Text |
|---|---|
| `cardGuideTitle` | `Get my remaining balance` |
| `bankTitle` | `Do I want a bank account?` |
| `aboutGuideHeading` | `About this guide` |
| `termsHeading` | `Find my terms` |
| `questionLabel` | `My question for my card company` |
| `questionHint` | `You can change the wording. It prints as you write it. Do not type your name, a card number or an ID number.` |
| `questionRowLabel` | `My question` |
| `questionMaxLength` | the number `200` (not a string) |
| `questionMaxLines` | the number `12` (not a string) |
| `asksHeading` | `Ask which of these apply` |
| `agreementsLine` | `To read an agreement for yourself, start with this directory.` |
| `examplesHeading` | `Two examples, with their sources` |
| `examplesIntro` | Two lines: `These are two examples only. They do not say which terms your card has.` / `No place or brand name picks an example for you. Check your own agreement first.` |
| `exampleHeadingPrefix` | `Example: ` (with the space) |
| `exampleQuestionsHeading` | `Questions for this example` |
| `exampleRowLabels` | `{ issuer: 'Issuer named in the source', scope: 'Scope', agreement: 'Agreement', checked: 'Checked' }` |
| `agreementNotNamed` | `Not named in the source this site uses.` |
| `agreementMissing` | `{ both: 'Version and date not recorded here.', version: 'Version not recorded here.', date: 'Date not recorded here.' }` |
| `pendingHeading` | `A pending check is not money I can use` |
| `bankHeading` | `Questions to ask about an account` |
| `balanceSectionHeading` | `Questions about getting my card balance back` |
| `bankSectionHeading` | `Questions about bank accounts` |
| `toldLabel` | `What I was told, and when` |
| `printQuestions` | `Print these questions` |
| `staleGuideWarning` | `The questions on this page were last checked on {date}. That is more than 30 days ago. The official pages may have changed.` |
| `staleExampleWarning` | `The terms in this example were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official source below.` |
| `exampleNotices` | A map from `historicalLead`, `unknown`, `conflict` and `directoryEntry` to the notice: `historicalLead`: `This example is an older lead and is not confirmed as current. Its terms are not shown here. Use the official source below.` `unknown` and `directoryEntry`: `This site does not know the current terms for this example. They are not shown here. Use the official source below.` `conflict`: `The sources for this example disagree. Its terms are not shown here until that is cleared up. Use the official source below.` |
| `guideWithdrawnNotice` | `This guide is closed to new use on this site. The official sources are listed below.` |

No string above holds a digit except the two `30` in the stale warnings and the numbers `questionMaxLength` and `questionMaxLines`.

## The records

`types.ts` gains these. `ContentRecord` gains `| CardGuideRecord | CardExampleRecord`, so it ends as `RouteRecord | TimingTemplateRecord | HardshipRecord | CardGuideRecord | CardExampleRecord`, and `Register` stays `readonly ContentRecord[]`. A route record is told apart by `kind === 'route'`, as `routes`, `route` and `foodCanShow` already do.

```ts
export type Provision = { heading: string; lines: string[] }

export type CardGuideRecord = RecordMeta & {
  kind: 'cardGuide'
  /** The wording of the editable question when the person has not changed it. */
  defaultQuestion: string
  intro: string[]
  /** What to ask. At least one. */
  asks: string[]
  askNotes: string[]
  pending: string[]
  bankIntro: string[]
  bankTopics: string[]
  bankNotes: string[]
  /** Ids of cardExample records, in screen order. At most two, none repeated. */
  exampleIds: string[]
  /** Link ids from links, in screen order: the checklist, then the directory of accounts. */
  bankLinks: string[]
}

export type CardExampleRecord = RecordMeta & {
  kind: 'cardExample'
  /** The name the source gives the program. */
  programName: string
  /** The issuer or provider the source names. */
  issuer: string
  scope: string
  /** null when the source names none. */
  agreementId: string | null
  agreementVersion: string | null
  agreementDate: ContentDate | null
  /** The terms. Shown only when the example is current and not stale. */
  provisions: Provision[]
  /** Shown when the example is current, and when its status is not current guidance and it is not stale. */
  questions: string[]
}
```

New `Problem` kinds, added to the union: `{ kind: 'exampleMissing'; id: string; exampleId: string }`, `{ kind: 'duplicateExample'; id: string; exampleId: string }`, `{ kind: 'tooManyExamples'; id: string }`, `{ kind: 'exampleStatus'; id: string }`, `{ kind: 'badAgreementDate'; id: string }`.

### card-guide

```ts
// src/packages/content/records/card-guide.ts
export const cardGuideRecord: CardGuideRecord = {
  kind: 'cardGuide',
  id: 'card-guide',
  version: 1,
  owner: 'project owner',
  primarySource: 'agreements',
  links: [
    { id: 'agreements', label: 'Release-card agreement directory', url: 'https://juicefin.com/agreements/' },
    {
      id: 'cfpb-checklist',
      label: 'CFPB printable account checklist',
      url: 'https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_open-checking-savings_tool_2018-11.pdf',
    },
    { id: 'bank-on', label: 'Bank On directory of accounts', url: 'https://joinbankon.org/accounts/' },
  ],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: { state: null, county: null, facility: null, program: null, channels: [] },
  tier: 'maintainedGuide',
  withdrawn: false,
  defaultQuestion: 'How can I get my entire remaining balance without issuer fees?',
  intro: [
    'Use this page to ask your card company how to get the money left on a release card.',
    'It opens no account, closes no card and starts no transfer.',
    'Your own agreement decides what applies. A state or brand name does not.',
  ],
  asks: [
    'Which online, phone, mail, check, transfer or cash options apply to my card?',
    'What conditions apply before I use the card?',
    'What ID or address do they need from me?',
    'When does the money become usable?',
    'What third-party, travel or check-cashing costs could I face?',
  ],
  askNotes: [
    'Before you travel for a teller withdrawal, confirm that the branch accepts it, what it charges and what limits it sets.',
    'The name of the bank that issued a card does not show that you can walk in and get cash.',
  ],
  pending: [
    'A pending request, a transfer on its way or a check you cannot use yet adds no cash to what you can use today.',
    'A balance return is not income. Count the money only after it has really arrived and you have entered your balances again.',
    'After a card is frozen or closed, or after you ask for the balance back, check that the old card still works before you rely on it.',
    'This page does not recommend one order for taking money out. It does not promise a fee waiver.',
  ],
  bankIntro: [
    'A bank account is optional. It is separate from this site, and you do not need one for the basic help here.',
    'Compare three paths: keep an account you have, open one, or use a nonbank route you have checked.',
  ],
  bankTopics: [
    'What is the monthly fee, and what would waive it?',
    'Is there an opening deposit or a minimum balance?',
    'What are the ATM charges?',
    'What are the overdraft and not-enough-funds (NSF) fees?',
    'How can I get cash and checks, and are there holds on deposits?',
    'Which ID and proof of address do they accept?',
    'Is it open to me at a branch, online or without a phone?',
    'Does federal deposit insurance apply to the account?',
  ],
  bankNotes: [
    "A certified low-cost account may still charge for some uses. Approval is the institution's decision, and this page does not promise it.",
    'Show ID and address papers only to the institution. This site never asks for them.',
    'This page opens no account, closes no card and starts no transfer.',
  ],
  exampleIds: ['jpy8', 'release-pay'],
  bankLinks: ['cfpb-checklist', 'bank-on'],
}
```

### jpy8

```ts
// src/packages/content/records/jpy8.ts
export const jpy8Record: CardExampleRecord = {
  kind: 'cardExample',
  id: 'jpy8',
  version: 1,
  owner: 'project owner',
  primarySource: 'jpy8-agreement',
  links: [
    {
      id: 'jpy8-agreement',
      label: 'California-labeled card agreement, PDF',
      url: 'https://juicefin.com/wp-content/uploads/2025/12/JPY8-11122025-002.pdf',
    },
  ],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: { state: 'California', county: null, facility: null, program: 'JPY8', channels: ['phone', 'check', 'ach', 'teller'] },
  tier: 'maintainedGuide',
  withdrawn: false,
  programName: 'JPY8',
  issuer: 'JPay',
  scope: 'A California-labeled card agreement.',
  agreementId: 'JPY8',
  agreementVersion: null,
  agreementDate: null,
  provisions: [
    {
      heading: 'Before first use: declining the agreement',
      lines: [
        'Section one offers a mailed check for declining the agreement.',
        'You ask by phone before any card use, and you need a valid residential address.',
      ],
    },
    {
      heading: 'After cancellation: the remaining balance',
      lines: [
        'Section twenty-five separately provides a check for the remaining balance after cancellation, and says ACH may be an alternative.',
        'It is a different provision from the one above.',
      ],
    },
    {
      heading: 'Teller withdrawals',
      lines: [
        'The issuer fee is zero dollars. Third-party charges, branch acceptance and limits still need checking.',
        'This site has not verified any named branch or any way to request by mail.',
      ],
    },
  ],
  questions: [
    'Is this the agreement that came with my card?',
    'Have I used the card yet? The first choice depends on it.',
    'Which check applies to me: declining the agreement, or after cancellation?',
    'Do I have a valid residential address to give?',
    'What does a teller withdrawal cost at the actual branch, and what are its limits?',
  ],
}
```

### release-pay

```ts
// src/packages/content/records/release-pay.ts
export const releasePayRecord: CardExampleRecord = {
  kind: 'cardExample',
  id: 'release-pay',
  version: 1,
  owner: 'project owner',
  primarySource: 'release-pay-site',
  links: [{ id: 'release-pay-site', label: 'Release Pay: official site', url: 'https://releasepay.com/' }],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: { state: null, county: null, facility: null, program: 'Release Pay', channels: ['online', 'phone', 'check', 'ach'] },
  tier: 'maintainedGuide',
  withdrawn: false,
  programName: 'Release Pay',
  issuer: 'Release Pay',
  scope: 'The Release Pay public website. This site has not matched it to any facility or state.',
  agreementId: null,
  agreementVersion: null,
  agreementDate: null,
  provisions: [
    {
      heading: 'How to ask for the balance',
      lines: [
        'The public site offers a check or an ACH transfer at no cost, online or by phone.',
        'A mailed check does not show that a request can be made by mail.',
      ],
    },
  ],
  questions: [
    'How would the money be delivered to me, by check or by ACH, and where would it go?',
    'Which bank would an ACH transfer need, and what bank details would I give?',
    'What will they ask me to confirm about who I am before they act on my request?',
    'How long is it from my request until the money is usable?',
  ],
}
```

`register` ends `..., cardGuideRecord, jpy8Record, releasePayRecord]`, after the 62 records already in it (the 59 California records of ticket 39, `somewhere-else`, `timing-request` and `hardship-request`). The three new records hold no digit in any text string except the token `JPY8`, which the PRD names. `routes` still returns two choices, `california` and `somewhere-else`, because it keeps only route records.

## Functions

`isStale(checked, today)` is ticket 17's function in `dates.ts`, and this ticket writes no 31. The one function of this ticket:

```ts
// card-guide.ts
export function cardGuide(today: ContentDate, from: Register = register): CardGuideView | null
```

The views, added to `types.ts`:

```ts
export type GuideHead = { id: string; version: number; status: ReviewStatus; checked: ContentDate; checkedLine: string }
export type ExampleRow = { label: string; value: string }
export type ExampleHead = {
  id: string
  version: number
  title: string
  rows: ExampleRow[]
  status: ReviewStatus
  checked: ContentDate
}
export type ExampleView =
  | { view: 'detail'; head: ExampleHead; provisions: Provision[]; questions: string[]; source: OfficialLink }
  | { view: 'questionsOnly'; head: ExampleHead; notice: string; questions: string[]; source: OfficialLink }
  | { view: 'staleFallback'; head: ExampleHead; warning: string; source: OfficialLink }
export type BankView = { intro: string[]; topics: string[]; notes: string[]; links: OfficialLink[] }
export type CardGuideView =
  | {
      view: 'guide'
      head: GuideHead
      warning: string | null
      intro: string[]
      defaultQuestion: string
      asks: string[]
      askNotes: string[]
      examples: ExampleView[]
      pending: string[]
      bank: BankView
      balanceSources: OfficialLink[]
      sourceIndex: OfficialLink[]
    }
  | { view: 'withdrawn'; head: GuideHead; notice: string; sourceIndex: OfficialLink[] }
```

Rules:

- `cardGuide` takes the first record of kind `cardGuide` in `from`. With none it returns null. It reads no clock and no session, and it takes no place, brand or card input. Nothing but the date and the register can change what it returns.
- Views are told apart in code by their keys, not by reading `.view`, because the static ban B45 flags that text. A guide result with `defaultQuestion` is the `guide` view. An example result with `provisions` is `detail`, with `notice` is `questionsOnly`, and the other is `staleFallback`. Each member still carries its `view` word so a test can match it.
- `head` of the guide: `id`, `version`, `status` and `checked` of the record, and `checkedLine` is the existing `checkedLine` with `{date}` replaced by `longDate(checked)`.
- A withdrawn guide gives the `withdrawn` view, with `notice` set to `guideWithdrawnNotice` and `sourceIndex` as below. It wins over stale.
- Otherwise `warning` is `staleGuideWarning` with the date when `isStale(checked, today)`, and null when not. The guide's own lists keep their text either way.
- `examples` has one view for each id in `exampleIds`, in that order. An id that is not the id of a `cardExample` record is left out. A withdrawn example is left out. Each example view is chosen in this order:
  1. `isStale(record.checked, today)` gives `staleFallback`, with `warning` set to `staleExampleWarning` with the date. It has no `provisions` and no `questions`.
  2. `status` other than `currentGuidance` gives `questionsOnly`, with `notice` set to `exampleNotices[status]`, the record's `questions` and no `provisions`.
  3. Otherwise `detail`, with the record's `provisions` and `questions`.
  In every view `source` is the record's link whose id is `primarySource`.
- `ExampleHead.title` is `programName`. `rows` has four rows in this order, with these labels from `exampleRowLabels`: `issuer` with the record's `issuer`; `scope` with `scope`; `agreement` with the agreement value below; `checked` with `longDate(checked)`.
- The agreement value. With `agreementId` null: `agreementNotNamed`. Otherwise start with the id; add `, version ` and the version when it is not null; add `, dated ` and `longDate(date)` when the date is not null; then add one of: nothing and a full stop when both are present; otherwise a full stop, a space and the text of `agreementMissing.both` when both are null, `.version` when only the version is null, `.date` when only the date is null. So JPY8 reads `JPY8. Version and date not recorded here.` and a record with both reads `JPY8, version 2, dated November 12 2025.`
- `bank` is `bankIntro` as `intro`, `bankTopics` as `topics`, `bankNotes` as `notes`, and `links` is each id of `bankLinks` resolved from the guide's `links`. A link id that is not in the record's `links` throws through `linkOf` (ticket 17's `links.ts`). The same throw covers an example's `primarySource`.
- `sourceIndex` of a `guide` view is `sourceIndexOf(record)` for the guide's links, then the `source` of each example view in `examples`, each added only when its address is not already in the list. `sourceIndex` of a `withdrawn` view is the guide's links alone, primary source first, and no example is read. `balanceSources` is the guide's primary source link, then the `source` of each example view in order, with the same rule on repeats. The first entry of `balanceSources` is always the directory.
- `exampleNotices` is typed `Record<Exclude<ReviewStatus, 'currentGuidance'>, string>`.
- `isStale` is ticket 17's function. `routes.ts` already calls it.

### validateRegister

`validateRegister` keeps every rule it has. Ticket 17 wrote its structure: the shared checks (`duplicateId`, `badId`, `badVersion`, `ownerEmpty`, `badCheckedDate`, `badUrl`, `duplicateLinkId`, `primarySourceMissing`), then a `switch` on `kind`. This ticket adds `case 'cardGuide'` and `case 'cardExample'`. These two cases do not use the shared rule `tierStatusMismatch`: they run the rules numbered 1 to 6 below, in that order, after the shared checks.

1. `linkMissing`, for each id of `bankLinks` that is not a link id of the guide.
2. `tierStatusMismatch`: a guide whose tier is not `maintainedGuide` or whose status is not `currentGuidance`; an example whose tier is not `maintainedGuide`. A guide and an example do not use the shared rule `tierStatusMismatch` of ticket 17: they run this item and item 3 instead.
3. `exampleStatus`: an example whose status is `directoryEntry`. The other three non-current statuses are allowed.
4. `badAgreementDate`: an example whose `agreementDate` is not null and fails `isContentDate`.
5. For a guide, take the ids of `exampleIds` in order. For each one: `exampleMissing` when it is not the id of a `cardExample` record in the register being checked; then `duplicateExample` when the same id appeared earlier in the list; then note it as seen. After the last id, `tooManyExamples` once when there are more than two ids.
6. `emptyText`, once, when any of these holds. Guide: a blank `defaultQuestion`, a blank link label, a blank string in any list, or an empty `intro`, `asks`, `pending`, `bankIntro`, `bankTopics` or `bankLinks`. Example: a blank `programName`, `issuer` or `scope`; an `agreementId` or `agreementVersion` that is not null and is blank; an empty `provisions` or `questions`; a blank provision heading or line; a blank question; a blank link label. `askNotes` and `bankNotes` may be empty.

`checkContent` needs no change. It reports `stale` for each of the three new records that is not withdrawn, and `checkedAfterToday` for each, in register order.

## The sheets

```ts
// src/packages/sheets/card-guide.ts
export type GuidePart = 'balance' | 'bank'
/** `content` is the view `cardGuide` returned. It is not named `view`, because the static ban B45 flags a read of `.view`. */
export type GuideInput = { content: CardGuideView; question: string }

export function printedQuestion(raw: string): string
export function balanceQuestionsSection(view: CardGuideView, question: string, withChecked: boolean): SheetSection
export function bankQuestionsSection(view: CardGuideView, withChecked: boolean): SheetSection
export function cardGuideSheet(
  view: CardGuideView,
  part: GuidePart,
  question: string,
  input: { siteUrl: string; printDate: string },
): SheetModel
```

`src/packages/sheets/index.ts` gains the line `export { balanceQuestionsSection, bankQuestionsSection, cardGuideSheet, printedQuestion, type GuideInput, type GuidePart } from './card-guide'`. `card-guide.ts` imports from `'../content/index'`, as `route-card.ts` does. All of it is built from ticket 09's block kinds. No block kind is added. The `sheets` package does not import `app.config.ts`, so the screen passes `siteUrl`. Every addition below is built through `paragraph`, `fields`, `checklist`, `writeIn` and `source` blocks, and no cell of kind `money` appears in a guide section.

- `printedQuestion(raw)` replaces every run of white space with one space, trims, keeps the first `questionMaxLength` characters, then trims the end again.
- `balanceQuestionsSection`: id `balanceReturnQuestions`, heading `balanceSectionHeading`, `boxed` false, `copyByHand` false. When the view is `withdrawn`, its blocks are one paragraph with `head.checkedLine` and one with the notice, and nothing else. Otherwise the blocks, in order:
  1. When `withChecked` is true: a paragraph with `head.checkedLine`, then a paragraph with `warning` when it is not null.
  2. When `printedQuestion(question)` is not empty: a `fields` block with no heading and one row, label `questionRowLabel`, no hint, a text cell holding the printed question. When it is empty: a `writeIn` block, label `questionRowLabel`, 2 lines.
  3. A `fields` block with the heading `asksHeading` and no rows, then a `checklist` block of `asks`.
  4. One paragraph for each of `askNotes`.
  5. A `source` block for `balanceSources[0]`.
  6. A `writeIn` block, label `toldLabel`, 3 lines.
- `bankQuestionsSection`: id `bankingQuestions`, heading `bankSectionHeading`, `boxed` false, `copyByHand` false. A `withdrawn` view gives the same two paragraphs as above. Otherwise, in order: the checked paragraphs when `withChecked`; one paragraph for each of `bank.intro`; a `fields` block with the heading `bankHeading` and no rows; a `checklist` block of `bank.topics`; one paragraph for each of `bank.notes`; a `source` block for each of `bank.links`; a `writeIn` block, label `toldLabel`, 1 line.
- The example section, for each example view of a `guide` view, id `example-` and the example's id, heading `exampleHeadingPrefix` and `head.title`, `boxed` false, `copyByHand` false. Its first block is a `fields` block with no heading and the four `head.rows` as rows (label, no hint, text cell). Then, by view:
  - `detail`: for each provision a `fields` block with the provision's heading and no rows, then one paragraph for each of its lines; then a `fields` block with the heading `exampleQuestionsHeading` and no rows; a `checklist` block of `questions`; a `source` block for `source`.
  - `questionsOnly`: a paragraph with `notice`; a `fields` block with the heading `exampleQuestionsHeading`; a `checklist` block of `questions`; a `source` block.
  - `staleFallback`: a paragraph with `warning`; a `source` block.
- `cardGuideSheet`, `kind` `cardGuide`, `fictional` false, `pages` null. The title is `cardGuideTitle` for the `balance` part and `bankTitle` for the `bank` part. Sections:
  - Part `bank`: `bankQuestionsSection(view, true)` alone.
  - Part `balance`, `guide` view: a section `intro` with heading `aboutGuideHeading` and the blocks paragraph `head.checkedLine`, paragraph `warning` when not null, then one paragraph for each of `intro`; then `balanceQuestionsSection(view, question, false)`; then one example section for each example view; then a section `pending` with heading `pendingHeading` and one paragraph for each of `pending`.
  - Either part, `withdrawn` view: a section `intro` with heading `aboutGuideHeading`, the paragraph `head.checkedLine` and the paragraph with the notice; then a section `sources` with heading `sourcesHeading` and a `source` block for each entry of `sourceIndex`.
  - The footer is `{ siteUrl, printDate, versions }`. For the `balance` part of a `guide` view the versions are the guide's `{ id, version }` and then those of each example view's head, in order. For every other case the versions are the guide's alone.
- Every section has `boxed: false` and `copyByHand: false`, so `toPlainText` of a guide sheet is the empty string and the preview does not offer `Copy by hand instead`. The after-print line is the plain one.

### In the week sheet

`week-sheet.ts` gains two section ids and one optional option. All are additions to the types as the earlier tickets left them:

```ts
// WeekSheetSection gains these two members
//   | 'balanceReturnQuestions' | 'bankingQuestions'
// WeekSheetOptions gains this optional field
//   guide?: GuideInput
```

- The new sections are positions 8 and 9 of the print order table below: after `applicationSummary` and before `returnBlock`, in the order `balanceReturnQuestions`, `bankingQuestions`. `weekSheet` builds `balanceQuestionsSection(guide.content, guide.question, true)` and `bankQuestionsSection(guide.content, true)`. When an id is in `sections` and `guide` is absent, that section is left out.
- With neither id ticked the sheet is exactly what the tickets before this one shipped. `weekSheet` still reads no clock. `footer` is put in the model unchanged.
- The return block's `Source versions` row reads `versionsText` of the footer's versions, a function ticket 19 created. With a guide section ticked the footer holds `card-guide, version 1` (row Q8), so the row reads `card-guide, version 1`. With none ticked and no request it reads `None used on this sheet`. This ticket changes nothing in the row. The guide's version is also printed in the page footer.

#### Print order of the week sheet's sections (fixed)

`weekSheet` builds a section only when its id is in `options.sections` (and its own condition holds), and always in this order, whatever order the person ticked:

| Position | Section id | Heading printed | Built when | Created by |
|---|---|---|---|---|
| 1 | `plan` | (as today) | always | existing |
| 2 | `balances` | Balances and plan dates | ticked | existing |
| 3 | `costs` | Costs and day by day | ticked | existing |
| 4 | `firstGap` | First gap and payment limits | ticked | existing |
| 5 | `requests` | `Requests` | ticked and `hasRequest(session)` | 17 (timing blocks), 19 adds the hardship blocks |
| 6 | `actionSummaries` | `Action summaries` | ticked and at least one chosen record | 22 |
| 7 | `applicationSummary` | Facts for an official application | ticked | existing |
| 8 | `balanceReturnQuestions` | `Questions about getting my card balance back` | ticked and `guide` present | 20 |
| 9 | `bankingQuestions` | `Questions about bank accounts` | ticked and `guide` present | 20 |
| 10 | `returnBlock` | To continue on the website | ticked | existing |
| 11 | `handwriting` | Notes by hand | ticked | existing |

Section ids in a built model never repeat. A test states a section id list as a subsequence of this table.

#### Sheet identity, FICTIONAL and copy by hand

| Sheet kind | Built by | `fictional` | Sections `copyByHand` | `Copy by hand instead` offered | Locks Day 1 on print |
|---|---|---|---|---|---|
| `weekSheet` | existing, extended by 17, 19, 20, 22 | `session.fictional !== null` | only `returnBlock` | yes | yes |
| `timingRequest` | 17 | `session.fictional !== null` | none | no | no |
| `hardshipRequest` | 19 | `session.fictional !== null` | none | no | yes when it holds a `branches` section, else no |
| `cardGuide` | 20 | false | none | no | no |
| `assistanceWorksheet` | 21 | false | none | no | no |

The FICTIONAL strip does not print on a guide sheet even when an example is loaded, because the sheet holds no session data.

#### Page caps

One table, Letter paper, Chromium PDF. A test asserts only the rows marked asserted.

| Sheet and the boxes ticked | Cap | Status |
|---|---|---|
| Dana's filled week sheet, default boxes, no request | 4 | existing, asserted |
| Dana's filled week sheet, default boxes plus `Requests and their terms`, one timing request | 5 | owner approved, asserted by 17 |
| Dana's filled week sheet, default boxes plus `Action summaries` with both example records chosen | 5 | owner approved, asserted by 22 |
| Dana's filled week sheet, default boxes plus both guide boxes | 7 | owner approved, asserted by this ticket, row B14 |
| Renee's filled week sheet, default boxes plus `Requests and their terms`, one card bill request | 5 | stated by 19, asserted by 19 |
| Timing request sheet | 2 (1 for Dana's suggested wording) | 17 |
| Card bill request sheet | 2 | 19 |
| Balance guide part | 4 | owner approved, asserted by this ticket, row B9 |
| Bank guide part | 2 | owner approved, asserted by this ticket, row B11 |
| Blank assistance worksheet | 4 | 21 |
| A money picture of an example | 3 | existing |
| Blank week sheet | 10 | existing |
| Any combination of two or more added boxes | none approved | not asserted by any ticket. Ticket 24 measures each combination and reports the counts to the owner |

If a measured count is above its cap, the ticket stops and asks the owner and cuts no text. A combination of this ticket's box with another ticket's box is not covered by an approved cap, and no row asserts it.

## Screens

### The question holder

```ts
// src/ui/shell/question-slot.ts. No React import.
export type QuestionHolder = { read: () => string | null; write: (text: string) => void; drop: () => void; holds: () => boolean }
export function createQuestionHolder(): QuestionHolder
```

- `createQuestionHolder` holds one string or null, like `createEntryHolder`. It starts null. `holds()` is `read() !== null`: true while a string, even an empty one, is held, and false after `drop`.
- `memory.tsx` creates the holder once with `useState(createQuestionHolder)`, adds it to `WorkHolders` as `question` and as the last line of `dropWork` (ticket 17 created both, and ticket 19 added `cardBill` before it), and `useGuideQuestion(): QuestionHolder` returns it. Every existing caller (the leave rules and the Clear screen) therefore empties the question too, with no change to their signatures.
- The question is not session work. It does not turn on the browser's leave-page prompt, and the foot's `Clear my work` still needs session work. A held question does make the Clear screen offer to clear, because `clear.tsx` passes `request.holds() || cardBill.holds() || question.holds()` as the `other` argument of `holdsWork`. A reload, `pagehide`, a restored page and an accepted clear all drop it.

```ts
// src/ui/screens/card-guide/guide-question.ts
export function startingQuestion(held: string | null, defaultQuestion: string): string
export function rememberQuestion(holder: QuestionHolder, text: string, defaultQuestion: string): void
```

`startingQuestion` returns `held` when it is not null (an empty string counts) and `defaultQuestion` otherwise. `rememberQuestion` calls `holder.drop()` when `text` equals `defaultQuestion` exactly and `holder.write(text)` otherwise.

### TextArea

Ticket 17 created `TextArea` in `src/ui/parts/text-area.tsx`. This ticket passes `maxLength` `questionMaxLength` and `maxLines` `questionMaxLines`, and adds nothing to it.

### Get my remaining balance, screen `card-guide`

Registered in `screens.ts` as `card-guide`, title `Get my remaining balance`, `canShow: () => true`. The screen calls `cardGuide(todayLocal())` once while rendering, as the food screen does. Blocks, in order, for a `guide` view:

1. Heading `cardGuideTitle` (level 1, through `ScreenHeading`).
2. `head.checkedLine`.
3. `warning`, in bold Ink, when it is not null.
4. Each line of `intro` as a paragraph.
5. The heading `termsHeading` at the second level.
6. A `TextArea`: id `guide-question`, label `questionLabel`, hint `questionHint`, `maxLength` `questionMaxLength`, `maxLines` `questionMaxLines`, no error. Its first value is `startingQuestion(useGuideQuestion().read(), defaultQuestion)`, read once when the screen mounts. Each change sets the state and calls `rememberQuestion`.
7. A third-level heading `asksHeading`, a list of `asks`, then each of `askNotes` as a paragraph.
8. The paragraph `agreementsLine` and an `ExternalLink`, variant `plain`, for `balanceSources[0]`, with no `text`, so its text is the link's label.
9. The heading `examplesHeading` at the second level, each line of `examplesIntro`, then one `ExampleBlock` for each example view.
10. The heading `pendingHeading` at the second level and each line of `pending` as a paragraph.
11. The one primary button `printQuestions`, which calls `navigate('sheet', { sheet: { kind: 'cardGuide', ref: 'balance' } })`.
12. A `plain` button `bankTitle`, which calls `navigate('bank')`.
13. `SourceIndex` of `balanceSources`.
14. A `plain` button `Back to start`, which calls `navigate('start')`.

For a `withdrawn` view the screen shows blocks 1 and 2, the notice in bold Ink, `SourceIndex` of `sourceIndex` and block 14. It has no field and no print button. For a null view it shows block 1 and block 14 only.

`ExampleBlock` (file `example-block.tsx`, prop `example: ExampleView`) renders: a third-level heading, `exampleHeadingPrefix` and `head.title`; the four rows, each a paragraph with the label in bold followed by a colon, a space and the value; then by view. `detail`: for each provision a fourth-level heading and a paragraph for each line; a fourth-level heading `exampleQuestionsHeading` and a list of `questions`; an `ExternalLink` (`plain`, no `text`) for `source`. `questionsOnly`: the notice in bold Ink, the questions heading and list, the link. `staleFallback`: the warning in bold Ink, then the link. The block has a rule above it (`border-top: var(--edge) solid var(--rule)`) and `padding-top: var(--space-3)`.

### Do I want a bank account?, screen `bank`

Registered as `bank`, title `Do I want a bank account?`, `canShow: () => true`. Blocks for a `guide` view:

1. Heading `bankTitle`.
2. `head.checkedLine`, then `warning` in bold Ink when it is not null.
3. Each line of `bank.intro` as a paragraph.
4. The heading `bankHeading` at the second level and a list of `bank.topics`.
5. Each line of `bank.notes` as a paragraph.
6. One `ExternalLink` (`plain`, no `text`) for each of `bank.links`, in order.
7. The one primary button `printQuestions`, which calls `navigate('sheet', { sheet: { kind: 'cardGuide', ref: 'bank' } })`.
8. A `plain` button `cardGuideTitle`, which calls `navigate('card-guide')`.
9. `SourceIndex` of `bank.links`.
10. A `plain` button `Back to start`.

A `withdrawn` view shows blocks 1 and 2, the notice, `SourceIndex` of `sourceIndex` and block 10.

Both screens: no field other than the one question. That field cannot be in error: any text is accepted, and `maxLength` stops input at 200 characters, so the screen has no error message and no error-focus rule. Nothing about a card number, no `status` change when a link opens, and every outside link through `ExternalLink`, which already puts the print-or-copy line ahead of it when the session has return values.

### The week sheet screen

`SECTION_OPTIONS` in `src/ui/screens/week-sheet/section-options.ts` gains two options after `applicationSummary`: `balanceReturnQuestions` with the label `Questions about getting my card balance back`, and `bankingQuestions` with the label `Questions about bank accounts`. `SECTION_OPTIONS` then holds eight entries, in this order: balances, costs, firstGap, returnBlock, handwriting, applicationSummary, balanceReturnQuestions, bankingQuestions. `sectionOptionsFor` (ticket 17 created it) returns them with `requests` inserted after `firstGap` when `hasRequest(session)`. `START_SECTIONS` and `startSectionsFor` are unchanged, so both new boxes start unticked. The screen builds no sheet and reads no clock, as before.

The list on My week sheet, in order, as it stands with this ticket built:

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

The list order is not the print order. The box counts: 8 with no request and 9 with a request. A row that states a count says which of these it assumes. A held choice from an earlier preview is filtered through `sectionOptionsFor(session)`, so a tick for a box that is not shown is ignored.

### The preview

- `build-sheet.ts`: the type `HeldInputs` of ticket 17 gains the optional field `guideQuestion?: string | null`. `buildSheet(subject, session, copy = false, held: HeldInputs = noHeld)` and the inner `build` take it through the existing fourth parameter `held`, and `noHeld` is not changed. For `kind: 'cardGuide'` with `ref` `'balance'` or `'bank'` it calls `cardGuide(printDate)`; with a null view, or any other `ref`, it returns null. Otherwise it returns `cardGuideSheet(view, ref, held.guideQuestion ?? defaultQuestionOf(view), { siteUrl, printDate })`, where `defaultQuestionOf` is the view's `defaultQuestion` for a `guide` view and the empty string for a `withdrawn` one.
- For `kind: 'weekSheet'` and not `copy`: when `options.sections` holds `balanceReturnQuestions` or `bankingQuestions`, it calls `cardGuide(printDate)`. A non-null view gives `options` with `guide: { content: view, question: held.guideQuestion ?? defaultQuestionOf(view) }` added. `weekSheetVersions(options, session, printDate)`, the private function ticket 19 created, gains its second clause, `{ id: view.head.id, version: view.head.version }` from `cardGuide(printDate)`, added when `options.sections` holds either guide id and the view is not null, after the clause of ticket 19. With neither id ticked, or a null view, the clause adds nothing.
- `sheetCanShow` and `copyCanShow` read no question (`canBuild` passes `noHeld`). `preview.tsx` calls `useGuideQuestion()` once at the top of the component, with the other hooks, and puts `guideQuestion: guideQuestion.read()` in the `held` object that the `useState` initializer passes as the fourth argument. The sheet is built once, so a later edit does not change an open preview.
- The `cardGuide` branch of `build` comes before the line that returns null for any kind but `routeCard` and `foodNowChecklist`.
- One sheet subject is held for every `sheet` entry, as for every sheet. After Back or Forward across two different previews, the preview shows the sheet chosen last.
- The doc comment on `SheetSubject` in `memory.tsx` gains one sentence: `ref` is also `'balance'` or `'bank'` for a card guide part. The type does not change.
- `filled` is as ticket 19 left it (a week sheet, or a sheet with a `branches` section). A guide part has no section `branches`, so printing a guide part never sends `lockDayOne`.

### Sections that may break between rows

`sheet-view.tsx` lists the section ids that may break between rows in the constant `BREAKS_BETWEEN_ROWS`, which holds `costs` now. The constant is replaced by a function `breaksBetweenRows(id: string): boolean`, true for `costs`, `balanceReturnQuestions`, `bankingQuestions` and any id that starts with `example-`. In `SectionView` the test `BREAKS_BETWEEN_ROWS.includes(section.id)` becomes `breaksBetweenRows(section.id)`, and the clause `(!props.filled && section.id === 'returnBlock')` stays. Every row, checklist item, write-in line and `fields` block still stays whole, and every heading still stays with the block after it. Nothing else in the print rules changes.

## Changes to existing tests

These edits are the ones this ticket needs. They change a list that the new records make longer. Each row states the whole expected value for the register after this ticket, with the records of tickets 17 and 19 already present. No expected value from the PRD changes.

| File | Row | Edit |
|---|---|---|
| `route-content.test.ts` | RG1 (extended) | The ids are `[...ticket 39's 59 california ids, 'somewhere-else', 'timing-request', 'hardship-request', 'card-guide', 'jpy8', 'release-pay']`, 65 ids, and the primary sources `[...californiaRecords.map((record) => record.primarySource), 'state-directory', 'cfpb-payment-difficulty', 'agreements', 'jpy8-agreement', 'release-pay-site']`. The loop's per-record expectations stand, because the three new records are version 1, checked `2026-11-25`, not withdrawn, owned by `project owner`, `maintainedGuide` and `currentGuidance`. The records of tickets 17 and 19 stay `entryOnly` and `directoryEntry` |
| `route-content.test.ts` | RG9 (extended) | The addresses read by RG9 (those of the records that are not `california` and not a county) gain the five addresses of the new records: `https://juicefin.com/agreements/`, the CFPB checklist address, `https://joinbankon.org/accounts/`, the JPY8 agreement address and `https://releasepay.com/`. The list is the two addresses RG9 pins, the ones ticket 17 and ticket 19 appended, then these 5. Its length and its distinct count are read from RG9's list as it stands when this ticket starts, and the Done note states both numbers. The addresses of `california` and the counties stay with ticket 39's CA5, CA11 and CA12 |
| `route-content.test.ts` | RG10 (extended) | Each string of a record that is not `california` and not a county has the token `JPY8`, in any case, removed before it is tested for a digit. Every other digit still fails |
| `route-content.test.ts` | RG11 (extended) | The register has 65 records. At `2026-12-26` six are reported stale, in register order, each with `daysOld` 31: `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay`. The 59 California records, checked `2026-12-03`, are not stale then. At `2026-11-20` all 65 are reported `checkedAfterToday` |
| `resolve-entry.test.ts` | the registered screens | The sorted list gains `bank` and `card-guide`: `about, bank, card-bill, card-guide, clear, copy, enter, examples, food, picture, request, routes, sheet, start, week-sheet`. The test name gains `card-guide` and `bank`, after the ids of tickets 17 and 19 |
| `e2e/start.spec.ts` | S1, S17 | The Start button lists gain `Check release-card terms` after `Ask about a card bill` (ticket 19's entry), so S1 reads `Work on my money`, `Start food assistance`, `Ask about a card bill`, `Check release-card terms`, `Try a fictional example`, `Print a blank week sheet`. S17's loop gains `['Check release-card terms', 'Get my remaining balance']` |
| `e2e/seeds.ts`, `e2e/privacy-guard.spec.ts` | the seed list, G28 | One text seed is appended after ticket 19's last seed, `SEED-BILL-V6`: `{ kind: 'text', typed: 'SEED-ASK-M9' }`. G28's pinned forms gain `['SEED-ASK-M9', 'U0VFRC1BU0stTTk=']` after the entry `['SEED-BILL-V6', 'U0VFRC1CSUxMLVY2']`. The seeded journey gains the steps in row B16 |
| `section-options.test.ts` | SO1, SO2, SO5 | SO1 and SO2 read the eight entries of `SECTION_OPTIONS` (the six of ticket 23, then `balanceReturnQuestions` and `bankingQuestions` after `applicationSummary`), SO2 with `requests` directly after `firstGap`. SO5 compares `SECTION_OPTIONS` with the eight entries and `START_SECTIONS` with the five it already holds |
| `week-sheet.test.ts` | none | No existing row changes. Rows K1 to K6 are added |

If any other existing test fails because of the longer register or the two new screens, the implementer makes the same kind of edit (a longer list) and records it in the Done note. A failing expectation about a PRD figure stops the ticket.

## Not in this ticket

- Recording a balance-return request, a check or a card access answer. Ticket 22 adds the action record, and `confirm card access again` sends the person to the entry screen there.
- Any change to the forecast, the usable total or a money field. A pending check adds no cash, and newly usable money enters only through a new count on the entry screen.
- A place or brand picker, a fee table, a bank comparison table or a way to search an agreement.
- The owner's check of both examples against their sources. It moves to Gate 3 (ticket 35). Ticket 32's re-read is the work, and ticket 35 records its result. The checked date stays `2026-11-25` until the owner stamps it, and `check-content` stops a deploy that is more than 30 days after it.
- Copy-by-hand text for the guide. It is copied from its preview.
- A deeper Release Pay address, or a JPY8 agreement version and date. The owner has not supplied them, so the Release Pay link is its home page and the JPY8 agreement reads as not recorded. The owner can set them at the source check, which raises the record to version 2.

## I/O and edge cases

Dates are written as `YYYY-MM-DD`. The checked date of every new record is 2026-11-25, so 2026-12-25 is day 30 and 2026-12-26 is day 31. The unit tests use 2026-12-02 unless a row says otherwise. Planted records are built from the shipped ones with one field changed. The only money figures are the PRD's AC11 figures in row B12, worked here: cash $0 plus card $50 that cannot be used gives a usable total of $0 + $0 = $0, because card money counts only when its access is available. A pending $50 check is entered nowhere and adds $0. A new count of cash $50 and card $0 gives $50 + $0 = $50, once, because the new count replaces the old one and does not add to it.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | `cardGuide('2026-12-02')` for a card that matches no example | A `guide` view. `asks` is the five lines under The records, `defaultQuestion` is `How can I get my entire remaining balance without issuer fees?`, `askNotes` is the two lines. Every line of `asks` and `bank.topics` ends with a question mark. No line of `intro`, `asks`, `askNotes`, `pending` or `bank` holds a digit, a `$`, `JPay` or `Release Pay`, so no brand, branch or fee is named for a card that matches nothing. The balance sheet built from it prints the same questions (P1) |
| E2 | The JPY8 `detail` view | Three provisions. The first is headed `Before first use: declining the agreement` and holds `phone`, `before any card use` and `valid residential address` and not `cancellation`. The second is headed `After cancellation: the remaining balance` and holds `cancellation` and `ACH` and not `phone` or `residential`. No line is in both |
| E3 | The JPY8 teller provision | Headed `Teller withdrawals`. Its first line is `The issuer fee is zero dollars. Third-party charges, branch acceptance and limits still need checking.` and its second `This site has not verified any named branch or any way to request by mail.` No branch is named |
| E4 | The Release Pay `detail` view | One provision, `How to ask for the balance`, with `The public site offers a check or an ACH transfer at no cost, online or by phone.` and `A mailed check does not show that a request can be made by mail.` Four questions, on delivery, the bank, what they ask me to confirm and the time. `source.url` is `https://releasepay.com/`. No line says a request can be mailed |
| E5 | A planted example with status `historicalLead`, then `unknown`, then `conflict` | Each is a `questionsOnly` view with the notice for its status, its five questions and its `source`. The view has no `provisions` key, and `JSON.stringify` of the view holds none of the record's provision lines, `zero dollars` or `no cost` |
| E6 | A planted register in which the guide lists only `release-pay` while the `jpy8` record, whose `applicability.state` is `California`, is also in the register; then the same call on three different dates before day 31 | `examples` holds `release-pay` alone each time. A state, a brand or a date does not add or remove an example. `cardGuide.length` is 1, so its only required input is the date |
| E7 | `cardGuide('2026-12-25')`, then `cardGuide('2026-12-26')` | Day 30: `warning` null and both examples `detail`. Day 31: `warning` is `The questions on this page were last checked on November 25 2026. That is more than 30 days ago. The official pages may have changed.`, each example is a `staleFallback` with `The terms in this example were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official source below.`, its `source` and no `provisions` or `questions` key. `asks`, `askNotes`, `pending` and `bank` are unchanged |
| U1 | The shipped register | `validateRegister()` is `[]`. The three new records match The records value for value |
| U2 | A walk over every value in the three new records | No number but `version` anywhere. No string holds a digit once `JPY8` is removed. No record has a field for a fee, a rate or cents |
| U3 | `sourceIndex` and `balanceSources` of the shipped guide | `sourceIndex` ids: `agreements`, `cfpb-checklist`, `bank-on`, `jpy8-agreement`, `release-pay-site`. `balanceSources` ids: `agreements`, `jpy8-agreement`, `release-pay-site`. `bank.links` ids: `cfpb-checklist`, `bank-on` |
| U4 | Example heads | JPY8 rows: `Issuer named in the source` `JPay`; `Scope` `A California-labeled card agreement.`; `Agreement` `JPY8. Version and date not recorded here.`; `Checked` `November 25 2026`. Release Pay rows: `Release Pay`; `The Release Pay public website. This site has not matched it to any facility or state.`; `Not named in the source this site uses.`; `November 25 2026` |
| U5 | Agreement value, planted: id null; id `JPY8` with version `2` and date `2025-11-12`; version only; date only; neither | `Not named in the source this site uses.`; `JPY8, version 2, dated November 12 2025.`; `JPY8, version 2. Date not recorded here.`; `JPY8, dated November 12 2025. Version not recorded here.`; `JPY8. Version and date not recorded here.` |
| U6 | A stale example whose status is `conflict` | `staleFallback`. The stale rule is tried first |
| U7 | A withdrawn example in `exampleIds` | Left out of `examples`, and its source is not in `sourceIndex` |
| U8 | A withdrawn guide, on 2026-12-02 and on 2026-12-26 | The `withdrawn` view with `guideWithdrawnNotice` and `sourceIndex` of its own links. It wins over stale |
| U9 | A register with no guide record; a register with the guide and no examples | `cardGuide` is null; the guide view has `examples` `[]` and still has its questions |
| U10 | The exports of `content/index.ts` | Include `cardGuide`, `isStale`, `cardGuideTitle`, `bankTitle`, `questionMaxLength`, `questionMaxLines` and `printQuestions`. They still leave out `bannedPhrases` and `findBannedPhrases`. The existing banned-phrase walk finds nothing in the new strings and records |
| U11 | A planted guide whose `exampleIds` names a missing record | The view has only the examples that exist, and `validateRegister` reports `exampleMissing` (V2) |
| U12 | A date before the checked date, 2026-11-20 | Current: `warning` null, both examples `detail` |
| U13 | A date such as 2026-12-02 with no `from` | The shipped register is used |
| V1 | Planted guide faults, one at a time | `exampleIds` with `nope`: `exampleMissing` with `exampleId` `nope`. `['jpy8', 'jpy8']`: `duplicateExample`. Three ids, with a third `cardExample` record named `third-example` planted in the register (a copy of `jpy8` with that id): `tooManyExamples` and no other problem. `bankLinks: ['nope']`: `linkMissing`. `tier: 'entryOnly'` and `status: 'directoryEntry'`: `tierStatusMismatch` each. `asks: []`, `defaultQuestion: '  '`, `pending: ['']`: `emptyText` each |
| V2 | Planted example faults, one at a time | `status: 'directoryEntry'`: `exampleStatus`. `status: 'conflict'`: no problem. `tier: 'entryOnly'`: `tierStatusMismatch`. `agreementDate: '2026-02-30'`: `badAgreementDate`. `agreementDate: '2025-11-12'`: none. `questions: []`, `provisions: []`, a blank provision line, `issuer: ' '`, `agreementVersion: '  '`: `emptyText` each. `primarySource: 'nope'`: `primarySourceMissing` |
| V3 | The shared rules on a card record | A card record with a repeated id gives `duplicateId`. A link address that is not `https://` or has a query gives `badUrl`. A guide and an example may share no id |
| V4 | `checkContent` on the shipped register | At 2026-12-25 `[]`. At 2026-12-26 a `stale` problem for each of the six records of RG11 above with `daysOld` 31. At 2026-11-20 a `checkedAfterToday` for each of the 65. A withdrawn guide is not reported stale |
| P1 | `cardGuideSheet(view, 'balance', defaultQuestion, input)` on 2026-12-02 | `kind` `cardGuide`, title `Get my remaining balance`, `fictional` false, `pages` null. Section ids in order: `intro`, `balanceReturnQuestions`, `example-jpy8`, `example-release-pay`, `pending`. Footer versions `[{ id: 'card-guide', version: 1 }, { id: 'jpy8', version: 1 }, { id: 'release-pay', version: 1 }]`. The `My question` row holds the default question. The five asks are a checklist. Each example's `fields` block has the four rows of U4 |
| P2 | `cardGuideSheet(view, 'bank', ...)` | Title `Do I want a bank account?`. One section, `bankingQuestions`, holding the checked paragraph, the two intro paragraphs, a checklist of the eight topics, the three notes, a `source` block for the CFPB address and one for the Bank On address (the test reads both from `register`, since no `https:` literal may stand in a test under `src/packages/sheets/`), and a one-line write-in. Footer versions `[{ id: 'card-guide', version: 1 }]` |
| P3 | `printedQuestion` | `'  Can I   get\nmy money?  '` gives `Can I get my money?`. A 250 character text gives its first 200. A text of 199 characters, a space and more, gives 199 characters with no trailing space. `''` and `'   '` give `''` |
| P4 | A balance sheet with the question `''` | The `My question` block is a `writeIn` of 2 lines, and the default question is nowhere on the sheet |
| P5 | A stale view, 2026-12-26 | The `intro` section holds the stale guide warning after the checked paragraph. Each example section holds its row block, the stale example warning and one `source` block, and no provision paragraph, no `Section one` and no checklist of example questions. The five asks are still a checklist |
| P6 | A planted `conflict` example | Its section holds the rows, the notice, the questions heading, a checklist of its questions and the `source`. It holds no provision line |
| P7 | A withdrawn view, both parts | Sections `intro` (the checked paragraph and the notice) and `sources` (a `source` block for each entry), and no checklist |
| P8 | Every sheet text | No section of any guide sheet is `boxed` or `copyByHand`. `toPlainText` is `''`. No cell has kind `money`. `findBannedPhrases` finds nothing in any paragraph, label, checklist item or heading, for both parts, on 2026-12-02 and 2026-12-26 |
| P9 | Every `source` block of every guide sheet and every week sheet section | Its `url` is the address of a link in the register. No address is written in the sheets package |
| P10 | The balance sheet's `fields` rows and paragraphs | Where the guide text says `ACH` or `teller` the sheet repeats the record's text exactly. No line is shortened or reworded |
| P11 | `balanceQuestionsSection(view, q, true)` and `(view, q, false)` | The first starts with the checked paragraph, the second with the question block |
| P12 | `cardGuideSheet` called twice with the same input | Equal results, and the input view is not changed |
| K1 | `weekSheet` for `danaExampleSession` with options `FIVE` and `guide` given | The same sections as the same call with no `guide` and no guide id: no guide section |
| K2 | The same with both ids added to `sections`, a `guide` of the shipped view and the default question, and a footer whose `versions` is `[{ id: 'card-guide', version: 1 }]` | Section ids in order: `plan`, `balances`, `costs`, `firstGap`, `balanceReturnQuestions`, `bankingQuestions`, `returnBlock`, `handwriting`. Each guide section starts with the checked paragraph. The return block and its Check line are the same as in K1. The `Source versions` row reads `card-guide, version 1`, where K1's reads `None used on this sheet` |
| K3 | The ids in `sections` and no `guide` | Both sections are left out, and nothing throws |
| K4 | `applicationSummary` and both guide ids together | The order is `applicationSummary`, `balanceReturnQuestions`, `bankingQuestions`, `returnBlock` |
| K5 | A session built with `apply`: `setPlan` with start `2026-12-01` and 14 days, then `setSnapshot` with cash known 0 and card known 5000 cents with access `unavailable`; options `balances` and both guide ids | The `Usable total` row reads `$0`. No guide section holds a money cell or a `$` figure |
| K6 | `weekSheet` for `danaExampleSession` with both guide ids and a `guide` whose `content` is the `withdrawn` view of a planted withdrawn guide | `balanceReturnQuestions` and `bankingQuestions` each hold two paragraphs, the checked line and `guideWithdrawnNotice`, and no checklist, no `writeIn` and no `source` block |
| Q1 | `createQuestionHolder()` | Reads null, and `holds()` is false. After `write('x')` it reads `x` and `holds()` is true. After `write('')` it reads `''` and `holds()` is true. After `drop()` it reads null and `holds()` is false |
| DW4 | `dropWork` with the question holder written `x` and the other holders as ticket 19 left them | One call empties the question holder. `leaveHandlers` given a function that calls it: `leave()` and a persisted `show` empty the holder, and a `show` that is not persisted leaves it. `clearWork(accept, drop)` empties it and `clearWork(reject, drop)` leaves it |
| Q4 | `startingQuestion(null, d)`, `startingQuestion('', d)`, `startingQuestion('abc', d)` | `d`, `''`, `abc` |
| Q5 | `rememberQuestion` with text equal to the default, then with other text, then with `''` | The holder reads null, then the text, then `''` |
| Q6 | `sheetCanShow` for `{ kind: 'cardGuide', ref: 'balance' }` and `'bank'` | True. For `ref` null and `'other'` it is false |
| Q7 | `copyCanShow` for the same two subjects | False, because no section is marked for copying by hand |
| Q8 | With the system time set to `2026-12-02T12:00:00`, `buildSheet` for a `weekSheet` subject on `danaExampleSession` with both guide ids in `options.sections`, and with `held` `{ ...noHeld, guideQuestion: 'Hello' }` | The guide sections hold `Hello`. The footer versions are `[{ id: 'card-guide', version: 1 }]`. With `held` `noHeld` they hold the default. With neither id ticked the versions are `[]` |
| Q8b | The same clock, `buildSheet` for a `weekSheet` subject on `reneeDraftedSession` with `requests` and `balanceReturnQuestions` in `options.sections` and `noHeld` | The footer versions are `[{ id: 'hardship-request', version: 1 }, { id: 'card-guide', version: 1 }]`: the guide clause comes after the clause of ticket 19. With `requests` alone they are `[{ id: 'hardship-request', version: 1 }]`. On `danaAsked37Session` (a timing request only) with both boxes ticked they are `[{ id: 'card-guide', version: 1 }]`, because a week sheet lists no version of the record `timing-request` |
| Q9 | `buildSheet` with `copy` true for a week sheet subject | The model holds the return block only, whatever was ticked |
| Q10 | The registered screens | `card-guide` and `bank` are registered, `canShow` is true for an empty memory, and their titles are `Get my remaining balance` and `Do I want a bank account?` |
| Q11 | `holdsWork(emptySession, null, question.holds())` with the real question holder, as `clear.tsx` calls it with `request.holds() || cardBill.holds() || question.holds()` | False while the holder is new. True after `write('x')`. False after `drop()`. A browser path cannot reach this state, because the foot's `Clear my work` needs session work, so the row is a unit row |
| B1 | At 360 by 740 with the clock fixed at 2026-12-02, Start, then press `Check release-card terms` | Start's buttons are `Work on my money`, `Start food assistance`, `Ask about a card bill`, `Check release-card terms`, `Try a fictional example`, `Print a blank week sheet`. The heading `Get my remaining balance` has focus, the title is `Get my remaining balance - ` and the site name, the address is the origin, and `history.state` is `{ app: true, screen: 'card-guide', load }`. `a11y.check('card-guide/empty')` |
| B2 | The text of `main` on the balance screen | These fragments, each found after the one before it: `Official sources checked November 25 2026.`, the three intro lines, `Find my terms`, the field label and hint, `Ask which of these apply`, the five asks, the two notes, `To read an agreement for yourself, start with this directory.`, `Two examples, with their sources`, the two intro lines, `Example: JPY8`, `Example: Release Pay`, `A pending check is not money I can use`, the four pending lines |
| B3 | The question field | One textbox named `My question for my card company`, value the default question, `maxlength` 200, the text typed beyond 12 lines is cut, `autocomplete` `off`, `spellcheck` `false`, described by its hint. It is not required |
| B4 | The two examples and the links | JPY8 shows its four rows, the three provision headings and its five questions. Release Pay shows its four rows, its one provision and its four questions. `main a` is three links with these addresses in order: the directory, the JPY8 agreement, `https://releasepay.com/`. Each has `target` `_blank`, `rel` `noopener noreferrer` and `referrerpolicy` `no-referrer`, and its text ends with `(opens the official site in a new tab)`. The `Link not working?` line shows three times. The source index lists the same three addresses as text. Each of the three links is directly followed by one `Link not working?` line, and every `href` is in `registerAddresses()` (from `e2e/support/register-addresses.ts`, ticket 19's helper) |
| B5 | Tab from the heading, no session, at 360 and 1280 | The stops in order: the question field, the directory link, the JPY8 link, the Release Pay link, `Print these questions`, `Do I want a bank account?`, `Back to start`, `Blank sheet to print`, `About and limits`. Each shows a focus ring. No sideways scroll at 320 or at 200 percent text |
| B6 | Replace the question with `What can I get back, and how soon?` and press `Print these questions` | The preview opens, its `h1` is `Get my remaining balance`. The sheet's `h2` headings are `About this guide`, `Questions about getting my card balance back`, `Example: JPY8`, `Example: Release Pay`, `A pending check is not money I can use`. The `My question` row reads the typed text. `Print this sheet` calls the stubbed print once and the line `If nothing printed, your work is still here.` shows. There is no `Copy by hand instead`. `a11y.check('card-guide/filled')` on the screen before, `sheet/filled` and `sheet/after-print` here |
| B7 | After B6 press the browser's Back, then Forward | Back shows the field with `What can I get back, and how soon?`. Forward shows the preview with the same row |
| B8 | Clear the field, then print | The preview has no default question and no typed text. It has a `My question` label with two ruled lines |
| B9 | The balance part to a PDF in Chromium | `artifacts/card-guide/balance-part.pdf` has at most 4 pages. In the text, `About this guide` comes before the other four section headings. After `squash`, the text holds `Section one`, `Section twenty-five`, `zero dollars`, the three addresses and `Versions: card-guide v1, jpy8 v1, release-pay v1` in the footer, and no heading of a bank section |
| B10 | From the balance screen press `Do I want a bank account?` | The heading `Do I want a bank account?` has focus. The text is in order: the checked line, the two intro lines, `Questions to ask about an account`, the eight topics, the three notes. Two links, the CFPB address and `https://joinbankon.org/accounts/`, with the same attributes as B4, each directly followed by one `Link not working?` line, and each `href` in `registerAddresses()`. Stops: the CFPB link, the Bank On link, `Print these questions`, `Get my remaining balance`, `Back to start`, `Blank sheet to print`, `About and limits`. `a11y.check('bank/empty')` |
| B11 | Print from the bank screen | One section, `Questions about bank accounts`. The PDF `artifacts/card-guide/bank-part.pdf` has at most 2 pages and holds both bank addresses as text. It holds no `JPY8` |
| B12 | With the clock fixed at 2026-12-02 and no example loaded: press `Work on my money`, type cash `0` and card `50`, choose `Not available`, press `Review my money picture`. Press `Back to start`, `Check release-card terms`, then `Print these questions` and `Print this sheet`, then `Back to start`. Press `Work on my money`, type cash `50` and card `0`, choose `Available`, press `Review my money picture` | First picture: `Usable total` is `$0`, with no `does not include` line. After the guide is printed, `Work on my money` shows the field `Day 1: the day I counted this money` and not the line `These dates are fixed because a sheet was printed with them.`, and its Cash and card fields hold the first values. The second values replace them. Second picture: `Usable total` is `$50`, once |
| B13 | With Dana's example loaded, open the balance screen, then the bank screen | Each outside link is preceded by `Before I open this link: print or copy my work. This page can lose it while I am away.` and `Print or copy my work first`: three times on the balance screen, twice on the bank screen. With no session the line is not shown |
| B14 | Dana's example loaded, the question typed as in B6, then `Back to start`, `Back to my money picture` and `My week sheet` | For Dana, with no request and no record, the list has 8 boxes (the six of ticket 23 and the two new ones). The five of ticket 23 are ticked, `Facts for an official application (money on hand, not income)` is not, and the two new boxes, `Questions about getting my card balance back` and `Questions about bank accounts`, follow it and are not ticked. Tick both and press `Preview and print`. The `h2` order puts the two guide sections after `First gap and payment limits` and before `To continue on the website`. The `My question` row reads the typed text. The footer reads `Versions: card-guide v1`. The PDF `artifacts/card-guide/week-sheet-with-guide.pdf` has at most 7 pages. Printing locks the plan dates as before. `a11y.check('week-sheet/filled')` |
| B15 | Type a question, reload, press `Check release-card terms` | The field shows the default question. The page is Start after the reload, as for every screen |
| B16 | The seeded journey in `privacy-guard`, after the steps of ticket 19 (they end on the Ask about my card bill screen) | Steps added: press `Back to start`, press `Check release-card terms`, fill the field with `SEED-ASK-M9`, press `Print these questions`, press `Print this sheet`, go back, and expect the field to hold `SEED-ASK-M9`. The guard finds no request beyond same-origin static GETs, no storage write, the origin as the address, and no seed form in any request, address, state, storage, title or console line |
| B17 | Type a question, press `Do I want a bank account?`, then Back, then Forward | The field holds the question after Back. Forward shows the bank screen. The heading has focus each time |
| B18 | Dana's example loaded, type a question, press `Clear my work` in the foot, then `Clear my work now`, then open the balance screen from Start | The field shows the default question |
| B19 | The clock fixed at 2026-12-25, then 2026-12-26 | Day 30: no warning on either screen and both examples show their terms. Day 31: the balance screen shows the stale guide warning, each example shows the stale example warning and its link, no provision heading and no `Questions for this example`. The field and the asks are still there. The bank screen shows the stale guide warning. The preview and the PDF hold the same warnings and no `Section one`. `a11y.check('card-guide/stale')` and `a11y.check('bank/stale')` |
| B20 | On the balance screen, clear the question field, then type 201 letters into it one key at a time with `pressSequentially` | The field holds 200 characters and no error message shows anywhere on the screen. Pressing `Print these questions` prints those 200 |

Rows by test file: `card-evidence.test.ts` holds E1 to E7, U1 to U13 and V1 to V4. `card-guide.test.ts` in `sheets` holds P1 to P12, and `week-sheet.test.ts` holds K1 to K6. Q1 is in `question-slot.test.ts`, DW4 is in `memory.test.ts`, Q4 and Q5 are in `guide-question.test.ts`, Q6 to Q9 and Q8b are in `build-sheet.test.ts`, Q10 is in `resolve-entry.test.ts`, and Q11 is in `clear-work.test.ts`. `e2e/card-guide.spec.ts` holds B1 to B15 and B17 to B20, and B16 is in `e2e/privacy-guard.spec.ts`. The browser rows run under the privacy guard and the accessibility fixture. A row that has no `a11y.check` named in it calls `a11y.notApplicable` with a reason that names the row that checks, because the fixture fails a test that calls neither. No row opens an outside link.

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on the default, and the owner can confirm or change each one.

| Reading | Default taken |
|---|---|
| The issuer shown | `JPay` for JPY8 and `Release Pay` for Release Pay, which are the names the PRD uses. The row is labelled `Issuer named in the source`, because the PRD does not say which bank issues either card |
| One sheet or two | The balance part and the bank part print as two sheets, one from each screen, so a person who wants only the bank questions prints one or two pages. The PRD's one guide stays one record, one sheet kind and one set of questions |
| Digits in authored text | The register test bars digits in prose, so `$0` is written `zero dollars` and the sections are `Section one` and `Section twenty-five`. The one exception is the program code `JPY8`, which the test now skips |
| The editable question | A text area, at most 200 characters, held in memory beside the entry draft. Spaces and line breaks are collapsed when it prints. An empty question prints a write-in line labelled `My question`, not the default |
| A held question and the Clear screen | A held question makes the Clear screen offer to clear, as the card bill draft does, because any holder of unsaved typing counts as work. The foot's `Clear my work` button still needs session work, as for the entry draft, so a person with only a question reaches the Clear screen only through the history. The question does not turn on the browser's leave-page prompt |
| The question and the week sheet | The week sheet's guide section prints the question as it is on the balance screen, or the default when it was never changed. The week sheet screen has no field of its own |
| Source versions on the week sheet | The return block's `Source versions` row lists every version in the footer, so with a guide section ticked it reads `card-guide, version 1`. The guide version also prints in the page footer. The row and the footer name the same sources |
| Where the two week sheet options sit | After the application summary, unticked, and printed before the return block |
| Sections that may break between rows | The guide's sections and the example sections may break between rows, which is a one-function change in `sheet-view.tsx`, so one tall section does not push a half-empty page |
| An example that is stale and not current | Stale is tried first, so a stale conflict shows the stale warning and its source. A non-current example that is not stale shows its notice, questions and source |
| An example with status `directoryEntry` | The register check rejects it. The view treats it like `unknown`, so a bad record never shows terms |
| A withdrawn guide | The screens show the notice and the source index and no field or print button. A week sheet section for it prints the checked line and the notice only |
| The print button label | `Print these questions` on both screens. Each prints its own part |
| The start entry | `Check release-card terms` and its description are ticket 06's wording and are not changed |
| Link text | A link's text is its register label. There is no separate action string for the guide's links |
| What the week sheet sections hold | The balance section holds the checked line, the question, the five asks with their notes, the directory source and the write-in. It leaves out the two examples and the pending-check paragraphs, which print with the balance part only. The bank section is the whole bank part |
| Withdrawn and missing guide on a screen | The screens show the notice and no field, or the heading only. No browser row reaches them, because the shipped register has no withdrawn record. Rows U8, U9 and P7 hold the view and the sheet. The second export of decision 15 is where a browser can reach them |
| Back and Forward across two previews | One sheet subject is held for all `sheet` entries, as for every sheet. A preview reached again by Back or Forward shows the sheet chosen last |
| The line limit of the question box | 12 lines, as for the two request wordings, because the one `TextArea` part needs a line limit. The 200 characters are reached first |
| Typing in the question field | Any text is accepted, 200 characters at most. The field has no error state, so it has no error row |

## Comments

- Deferred 2026-12-03: the owner cut this ticket for now to reach the Dec 10 end ("approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."). Its acceptance check reads unverified at Gate 3 until it is built.
- Done 2026-12-10: Built on `second-build` (`3a85167`). Review: PASS (independent Tier 2 review `35e99651`, 0 blockers; minor nits addressed before final check). Owner approvals applied on 2026-12-10: `question` holder wired into `draftHeld` (`PS-03`) and passed to both `preview.tsx` and `week-sheet.tsx`; `bank` linked from `card-guide` (no third Start button); `sheet-view.tsx` `breaksBetweenRows` scopes `'ways'` to `routeCard`; `FIRST_LOAD_LIMIT_BYTES` raised to `335,000` (measured `332,310 B` gzip). Register now holds 72 records (69 prior + `card-guide`, `jpy8`, `release-pay`; RG9 holds 11 addresses, 11 distinct). Existing tests updated for the longer register / two new screens / two new week-sheet boxes: `route-content.test.ts` (RG1, RG9, RG10, RG11), `credit-content.test.ts` (CC1: 72), `hardship-content.test.ts` (M13: 5 stale on 2026-12-26, 72 on 2026-11-20), `recheck.test.ts` (`OWNER_READ_OPEN` + 3), `resolve-entry.test.ts` (Q10), `start-entries.test.ts` (`card-terms`), `section-options.test.ts` (SO1, SO2, SO5), `assembled-build.test.ts` (`make()` + 2 guide box labels), `scripts/a11y-coverage-checks.test.ts` (`routes/withdrawn`), `e2e/start.spec.ts` (S1, S17, S21, S24), `e2e/frame-layout.spec.ts` (FR10), `e2e/money-journey.spec.ts` (2 guide boxes), `e2e/record-what-happened.spec.ts` (Y5: 9 boxes), `e2e/sheet-layout.spec.ts` (SL9 tall viewport 1700px to fit 9 boxes), `e2e/privacy-audit.spec.ts` (`DEFERRED_SCREENS = []`, D5b, post-Clear check), `e2e/seeds.ts` + `e2e/privacy-guard.spec.ts` (G28 + `SEED-ASK-M9`), `e2e/support/seeded-journey.ts` (B16), `e2e/support/a11y-table.ts` (`card-guide` and `bank` rows). Row coverage: `src/packages/content/card-evidence.test.ts` (E1–E7, U1–U13, V1–V4), `src/packages/sheets/card-guide.test.ts` (P1–P12), `src/packages/sheets/week-sheet.test.ts` (K1–K6), `src/ui/shell/question-slot.test.ts` (Q1), `src/ui/shell/memory.test.ts` (DW4), `src/ui/screens/card-guide/guide-question.test.ts` (Q4, Q5), `src/ui/screens/preview/build-sheet.test.ts` (Q6–Q9, Q8b), `src/ui/shell/resolve-entry.test.ts` (Q10), `src/ui/screens/clear/clear-work.test.ts` (Q11), `e2e/card-guide.spec.ts` (B1–B15, B17–B20; PDF page counts: `balance-part.pdf` 3 ≤ 4, `bank-part.pdf` 1 ≤ 2, `week-sheet-with-guide.pdf` 7 ≤ 7, `balance-part-stale.pdf` 2), `e2e/support/seeded-journey.ts` (B16). Full `vp run check` passed 9/9: lint 729 formatted / 663 files clean, 206 unit files (3,640 passed, 4 skipped, 1 todo), 332,310 B gzip (32 export files), Chromium 1,534 passed (7 skipped), WebKit 1,497 passed (44 skipped), a11y coverage verified. Unverified in browser until Ticket 29: `card-guide/withdrawn` (proved at unit seam in U8/P7/K6; second export built in Ticket 29). Open owner source-reads in Ticket 32: `card-guide`, `jpy8`, `release-pay` checked dates stay `2026-11-25`. Non-blocking review note deferred to Ticket 58: `src/ui/wren/wren.tsx:136` `typing` check omits `cardBill.holds()` and `question.holds()`.
