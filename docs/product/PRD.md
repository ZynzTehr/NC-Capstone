# Paper Trail product requirements

Draft 7 November 25 2026

## What I want to build

I want to build a free, phone-friendly website that helps justice-impacted people take care of money problems in their first week home. Someone should be able to see what money they can actually use, find the first gap before their next income, and take a useful step toward addressing it. The work should carry into a request, an official application and a later update, using paper when needed.

The first version connects a small money picture, a voluntary payment request or credit-card hardship request, and food-assistance options. A person leaves with something usable: an editable request, the official route they choose, and a dated week sheet with their numbers and next steps. Getting an answer remains outside the app's control.

The basic workflow works without an account, personal phone, AI or participating organization. Someone can use a library computer, print what they need and continue on paper. I have three weeks for the first build. Accounts and partners can add services later. Paper Trail remains a working name.

## The problem and the value

Someone coming home may have money on a release card but need cash for transport or a household expense. Expected pay may have no confirmed amount or usable date. They may need food while an application is pending, or have a bill they cannot afford. Family support cannot be assumed.

Useful tools and official services already exist. I want to make the work between them easier: reuse facts, show what remains unresolved, prepare the next action and preserve the response. The CFPB publishes cash-flow and bill tools. My hypothesis is that connecting these jobs will reduce repeated work; I have not measured that benefit. [CFPB toolkit](https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/toolkit/).

The first maintained assistance content covers San Mateo County in California and Indiana's state application routes. Other states have an official starting-point route, clearly labeled as an external directory rather than detailed local guidance. Assistance coverage and release-card coverage are separate: a state application link does not verify a facility's card company or fees. [State agency directory](https://www.usa.gov/state-social-services).

Public discussions in r/ExCons, r/Felons and r/povertyfinance suggest cases worth testing: food needed while aid is pending, unaffordable bills, uncertain work, limited family help and mistrust of unfamiliar money services. These are anecdotal discovery, with access limits, not representative evidence or participant validation. The separate [research and coverage notes](research-and-coverage.md) record sources and unresolved questions. No research interview, partnership or acceptance of the app's summary has been confirmed.

## Who I am designing for

These are fictional design personas, not descriptions of the project owner or research participants.

- **Dana, 35:** staying with family after release, with cash and a release card, incomplete documents and no personal smartphone. Dana needs food and transport until usable pay, and uses a library computer and paper.
- **Tony, 48:** has a basic phone and uncertain next income. Tony wants food-assistance instructions without completing a budget, or a blank sheet to use by hand.
- **Renee, 41:** home in Indiana after release, with a limited-data smartphone. Renee wants online food assistance and credit-card hardship help without connecting her bank or opening another account.
- **A trusted helper:** reads only what the person chooses to share. No staff portal or participating organization is needed.

## User stories

- As Dana, I want cash and card funds kept separate so I do not assume every dollar can pay every expense.
- As Dana, I want the first dated gap and a request I choose so I can act before money runs short.
- As Dana, I want card-return and bank-fee questions so I can choose a route before spending or traveling.
- As Tony, I want direct food help without financial intake or a family request.
- As Renee, I want online and paper options so I can avoid an unnecessary trip when the official service supports it.
- As Renee, I want to prepare a hardship request and understand the response before relying on a lower payment.
- As a person without a phone, I want printable instructions and a week sheet to continue away from the website.
- As a person with a pending application, I want a worksheet I can print and fill in by hand so I can list what my notice asks for and ask for help without typing anything.
- As a returning user, I want refusals, pending responses and missing evidence to preserve my work.
- As a trusted helper, I want only the selected sheet, without access to unrelated information.

## The first complete journey

### Start with the task the person chooses

The start screen offers Work on my money, Start food assistance, Ask about a card bill, Check release-card terms, Continue my work and Try a fictional example. Examples stay marked Fictional. There is no signup, release-history questionnaire or eligibility screening. The person can skip amounts, print a blank sheet or open an official route immediately. A family request is never a gate.

### See what money can be used

The person manually enters cash and card funds, with an as-of date and time. Expected income is separate: amount, expected date, payment method and usable date may all be unknown. The first build projects from received balances with confirmed access; unknown access remains visible and makes affected results partial. No bank connection, card number or login is required.

Release-card help uses the actual program and agreement, not a state or brand default. Its one authored, printable guide includes find-my-terms questions, at most two reviewed program examples and optional banking questions. Each example identifies issuer, version, scope, source and check date. Unknown, historical or conflicting fees cannot populate calculations. National research is a reference, not a shipped fee database. [Agreement directory](https://juicefin.com/agreements/).

- **California-labeled JPay JPY8:** section 1 offers a mailed check for declining the card agreement, requested by phone before any card use, with a valid residential address. Section 25 separately provides a remaining-balance check after cancellation and says ACH may be an alternative. These are different provisions. Teller withdrawals have a $0 issuer fee, but third-party charges, acceptance and limits need checking. No named branch or request-by-mail procedure is verified. Confirm the user's agreement before presenting these choices. [Exact agreement](https://juicefin.com/wp-content/uploads/2025/12/JPY8-11122025-002.pdf).
- **Release Pay:** its public site offers no-cost check or ACH requests online or by phone. Link the official request page; identify delivery, bank, verification and timing questions. A mailed check does not establish that a request can be mailed. [Release Pay](https://releasepay.com/).

When terms are unknown, offer an editable question: How can I get my entire remaining balance without issuer fees? Ask which online, phone, mail, check, transfer or cash options actually apply; before-use conditions; ID/address requirements; when funds become usable; and third-party, travel or check-cashing costs. Before traveling for a teller withdrawal, confirm the actual branch's acceptance, fees and limits. An issuing bank name does not establish walk-in access. Do not recommend a universal cash-out order or guarantee a fee waiver.

The same guide helps someone compare keeping an existing bank account, opening one or using a verified nonbank route. Include monthly fees and waivers, opening deposit/minimum balance, ATM charges, overdraft/NSF, cash/check access and holds, accepted ID/address evidence, branch/online/no-phone availability and federal deposit insurance. Link the printable CFPB checklist and Bank On directory; certified low-cost does not mean every use is free or approval guaranteed. Identification goes only to the institution. A bank account and a Paper Trail account are separate, and neither is required for basic app help. This page prepares questions and a next step; it does not open accounts, close cards or initiate transfers. [CFPB checklist](https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_open-checking-savings_tool_2018-11.pdf), [Bank On accounts](https://joinbankon.org/accounts/).

### See what needs to last

The person adds necessary costs, dates and accepted payment methods. The view covers 14 days, with a fixed 21-day option for delayed pay. Store and print the start and end dates. A later balance keeps that end date instead of silently adding another 14 days. These money horizons are separate from the three-week build schedule.

Show the first projected short day, the gap through the selected date and unresolved payment-access problems. Expected income and food-benefit status remain outside spendable balances. Missing costs stay visible; a partial picture is never labeled complete. Printing is available here.

### Prepare and make a payment request

For an ordinary voluntary payment, the person can request a changed date or split amount. They choose a recipient role, amount and wording; names and contact details are unnecessary. The family household-contribution example remains optional and never suggests changing court-ordered payments.

Carry the selected amounts into an editable request and show a proposed scenario. Original terms remain effective while the answer is pending. The person makes the request and reports agreement, partial agreement, refusal or no answer. Only effective agreed installments replace the linked schedule, and deferred money remains owed.

A separate credit-card hardship path helps someone contact the original issuer about a temporary lower minimum on a current ordinary bill. CFPB recommends early contact and explaining what they can afford and for how long. Use official issuer contact instructions and an editable call or message worksheet; an optional generic reason avoids collecting personal history. The person sends or makes the request themselves. Old, dormant, collector, court-related or uncertain debt does not enter this template; offer general official help without suggesting acknowledgment or payment of disputed obligations. [CFPB payment difficulty guidance](https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/), [debt collection help](https://www.consumerfinance.gov/consumer-tools/debt-collection/).

The hardship worksheet asks about dates, required payments, interest, fees, restrictions, credit reporting, later catch-up terms and confirmation. A lower minimum is not forgiveness. Forbearance can delay payments where offered, but terms vary; the app does not promise free relief, a credit-score result or permission to stop paying while a request is pending. Only the temporary lower-minimum credit-card flow is complete in this build. Other bills get general questions and official starting links; full utility, mortgage, auto and student-loan relief flows come later. [Forbearance explanation](https://www.equifax.com/personal/education/personal-finance/articles/-/learn/forbearance-debt-payments-credit-scores/).

An offer, acceptance and confirmed effective arrangement are separate. The original schedule remains until the person reports issuer confirmation of the applicable payments and dates. Refusal or no answer keeps the gap open and offers food help or an unresolved next step, without inventing aid.

### Start the official food assistance route

The person chooses their location and an available channel. San Mateo lists online BenefitsCal, mail, phone, fax and in-person routes. Indiana links its Benefits Portal, local DFR offices and printable SNAP application from the official forms index. Show only verified channels for that route; another county does not inherit San Mateo's instructions. [San Mateo application options](https://www.smcgov.org/hsa/apply-calfresh), [Indiana SNAP](https://www.in.gov/fssa/dfr/snap-food-assistance/), [Indiana forms](https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms).

Apply online opens the official site in a new tab without sending app amounts, notes, prefilled queries or referrer information. Keep the active app work available in the original tab, subject to browser reload or memory loss. The person reviews, answers required identity questions and submits on the official site. Its account, phone and verification requirements are independent of Paper Trail's guest access. Paper Trail does not autofill, sign, submit or replace the application.

Paper users get official blank-form links and submission directions. Every assistance route, including entry-only states, offers a generic blank assistance worksheet before any intake or typing. The person can print it, copy it by hand and keep using it away from the website. I am not adding a separate proof-entry form or digital document tracker.

The worksheet has space for the reported filing date, notice date and proof due date copied from the notice; requested items and what the person has, handed in or needs help obtaining; unknown dates and missing receipts; and the help request, interview arrangement, answer and chosen next check date. Submitted does not mean accepted. An interview can be not arranged, requested or scheduled as the person reports. A chosen check date is not an agency deadline. There is no deadline calculator or automatic status change.

Ready-made questions ask what alternative proof the agency accepts, how to get help obtaining it, whether expedited screening occurred, and how to arrange an interview and receive notices without a personal phone. If no job or wages means no paystub exists, ask which evidence applies rather than inventing proof. The person chooses which contact methods they can use; paper mail is not assumed. Identifying details are handwritten only when needed for the agency. The sheet is optional, not an official form, substitute proof, eligibility decision or confirmed appointment.

Before using a trip, check the exact service, opening hours and holiday closures; bring copies and keep originals. Ask how to follow up without a phone or another trip. An upload needs a usable document file and any required portal access; fax needs access and a cost check; mail needs the supplied return envelope or a confirmed verification address and postage; another visit needs travel access and an open service. If none is usable, mark access unresolved. Do not turn no answer into a denial, new application, deadline extension or money received.

San Mateo's verification page links online, return-envelope, fax and regional-office options. Use its linked office list. Indiana keeps the reviewed application navigation and generic questions; detailed proof-return rules require separate verification. Another county or state never inherits San Mateo's instructions or California deadlines. The agency decides eligibility and timing. [San Mateo verification options](https://www.smcgov.org/hsa/submit-verifications), [linked regional offices](https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices).

Food needed before benefits arrive has its own next step. For San Mateo, link Second Harvest's public locator for groceries or prepared meals. Print a checklist for checking location, hours, access and any required information before travel. Elsewhere, offer USAGov's emergency-food starting point, including its web lookup destinations, rather than pretend to know current pickup conditions. Public services need not join Paper Trail; no stock, appointment, delivery or acceptance is guaranteed. [Second Harvest](https://www.shfb.org/get-food/), [USAGov emergency food help](https://www.usa.gov/emergency-food-assistance).

### Record what happened and continue

An online attempt or started form, user-reported submission or hand-in, retained evidence, agency response, benefit issuance and usability are separate facts. Opening a portal never means submitted. Someone can report submission without a receipt. Missing evidence, an unknown action date or a later verification request does not undo that report. The detailed proof and interview notes can stay on paper. A person may add a brief chosen action and response to the existing action record without re-entering every worksheet row.

On return, enter actual cash and card balances, changed costs and responses. Ask which of today's costs are paid, then forecast only what remains. Do not subtract past spending again. Before expected pay, include checking the employer's payment method and usable date as a possible next action.

## The week sheet and paper path

Preview selected balances, needs, the first gap, payment restrictions, request status and next official step. Distinguish original, proposed and effective terms. Include hardship dates/payments, unresolved terms, selected balance-return/banking questions, route scope and version. Optional notes stay excluded unless selected. The sheet is self-prepared and user-reported; recipients decide what proof to accept.

Offer filled and blank handwriting sheets and selected official instructions. Paper has space for changed balances, paid costs, responses and the next check date. Calculations do not update themselves on paper: include worked branches and space to revise totals, or return for recalculation. Print the inputs needed for return: cash/card balances and card access, as-of point, plan dates, unpaid cost occurrences and payment assignments, effective installments or hardship occurrence changes, request/action statuses and source versions. Re-entering these is the first-release return path for recalculation. The assistance worksheet can continue by hand without returning online; its detailed rows are not required for money recalculation. Copy only a chosen action summary if useful. A typed website address reopens the app, not saved work.

Paper Trail does not require a phone. A full phone-free external agency process has not been tested. Printing, travel and postage may cost money. File export/import and persistent saving are later conveniences, never prerequisites for paper continuation.

## Functional requirements

**FR01 Access and routes.** All first-release functions are free to guests. Direct food help, the blank assistance worksheet, the authored card-return/banking guide, hardship preparation, examples and partial/blank output need no other completed route. Opening an outside site never marks a task submitted. Outside links use a new tab with no user-data prefill or referrer.

**FR02 Money and costs.** Store dollar amounts as integer cents. Zero is known; unknown, not entered and not applicable have no numeric value. Record local dates, daily or one-time costs, payment methods and the as-of point. Missing amounts or dates make affected results partial. Keep undated costs visible as unscheduled. Negative projections mean unmet need, not permission to overdraft. Input errors preserve other work.

**FR03 Forecasts.** Project from received balances only. Expected pay and pending, approved-but-unissued or restricted food benefits never enter cash/card balances. Record issued-benefit status, but defer automatic food offsets. The person may explicitly change remaining out-of-pocket food costs; never infer assistance covers them. Keep cash and card separate. A bill can require a bank account, ACH or another route; received cash/card dollars do not prove it is payable. Permit cash, card, either, other/bank-required and unknown payment-method states, without adding bank linking or a bank-balance engine. Unknown or unavailable routes remain unresolved; never assign them to cash by default. Ask for a permitted assignment when a cost accepts either. A withdrawal decreases card funds by cash received plus fees and increases cash by cash received; only the fee is a cost. A snapshot already reflecting it must not apply it again.

A balance return is not income. A pending request, transfer or unusable check adds no cash. Record card access as available, unavailable or unknown. Exclude unavailable card funds from the usable total; unknown access stays outside the confirmed usable total and makes affected results partial. Confirm access after a freeze, closure or return request instead of assuming the old card still works. Record newly usable money through an actual balance snapshot, without counting old card funds and replacement funds twice. Keep the request in ActionRecord; no bank ledger or return-transfer engine is included.

**FR04a Voluntary timing requests.** This template accepts voluntary-household costs only. Retain original, proposed and effective installments and deferred amounts separately. Effective installments replace the linked schedule once and must total the original amount: this template changes timing, not debt owed. Exclude court-ordered or uncertain items from deferral preparation, preserving their dates and amounts. Refusal, partial response and no answer preserve work. Unknown support or court obligations remain unknown; the app does not determine amount, legal priority or modification options.

**FR04b Credit card hardship.** Support one temporary lower-minimum request only when the person identifies a current-card-minimum cost and original-issuer relationship. Other bills use their own starting information, not this template. Old/dormant, collector, court-related or uncertain debt does not enter this template; preserve reported facts and offer official help without an instruction to acknowledge or pay it. Keep drafted/proposed, asked, pending, offered, accepted, confirmed-effective, refused and no-answer states distinguishable. Confirmed-effective means the person reports issuer confirmation of payment amounts and applicable dates, not independent verification by Paper Trail. Offer or acceptance alone never changes the baseline. Apply confirmed changes only to matching scheduled occurrences within their effective dates; a future start does not erase an earlier bill. Unknown in-horizon later minimums keep affected results partial. Retain original terms and unresolved questions in print. Do not calculate APR, payoff, forgiven debt or catch-up from the difference between two minimums. Add only explicitly reported fees or catch-up costs, linked once to their occurrence, with no duplicate original charge.

**FR05 Official handoff.** Maintain San Mateo and Indiana application-navigation cards with reviewed channels, official sources, checked dates, form-index links and questions. Other states use the national agency directory at an entry-only coverage tier. Reuse appropriate facts in a separate summary without guessing household definitions or treating spending money as gross income. Official identity and eligibility questions stay outside the app. Track route/channel, attempted or started work, user-reported submission, evidence, response, issuance and usability independently. Offer the static assistance worksheet; no new screen, per-document digital tracker or eligibility/deadline engine. Permit brief action summaries with unknown dates and no receipt. Requests about missing proof or interviews remain separate from application decisions; no job or paystub cannot block a reported hand-in. Detailed proof and interview statuses stay on paper unless the person chooses a brief existing action summary. Public food locators are optional existing services, not promised partner referrals.

**FR06 Paper and updates.** Screen and print use the same facts and versions. Permit partial output. A new balance replaces the starting point; apply only unpaid current-day and future costs, and record later received money through a new snapshot. Exclude paid occurrences without deleting unpaid deferred obligations. Items after the plan end remain listed as owed later and excluded from its end balance. Keep that end date on return unless explicitly extended. Printed values, card access, hardship terms and occurrence links must reproduce the same remaining forecast in a fresh browser. Plan dates are not incarceration dates.

**FR07 Session and return.** Use active browser memory only, with no autosave, file restore or cloud upload. Continue my work opens paper re-entry. Explain before entry that closing or reloading can lose work; offer paper early. Clear only this app's session. Phase 2 saving and previewed export/import must never become paper requirements.

**FR08 Clear and recover.** Explain and confirm clearing active work. Outside downloads, history, printer queues and copies remain outside that action. Canceled or unavailable printing preserves the session and provides readable copy-by-hand output. Broken links preserve work and show the official source index. Do not claim silent detection or verification of printing.

**FR09 Accessible use.** Support narrow phones, keyboard navigation, visible focus, screen-reader labels, 200 percent text zoom and at least 44 pixel touch targets. Use text with color and clear errors. Black-and-white paper must not require a QR code.

**FR10 Maintained content.** Each route, template and card example has an ID, version, owner, primary source, checked date, review status and precise applicability: state, county/facility, program or channel where relevant. Separate current guidance, directory entry, historical lead, unknown and conflict. No matching state/brand can automatically select fees. Check before release, every 30 days and after reported changes. Beyond 30 days, warn and offer the official source instead of old detailed instructions or rates. Suppress disputed fees from calculations until clarified. A withdrawn route is disabled for new use in the published version; preserve existing notes and dated paper. I maintain the register until ownership changes. There is no live monitoring or instant remote withdrawal service.

## Permanent operation without AI

The first build makes no model calls. Fixed calculations and authored content produce every supported money picture, request, official step and printout. These remain the full product even if AI services never return.

Later AI shortcuts must be optional, with the same job supported through authored content and rules. No arbitrary document interpretation or automated eligibility decision is promised. Personal text cannot go to a model until the exact service, retention and logging behavior are verified and the person chooses to send it.

No AI dependency does not mean no internet dependency. Loading the website and visiting outside services need connectivity. Printed instructions and handwriting work away from the website; universal offline web access is not promised.

## Privacy and service boundaries

Amounts are sensitive even without identifiers. The basic flow does not request names, birth dates, addresses, SSNs, full card numbers, case numbers, credentials or uploads. Persona ages are fictional. A broad state/county choice or optional card-program label is for route selection, not a release-history profile. Identifying fields belong on official services or handwritten materials outside the app. Free-text warnings cannot guarantee prevention of accidental entry.

No entered amounts, notes or summaries may appear in URLs, hosting requests, analytics, error reports or session replay. The frontend has no user-content submission backend or persistent app record. Ordinary hosting connection data may exist. Inspect storage and network behavior before real use. Active memory is not a secure vault; shared computers and printers can expose work. External portals receive only what the person enters there themselves.

Paper Trail does not move money, negotiate with creditors, file applications, guarantee help, decide eligibility, rank legal obligations or interpret orders. Credit disputes, identity theft and support records need separate reviewed routes. Review actual wording, screens and the business model before public use; a disclaimer alone does not establish compliance. Use original wording, design and code, link official materials and check permissions before distributing copies.

## After capstone implementations

**Phase 2 local conveniences after capstone:** previewed file export/import, opt-in personal-device saving, expected-income scenarios and food-benefit calculations. Validate file size, schema and versions, preview replacement and obtain consent to persistence. These are outside the three-week build; every supported job keeps complete paper and no-AI methods.

**Accounts:** saved week sheets, cross-device continuation, selected response history, optional document organization and neutral reminders could reduce repeated work after someone receives value. Basic information, calculations, supported requests, printing and continuation remain free to guests. No personal phone is required by default. Before offering signup or storage, verify authentication/recovery, allowed data, upload consent, retention, deletion and backups. Registration never silently uploads local work. The first build has no working-looking signup button. Later reminders do not report actions or change application decisions automatically.

**Participating organizations:** nonprofits, providers or volunteers could add attributed local guidance, optional intake mappings and user-approved handoffs beside existing actions. Require source ownership and consent. Participation never becomes a prerequisite or automatic sharing. No live referral or available aid is promised without a real arrangement.

**Further financial topics:** extend reviewed state/county routes and card-program coverage gradually. Full utility, mortgage, auto and student-loan hardship, creditor-specific options, fee requests, credit records/disputes, identity theft and child-support record access require their own reviewed branches. Bank/report linking, OCR, automatic filing, payments, a tablet course and facility integrations remain outside the first release.

Accounts, partners, broader workflows and optional AI shortcuts are Phase 3 after-capstone extensions. Their convenience must never remove the complete guest route for a supported job.

## Build plan

I am keeping React, TypeScript and Next.js. Phase 1 is a three-week static frontend with local calculations, authored content, print layouts and active session memory. No backend, AI service, authentication or recruited partner is needed. This PRD is a plan, not an implementation or delivery guarantee.

Records below describe browser state and published content, not database tables. Amount has known, unknown, not-entered or not-applicable states; only known values have integer cents. Dates use local calendar values with unknown allowed. IDs link session records and specific cost occurrences.

| Record | Fields and relationships |
| --- | --- |
| MoneySnapshot | ID, as-of date/time, cash/card Amount, card access available/unavailable/unknown; replaces starting point |
| IncomeExpectation | Amount, expected/usable dates, method, confirmation; never projected in Phase 1 |
| DatedCost | ID, label, Amount, date/daily range, permitted/assigned method, paid occurrences; kind: voluntary-household/current-card-minimum/other-bill/old-dormant/collector/court-ordered/uncertain; issuer relation: original/other/unknown |
| GapRequest | Cost ID, original/proposed/effective installments, deferred amount/date, request/response status |
| HardshipRequest | Cost/occurrence IDs, original minimum, proposed/confirmed payments and dates; drafted/proposed, asked, pending, offered, accepted, confirmed-effective, refused or no-answer status; confirmation date, known fees/catch-up, unknown terms, debt-owed note |
| ActionRecord | Route/channel, attempted/started date, reported submission/request date or unknown, evidence-held flag, response/date, issued/usable/access status; existing brief action summary only, no document-row tracker or uploads |
| RouteContent | ID/version/owner, jurisdiction, maintained-guide or entry-only tier, channels, official URLs, checked date/status, authored steps/questions |
| CardProgramEvidence | Static ID/version/owner, program/issuer, facility/scope, agreement ID/version/date, source, checked date, conflict/review status; no cardholder identifiers |
| WeekSheet | Snapshot and card access, fixed plan dates, unpaid occurrences, assignments/effective terms, chosen requests and brief action summaries, unknowns and content versions; detailed assistance worksheet can stay on paper |

Evidence and action fields are independent. Confirmed changes replace the applicable schedule once. A printed sheet contains return inputs, not only totals.

- **Week 1:** calculation rules and fixtures, start screen, direct assistance channel choices, national official entry link and blank printout. Exit with those guest paths usable.
- **Week 2:** the authored card-return and banking question sheet, shared request preparation, family outcomes and the bounded credit-card hardship record; include the static assistance worksheet in the existing print layout; connect brief assistance actions and filled paper output. Exit with pending, refusal, effective-change and food-help branches.
- **Week 3:** paper re-entry, remaining-cost updates and content checks; verify accessibility, privacy, no-AI operation, links, print recovery and both fixtures. Fix defects and freeze the demonstration; no new features after midweek.

Reuse one calculation/print engine, two request templates, two assistance cards and one authored card-return/banking guide. The blank assistance worksheet uses authored content in the same print layout; it adds no proof subform. No national fee/eligibility or bank-comparison database, bank ledger, account-opening flow or payoff engine is included. If time is short, cut decoration, extra examples and program examples first; keep fictional examples as simple loadable fixtures rather than guided tours. Indiana's detailed guide can reduce to verified online/paper starting links labeled entry-only. Preserve expansion access, hardship statuses, direct help, the blank worksheet and generic card guide, paper return, balance updates and privacy. Conveniences remain after capstone.

## How I will measure usefulness

Measure useful output, understanding of the next external action, handling of incomplete answers and later continuation. Record repeated entry, missed requirements, effort and privacy concerns. A prepared request differs from one made, and a submitted application from approved or received help.

After the build, a proposed trial uses fictional facts with consenting participants or reentry workers. Compare their usual resources and record where the journey is harder as well as easier. An initial target is six of eight completing a selected guest task without a critical calculation/status error, and six of eight continuing from paper. These are targets, not results or committed recruitment. No participant trial is promised inside the three weeks.

## Acceptance checks

1. Complete money, requests, direct assistance, print, update and paper re-entry without accounts, partners, browser storage, model SDKs or AI credentials. Blocking model domains removes no core function.
2. Reach online and paper assistance without money entry, a phone or family request. Verify San Mateo and Indiana channels against their sources; other states show entry-only scope. External handoffs preserve active work, transmit no entered data or referrer, and never count opening a link as filing.
3. Reproduce every Dana figure below. A $100 withdrawal plus $2 fee changes $40 cash/$140 card to $140 cash/$38 card: only $2 is lost. A post-withdrawal snapshot applies no additional $102 debit. Before withdrawal, assigning food/contact to card with no purchase fees gives a $40 cash-only shortfall Day 5 despite $95 on card. These are test assumptions, not a spending recommendation. Unknowns make affected results partial; unassigned payment methods leave feasibility unresolved.
4. Handle family full/partial agreement, refusal and no answer without deleting obligations. Never call a deferral savings or zero buffer safe. Court-ordered/uncertain items cannot enter deferral preparation. A person with no family support reaches food and hardship help directly.
5. Reproduce Renee's fixture. Pending, offered, accepted-but-unconfirmed, refused and unanswered requests preserve the original baseline. Apply confirmed terms once to matching occurrences. A Day 15 effective start leaves Day 9 unchanged. Unknown fees/future minimums remain visible and partial; no inferred interest, forgiveness or catch-up is added. Old/dormant, collector/court/uncertain items cannot enter the template. A bank-required or unknown payment route remains unresolved despite positive cash/card totals.
6. Record an online attempt separately from reported submission; allow submission or hand-in without a receipt. Preserve independent evidence, response, verification, issuance and usable-benefit facts. Pending or approved aid never becomes cash. Explicitly changed future food costs affect projections once.
7. In Dana's agreed $37 case, reset to actual Day 7 end $70. Only Days 8–14 costs remain, reaching $0. Mid-day Day 7, $74 with food paid and bus unpaid subtracts only the remaining $4 bus, then reaches $0 Day 14.
8. Preview/print filled and blank sheets. A fresh browser reproduces the remaining forecast from printed dates, balances, unpaid occurrences, assignments and family/hardship effective terms. Dana's Day 7 return keeps Day 14 as the end unless extended. Renee's pending/effective status remains distinguishable on paper and re-entry. No file or stored record is required.
9. Use seeded fictional values to inspect requests, URLs, logs and storage. No entered work leaves the frontend or becomes persistent. A reload loses work as explained. Clearing does not claim erasure of outside copies.
10. Exercise canceled/unavailable printing, broken links, stale checks and conflicting fees. Preserve work; provide transcription or official-source fallback. A same-state/brand mismatch cannot select fees; suppress historical/conflicting rates. Warn beyond 30 days and disable withdrawn routes for new use. Verify keyboard, screen-reader, zoom, narrow-screen and black-and-white print behavior in the built app.
11. With an unmatched card or no verified no-fee option, print useful questions without inventing mail or bank access. Check JPY8 before-use versus cancellation conditions and Release Pay's documented request channels. With $0 cash, $50 unavailable card funds and a pending $50 check, the confirmed usable total is $0. Receiving an unusable check does not change it. After actual usable cash is received, a new $50 cash/$0 card snapshot counts $50 once. Unknown card access produces a partial result; paper re-entry preserves the access flag. The banking guide distinguishes account types and costs, makes no approval guarantee, and performs no opening, cancellation or transfer.
12. Open the blank assistance worksheet without amounts, dates, an account or typing. In a fictional missing-proof/no-phone case, distinguish have, handed in, help needed, receipt held, interview not arranged, requested or scheduled, and agency acceptance. Unknown dates, missing receipts or no paystub never block a report; a help request is not proof. Keep the notice proof due date distinct from the chosen check date. Include copies/originals, service/hours/holiday checks and each follow-up channel's prerequisites. If none is usable, show unresolved access without promising a response or changing application status or money. Paper updates need no website return or transcription of all rows; only chosen brief summaries use the existing action record. Check regional specificity and keep Indiana's unreviewed proof-return details out.

## Fictional calculation fixtures

### Dana

Dana starts with $40 cash and $140 card funds, with access confirmed for this fictional fixture. A fictional $100 withdrawal debits the card $102 including all fees, leaving $140 cash and $38 card funds: $178 combined. This is not a fee schedule for any facility or provider. Current fees depend on the actual agreement.

Food is $6/day and cash-only bus is $4/day for Days 1–14. A contact cost is $15 on Day 1; a voluntary cash-only family contribution is $60 on Day 5. Listed costs total $215. Expected pay is Day 15, with amount, method and usability unconfirmed. Unknown obligations are excluded, not treated as zero. Card purchase acceptance, any needed splits and no further fees are explicit assumptions for combined projections.

| Scenario | Day 7 end | Day 14 end | First unmet need | Later obligation |
| --- | --- | --- | --- | --- |
| Original, refusal or no answer | $33 | −$37 | Day 11 at −$7 | No deferred amount |
| Agreed $20 deferral | $53 | −$17 | Day 13 at −$7 | $20 due Day 15 |
| Agreed $37 deferral | $70 | $0 | None before Day 15 under these assumptions | $37 due Day 15 and zero buffer |
| Agreed $37 with pay usable Day 22 | $70 | $0 | Day 15 at −$47 | Day 21 reaches −$107 including the deferred $37 |

The request changes the Day 5 contribution to $23 only if the full $37 deferral is agreed. A $20 deferral makes the Day 5 payment $40. Neither creates income. The delay case includes $70 of Days 15–21 essentials plus the $37 still owed. The later payment replaces part of the original cost; it is not charged in addition to all $60.

### Renee

Renee starts with $150 cash, no card funds, $10/day essentials for Days 1–14 and a $40 credit-card minimum on Day 9. There is no received income or usable aid to add. For these fictional figures only, assume a verified cash-funded payment route accepted by the issuer, with no additional fees. Do not imply a real issuer directly accepts cash or a release card. Unknown debt terms remain visible; these results cover listed costs only, not a complete payoff or credit outcome.

| Scenario | Day 9 end | Day 13 end | Day 14 end | First unmet need |
| --- | --- | --- | --- | --- |
| Original, pending, offer only, accepted but unconfirmed, refusal or no answer | $20 | −$20 | −$30 | Day 12 at −$10; Day 11 is $0 |
| Issuer-confirmed $15 payment effective for Day 9 | $45 | $5 | −$5 | Day 14 at −$5 |

The $25 lower outgo is not new income, forgiveness or an inferred catch-up amount. Keep the debt-owed note and unknown terms visible. A change starting Day 15 does not reduce Day 9. A paper return with actual Day 9 end $45 and the confirmed occurrence paid subtracts only $50 for Days 10–14, reproducing −$5. It never charges either Day 9 minimum again.

## Screen sketches

These original wireframes use fictional information and show intended behavior, not a built or tested app. Keep clear money labels, generous controls, early paper output and no signup interruption.

![Start and money picture](wireframes/w1-start-money.png)

![Money entry and recorded agency action](wireframes/w4-input-status.png)

![Request and official food handoff](wireframes/w2-request-food.png)

![Paper output and later update](wireframes/w3-paper-return.png)

![Credit card hardship and location coverage](wireframes/w5-hardship-coverage.png)

![Release card balance return and banking questions](wireframes/w6-card-return-banking.png)

## Sources and open questions

Primary assistance, hardship and release-card sources were checked November 25 2026. The separate [research and coverage notes](research-and-coverage.md) distinguish reviewed guidance from historical leads, search-only evidence and gaps. The [banking and balance-return notes](banking-and-balance-return.md) give the specific conditions and remaining access questions. Research reach is not product coverage. Current Indiana state-facility card terms, many other mappings and conflicting disclosures remain unresolved; the app must not fill them by inference. A fictional local walkthrough informed the worksheet; usefulness with intended users, actual printing and agency acceptance remain unverified.

Open questions include whether the connected journey saves intended users effort, paper continuation works in practice, agencies can arrange phone-free correspondence, and optional accounts earn trust. Before real use, recheck exact sources and forms and review wording, privacy and calculation behavior. These remain open before public use.
