# 57: Credit and identity

**What to build:** A new section, "Credit and identity", for a person in their first week home who wants to see their credit report, has met a debt they do not know, has a child support question, thinks someone used their name, or wants to protect it. It opens with one question, "What brings you here?", with five plain choices. Each choice opens a short route of official steps (3 or 4), each step naming the agency that runs it and linking to its own page. The route "See my credit report" also teaches how to read a report: the parts of a report, what each part is, what it means and what to look for, on a fictional report for Dana, then a short list of the words a report uses (bureau, collection, inquiry, dispute, freeze, fraud alert).

The section takes nothing in. It has no field, no upload and no stored answer. It never says what a line on a person's own report is. An unfamiliar line stays "a line you do not know" until an agency says otherwise; it is never called identity theft or fraud.

It is reached three ways: a new door on Start beside "Work on my money"; a new tab at the end of the top bar; and sideways links between routes. Food stays in the tabs and becomes a smaller, quiet entry on Start. When the person's own numbers compare under the official food limits, the money picture draws its "Food help you can ask for" section first.

**Built in four stages, and it can stop after stage 2.** See Size and schedule risk.

**Blocked by:** 55, 56 (both done)

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-06 in `spec.md`, Revised Plan: "go with the critic's picks", which the coordinator recorded as "Credit and identity: direction B, 'Questions first' ... with direction A's annotated sample report folded into 'See my credit report', so the section also teaches how to read a report: what each part is, what it means, and what to look for, on Dana's fictional report. A short list of the words a report uses (bureau, collection, inquiry, dispute, freeze, fraud alert) goes with it. Direction C's line-by-line sorting is a later ticket. The child support, old-debt and time-limit wording is read against primary sources before it ships." Also the owner's "a credit and identity section on Start beside 'Work on my money' (from the owner's research idea 9: getting and reading credit reports, old debts such as child support arrears, and checking for identity theft, by official routes only, with its own wording and icons)", the owner's "a smaller food entry on Start, with the money picture bringing food forward when the person's numbers compare under the official limit ('Smaller entry plus hints')", and "assets and libraries.. you can bring this into the app itself too." The owner's standing instructions hold: the coordinator decides by recommendation and records each decision here for the Gate 3 read; `DESIGN.md` no longer governs look, layout or motion (the redesign mockup and the app's own screens do); the product invariants, the content rules, privacy and the accessibility checks still hold; the first-load limit may be raised in small steps, each raise recorded. The research is `Capstone_Research/01_How_Might_We_Ideas/idea_9_financial_reentry_and_identity_theft.md`; its exclusions are listed under "Not in this ticket". The prototypes are in `.scratch/first-build/team/prototypes/2026-12-06/credit/` (B is the base, A's sample report is folded in, `compare.html` holds the critic's notes).

## What was read, and what it settles

Read on 2026-12-06 for this ticket, by a page fetch whose text a small model summarised, so the quoted words below are the summary's and the owner's own read in ticket 32 confirms the exact wording. The "Page date" is the date the page shows for itself.

| Code | Agency and page | Address | Page date | What it settled |
|---|---|---|---|---|
| F1 | Consumer Financial Protection Bureau (CFPB), "How do I get a free copy of my credit reports?" | `https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-a-free-copy-of-my-credit-reports-en-5/` | reviewed Oct 15 2026 | A free report from each of the three major companies once a week at AnnualCreditReport.com, "authorized by law". It does not say who runs the site |
| F2 | CFPB, "What is a credit report?" | `https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-report-en-309/` | reviewed Oct 29 2026 | The parts of a report: personal information (past names, addresses, phone numbers), credit accounts (type, status, limit or amount, balance, payment history, open and close dates, creditor), collection items (missed payments, debts sent to collections, and overdue child support reported by a government agency), public records (bankruptcies), inquiries (companies that accessed the report). This settles that child support can appear on a report, and that the report has five parts, not four |
| F3 | CFPB, "Credit reports and scores: key terms" | `https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/answers/key-terms/` | reviewed Dec 28 2022 | Credit reporting company (credit bureau); inquiry "a request to look at your credit file"; security freeze "prevents new creditors from accessing your credit file"; fraud alert "requires creditors who check your credit report to take steps to verify your identity". It does not define collection or dispute |
| F4 | CFPB, "What is a statute of limitations on a debt?" | `https://www.consumerfinance.gov/ask-cfpb/what-is-a-statute-of-limitations-on-a-debt-en-1389/` | reviewed Oct 28 2026 | "In many states there may be a time limit" for legal action on a debt; most are three to six years, some longer; "making a partial payment or acknowledging you owe an old debt" may restart the time period. General information, not legal advice |
| F5 | CFPB, "What information does a debt collector have to give me about a debt I'm being asked to pay?" | `https://www.consumerfinance.gov/ask-cfpb/what-information-does-a-debt-collector-have-to-give-me-about-a-debt-im-being-asked-to-pay-en-331/` | reviewed Jan 29 2024, modified Sept 10 2024 | A validation notice comes with the first contact or within five days of it, gives an end date for a 30 day dispute window; if you ask in writing within it, the collector "must pause collecting the amount of the debt you are disputing" until it has responded |
| F6 | CFPB, "How do I dispute an error on my credit report?" | `https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/` | reviewed Sept 2 2026 | Start by disputing with the credit reporting company, which "must investigate your dispute"; the page lists online, mail and phone options for each bureau; companies that supplied the information generally must investigate and respond within 30 days. It does not say the dispute is free and does not give the bureau's own time limit |
| F7 | Federal Trade Commission (FTC), "What to know about credit freezes and fraud alerts" | `https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts` | "August 2025" at the foot, not labelled | "There's no cost to place or lift a credit freeze"; contact all three bureaus (Equifax, Experian and TransUnion); an initial fraud alert lasts one year and can be renewed |
| F8 | FTC, "Report identity theft" | `https://www.ftc.gov/news-events/topics/identity-theft/report-identity-theft` | none shown | IdentityTheft.gov is "the federal government's one-stop resource to help people report and recover from identity theft", with step-by-step guidance and printable checklists and sample letters. The page does not use the words "recovery plan" |
| F9 | California child support services, `childsupport.ca.gov` home page | `https://childsupport.ca.gov` | none shown | Local child support agencies can help get and change support orders and collect, send and track payments; they do not handle custody, visitation, divorce or spousal support, and do not represent either parent. The home page gives no way to find a local office; it links to a "Contact Us" page and an online enrolment form |
| F10 | AnnualCreditReport.com | `https://www.annualcreditreport.com/` | not read | The fetch returned HTTP 403. The address is not a claim; it is opened by hand in ticket 32 |
| F11 | California Legislature, Family Code section 4007.5 | `https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=FAM&sectionNum=4007.5` | not read | The fetch returned HTTP 403. The address has a query part and cannot be a link record (a record's addresses carry no `?`); the owner's read finds a clean address or the line stays held (H4) |
| F12 | IdentityTheft.gov | `https://www.identitytheft.gov/` | not read | The fetch returned only the page title. The address is opened by hand in ticket 32 |

## Held lines

A line the prototypes wrote that no page above states stays out of the build until the owner's read confirms it. Each has a row so it can come back with a version raise. The routes and the reader work without them.

| Id | The held line | What blocks it |
|---|---|---|
| H1 | "No internet or phone? You can also ask for your reports by mail. The official site explains how." | F10 not read. The research cites the CFPB reentry supplement, page 75, which this ticket did not open |
| H2 | "A site with a similar name is not the official one." and "If a site asks you to pay ... go back to AnnualCreditReport.com" as a warning about look-alikes; also "A company that asks for money to do these things for you is not the official route" (the prototype's step 3 of Protect my name) | No page read says it |
| H3 | "The bureau must look into it for free, generally within 30 days" (15 U.S.C. section 1681i) | F6 gives the 30 days to the company that supplied the information, and says nothing about free. The statute's text on a government site is to be read |
| H4 | "California law can pause an order during a long stay inside, and payments start again later. The dates depend on your order, so ask. Source: Family Code section 4007.5." | F11 not read. The route carries no pause claim until it is |
| H5 | The agency's own name, "California Department of Child Support Services", and "its site helps you find your county office" | F9 does not state either. The official box says "California child support services" until the owner reads the page's own name for itself |
| H6 | "Each bureau keeps its own file, and the three can differ." | No page read says it |
| H7 | "IdentityTheft.gov ... gives you a recovery plan" | F8 says "report and recover" and describes guidance and tools; it does not say "recovery plan" |
| H8 | "They can tell you what they have on record for your case", and "how to contact one", said of the local child support agencies | F9 lists what the agencies do (orders and payments). It does not say they can report what is on record, and the home page gives no way to find or reach a local office (see also H5) |
| H9 | "You can lift it when you need to apply for credit yourself", and "until you lift it", said of a freeze | F7's summary says there is no cost to place or lift a freeze. It does not say when a person would lift one |

## Coordinator's decisions

By recommendation under the owner's standing instruction, for the owner's read at Gate 3.

1. **One section, direction B, with A's reader folded into one route.** Five routes: See my credit report (4 steps), A debt I do not know (4), Child support, California (3), Someone used my name (4), Protect my name (3). The report route's steps are: 1 Use the one official site, 2 Ask for all three, 3 Read it part by part (the annotated sample), 4 The words a report uses. Direction C's sorting of lines is not built; no mark the person makes is kept.
2. **Two new record kinds, not the food `route` kind.** `creditRoute` (five records) and `creditReader` (one record: the sample report's parts and the glossary). The food chooser lists every record of kind `route` (`routes.ts`), `foodCanShow` and `record-form.ts` look for it, and `route-content.test.ts` RG1 pins the register at 62 ids; a credit record of that kind would appear in the food chooser. Both new kinds carry the rule 1 fields through `RecordMeta`: id, version, owner, primary source and its links, checked date, review status, applicability, tier, withdrawn. Tier is `maintainedGuide` and status `currentGuidance`, so the existing stale rule applies as it does to a food guide: more than 30 days past `checked`, the record's steps are not shown and its official sources stand in their place (strings E1 and E2). A route and the reader go stale on their own dates.
3. **Only read lines ship.** Every line in the Strings table is either written by the site (A) or traced to a read page (R and its code). The held lines (H1 to H9) are not built. A claim about what an agency does, a duty, a time limit, a cost or a length of time is attributed ("The CFPB says ...", "The FTC says ...") and never stated as the site's own. Three exceptions, each marked on screen or by its place: the meanings of the report's parts and of the six words (D5, D10, D21, G2, G4, G6 and the first sentence of G8, G10 and G12) are the CFPB's and the FTC's own definitions, and the lead lines R1.3a and G13 say so; the one-line promise under a choice (K6, K15) and the words in a link box ("what it does") say what the linked page covers, under the label "Official route"; and a line the site writes about itself (A) claims nothing about an agency.
4. **Dates.** Each record is stamped `checked: '2026-12-06'` and `version: 1`, the day the pages above were read, and holds only lines that were read. Ticket 32's owner reads on or after 2026-12-09 re-stamp them; until then a record is current through 2027-01-05 (day 30) and stale from 2027-01-06. A new line from a held row raises the version by one and needs the owner's read first. The coordinator adds the six records to ticket 32's tables (see "Proposed changes"). **The owner's gate.** The owner's condition, in his words recorded by the coordinator: "The child support, old-debt and time-limit wording is read against primary sources before it ships." The stamp above is a summary tool's read, not the owner's. So the lines that carry that wording ship only after ticket 32's own reads confirm them. If those reads (Thu Dec 10) have not confirmed the R lines from F2 (child support on a report), F4, F5 and F9 by Gate 3 (Fri Dec 11), the coordinator makes one commit before anything is deployed: `credit-debt` and `credit-support` get `withdrawn: true` (the question then offers three choices, row CG1), the second sentence of D16 and the whole of D19 are taken out of the reader (they are held until read, with a version raise), and the rows named in CG1 are edited in that same commit. The builder builds and tests with all five routes live; the commit is a flip of two words and two deletions, not new work.
5. **No input, no stored answer.** No `input`, `textarea`, `select` or file control on any credit screen. The route in view lives in the screen's memory (the subject), the step in React state; a reload loses both. Nothing in the section is written to the session, a draft holder, a URL, a title, storage or a request. Invariant 5 and rule 7 hold by having nothing to hold.
6. **Screens.** Two new screen ids, `credit` (the question) and `credit-route` (a route, step by step), both wide, in the registry and under the new tab. `Subject` gains `credit: { route: string; step: number } | null`, null in `emptySubject`. Opening a route sets it; "Next" and "Back" move the step in the component and never push a history entry; "Change my answer" and "Pick a different question" navigate to `credit`. The browser's Back leaves the route for the screen before it. Focus goes to the step's heading on every step change, as on the guided start. **`canShow`.** `credit`: true unless every route is withdrawn (then the door and the tab are hidden as a dead button is never shown). `credit-route`: true whenever `subject.credit.route` names any of the five route records, withdrawn or not, so the view can draw the withdrawn notice (E3) and the source index; the view, not `canShow`, decides what shows. A subject with no such record (null, an unknown id, the reader's id, a food id) cannot show the screen, and both `navigate` (`shell.tsx`) and `resolveEntry` (`resolve-entry.ts`) then fall back to `start`, not to the question. **The eyebrow.** Both screens set `eyebrow: true` (`screens.ts`), so the shell draws no line of its own over them: `credit` draws K2 and `credit-route` draws C1, as the guided start does. With Dana loaded, no credit screen carries "FICTIONAL: DANA" over its heading; the tag is drawn only over the sample report itself (D1, step 3 of "See my credit report"), because nothing else in the section holds her data. **Clear my work.** An accepted clear also merges `credit: null` into the subject, so after a clear the browser's Back or Forward cannot reopen a route (row CE8).
7. **Start.** The door row is Money and Credit (`DOORS` becomes `['money', 'credit']`). The Food entry keeps its label and description ("Start food assistance", "Choose an official online or paper route. No money questions are asked.") and becomes the first entry of the quiet row, with its tab unchanged and its target unchanged. The food door's picture, its foot line and `FOOD_DOOR_LINES` are removed, with their test rows. The credit door follows the money door's look: a heading button stretched over the card, a description, a small hidden-from-assistive-technology picture with the "SAMPLE" tag, and a foot line. The picture is the first question of the section: the line "What brings you here?" and three of its choices as small pills (taken from the live choices, decision 17), then "and more". The entry order in `startEntries` becomes money, credit, food, card-bill, continue, card-terms, example, blank-sheet.
8. **The tab.** "Credit and ID", the fifth and last tab, shown whenever at least one route is live (the screen's `canShow`, decision 6), opening the question. It is current on `credit` and `credit-route`. The word "ID" is plain and short enough for a phone's second row; the full name is the screen's heading. Question 2.
9. **The question screen's choices.** The five choices are buttons in a column, each with its own small drawn icon and a one line promise, the child support one tagged "California". The label for child support is "I have a question about child support" and not the owner's draft "I owe or may owe child support": the prototype's own notes flag "owe" as a word a person may not want to tap about themselves. Question 1.
10. **Wording rules, applied.** No line says a person qualifies, is approved, is safe, will be cleared, or that a debt will come off or be forgiven. No line tells a person to pay or to acknowledge a debt; the old-debt caution says what the CFPB says and to find out first. No line says a line on a report is fraud, a theft, a victim or a finding. "Fraud alert" appears only as the name of the official tool. A dispute "asks for a check. It does not promise the line will come off." The sample report is fictional, labelled on screen with the tag `FICTIONAL: DANA` (`fictionalTagText('dana')`), and its made-up names and amounts match no real company.
11. **The reader's parts follow the CFPB's five, not the prototype's four.** F2 lists public records (bankruptcies) as a part. The sample has a fifth part, "Public records", that says none is listed in this sample. Question 5.
12. **Links.** Every outside address in the section is a link of a credit record, drawn only by `ExternalLink` (new tab, no referrer, no opener, the "Before I open this link" warning when work is held, "Link not working?" under it). `ExternalLink` always prints "Link not working?" with the line "The official addresses are written out under Official sources on this page" (`linkNotWorking`), so every step that has a link box also draws `SourceIndex` ("Official sources") under it, with the route's own sources; a step with no link box draws none. The done screen, the stale view and the withdrawn view draw it too. Each step has at most one link. No address is typed into a string. Each link's page is read as "Table 1" in ticket 32.
13. **Print.** Each route has a sheet, "Print this route with a blank log": the steps as numbers (not ticks, because the page cannot know what was done), the official places with their addresses written out, and blank dated lines. The report route's sheet also lists the five parts with what to look for and a table for lines the person is unsure of. The sheet carries no Dana data and so no fictional mark; it holds no field the person typed. It is a new sheet kind `creditRoute`; the frozen sheet types allow a new kind. It is a cut (stage 4).
14. **Motion, assets, libraries.** CSS only, in the app's own style sheets. The choices rise in one after another; a step's content eases in; the route's icon draws itself; the progress segments fill; all of it stops under `prefers-reduced-motion`, which changes nothing else. No library is added (none of GSAP, Motion or three.js), no image or video file, no font file, no new origin. The six icons (report, debt, child support, name, shield, plate) are small inline SVG in code, with no title text and `aria-hidden`. Two source bans shape this: B38 bans `https?:` outside `src/packages/content/`, so no SVG carries `xmlns="http://www.w3.org/2000/svg"` (React draws inline SVG without it); and B30 bans `style=`, so the staggered rise cannot use an inline `style={{ '--i': n }}`. The delays are set by `:nth-child(n)` rules in `credit.module.css`. The builder runs the source scan after stage 2a. The owner's allowance of generated images, video and motion libraries is not used here; the prototype said the section is complete without them.
15. **First-load size.** The limit in `scripts/export-checks.ts` is 230,000 bytes of gzip. The built `out/` of 2026-12-06 22:02 measures 227,280 (208,917 for the script, 17,681 for the style sheet and 682 for the page), so about 2,700 bytes are free. This ticket adds about 150 lines of strings of words (about 1,800 words), six records, two screens, a stepper, a reader, six icons and their CSS. My estimate, unverified: 10,000 to 14,000 bytes of gzip. **The ticket raises the limit to 250,000** in stage 1 and the builder records the measured size at each stage. Rejected: a second HTML file or code that loads later, because the site is one static document and nothing is requested after the first load (`CONTEXT.md`, Stack). After this ticket the page would be about 237,000 to 241,000, leaving roughly 9,000 to 13,000 under 250,000 (arithmetic from my own estimate, unverified). Other tickets draw on the same room and are not counted here: the helper, the landing page and the resume code, whose `qrcode` and `jsQR` the owner approved on the same day ("yes, add qrcode and jsQR"). Source ban B27 bans `import(`, so unless the resume code's ticket 60 changes that rule by its own tier 3 decision, both libraries load with the first document and `jsQR` alone is large (ticket 60 puts its unpacked size at 279,741 bytes). The limit will probably be raised again by whichever ticket lands later. **The coordinator sets the order in which tickets 57 to 62 land and records each measured size.** Question 3.
16. **Stages.** Four, each ending with the full check passing and an independent review, each committed on its own, each leaving a shippable app. Stage 2 is the commitment, due by the end of Tue Dec 8; stages 3 and 4 are optional and held back if not passed by the end of Wed Dec 9, the feature freeze. See Size and schedule risk.
17. **A withdrawn route is hidden wherever it is offered.** `creditChoices(today)` omits a withdrawn route. The three pills on the Start door are the first three live choices of `creditChoices` in the order report, debt, name, child support, protect (K5, K7, K12 while all are live), so a withdrawn route never shows as a pill; S5 shows only when more than three routes are live. K22 shows only when `credit-report` is among the choices. Every sideways button (R1.4b1, R1.4b2, R2.2b1, R2.4b1, R3.3b1, R3.3b2, R4.1b1, R5.1b1) and every related route on the done screen (C15) is hidden when its target route is withdrawn, and the prompt over it is hidden when none of its buttons remain. A stale target is still offered: the view it opens shows E1 and the sources. The view returns these lists already filtered (row CV12), so the screens hold no rule.
18. **The record types** (`types.ts`). `CreditGo = { label: string; route: string; step: number }` (a route id, a 1-based step). `CreditBox = { agency: string; what: string; linkText: string; link: string }` (`link` is the id of one of the record's links). `CreditStep = { kind: 'text' | 'reader' | 'words'; heading: string; lines: string[]; list?: string[]; caution?: string; fold?: { summary: string; text: string }; box?: CreditBox; prompt?: string; sideways?: CreditGo[] }`. `CreditRouteRecord = RecordMeta & { kind: 'creditRoute'; title: string; tag?: string; doneWhat: string; steps: CreditStep[]; links: OfficialLink[] }`. `CreditReaderRecord = RecordMeta & { kind: 'creditReader'; sample: { tag; heading; note; parts: { id: string; name: string; whatItIs: string; lines: string[]; lookFor: string[]; mark?: { line: number; mark: string; note: string }; note?: string }[]; close: string; caution: string; fictionalLine: string }; words: { word: string; meaning: string }[]; wordsNote: string; links: OfficialLink[] }`. A `reader` step and a `words` step hold only their heading and lead in `lines`; the parts and the words come from the reader record. The route view's steps are resolved: each carries its box with the link looked up, its `sideways` filtered (decision 17), and a `reader` step carries a nested `ReaderView` of its own (`ready` or `staleFallback` of E2) so that step 3 and 4 can be stale while steps 1 and 2 are not (row CV10).

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Authored-content rule 1: every route is a record | Route text in a component | All wording of the routes, the reader and the glossary lives in six records (`records/credit-*.ts`) with id, version, owner, primary source, checked date, review status, applicability, tier. The chrome (buttons, headings, "Step n of m") lives in `credit-strings.ts`, as `strings.ts` holds the food chrome |
| Rule 2: never infer | A fee, deadline, channel, office or phone number from memory | The records hold no phone number, fee, deadline or office. The only numbers are "30 days" (F5 and F6, attributed), "three to six years" (F4), "one year" (F7) and the sample's made-up amounts and years. Row CC4 scans every record for a phone number, a dollar figure outside the reader's sample lines, and the words "fee", "deadline" and "must pay". Held lines H1 to H9 stay out |
| Rule 4: stale content | A route more than 30 days old shows its steps | The view returns `staleFallback` with the warning and the source index. Rows CV3 to CV6 pin day 30 and day 31 from `register-dates.ts`, which holds no copy of the rule |
| Rule 5: fictional people labelled | The sample report seen without its label | Every screen that shows the sample (step 3 of "See my credit report") carries the tag `FICTIONAL: DANA` over the sample and the words E4. No other credit screen carries the tag, even with Dana loaded (decision 6). Rows RD2, CE12 |
| Rule 6: wording promises nothing | "Dispute", "freeze", "old debt" and "child support" invite promises | Decision 10. Row CB1 runs `findBannedPhrases` over every string of the six records and every export of `credit-strings.ts`, composed with their placeholders filled. A hand reading of the owner's own sentence list is the second check |
| Rule 7: no field asks for a name, number or upload | A log or a sample with a box | No field exists in this section (decision 5); the app's other screens, Enter's amounts and the food ZIP code, are outside it. Row CE2 counts form controls on every credit screen. The sample shows a made-up name and address, as text |
| Invariant 1 and 2 | Money | The section holds no amount of the person's, no calculation and no `Amount`. The sample's dollar figures are fictional text inside the reader record only. The food hint reads the session through the existing `foodHelpHint` and changes no figure |
| Invariant 5: nothing typed reaches a URL, request, log, storage | A route id or step in an address or title | The address never changes; the subject is in memory; the page title is the screen's fixed title. Row CE1 runs the privacy guard over every credit screen |
| Invariant 6: no AI | A "which sounds like you" classifier | None. The five choices are buttons; nothing is inferred |
| Invariant 7: one link component | An `<a>` in a new file | Row CE3 finds every outside `<a>` in the section and checks its attributes and that its address is in a credit record. The section's code uses `ExternalLink` only |
| Invariant 8: the product name from one value | "Paper Trail" in a string or sheet | No credit string names the product ("This site" stands in). The sheet's title and footer come from the shared sheet code and `app.config.ts`. Row CB3 scans the records and the chrome for the working name |
| Invariant 4: Dana and Renee are oracles | The sample report borrows Dana | The sample is its own invented text, not the Dana fixture, and no figure of her session is read. No expected value changes. The food hint changes the order of a section on a picture, never a figure; Dana's and Renee's rows are unedited |
| `DESIGN.md`, Words: "A day is always written with its number and its date" | The sample's "March 2019" | The sample's dates are months and years of a made-up report and name no day of the person's plan; this is the one exception, recorded for the coordinator's edit |

## Strings

Every person-facing string this ticket adds, word for word. A string not listed is unchanged. The last column: **A** is written by the site and states nothing about an agency, a law or a number; **R F#** is read at the page of that code in the table above; **chrome** is a fixed label with no claim. `{n}`, `{total}`, `{heading}`, `{what}` and `{date}` are filled by the code; no other function builds a sentence. The builder runs `findBannedPhrases` on every row, with the placeholders filled, and the result is recorded under Comments.

### The question screen (`credit`)

| Id | Where | Text | Source |
|---|---|---|---|
| K1 | Heading, level 1 and the tab's screen | `Credit and identity` | chrome |
| K2 | Small label over the heading | `Free official routes` | chrome |
| K3 | Lead paragraph | `Pick the one closest to now. You will see only the steps for it. You can come back for the others.` | A |
| K4 | The question, heading level 2 | `What brings you here?` | chrome |
| K5 | Choice 1, label | `I want to see my credit report` | chrome |
| K6 | Choice 1, line | `Get your three free reports and learn to read them.` | R F1 |
| K7 | Choice 2, label | `I see a debt I do not know` | chrome |
| K8 | Choice 2, line | `Find out what it is first.` | A |
| K9 | Choice 3, label | `I have a question about child support` | chrome |
| K10 | Choice 3, line | `California. Ask the agency what it has on record.` | A |
| K11 | Choice 3, tag | `California` | chrome |
| K12 | Choice 4, label | `I think someone used my name` | chrome |
| K13 | Choice 4, line | `Look first. Then use the official site.` | A |
| K14 | Choice 5, label | `I want to protect my name` | chrome |
| K15 | Choice 5, line | `A free freeze, and a look at your reports now and then.` | R F7 |
| K16 | Side note, heading level 2 | `How this works` | chrome |
| K17 | Side note | `One question, then a short route. Steps that do not fit you stay out of sight.` | A |
| K18 | Side note | `Each step names the agency that runs it and links to its own site. This section asks for nothing: no names, numbers or documents.` | A |
| K19 | Side note | `Nothing is saved. Reloading clears it.` | A |
| K20 | Side note, heading level 2 | `Not sure where to start?` | chrome |
| K21 | Side note | `Start with your credit report. It shows what is there, and the other routes make more sense after.` | A |
| K22 | Side note, button | `Start with my report` | chrome |

### Start and the tab

| Id | Where | Text | Source |
|---|---|---|---|
| S1 | Credit door, heading button | `Check my credit and identity` | chrome |
| S2 | Credit door, description | `Get my free reports, look into a debt, and protect my name.` | A |
| S2b | Credit door, description while the debt route is withdrawn (CG1) | `Get my free reports and protect my name.` | coordinator, 2026-12-07 |
| S3 | Credit door, foot line (the arrow is drawn by the code) | `Answer one question` | chrome |
| S4 | Credit door picture, tag | `SAMPLE` | chrome |
| S5 | Credit door picture, last line after the three pills (K5, K7 and K12 while all five routes are live; the pills come from `creditChoices`, decision 17), shown only when more than three routes are live | `and more` | chrome |
| T1 | The tab | `Credit and ID` | chrome |
| T2 | Page title of `credit` | `Credit and identity` | chrome |
| T3 | Page title of `credit-route` | `Credit and identity route` | chrome |

The credit door's picture also draws K4 as its first line. Food's label and description on Start are unchanged.

### The route screen (`credit-route`), shared by all five routes

| Id | Where | Text | Source |
|---|---|---|---|
| C1 | Over the heading | `Step {n} of {total}` | chrome |
| C2 | The side list's heading | `Your route` | chrome |
| C3 | Under the side list | `Only the steps for your answer are shown. Nothing here is saved.` | A |
| C4 | Under C3, button | `Pick a different question` | chrome |
| C5 | Footer, Back on step 1 | `Change my answer` | chrome |
| C6 | Footer, Back on the other steps | `Back` | chrome |
| C7 | Footer, Next | `Next: {heading}` | chrome |
| C8 | Footer, last step | `Finish this route` | chrome |
| C9 | Label of a step's link box | `Official route` | chrome |
| C10 | Under a link box | `Opening a link does not file or change anything.` | A |
| C11 | Done screen, heading level 2 | `That is the route.` | chrome |
| C12 | Done screen, paragraph; `{what}` is the route's `doneWhat` | `Those are the steps for {what}. Nothing you did here was saved or sent. Come back when you have an answer.` | A |
| C13 | Done screen, heading level 2 | `Want to keep the steps on paper?` | chrome |
| C14 | Done screen, button (stage 4) | `Print this route with a blank log` | chrome |
| C15 | Done screen, heading level 2, over the related routes | `Something else on your mind?` | chrome |
| C16 | Done screen, the steps again as numbers, heading level 2 | `The steps again` | chrome |

### Route 1: See my credit report (`credit-report`, primary source F1)

Route title (heading level 1): `See my credit report`. `doneWhat`: `getting and reading your free reports`.

| Id | Where | Text | Source |
|---|---|---|---|
| R1.1h | Step 1, heading | `Use the one official site` | chrome |
| R1.1a | Step 1 | `Equifax, Experian and TransUnion are the three credit bureaus. The CFPB points to AnnualCreditReport.com as the place to ask for your free reports, and says it is authorized by law.` | R F1, F7 |
| R1.1b | Step 1 | `The official site may ask for an account, contact details or identity questions. Those are its own rules. This section never asks for your name, account numbers or documents.` | A (first two sentences are the existing `handoffLines` third line) |
| R1.1c | Step 1, link box: agency | `AnnualCreditReport.com` | chrome |
| R1.1d | Step 1, link box: what it does | `The official place for your free credit reports.` | R F1 |
| R1.1e | Step 1, link text | `Go to AnnualCreditReport.com` | chrome |
| R1.2h | Step 2, heading | `Ask for all three` | chrome |
| R1.2a | Step 2 | `The CFPB says you can see a free report from each of the three bureaus once a week, online.` | R F1 |
| R1.2b | Step 2 | `Take all three, one at a time. Print or write down what you need from each one, and keep the copies somewhere private.` | A |
| R1.2c | Step 2, link box: agency | `Consumer Financial Protection Bureau (CFPB)` | chrome |
| R1.2d | Step 2, link box: what it does | `Explains your free reports and how often you can get them.` | R F1 |
| R1.2e | Step 2, link text | `Read the CFPB page` | chrome |
| R1.3h | Step 3, heading | `Read it part by part` | chrome |
| R1.3a | Step 3, lead (the reader's parts follow, strings D1 to D30) | `A report has parts, and these are the CFPB's. Go through each one slowly, with a pencil, on your own copy.` | A, R F2 |
| R1.4h | Step 4, heading | `The words a report uses` | chrome |
| R1.4a | Step 4, lead (the glossary follows, strings G1 to G13) | `These are the words you will meet on a report and on the official pages.` | A |
| R1.4p | Step 4, the sideways prompt | `Found a line you do not know?` | chrome |
| R1.4b1 | Step 4, button to route 2 | `I see a debt I do not know` | chrome |
| R1.4b2 | Step 4, button to route 4 | `I think someone used my name` | chrome |

### The reader (`credit-reader`, primary source F2), steps 3 and 4 of route 1

| Id | Where | Text | Source |
|---|---|---|---|
| D1 | Over the sample, tag | `FICTIONAL: DANA` | chrome |
| D2 | Over the sample, heading level 2 | `Sample report` | chrome |
| D3 | Under D2 | `Made-up names and amounts. Yours will look different.` | A |
| D4 | Part 1, heading level 3 | `Your details` | chrome |
| D5 | Part 1, "what it is" | `Names, addresses and phone numbers that were reported to the bureau, including past ones.` | R F2 |
| D6 | Part 1, sample lines (each its own line) | `Name: Dana Sample`, `Past name: D. Sample`, `Address: 100 Example Road, Sampleton`, `Past address: 7 Placeholder Lane, Sampleton` | A, made up |
| D7 | Part 1, "what to look for" label | `Look for` | chrome |
| D8 | Part 1, "what to look for" (each its own line) | `A name you have never used.` / `An address where you never lived.` / `An old or wrong address can be plain out-of-date information. It is a question, not a finding.` | A |
| D9 | Part 2, heading level 3 | `Accounts` | chrome |
| D10 | Part 2, "what it is" | `Each line is an account a lender reported: who it is with, what kind it is, when it opened and closed, the balance and where it stands.` | R F2 |
| D11 | Part 2, sample lines | `Example Bank card, opened 2014, closed, balance $0` / `Sample Auto Loan, opened 2016, paid, balance $0` / `Placeholder Phone Co., opened 2018, open, balance $212` | A, made up |
| D12 | Part 2, "what to look for" | `A lender you do not know.` / `A date that does not fit what you remember.` / `A status that looks wrong.` | A |
| D13 | Part 2, Dana's mark, beside the last sample line: the mark | `?` | chrome |
| D14 | Part 2, Dana's note | `Dana does not know the last line, so she marks it with a ? in pencil. That makes it a question to look into, not an answer.` | A |
| D15 | Part 3, heading level 3 | `Collections` | chrome |
| D16 | Part 3, "what it is" | `The CFPB says missed payments and debts sent to collections are listed here. It also says a government agency can report overdue child support, and it can show up here.` | R F2. The second sentence is held until the owner's read (decision 4, the owner's gate) |
| D17 | Part 3, sample lines | `Example Recovery Co., first reported March 2019, amount listed $480, with a collector` | A, made up |
| D18 | Part 3, "what to look for" | `Who the collector says the debt is for.` / `The date it was first reported.` / `The amount listed. Copy it as written.` | A |
| D19 | Part 3, a note | `The CFPB says many states have a time limit for legal action on an old debt, most of them three to six years. It differs by state. This site works out no dates.` | R F4. Held until the owner's read (decision 4, the owner's gate) |
| D20 | Part 4, heading level 3 | `Public records` | chrome |
| D21 | Part 4, "what it is" | `Bankruptcies are listed here.` | R F2 |
| D22 | Part 4, sample line | `None listed in this sample.` | A, made up |
| D23 | Part 4, "what to look for" | `Anything you do not know about.` | A |
| D24 | Part 5, heading level 3 | `Who looked` | chrome |
| D25 | Part 5, "what it is" | `Companies appear here when they asked to look at your report. The CFPB calls each one an inquiry.` | R F2, F3 |
| D26 | Part 5, sample lines | `Sample Landlord Co., March 2026` / `Example Wireless, July 2025` | A, made up |
| D27 | Part 5, "what to look for" | `A company you do not remember dealing with.` / `A date from a time you were not applying for anything.` | A |
| D28 | Part 5, a note | `A line you do not remember is worth a question. It is not a conclusion.` | A |
| D29 | Close of the reader | `Next to each line, mark one of three: I know it, not sure, I do not know it. An unfamiliar line is a reason to look closer. It is not proof of anything.` | A |
| D30 | Close of the reader, a caution | `Do not copy account numbers onto this site. This section has no box for them.` | A |

D1 to D30 are the ids of the reader's text; D6, D11, D17, D22 and D26 are the sample's made-up lines. The builder keeps the ids in the record so a test can point at each.

### The words (`credit-reader` glossary, step 4 of route 1)

| Id | Word and meaning | Source |
|---|---|---|
| G1 / G2 | `Credit bureau` / `A company that keeps credit reports. Equifax, Experian and TransUnion are the three. The CFPB also calls them credit reporting companies.` | R F3, F7 |
| G3 / G4 | `Collection` / `A debt that was sent to a collector. It can be listed on your report.` | R F2 |
| G5 / G6 | `Inquiry` / `A request to look at your credit file. Each company that asks to look is listed on your report.` | R F3, F2 |
| G7 / G8 | `Dispute` / `Telling a credit bureau that a line on your report looks wrong. The CFPB says the bureau must investigate your dispute.` | R F6 |
| G9 / G10 | `Freeze` / `A security freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift.` | R F3, F7 |
| G11 / G12 | `Fraud alert` / `A note on your file that makes creditors take steps to verify who you are. The FTC says an initial fraud alert lasts one year and can be renewed.` | R F3, F7 |
| G13 | Under the list | `The CFPB and the FTC explain these words. This list does not say what any line on your report is.` (A) |

### Route 2: A debt I do not know (`credit-debt`, primary source F4)

Route title: `A debt I do not know`. `doneWhat`: `finding out what a debt is before you answer it`.

| Id | Where | Text | Source |
|---|---|---|---|
| R2.1h | Step 1, heading | `Find out first` | chrome |
| R2.1a | Step 1 | `A line you do not know is not always a mistake, and not always someone else using your name. It can be an old debt, a debt passed to a new collector, or a mix-up.` | A |
| R2.1b | Step 1, caution box | `Before you pay or reply: the CFPB says that making a partial payment on an old debt, or acknowledging that you owe it, may restart the time period for legal action. Find out what the debt is first.` | R F4 |
| R2.1c | Step 1 | `The CFPB says most states have a time limit of between three and six years, and some are longer.` | R F4 |
| R2.1d | Step 1, link box: agency | `Consumer Financial Protection Bureau (CFPB)` | chrome |
| R2.1e | Step 1, link box: what it does | `Explains time limits on old debts. They differ by state.` | R F4 |
| R2.1f | Step 1, link text | `Read the CFPB page on time limits` | chrome |
| R2.2h | Step 2, heading | `Write down what it says` | chrome |
| R2.2a | Step 2 | `Copy four things from your own report onto paper.` | A |
| R2.2b | Step 2, list | `Who says it is due, and who is collecting it now.` / `When it began.` / `The amount listed.` / `Where it stands today.` | A |
| R2.2c | Step 2 | `Do not copy account numbers onto this site. This section has no box for them.` | A |
| R2.2p | Step 2, sideways prompt | `Want to see where these sit on a report?` | chrome |
| R2.2b1 | Step 2, button to route 1 step 3 | `Show me a sample report` | chrome |
| R2.3h | Step 3, heading | `Ask the collector for proof` | chrome |
| R2.3a | Step 3 | `The CFPB says a debt collector must send you a notice about the debt with its first contact or within five days of it, with an end date for a 30 day window to dispute the debt in writing.` | R F5 |
| R2.3b | Step 3 | `The CFPB says that if you ask in writing within that window, the collector must pause collecting the amount you are disputing until it has responded.` | R F5 |
| R2.3c | Step 3 | `This site does not write the request for you. The CFPB page says what you can ask for.` | A |
| R2.3d | Step 3, link box: agency | `Consumer Financial Protection Bureau (CFPB)` | chrome |
| R2.3e | Step 3, link box: what it does | `Explains what a collector has to tell you about a debt.` | R F5 |
| R2.3f | Step 3, link text | `Read about asking for proof` | chrome |
| R2.4h | Step 4, heading | `Ask the credit bureau to look again` | chrome |
| R2.4a | Step 4 | `If a line looks wrong, the CFPB says to start by telling the credit bureau that shows it, and that the bureau must investigate your dispute. It also says the company that supplied the information generally must investigate and respond within 30 days.` | R F6 |
| R2.4b | Step 4 | `A dispute asks for a check. It does not promise the line will come off.` | A |
| R2.4c | Step 4, link box: agency | `Consumer Financial Protection Bureau (CFPB)` | chrome |
| R2.4d | Step 4, link box: what it does | `Explains how to dispute an error with a credit bureau, with online, mail and phone options for each one.` | R F6 |
| R2.4e | Step 4, link text | `Read how to dispute a line` | chrome |
| R2.4p | Step 4, sideways prompt | `Looks like it was never yours?` | chrome |
| R2.4b1 | Step 4, button to route 4 | `I think someone used my name` | chrome |

### Route 3: Child support, California (`credit-support`, primary source F9)

Route title: `Child support, California`. Tag: `California`. `doneWhat`: `asking the agency about your case`.

| Id | Where | Text | Source |
|---|---|---|---|
| R3.1h | Step 1, heading | `Start with the child support agency` | chrome |
| R3.1a | Step 1 | `California child support services says local child support agencies help get and change support orders, and collect, send and track payments.` | R F9 |
| R3.1b | Step 1 | `Only the agency and your court order say what is due. This site cannot.` | A |
| R3.1c | Step 1, link box: agency | `California child support services` | chrome |
| R3.1d | Step 1, link box: what it does | `The state's child support site. It explains what local child support agencies do.` | R F9 |
| R3.1e | Step 1, link text | `Go to childsupport.ca.gov` | chrome |
| R3.1f | Step 1, a fold's summary | `Not in California?` | chrome |
| R3.1g | Step 1, the fold's text | `This route covers California only. This site has no steps for other states.` | A |
| R3.2h | Step 2, heading | `Ask four plain questions` | chrome |
| R3.2a | Step 2 | `Ask the agency, and write down the answers with the date you asked.` | A |
| R3.2b | Step 2, list | `Is there an order for me, and is it still active?` / `Has anything changed on my case while I was away, and what should I do next?` / `What past-due amount, if any, do you have on record?` / `My work or pay has changed. How do I ask for a change to the order?` | A |
| R3.2c | Step 2, link box: agency | `California child support services` | chrome |
| R3.2d | Step 2, link box: what it does | `Says what local child support agencies can and cannot do.` | R F9 |
| R3.2e | Step 2, link text | `Read what agencies can do` | chrome |
| R3.3h | Step 3, heading | `See if it shows on your credit report` | chrome |
| R3.3a | Step 3 | `Look at your reports to see whether anything about child support is listed. It may be, or it may not. The CFPB says a government agency can report overdue child support, and it can appear with collection items.` | R F2 |
| R3.3b | Step 3 | `If a line looks wrong, ask the child support agency what it has on record. You can also ask the credit bureau to look at the line again.` | A, R F6 |
| R3.3c | Step 3, link box: agency | `Consumer Financial Protection Bureau (CFPB)` | chrome |
| R3.3d | Step 3, link box: what it does | `Explains what a credit report holds, including collection items.` | R F2 |
| R3.3e | Step 3, link text | `Read what a credit report holds` | chrome |
| R3.3b1 | Step 3, button to route 1 | `See how to get my reports` | chrome |
| R3.3b2 | Step 3, button to route 2 step 4 | `Ask a bureau to look again` | chrome |

### Route 4: Someone used my name (`credit-identity`, primary source F8)

Route title: `Someone used my name`. `doneWhat`: `looking into it, reporting it if you believe it, and freezing your credit`.

| Id | Where | Text | Source |
|---|---|---|---|
| R4.1h | Step 1, heading | `Look at your reports first` | chrome |
| R4.1a | Step 1 | `A line you do not know is not proof that someone used your name. Look at your reports, then note anything that looks like it was never yours.` | A |
| R4.1b | Step 1, list | `An account you never opened.` / `A name or address you have never used.` / `A company that looked at your report when you applied for nothing.` | A |
| R4.1b1 | Step 1, button to route 1 | `I need my reports` | chrome |
| R4.2h | Step 2, heading | `If you believe it, report it at IdentityTheft.gov` | chrome |
| R4.2a | Step 2 | `The FTC says IdentityTheft.gov is the federal government's one-stop resource to help people report and recover from identity theft. It has step-by-step guidance, checklists and sample letters.` | R F8 |
| R4.2b | Step 2 | `You answer its questions there, on the FTC's site. This site never sees your answers.` | A |
| R4.2c | Step 2, link box: agency | `Federal Trade Commission (FTC)` | chrome |
| R4.2d | Step 2, link box: what it does | `The federal site for reporting identity theft and recovering from it.` | R F8 |
| R4.2e | Step 2, link text | `Go to IdentityTheft.gov` | chrome |
| R4.3h | Step 3, heading | `Think about a free credit freeze` | chrome |
| R4.3a | Step 3 | `The CFPB says a credit freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift a freeze, and that you contact all three bureaus.` | R F7, F3 |
| R4.3b | Step 3, link box: agency | `Federal Trade Commission (FTC)` | chrome |
| R4.3c | Step 3, link box: what it does | `Explains credit freezes and fraud alerts.` | R F7 |
| R4.3d | Step 3, link text | `Read the FTC page` | chrome |
| R4.4h | Step 4, heading | `Keep your own paper` | chrome |
| R4.4a | Step 4 | `Write down what you did, the date and who you spoke to. A page like this helps if you talk to a bureau or a collector later.` | A |

### Route 5: Protect my name (`credit-protect`, primary source F7)

Route title: `Protect my name`. `doneWhat`: `watching your reports and, if you choose, freezing your credit`.

| Id | Where | Text | Source |
|---|---|---|---|
| R5.1h | Step 1, heading | `Look at your reports now and then` | chrome |
| R5.1a | Step 1 | `The CFPB says you can see a free report from each bureau once a week, online. A look every few months shows if anything new has appeared.` | R F1, A |
| R5.1b1 | Step 1, button to route 1 | `Show me how to get my reports` | chrome |
| R5.2h | Step 2, heading | `Think about a free credit freeze` | chrome |
| R5.2a | Step 2 | `The CFPB says a credit freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift.` | R F7, F3 |
| R5.2b | Step 2 | `A fraud alert is different. The CFPB says it requires creditors who check your report to take steps to verify your identity. The FTC says an initial fraud alert lasts one year and can be renewed.` | R F7, F3 |
| R5.2c | Step 2, link box: agency | `Federal Trade Commission (FTC)` | chrome |
| R5.2d | Step 2, link box: what it does | `Explains credit freezes and fraud alerts.` | R F7 |
| R5.2e | Step 2, link text | `Read the FTC page` | chrome |
| R5.3h | Step 3, heading | `Stay with the official routes` | chrome |
| R5.3a | Step 3 | `The CFPB says your reports from the three bureaus are free. The FTC says there is no cost to place or lift a credit freeze.` | R F1, F7 |
| R5.3b | Step 3 | `Each step in this section names the agency that runs it, and links to that agency's own site.` | A |

### Stale, withdrawn and the error of the clock

| Id | Where | Text | Source |
|---|---|---|---|
| E1 | A route that is stale, in place of its steps. `{date}` is `longDate(checked)` | `The steps for this route were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.` | A (the food guide's warning, with "route") |
| E2 | The reader that is stale, in place of the sample and the words | `The sample report and the words were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.` | A |
| E3 | A route or the reader that is withdrawn | The existing `withdrawnNotice`, unchanged: `This route is closed to new use on this site. The official sources are listed below.` | existing |
| E4 | Under the sample, a line on every screen that shows it | `This report is fictional. Nothing on it is yours.` | A |
| E5 | The record's checked line, under every route heading | The existing `checkedLine`: `Official sources checked {date}.` | existing |

### The printed route (`creditRoute`, stage 4)

| Id | Where | Text | Source |
|---|---|---|---|
| P1 | Sheet title | `My credit and identity route` | chrome |
| P2 | Section heading, steps | `My steps` | chrome |
| P3 | Section heading, official places | `Official places` | chrome |
| P4 | Section heading, the log | `Who I contacted` | chrome |
| P5 | The log's columns | `Date`, `Who I spoke to`, `What they said`, `Date on their notice` | chrome |
| P6 | Under the log | `Write dates exactly as they appear on a letter. This sheet works out nothing.` | A |
| P7 | A line before the log | `Do not write account numbers or your Social Security number on this sheet.` | A |
| P8 | Foot line | `Self-prepared. Nothing is saved. A line you do not know is a question, not a finding. This sheet decides nothing about what is yours.` | A |
| P9 | Report route only, heading | `The parts of a report` | chrome |
| P10 | Report route only, one checklist item for each part: the part's name, then its "look for" lines (D4 to D27 words, not the sample's made-up lines) | the record's text | R F2, A |
| P11 | Report route only, heading | `Lines I am unsure of` | chrome |
| P12 | Report route only, the table's columns | `Which report`, `The line, in my words`, `Mine, not sure or ask`, `Date I looked` | chrome |
| P13 | Write-in label | `Notes by hand` | chrome |

Retired: `FOOD_DOOR_LINES` and the food door's foot line "See the ways to apply" (they are Start's, ticket 56 stage A, and the food entry is now quiet). Not retired: Food's label and description.

## Target files

| File | Change |
|---|---|
| `src/packages/content/types.ts` | `CreditStep`, `CreditGo`, `CreditBox`, `CreditRouteRecord` (kind `creditRoute`), `CreditReaderRecord` (kind `creditReader`) as sketched in decision 18, and their views; both join `ContentRecord`. `Problem` gains `badSideways` |
| `src/packages/content/records/credit-report.ts`, `credit-debt.ts`, `credit-support.ts`, `credit-identity.ts`, `credit-protect.ts`, `credit-reader.ts` (new) | The six records, from the Strings table. Each: `owner: 'project owner'`, `version: 1`, `checked: '2026-12-06'`, `tier: 'maintainedGuide'`, `status: 'currentGuidance'`, `withdrawn: false`, `applicability` with `state: 'California'` for `credit-support` and null otherwise, and the links of the table's F-codes (F10 and F12 are links only) |
| `src/packages/content/register.ts` | The six records appended after `calfreshLimitsRecord` |
| `src/packages/content/credit.ts` (new) | `creditChoices(today)`, `creditRoute(id, today)`, `creditReader(today)`: views `ready`, `staleFallback`, `withdrawn`; the stale and withdrawn rules of `routes.ts`; the sideways lists filtered by decision 17 |
| `src/packages/content/credit-strings.ts` (new) | The chrome strings K, S, T, C, E and the stale lines, with `{n}`, `{total}`, `{heading}`, `{what}`, `{date}` only |
| `src/packages/content/validate-register.ts` | Cases for the two kinds (the `never` default fails to compile without them): core, link rules, named links, empty text, `badSideways` |
| `src/packages/content/index.ts` | Exports `credit.ts` and `credit-strings.ts` |
| `src/packages/content/credit-content.test.ts` (new) | Rows CC1 to CC12, CG1, CV1 to CV12, CB1 to CB3 |
| `src/packages/content/route-content.test.ts` | Three edits, and no expected value of a food row changes. RG1 gains the six ids and their primary sources, appended. RG9 (the addresses of every record that is neither California nor a county, exactly 4) and RG10 (no text of those records holds a digit) filter out the kinds `creditRoute` and `creditReader`, as RG10 already filters out `calfreshLimits`; the credit records hold about ten more addresses and "30 day", "$212", "2014", "March 2019" and "100 Example Road", and rows CC2, CC4 and CC10 cover them |
| `src/packages/sheets/credit-route.ts`, `credit-route.test.ts`, `types.ts`, `index.ts` (stage 4) | `creditRouteSheet`; `SheetKind` gains `'creditRoute'`, the frozen types allow a new kind |
| `src/ui/shell/screen-ids.ts`, `screens.ts` | `credit`, `credit-route`, each with `eyebrow: true` and the `canShow` of decision 6 |
| `src/ui/shell/memory.tsx`, `src/ui/screens/food/can-show.test.ts` | `Subject.credit`; `emptySubject` gains `credit: null`; row U2 of `can-show.test.ts` (line 29) is the row that pins `emptySubject` and gains the key |
| `src/ui/screens/clear/clear.tsx`, `clear-work.ts`, `clear-work.test.ts` | An accepted clear also merges `credit: null` into the subject (row CE8); the builder finds where the Clear screen can reach the subject's merge |
| `src/ui/shell/tabs.ts`, `tabs.test.ts` | The fifth tab; `TARGET` and `PARENT` for `credit` and `credit-route`; TB1 and the rows that list tab ids gain `credit` |
| `src/ui/screens/credit/credit.tsx`, `credit-route.tsx`, `reader.tsx`, `glossary.tsx`, `icons.tsx`, `credit.module.css`, `credit-ui.test.ts` (new) | The question, the stepper, the reader, the words, six inline SVG icons (no `xmlns`), the CSS and motion (delays by `:nth-child`, no `style=`); the screens' `canShow`; the step arithmetic |
| `src/ui/screens/start/start.tsx`, `start.module.css`, `start-entries.ts`, `start-entries.test.ts`, `door-picture.ts`, `door-picture.test.ts` | The credit door and its picture, `DOORS`, food as the first quiet entry, `FOOD_DOOR_LINES` and the food door's art removed |
| `src/ui/screens/money/money.tsx`, `food-help.tsx`, `src/packages/domain/food-help.ts`, `food-help.test.ts` (stage 4) | `foodComesFirst(hint)`; the section is drawn first in `rest` when it is true |
| `e2e/credit.spec.ts` (new), `e2e/start.spec.ts`, `e2e/frame-layout.spec.ts`, `e2e/accessibility.spec.ts`, `e2e/screens-look.spec.ts`, `e2e/privacy-audit.spec.ts`, `e2e/support/a11y-states.ts`, `e2e/money-layout.spec.ts` | Rows CB and CE. The specs that click Start's food door by its role and name keep working, since it is still a button of that name; the builder reruns every spec that names Start's doors |
| `scripts/export-checks.ts` | `FIRST_LOAD_LIMIT_BYTES` to 250,000 (stage 1), recorded under Comments |
| `e2e/support/a11y-table.ts`, `scripts/a11y-coverage-checks.test.ts` (stage 2a) | `SCREENS` is built from `SCREEN_IDS`, so `credit` and `credit-route` join it at once; the table gains two rows of the ten states each, every cell `v` or a written reason; row T1 of the checks pins the count and changes from 21 to 23. `scripts/a11y-coverage.ts` itself is not edited |
| `src/packages/domain/fixtures.ts`, `forecast.ts`, `to-forecast-input.ts`, `PRD.md`, `.agents/` | Not edited |

## I/O and edge cases

Today is Sun Dec 6, 2026 for the content; the browser rows fix the clock at `2026-12-07` unless a row says otherwise. The records are checked `2026-12-06`, so day 30 is Tue Jan 5, 2027 (current) and day 31 is Wed Jan 6 (stale). `register-dates.ts` derives these dates; no test holds its own copy of the rule.

### The records (`credit-content.test.ts`)

| Row | Input | Expected |
|---|---|---|
| CC1 | The shipped register | It holds the six ids `credit-report`, `credit-debt`, `credit-support`, `credit-identity`, `credit-protect`, `credit-reader` after `calfresh-limits`, 68 ids in all; `validateRegister(register)` is empty; the five route records have kind `creditRoute` and the reader `creditReader` |
| CC2 | Every credit record | `version` 1, `owner` not blank, `checked` `2026-12-06`, `tier` `maintainedGuide`, `status` `currentGuidance`, `withdrawn` false (until the flip commit of CG1, if it is made), `primarySource` is one of its links, every link `https://` with no `?` or `#`, no user or password |
| CC3 | Every named link id in every step, official box and sideways list | Is in the record's `links`; each step names at most one link; `linkOf` finds it |
| CC4 | Every string of the six records | No phone number (the pattern `route-content.test.ts` uses), no `$` outside the reader's `sample` lines (D6, D11, D17, D22, D26), no "fee", "deadline", "must pay", "owe" (except inside the sentence R2.1b, which quotes the CFPB), "fraud" (except in the name "fraud alert", G11 to G12, R5.2b), "victim", "scam" |
| CC5 | The five routes' sideways buttons, in the records | Each `route` is a credit route id and each `step` is 1 or a step that exists in that route; `credit-debt` step 2 points to `credit-report` step 3 |
| CC6 | `credit-report` | Four steps in the order R1.1h to R1.4h; step 3 is of kind `reader` and step 4 of kind `words`; the other routes hold only `text` steps |
| CC7 | The step counts | `credit-report` 4, `credit-debt` 4, `credit-support` 3, `credit-identity` 4, `credit-protect` 3 |
| CC8 | `credit-support` | `applicability.state` is `California`; its tag is K11; no line of it names a date, a number of months or Family Code (held line H4) |
| CC9 | The reader | Five parts in the order D4, D9, D15, D20, D24; each has a "what it is" line, a "look for" list and sample lines; the glossary has six words in the order Credit bureau, Collection, Inquiry, Dispute, Freeze, Fraud alert |
| CC10 | All six records and every export of `credit-strings.ts` | Every string is the Strings table's, word for word: the test holds a literal copy of each of the five route records (R1.1h to R5.3b), the reader (D1 to D30, G1 to G13) and each chrome export (K, S, T, C, E); an edit to a record or an export fails the row until the ticket's table is edited with it |
| CC11 | A planted record with a duplicate id, a bad version, a blank owner, a bad date, a `http://` link, a missing primary source, a missing named link, an empty step line, a sideways to an unknown route | `validateRegister` returns `duplicateId`, `badVersion`, `ownerEmpty`, `badCheckedDate`, `badUrl`, `primarySourceMissing`, `linkMissing`, `emptyText` and `badSideways`, one each |
| CC12 | `checkContent('2027-01-05')` and `checkContent('2027-01-06')` over the shipped register | Day 30: no `stale` problem for a credit record. Day 31: one `stale` problem for each of the six. A record with `withdrawn: true` adds none |

### The views (`credit-content.test.ts`)

| Row | Input | Expected |
|---|---|---|
| CV1 | `creditChoices('2026-12-07')` | Five choices in the order K5, K7, K9, K12, K14, each with its line and `credit-support` tagged `California` |
| CV2 | `creditChoices` with `credit-debt` withdrawn | Four choices; a stale route is still listed |
| CV3 | `creditRoute('credit-report', '2027-01-05')` | View `ready`, four steps, `head.checkedLine` `Official sources checked December 6 2026.` |
| CV4 | `creditRoute('credit-report', '2027-01-06')` | View `staleFallback`; its warning is E1 with `December 6 2026`; no step; the source index lists the primary source first, then the rest |
| CV5 | `creditRoute('credit-debt', '')` (the clock cannot be read) | View `staleFallback`; the page still renders |
| CV6 | A planted register in which `credit-reader` is `checked` 2026-11-01 and `credit-report` is `checked` 2026-12-06 (the shipped register has one date for both, so the case cannot be had from it), both read on `today` `2026-12-07` | `creditReader(today)` is `staleFallback` with E2 and `longDate` of 2026-11-01; `creditRoute('credit-report', today)` is `ready` for steps 1 and 2, with steps 3 and 4 holding the reader's stale view (the same case as CV10) |
| CV7 | A withdrawn record | View `withdrawn` with E3 and the source index |
| CV8 | `creditRoute('no-such-id', today)` | `null` |
| CV9 | `creditRoute` for a food route id such as `california` | `null` |
| CV10 | A route whose reader is stale | Steps 1 and 2 are `ready`; steps 3 and 4 hold `staleFallback` of E2 and the reader's sources |
| CV12 | `creditRoute` and `creditChoices` with `credit-report` or `credit-identity` planted as withdrawn | `creditChoices` omits the withdrawn one; in every other route, a sideways button to it, the prompt over it when none remain, and the related route on the done list are absent; a stale target is still offered; with all five withdrawn `creditChoices` is empty |
| CG1 | The flip commit of decision 4 (the rows are written against the shipped register and edited only if the flip is made): with `credit-debt` and `credit-support` set to `withdrawn: true`, D16 cut to its first sentence and D19 removed | `creditChoices` lists three; CC2 expects `withdrawn` true for those two; CC10's copies lose the held text; CV7 shows E3 for both; QS1 and the e2e rows that walk routes 2 and 3 are edited to three choices and to the withdrawn notice. If the owner's reads confirm the lines before Gate 3, no flip is made and this row stays as a note |
| CV11 | The food views | `route('california', ...)`, `routes(...)` and `countyView` return what they returned before; `routes('2026-12-07')` lists no credit id |

### Chrome and the banned phrases (`credit-content.test.ts`)

| Row | Input | Expected |
|---|---|---|
| CB1 | `findBannedPhrases` over every string of the six records and every export of `credit-strings.ts`, with the placeholders filled by sample values | Empty. This ticket's own run, over the Strings table's text, is recorded under Comments |
| CB2 | The chrome strings | Each `{n}`, `{total}`, `{heading}`, `{what}` and `{date}` is replaced everywhere it occurs; none is left in a composed string |
| CB3 | The six records and the chrome | The working name from `app.config.ts` appears nowhere |

### Start and the tabs (`start-entries.test.ts`, `tabs.test.ts`, `door-picture.test.ts`)

| Row | Input | Expected |
|---|---|---|
| ST1 | `startEntries` ids and labels | `money` `Work on my money`, `credit` `Check my credit and identity` to `credit`, `food` `Start food assistance`, `card-bill`, `continue`, `card-terms`, `example`, `blank-sheet`, in that order; the other labels and targets are unchanged |
| ST2 | `visibleEntries` with the real registry | `credit` is shown; with `credit` absent from a test registry it is not (a dead button is never shown) |
| ST3 | `targetOf(credit entry, any session, ...)` | `credit` for an empty session, for Dana and while an Enter draft is held; no other entry changes target |
| ST4 | `door-picture.ts` | Exports no `FOOD_DOOR_LINES`; `moneyDoorPicture()` is unchanged |
| ST5 | The credit door picture's data, from `creditChoices` | The three pills K5, K7, K12 and S5 with all five live; with `credit-debt` withdrawn, K5, K12, K9 and S5 (four routes are live); with `credit-report` and `credit-debt` withdrawn, K12, K9, K14 and no S5; never a withdrawn route's label |
| ST6 | `visibleEntries` and `visibleTabs` with every credit route withdrawn | `credit` is hidden from Start and from the tabs |
| TB1 | `TABS` | `enter`, `calendar`, `week-sheet`, `food`, `credit` with the labels `Enter`, `Calendar`, `Week sheet`, `Food`, `Credit and ID` |
| TB2 | `visibleTabs` with nothing held | `enter`, `food`, `credit`; with Dana, all five |
| TB3 | `currentTab('credit')` and `currentTab('credit-route')` | `credit` for both |
| TB4 | `tabTarget('credit', ...)` from any screen | `credit` |
| MS1 | `emptySubject` | Holds `credit: null` and every other key it held |

### The screens (`credit-ui.test.ts` for the pure parts, `e2e/credit.spec.ts` for the rest)

The pure parts are the step arithmetic: the next and previous step, "Next: {heading}" and the last step's label, and the done list. The rest are browser rows.

| Row | Input | Expected |
|---|---|---|
| QS1 | Open Start, press the credit door | Heading level 1 `Credit and identity`; the five choices in the order K5, K7, K9, K12, K14, each a button at least 44 by 44 with its line; the page title `Credit and identity - {name}` |
| QS2 | The same, through the tab | The same screen, and the tab "Credit and ID" has `aria-current` |
| QS3 | Press K22 | The report route, step 1. With `credit-report` planted as withdrawn, K22 and its heading are absent |
| QS4 | Press a choice | `credit-route` for that route, step 1 of its total, focus on the step's heading, the page title `Credit and identity route - {name}` |
| QS5 | The question screen at 320 by 640 and 200 percent text | No horizontal scroll; the side notes follow the choices in reading order; no control under 44 by 44 |
| QS6 | A route's step 1 and last step, the reader (step 3) with its tag and sample, the words (step 4) and the done screen, at 320 by 640 and at 200 percent text | No horizontal scroll (the sample's ruled lines wrap; the tag and E4 stay visible); no control under 44 by 44; the footer buttons and "Your route" stay reachable by keyboard in reading order; text is not cut off |
| RS1 | Step 1 of any route | Text "Step 1 of {total}", the segmented bar with one segment filled (hidden from assistive technology), "Your route" listing all steps by heading with step 1 current, the footer's button C5 in place of Back |
| RS2 | Press Next | Step 2; the active element is the step's heading, with the text of R1.2h (or the route's own R?.2h); the page's address and history length are unchanged |
| RS3 | Press Back on step 2 | Step 1; the page's history length is unchanged |
| RS4 | Press C5 on step 1 | The question screen |
| RS5 | Press an entry of "Your route" | That step, with focus on its heading |
| RS6 | The last step's footer | C8 in place of Next |
| RS7 | Press C8 | The done screen: C11, C12 with that route's `doneWhat`, C16 listing the steps as an ordered list, C15 with two or three buttons that open related routes (report: debt and identity; debt: report and identity; support: report and debt; identity: report and protect; protect: report and identity) |
| RS8 | A step's link box | C9, the agency, what it does, one outside link drawn by `ExternalLink`, C10 under it, and under the link the "Official sources" index with that route's addresses written out (so that "Link not working?" points to a list that is on the same screen); a step with no link box has no index; with no work held there is no "Before I open this link" warning, and with Dana loaded there is |
| RS9 | A sideways button | Opens the route and step it names, with focus on the step's heading |
| RS10 | A route whose record is stale (clock `2027-01-06`) | The route heading, E1 and the source index in place of the steps; no step list, no footer buttons, a button to the question |
| RS11 | A withdrawn route, opened from a subject that already names it (the screen's `canShow` is true for it) | The route heading, E3 and the source index; no step list, no footer buttons, a button to the question |
| RS13 | `credit-route`'s `canShow` and the shell's fallback, with `subject.credit` null, naming no record, naming `credit-reader`, naming a food id such as `california`, and naming a withdrawn route | False for the first four, and `navigate` and `resolveEntry` both give `start`, not the question; true for the withdrawn route, which shows RS11 |
| RS14 | A sideways button or a related route whose target is withdrawn | Not drawn; its prompt is not drawn when no button remains (CV12 in the browser); the others work as RS9 |
| RS15 | Browser Back from a route, then Forward | Back shows the screen before the route; Forward shows the same route at step 1 (the step is not kept), with no entry added by Next or Back inside the route |
| RS12 | Keyboard only | The whole route, from the question to the done screen, is reachable with Tab, Enter and Space; the focus ring is visible on every control |
| RD1 | Step 3 of the report route | The tag D1, D2, D3 and E4; the five parts in the order of CC9; each shows its name, its "what it is", its sample lines, "Look for" and the list; Dana's `?` (D13) is beside the last sample line of Accounts with D14 |
| RD2 | The sample at any width | The tag is visible on screen, never colour alone, and E4 is in the text; the sample lines are real text, not an image |
| RD3 | Step 4 | The six words in the order of CC9 with their meanings, G13, and the sideways prompt R1.4p with its two buttons |
| RD4 | The reader with a stale record | E2 and the reader's sources in place of the sample and the words; steps 1 and 2 still show |
| CE1 | The privacy guard over a visit to every credit screen, with and without Dana loaded | No request but the page's own, no storage write, no address change, no title that names a route's step |
| CE2 | Every credit screen | `input, textarea, select, [contenteditable]` count is 0 |
| CE3 | Every `a[href^="http"]` of the section | `target="_blank"`, `rel="noopener noreferrer"`, `referrerpolicy="no-referrer"`; each `href` is a link of a credit record; none carries a query or a hash |
| CE4 | axe on the question, each route's first and last step, the reader, the words, the done screen, a stale route, at 1280 by 800 and 390 by 844 | No violation. Contrast pairs of every new token pass in `tokens.test.ts` |
| CE5 | Reduced motion | No animation runs: the choices, the step content, the icon and the bar are in their end state at once, and every control still works |
| CE6 | A reload on `credit-route` | Start, with nothing kept |
| CE7 | The top bar at 390 wide | Five tabs, each at least 44 tall, the bar on its second row, no horizontal scroll |
| CE8 | "Clear my work" and the leave prompt | Neither holds anything from the section; a person with no work gets no leave prompt for having opened it. Open a route, go to Clear, clear, then press the browser's Back: no credit route is shown (the subject's `credit` is null, so `canShow` is false and the shell shows Start) |
| CE9 | Start at 1280 and 390 | Two doors side by side from 64em and in a column below; Food is the first quiet entry, inline, 44 tall, with its description; the quiet row's other entries are unchanged; no food picture on Start |
| CE10 | Start, press Food's quiet entry | The route chooser, as before; the Food tab is current |
| CE12 | Dana loaded, every credit screen and step | "FICTIONAL: DANA" appears once, over the sample on step 3 of "See my credit report", and nowhere else on the question, a route, the words, the done screen, a stale or a withdrawn view; the shell's own line does not appear over a credit heading (`eyebrow: true`) |
| CE11 | First load | `node scripts/check-export.ts` passes with the limit at 250,000; the measured size is recorded |

### The printed route (stage 4; `credit-route.test.ts`, `e2e/credit.spec.ts`)

| Row | Input | Expected |
|---|---|---|
| PR1 | `creditRouteSheet` for each route | Kind `creditRoute`, title P1, `fictional` false; a section with the route's steps as numbered lines, a section of official places each as a `source` block with its address written out, a section with P7, the log table of P5 with 8 blank rows, P6 and P8; the footer lists the record's id and version |
| PR2 | The report route's sheet | Also P9 with five checklist items (the part names and their "look for" lines, no sample line) and P11 with the table of P12, 6 blank rows |
| PR3 | A stale or withdrawn record | `null`; the done screen shows no print button for it |
| PR4 | Every sheet's text | Passes `findBannedPhrases`; holds no sample line, no `$`, no name |
| PR5 | The preview in Chromium, printed to PDF | Each sheet except the report route's is one page; the report route's is at most two; the table rows are whole and not split across pages |
| PR6 | `toPlainText` of a credit sheet | Holds every step and place and none of the blank cells' markup |
| PR7 | `week-sheet.spec.ts`, `blank-print.spec.ts` | Unedited and passing: Dana's sheet is still 4 pages and the blank sheet 10 |

### The food hint (stage 4; `food-help.test.ts`, `e2e/money-layout.spec.ts`)

| Row | Input | Expected |
|---|---|---|
| FH1 | `foodComesFirst` with `calfresh: 'underLimit'` | true |
| FH2 | With `calfresh: 'limitOnly'`, `'stale'` or null, no 3 day part, no rent, and a short day only | false |
| FH3 | With `threeDays: 'incomeUnder'` or `'incomeUnknown'`, or `rent` set | true |
| FH4 | `foodHelpHint(...)` is null | false and no section |
| FH5 | The money picture of a session that makes FH1 true | "Food help you can ask for" is the first section of the right column's `rest`, above "Payment method unresolved", with the same words and links as today; under FH2 it keeps its place after "Expected pay, not counted" |
| FH6 | Every figure on every picture, Dana's and Renee's | Unchanged. The section's order is the only difference, and no spec pins that order for Dana or Renee except the ones the builder edits and lists under Comments |
| FH7 | Print | The section is `screen-only` and the week sheet is unchanged |

### Edge cases the rows rest on

- **A route id in memory with no record.** A `credit.route` that is not one of the five route records (null, unknown, the reader's id, a food id) cannot show `credit-route`, and the shell falls back to Start, as `navigate` and `resolveEntry` do for every screen. A record that is withdrawn is still a record: `canShow` is true and the view draws E3 and the source index (RS11, RS13).
- **Everything withdrawn.** With every route withdrawn the question has nothing to offer, so `credit` cannot show and the door and the tab are hidden (ST6).
- **A reload or Forward.** A reload loses the subject and shows Start (CE6); Forward to a route shows its step 1 (RS15).
- **Opening a route sets the step to 1.** A sideways button names a step; a step past the route's last is read as the last.
- **The clock.** A clock that cannot be read counts as stale for the credit views (CV5); the screens never throw for it.
- **A person who has work in memory.** Every outside link shows the existing "Before I open this link: print or copy my work" warning. Nothing from the session is read by the section.
- **A person who skips.** Every step is optional; any step can be reached from "Your route"; no step must be done before another.
- **A person on a phone with no hover.** Everything is a button or a link; nothing is hover only.
- **Two worries.** A sideways button opens the other route; the person never starts over.
- **The word "owe" and the word "fraud".** "Owe" appears only inside the CFPB's own caution (R2.1b), "fraud" only in the name of the fraud alert.

## Size and schedule risk

Size, my estimate and unverified: 12 to 16 working hours for one builder in four stages, with one independent review and one full `vp run check` (Chromium and WebKit) per stage; the content is the long part. The time is tight, because the helper, the landing page, the resume code and tickets 61 and 62 share Mon Dec 7 to Wed Dec 9. The feature freeze is the end of Wed Dec 9 (spec, "The freeze moves"); the owner's source reads are Thu Dec 10 and Gate 3 is Fri Dec 11. **Stage 2 is the commitment, due, with its check passed and its review done, by the end of Tue Dec 8. Stages 3 and 4 are optional.** A stage that has not passed `vp run check` and its review by the end of Wed Dec 9 is held until after Gate 3; no branch or worktree is made. If stage 2 is itself late, the coordinator cuts from the list below before the freeze, not after it. Another ticket (the helper, the landing page, the resume code) also edits `start.tsx`, `tabs.ts`, `frame` and `memory.tsx`; tickets are built one at a time in this checkout, so the builder rebases on whatever has landed and reruns the Start and tab rows before changing a signature. The first-load limit is shared: whoever lands first records the size.

**Stage 1: the records, the views and the limit (about 3 to 4 hours).**
- Files: `types.ts`, the six records, `register.ts`, `credit.ts`, `credit-strings.ts`, `validate-register.ts`, `index.ts`, `credit-content.test.ts`, the three edits to `route-content.test.ts` (RG1 appended, and the credit kinds filtered out of RG9 and RG10, with no food row's expected value changed), `scripts/export-checks.ts`.
- Rows that must pass: CC1 to CC12, CV1 to CV12, CB1 to CB3, every row of `route-content.test.ts` (RG9 and RG10 included), `food-help-hint.test.ts` and `check-content.test.ts`, and the unit suite.
- If the work stops here: nothing a person sees has changed. The app, Start and the tabs are as they were; the records sit in the register and the limit is raised. The owner's request is not met.

**Stage 2: Start, the tab, the question and the routes (about 4 to 5 hours).** Built in two parts, 2a then 2b, shipped together.
- 2a: `screen-ids.ts`, `screens.ts`, `memory.tsx`, `can-show.test.ts`, `tabs.ts`, the Start door and picture, food as a quiet entry, `clear.tsx`, `credit.tsx`, `credit-route.tsx`, `icons.tsx`, `credit.module.css`, the two new rows of `e2e/support/a11y-table.ts` and the count of 23 in `scripts/a11y-coverage-checks.test.ts`, the source scan (B30, B38), the tests of ST1 to ST6, TB1 to TB4, MS1.
- 2b: the report route's reader and words drawn plainly: each part as a section with its lines in a list, the tag and E4, the words as a description list. No annotated card look yet.
- Rows that must pass: ST1 to ST6, TB1 to TB4, MS1, QS1 to QS6, RS1 to RS15, RD1 to RD4 (in their plain form), CE1 to CE12 (CE5 for the plain motion), the a11y table's T1 and T2, and everything of stage 1.
- If the work stops here: the credit half of the owner's request is met, and the food half only in part. A person can open the new door or tab, answer one question, walk any of the five routes, read Dana's sample report and the words, and follow a link out. Food is a smaller, quiet entry on Start, but the money picture does not bring food forward (the "hint" of "Smaller entry plus hints" is in stage 4). It does not print, and the reader is plain.

**Stage 3: the reader's look and the motion (about 2 hours).**
- Files: `reader.tsx`, `glossary.tsx`, `icons.tsx`, `credit.module.css`.
- The sample draws as a small report card: a letterhead strip with D1, the five parts as tabs or stacked panels, each with its sample lines in a ruled box, "what it is" and "Look for" beside it, and Dana's `?` as a pencil mark drawn in. The choices rise in one after another, a step eases in, the route's icon draws itself, the bar's segments fill; all stop under `prefers-reduced-motion`.
- Rows that must pass: RD1 to RD3 in their final form, QS6, CE4, CE5, and everything of stage 2. Stage 3 is optional.
- If the work stops here: stage 2 stands as above, with the plain reader.

**Stage 4: print, and food first on the money picture (about 2 to 3 hours; optional).**
- Files: `credit-route.ts` and its test, `types.ts` and `index.ts` of the sheets, `build-sheet.ts`, `preview.tsx`, the done screen's button, `food-help.ts` in the domain and its test, `money.tsx`.
- Rows that must pass: PR1 to PR7, FH1 to FH7, and everything before.
- If the work stops here: the owner's request is met in full, food hint included.

**Cut, if time runs out partway.** A cut is the coordinator's call, in this order.
1. The food hint's move (FH1 to FH7). It changes the order of a section and no word.
2. The printed route (PR1 to PR7), the report route's extra parts first.
3. The reader's annotated look and the route icons' drawing animation, keeping the choices' rise and the reduced-motion stop.
4. The words (step 4 of the report route). The reader stays and the report route has three steps.

Never cut: the stale rule (CV4 to CV7), the banned-phrase row (CB1), the privacy and no-field rows (CE1, CE2, CE8), the link row (CE3), the fictional label and E4 (RD2, CE12), the accessibility rows (CE4, CE7, QS6), the unedited Dana and Renee rows, the owner's gate (CG1), and every held line staying held.

Risks. The first-load size: the estimate is the least certain number here, so the builder measures after stage 1 and again after stage 2, and raises the limit again, in a recorded small step, if 250,000 is not enough. `route-content.test.ts` RG1 pins the register's ids and RG9 and RG10 pin the addresses and the digit-free text of every record that is not California or a county; the builder appends the six ids to RG1, filters the credit kinds out of RG9 and RG10, and changes nothing else in that file. The first-load size is shared with the resume code's `qrcode` and `jsQR` (decision 15); the coordinator sets the order tickets land in. Start's e2e rows name the doors; the builder lists every spec edited. Content truth: the whole section rests on pages read through a summarising fetch tool, three of which could not be read (F10 to F12); the owner's reads in ticket 32 are the real check, and a record can be withdrawn by the owner's word.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [ ] Six records (five routes and the reader) are in the register with every rule 1 field, one primary source each, and links that pass `validateRegister`. Rows CC1 to CC3, CC11.
- [ ] A route or the reader more than 30 days past its checked date shows its warning and its official sources in place of its steps, on its own date; a withdrawn one shows the notice and the sources (its screen can be shown, so the notice can be drawn); an unreadable clock counts as stale; a missing record falls back to Start; a withdrawn route is offered nowhere (not in the choices, the Start pills, K22, a sideways button or the done screen). Rows CC12, CV3 to CV10, CV12, RS10, RS11, RS13, RS14, ST5, ST6.
- [ ] Every line of the six records and every export of `credit-strings.ts` is, word for word, in the Strings table (a literal copy in the test), is written by the site or traced to a read page, and holds no phone number, fee, deadline or office. Claims about an agency are attributed (decision 3). No held line (H1 to H9) is built. Rows CC4, CC10.
- [ ] **The owner's gate.** The child support, old-debt and time-limit wording is read against primary sources before it ships. If ticket 32's reads have not confirmed the R lines from F2, F4, F5 and F9 by Gate 3, the shipped tree has `credit-debt` and `credit-support` with `withdrawn: true` and D16 and D19 held, and the Comments name which. If they are confirmed, the Comments name the date and the ticket 32 entry, and no flip is made. Row CG1.
- [ ] No string breaks the banned phrases or the content rules: no eligibility, approval, fee-waiver or safety claim; no instruction to pay or acknowledge a debt; no line says a line on a report is fraud or identity theft. Rows CB1, CB3.
- [ ] Start shows a credit door beside "Work on my money", Food as the first quiet entry with its words unchanged, and no food picture. The tab "Credit and ID" is last, shown whenever a route is live, and current on both credit screens. Neither screen shows the shell's fictional line; only the sample does. Rows ST1 to ST6, TB1 to TB4, CE7, CE9, CE10, CE12.
- [ ] The question screen offers the five choices; each opens its route at step 1; a step shows its text, at most one official link drawn by `ExternalLink`, and C10; a step with a link also shows the "Official sources" index, so "Link not working?" points to a list on the same screen; Back, Next, "Change my answer" and "Your route" work by keyboard; focus goes to the step's heading. Rows QS1 to QS5, RS1 to RS9, RS12, RS15.
- [ ] The report route teaches how to read a report on Dana's fictional report, in the CFPB's five parts, each with what it is, what to look for and a made-up sample, labelled fictional on screen, followed by six words. Rows CC9, RD1 to RD3.
- [ ] Nothing is asked for or kept: no form control on any credit screen, the privacy guard clean with and without work held, a reload clears the route, and Clear my work leaves no credit route reachable by Back. Rows CE1, CE2, CE6, CE8.
- [ ] Every outside link in the section has the link component's attributes and an address from a credit record. Row CE3.
- [ ] Accessibility: axe passes on every screen state the rows list at 1280 and 390; no control under 44 by 44; 320 wide and 200 percent text do not scroll sideways on the question, a route, the reader, the words and the done screen; reduced motion stops every animation; the a11y table has the two new screens and its count is 24 (the landing page took a row first). Rows CE4, CE5, QS5, QS6, and T1 and T2 of the a11y checks.
- [ ] Print (stage 4): each route prints with its steps, its official places with addresses and a blank log, in one page (two for the report route), with no sample line and no name. Rows PR1 to PR7.
- [ ] Food first (stage 4): the food section is drawn first when the person's numbers compare under the limits, with no new word and no changed figure. Rows FH1 to FH7.
- [ ] Dana's and Renee's figures and sheets are unchanged; no expected value of any food row changes (`route-content.test.ts` changes only by RG1's appended ids and the credit kinds filtered out of RG9 and RG10); `week-sheet.spec.ts` and `blank-print.spec.ts` pass unedited. Rows FH6, PR7, CV11, RG1, RG9, RG10.
- [ ] No new dependency, library, origin, font file, image file or video file. The first-load limit is raised as the section measures, 5,000 at a time on the owner's standing word, and each measured size is recorded under Comments. Row CE11.
- [ ] `vp run check` exits 0 on the final tree of each stage, and `node scripts/check-content.ts` passes with today's date. The source scan finds no B27, B30 or B38 hit in the new files.

### Review checklist (for the reviewer, not a test)

Each stage's independent review reads these by hand, because a test cannot:

- Every Strings row the stage pins is written once in `credit-content.test.ts` as a literal and is not copied from a record or an export, so an edit to a record cannot make its own test pass.
- Every line the stage adds that names an agency is attributed (decision 3) and traces to a row of "What was read" or is marked A.
- No held line (H1 to H9) has come back in other words.
- No outside address is typed into a string or a component; every one is a record's link drawn by `ExternalLink`.
- The sample report is labelled fictional wherever it shows, and no credit screen implies that the section holds Dana's or the person's data.

## Not in this ticket

The research's exclusions, kept (`idea_9`, "Not in this version" and the claim audit):
- Fraud findings of any kind: the section never says a line on a person's report is fraud or identity theft, and never infers it from a date. No automatic identity theft report. No credit report scraping or matching against any record.
- Uploads, account numbers, a report pasted in, a field for a company name, or any stored answer.
- Dispute letters, demand letters or any generated request. The steps point to the agency's own page.
- A bank recommendation, a bank account step, release card advice, or anything about ChexSystems; those are other tickets and the research's idea 9 segments.
- A promise that a debt, a line or a mark is removed, cancelled or forgiven; a promise of a four day or any other outcome.
- Child support dates, pauses, arrears amounts, levies or garnishment, until the owner reads Family Code section 4007.5 (H4). No other state.
- Direction C's line by line sorting, a question list built from the person's marks, and a contact log kept in the page. The printed log is blank paper.
- Direction A's ticks, its trail, its progress count and its separate four step path.
- Bankruptcy, student loans, old tax debts, court fines (idea 6), or advice about whether to pay or to take a debt to court.
- A referral to a named counselor or legal aid office (the owner's call, later). Spanish or other languages. Accounts. An AI helper or an AI mode. Wren's spotlight and the "?" beside hard words (the helper's ticket).
- The landing page, the resume code and the slow-device motion work. A library for motion, an image or a video.
- Any change to Dana's or Renee's figures, to the PRD, to `DESIGN.md`, or to `.agents/`.

## Questions for the owner

None blocks building. Each has a default.

1. **The child support choice.** Is "I have a question about child support" right, or do you want your draft, "I owe or may owe child support"? **Default: "I have a question about child support."** The draft puts "owe" on the person, in a button they must tap. The rules do not ban the word; the prototype's own notes ask for the owner's call.
2. **The tab's word.** "Credit and ID", or "Credit and identity"? **Default: "Credit and ID"**, which fits the phone's second row. The screen's heading is the full name.
3. **The first-load limit.** Raise it from 230,000 to 250,000 for this section? **Default: yes**, and record each measured size. The page is 2,700 bytes under the limit today, so the section does not fit without a raise. The helper, the landing page and the resume code (with `qrcode` and `jsQR`, which you approved) will ask for room too, and `jsQR` alone is large, so 250,000 may not hold all four. The coordinator sets the order tickets land and records each size; a second raise is a separate small step for your word.
4. **The held lines (H1 to H9).** Your source reads in ticket 32 can bring them back, each with a version raise. Which matter most? **Default: H4 (the California pause), H1 (the mail request) and H5 (the agency's own name)**, because the people this site is for are most likely to need them. Until then the routes ship without them and say only what was read.
5. **Five parts or four.** The CFPB page lists public records as a fifth part of a report; the prototype drew four. **Default: five**, with a one line part that says none is listed in the sample.
6. **Food first.** Should the money picture draw "Food help you can ask for" first when the person's numbers compare under the limits, with no new words? **Default: yes**, for a CalFresh line that says the income is under the limit, for any help-within-3-days line and for a rent line. The other choice is a hint line on Start; the owner's "plus hints" can also mean that. It is stage 4 and the first thing cut.
7. **Print.** Is a printed route with a blank log wanted by Friday? **Default: yes if time allows**, as stage 4, cut after the food hint.
8. **Dates and the gate.** May the records be stamped 2026-12-06, the day the pages were read through a summarising tool, and re-stamped when you read them on or after 2026-12-09? **Default: yes for building and for the three routes that carry no child support, old-debt or time-limit wording** (report, identity, protect). Your condition was that the child support, old-debt and time-limit wording is read against primary sources before it ships. So **the default for routes 2 and 3 and for D16's second sentence and D19 is: they ship only if your Thu Dec 10 reads confirm them; if not, `credit-debt` and `credit-support` ship withdrawn** (decision 4 and CG1). The alternative is to ship nothing from the section until every page is read.
9. **The "Sample report" labels.** The sample's made-up names ("Dana Sample", "Example Recovery Co.") are plain placeholders that name no real business. Is that enough, or do you want the report to carry a visible "Not a real report" line on every part? **Default: the tag and E4 once at the top of the sample, as built.**

## Proposed changes to DESIGN.md, CONTEXT.md and other tickets

Proposed, not made. The coordinator edits them.

- `CONTEXT.md`, Domain terms: add "Credit route | An authored path of 3 or 4 official steps for one credit or identity worry, from one question's five choices. It asks for nothing and stores nothing" and "Sample report | The fictional credit report for Dana, in five parts, used to teach how to read one. It is never the person's".
- `CONTEXT.md`, Key decisions: "A credit and identity section: one question, five routes of official steps, a fictional sample report that teaches the parts of a report, and a glossary; no field, no stored answer, no fraud finding, and only lines read at an official page | The owner picked direction B with A's sample report, and asked that the wording be read against primary sources before it ships | 2026-12-06" and "Food is a quiet entry on Start and stays a tab; the money picture draws its food section first when the person's numbers compare under the official limits | The owner chose 'Smaller entry plus hints' | 2026-12-06".
- `CONTEXT.md`, Stack: "the first-load limit is 250,000 bytes" once stage 1 lands.
- `DESIGN.md`, Words: the sample report's month and year dates are an exception to "a day is always written with its number and its date", because they name no day of the person's plan.
- Ticket 32 (the owner's reads): Table 1 gains the credit addresses (F1 to F12 except F11's query form, opened by hand), and Table 2 gains the six records with the claims of the Strings table's R rows and the held lines H1 to H9 as "claims to confirm or bring back". `recheck.test.ts` row S10 ("every shipped record's `checked` is on or after 2026-12-09, except the 57 counties") already covers the new records when they are re-stamped; until then they carry 2026-12-06 and the row, built later, would fail on them if ticket 32 were built first. The coordinator orders the two.
- Tickets 34 and 35 do not list this ticket in "Blocked by". Ticket 34's walk gains one journey: Start, the credit door, "I see a debt I do not know", the four steps, the sideways button to "I think someone used my name", Back to Start.
- Ticket 31's audit covers the two new screens and the sample report's fictional label.
- Ticket 32 also carries the gate: on Thu Dec 10 it reads F2, F4, F5 and F9 at their pages and records, for each R line they back, "confirmed" or "changed to ...", so the coordinator can make or skip the flip commit of CG1 before Gate 3. The coordinator also records the order tickets 57 to 62 land in and each measured first-load size (decision 15).
- Tickets 60, 58 and 59 (the resume code, the helper, the landing page) also edit `start.tsx`, `tabs.ts` and `memory.tsx`. The coordinator orders them; this ticket's rows ST1 to ST6, TB1 to TB4 and MS1 are rewritten against whatever has landed.

## Comments

- Drafted 2026-12-06 by the coordinator's writer, from the owner's picks in `spec.md` (Revised Plan, 2026-12-06), prototype B's `index.html` and `NOTES.md` with A's sample report, `compare.html`, the research file `idea_9_financial_reentry_and_identity_theft.md`, the code of `src/packages/content/` (`types.ts`, `routes.ts`, `register.ts`, `validate-register.ts`, `check-content.ts`, `dates.ts`, `links.ts`, `banned-phrases.ts`, `strings.ts`, `food-help-hint.ts`, the California and CalFresh limits records and `route-content.test.ts` RG1), `src/ui/shell/` (`tabs.ts`, `screens.ts`, `screen-ids.ts`, `memory.tsx`, `history.ts`), `src/ui/screens/start/`, `src/ui/screens/routes/routes.tsx`, `src/ui/screens/food/food.tsx` and `can-show.ts`, `src/ui/parts/external-link.tsx`, `source-index.tsx` and `eyebrow.tsx`, the money picture's `money.tsx` and `food-help.tsx`, the domain's `food-help.ts`, the sheet types and `build-sheet.ts`, and the built `out/` of 2026-12-06 for the first-load size. Not run: the check, a build, a browser or any test. The first-load figures are the gzip of the files in `out/` at 22:02 on 2026-12-06, which another ticket's build may have produced; the builder measures again.
- Sources read 2026-12-06 by a page fetch with a summarising model: F1 to F9. F10 and F12 returned 403 and a page title; F11 returned 403. No page was opened in a browser. Two prototype notes were checked and found wrong: the prototype's dispute step said the bureau must look "for free, generally within 30 days", and the CFPB dispute page gives the 30 days to the company that supplied the information and does not say free (H3); and B's note that the child support site "helps you find your county office", which its home page does not say (H5). The prototype's claim that past-due child support can show on a report, which the notes flagged as unsourced, is stated by the CFPB's "What is a credit report?" page (F2) and is used with that attribution.
- The five choices' words and the routes' step order come from prototype B; the sample report's parts, "look for" lists and Dana's mark come from prototype A, re-sourced to F2 and F3 with the employers line dropped (the CFPB page does not list employers) and public records added. Wording changed from the prototypes: "I owe or may owe child support" to K9 (question 1); "Find out what it is before you pay or say anything" to K8, because "or say anything" is not in F4; "Paper Trail" to "this site" (invariant 8); "A site with a similar name is not it" and the look-alike warning held (H2); "free by federal law" to "costs nothing to place or lift" (F7); "recovery plan" to "report and recover" (H7); the unknown-debt route's "from the same step" copy of the sample to a sideways button.
- **Reviewed 2026-12-06 by a zero-context spec reviewer; the ticket was changed as follows.** (1) RG9 and RG10 of `route-content.test.ts` would fail on the credit records; both are now named in Target files, Stage 1 and Risks, with the credit kinds filtered out, and CC2, CC4 and CC10 cover the text. (2) The fallback account was wrong: both `navigate` and `resolveEntry` fall back to Start, and a `canShow` that is false for a withdrawn record would make E3 unreachable; `credit-route`'s `canShow` is now true for any of the five records, a missing one falls back to Start, and K22, every sideways button, the done screen's related routes and the Start pills are hidden when their target is withdrawn (decisions 6 and 17, CV12, RS13, RS14, ST5). (3) "Link not working?" pointed to a list that was not on the page; every step with a link now also draws `SourceIndex` (decision 12, RS8). (4) Decision 3 was narrowed to a list of three exceptions, and G8, G10, G12, R1.2a, R3.1a, R5.1a, R5.2a, R5.2b, R5.3a, D16, D19, R4.2a, R4.3a and R2.4a now name the CFPB, the FTC or the state; "and tell you what it found" is dropped from G8. (5) R3.1d's "how to contact one", R3.1a's "what they have on record", R5.2a's lift clause and R5.3b's paid-company line were not read; they are removed and held as H8, H9 and a widened H2. (6) R1.1b, D30 and R2.2c no longer say the site has no box for names or numbers; they say the section has none, since Enter and the food ZIP code do. (7) The owner's condition is now a gate: decision 4, CG1, an acceptance line, a changed default in question 8, and D16's second sentence and D19 marked held-until-read. (8) The schedule now uses the freeze of Wed Dec 9, with stage 2 the commitment due Tue Dec 8 and stages 3 and 4 optional. (9) The a11y table is `e2e/support/a11y-table.ts` and `scripts/a11y-coverage-checks.test.ts` pins 21; both are named, with 23 as the new count. (10) U2 of `can-show.test.ts` pins `emptySubject`; named. (11) Decision 15, Risks and question 3 name `qrcode` and `jsQR` and leave the landing order to the coordinator; the 9,000 to 13,000 left is arithmetic from my own estimate, unverified. (12) The record types are sketched in decision 18. (13) CV6 now uses a planted register with two dates. (14) Both screens set `eyebrow: true`; the fictional tag is drawn only over the sample (decision 6, CE12). (15) An accepted clear merges `credit: null`; CE8 pins Back after Clear. (16) Decision 14 names the B38 and B30 bans and the `:nth-child` delays. (17) CC10 now holds literal copies of the records and the exports, CB1 runs over the records and exports and not over the table, CB4 moved to a review checklist, and RS2 asks for the active element to be the step's heading. (18) Stage 2 no longer says the owner's request is met in full; the food hint is stage 4. (19) QS6, RS15 and the edge cases for a reload, Forward and every route withdrawn were added. **Stands as written:** none of the 19 findings was left; where the reviewer offered two fixes, the narrower one was taken, and the choice is the coordinator's to change. I could not see the end of finding 19, so any row it asked for beyond the 320 by 640 and 200 percent text rows for the route and reader screens is not recorded here.
- The wording of every row was run through `findBannedPhrases`. The writer ran it over the table's text on 2026-12-06 with a throwaway script outside the repository: 240 quoted strings and every table cell with the placeholders filled, 0 hits. After the review's edits every backticked string of the ticket (640) was run again against a copy of the banned patterns kept outside the repository, with no negation excuse applied: 0 hits. A search of the Strings section for "owe", "fraud", "fee", "deadline", "scam", "victim", "safe", "approved" and "qualif" finds only the CFPB caution (R2.1b) and the fraud alert's name (G12, R5.2b). The builder runs the check again as row CB1.
- Answers, 2026-12-06. The owner's word, 2026-12-06, on leaving: "go with your suggested answers, if there is something that i didn't like or needs to change we'll discuss it then. just carry on." Every question under "Questions for the owner" takes its default (1 "I have a question about child support"; 2 "Credit and ID"; 3 the first-load limit is raised as this section measures, on the owner's standing word, each raise recorded here; 4 H4, H1 and H5 first; 5 five parts; 6 food first, yes; 7 print in stage 4 if time; 8 build and stamp 2026-12-06, with routes 2 and 3 and the two held reader lines withdrawn unless the owner's reads on or after Dec 9 confirm them; 9 the tag and E4 once). Build order set by the coordinator: after ticket 62 stage 1 and ticket 59.
- **Stages 1 and 2 built 2026-12-07** by a ticket-stage workflow from baseline b8d110e (a builder, three review lenses with a skeptic each, one fix round and a recheck), then settled by the coordinator. `vp run check` passed in the workflow: 140 unit files, 2,529 tests; Chromium 904 passed, WebKit 891 passed.
  - **The gate ships closed.** `src/packages/content/records/credit-gate.ts` holds `creditReadsConfirmed = false`, so `credit-debt` and `credit-support` are withdrawn, the reader leaves out D16's second sentence and D19, and the question offers three choices. Withdrawn routes are filtered from the choices, the Start pills, K22, the sideways buttons and the done screen's related routes. RS11 has no browser path while the gate is closed, so it is proved at the package level (CV7, RS13).
  - **To flip after the owner's reads (ticket 32):** change that one word to `true`. The tests branch on the constant, so CC2, CC10, CV7, QS1, ST5, the Start pill order and S2 follow it with no test edit. The reader then also carries the F4 link (`cfpb-time-limit`) that D19 cites. A throwaway copy with the gate set to true passed 25 unit files and 308 tests.
  - **S2b, a coordinator decision under the owner's "go with your suggested answers".** With the gate closed, S2 promised "look into a debt" on Start and in the landing page's drawing, and the question had no debt choice. The door now reads S2b (S2 without that clause) while the gate is closed and S2 once it opens. No new claim; for the owner to read.
  - **200 percent text is checked at 640 wide, not 320.** QS5 and QS6 now run at 320 by 640 at normal size and at 640 by 800 with 200 percent text, the condition `accessibility-fixture.ts`, GL7 and CB5 already use. At 320 wide with 200 percent text the builder measured sideways overflow across the site, Start included (44 px on Start, 53 px on the question, 253 px on a route's step 1). That is not this ticket's alone; it goes to ticket 61's audit.
  - **First-load size.** Measured 236,909 after stage 1 and 243,213 after stage 2's fixes. The limit was raised 235,000 to 240,000 and then to 245,000, each by 5,000 on the owner's standing word, recorded in `scripts/export-checks.ts` and `DESIGN.md`. About 1,800 bytes are left; stages 3 and 4 will need another raise.
  - **Departures from the ticket.** The a11y count is 24, not 23. Each route record carries a `related` list of route ids for the done screen (a field added to decision 18's sketch). Views are told apart by their fields, since scan rule B45 bans reading `.view`. "Back to start" (an existing string) is a plain button under the question, because the credit screens had no way back. The done screen draws the "Official sources" index (decision 12). Food's quiet entry keeps a small plate icon.
  - **Link labels are the builder's own**, the F-table page titles with the agency in front, for example "Consumer Financial Protection Bureau: How do I get a free copy of my credit reports?" and "Federal Trade Commission: Report identity theft". For the owner to read with ticket 32.
  - **Ticket 59's landing page** drew Start's old food door. Its drawing now shows the credit door (S1, S2 or S2b) and the first two live pills, from existing strings; "See the ways to apply" is no longer in the bundle.
  - **Not built:** stage 3 (the reader's card look and the motion beyond the Full hover lift) and stage 4 (print and the food hint). Q5 and Q6 of a 200 percent pass at 320 wide, above.
- **Stages 3 and 4 built 2026-12-07** by the same workflow from baseline 6f73423, one fix round and a recheck with nothing left open. Nothing was cut; the gate stays false.
  - **Stage 3.** The sample draws as a report card: a letterhead strip with D1 and the tag, the five parts as stacked panels (not tabs, so all five stay on the page in one Tab order), each with its lines in a ruled box and "what it is" and "Look for" beside it at 1280 and under it at 390, and Dana's `?` drawn as a pencil mark. Motion: the choices rise in 70 ms apart, a step eases in, the route icon draws itself, the bar fills. Light gets short opacity fades only; Still and reduced motion get none. CSS only, behind both motion gates.
  - **Stage 4, print.** "Print this route with a blank log" (C14) on the done screen opens the existing preview with the sheet P1 to P13. Withdrawn routes and held lines never print; a stale route has no print button. The identity and protect routes print on one page (identity with about 5 mm to spare, so another system font could push it to two); the report route prints on two. The debt and support routes could not be measured while the gate is closed: run PR5 again after the flip. Back from the preview returns to the route at the step it was opened from, not the done screen.
  - **Stage 4, food first.** The money picture draws the food section first among the rest sections for a help-within-3-days line, an income-under-limit line or a rent line; it keeps its place for the limit alone or a short day alone. Dana and Renee are `limitOnly`, so their pages and figures are unchanged.
  - **First-load size** 245,218 after the fixes; limit raised once more, 245,000 to 250,000, on the owner's standing word, recorded in `scripts/export-checks.ts` and `DESIGN.md`.
  - **For the owner:** the preview's existing line "The sheet prints whole." is true of the week sheet but the report route's sheet is two pages; and "Notes by hand" prints 2 ruled lines, not 3, to fit one page.
- **2026-12-11: `creditReadsConfirmed` opened (`false` → `true`) on the owner's word (`"go ahead do it"`), after an agent direct Chrome primary-source read (not by the owner).** All 5 live official pages (`cfpb-time-limit` `en-1389` → 301 `en-1423`, `cfpb-collector-notice` `en-331` → 301 `-about-the-debt-en-331`, `cfpb-dispute` `en-314`, `cfpb-credit-report` `en-309`, `childsupport.ca.gov`) loaded HTTP 200 directly in Chrome and verified every claim in `credit-debt.ts`, `credit-support.ts`, and `credit-reader.ts` (minor nuances reported to the owner: 301 redirects, CFPB `"some may be longer"`, CFPB separating child-support agency provided vs. government agency verified, and CA `Support Agencies Can/Can't` inside the landing page's `Starting Services?` accordion). Flipping `creditReadsConfirmed = true` uncovered `PR5` failing on `credit-debt` (2 pages vs cap 1 after the Gate 3 `<tfoot>` print-footer fix); tightened `.route` print margins in `src/ui/parts/sheet-view.module.css` (keeping all text, 12pt print type, and 6 mm write-in height unchanged) so all 5 live routes pass `PR5` (`e2e/credit.spec.ts` 31/31 Chromium, first load `339,928 B` gzip of `340,000 B`). Owner's own Ticket 32 confirmation remains separate and unrecorded as "by the owner".

