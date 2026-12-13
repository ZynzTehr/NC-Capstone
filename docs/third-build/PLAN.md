# Implementation plan · third-build

**Scope.** Build the complete guide inside the existing React, TypeScript and Vite+ app. Keep the opening film. Use the frozen reference for visual design, story, wording intent and interaction. Keep reviewed product rules, existing protections and tested money outcomes. Read [the specification](SPEC.md), [visual contract](VISUAL.md), [privacy contract](PRIVACY.md), [encrypted-save requirements](PRIVATE-SAVE.md) and [verification plan](VERIFICATION.md) together.

**Current state.** The branch contains the handoff and an interactive control study. All production work below is open. Work one item at a time in this checkout on `third-build`. Keep commits local, scoped and reversible. No branch hopping, automatic promotion, push, deployment, public issue creation, new dependencies or external services. Preserve unrelated work. Use existing project checks. Keep local research, logs and large generated captures outside tracked output.

## Schedule and decision points

For a single implementer with installed tooling, budget **5–8 focused working days** for a reviewed local candidate, with additional time possible for content, policy review, real devices and testing with first-time users. This is a planning estimate, not a deadline. If work starts in the morning Pacific time, aim for a credible end-of-day review of the film handoff, cover, $75 plan, $11 shortfall, Wren clarification and custom controls on phone and desktop. If asset review is still pending, present the achievable portion and label any stand-ins.

| Window | Evidence for review |
| --- | --- |
| First 60–90 minutes | Reproduce reference, confirm app baseline, select the exact output asset strategy and compare existing money behavior. |
| Rest of day one | First real cover-to-plan path, same inputs and date in separate renders, initial comparison and list of gaps. Protect the existing app checks. |
| Days two and three | All money flows, fees, recurrence, receipts, lessons, assistance and Wren. Add tests before changing financial rules. |
| Days four through eight | Recovery, print, interactions, all screen pairs, failure paths, device review and full checks. Resolve discrepancies before claiming completion. |

**Escalate only concrete conflicts.** The early decisions are approval of any proposed exact asset-policy extension and the treatment of pay with an unknown usable date. Preserve existing constraints, disclose the forecast assumption and keep return words and QR. The owner has chosen opt-in encrypted browser saving on personal devices. Plan its narrow guard changes and negative tests in item 01 before building it in item 08. Keep working on independent items. A changed eligibility threshold, government document claim, new provider or new financial rule also needs current authoritative evidence and the project’s content review.

## Work in order

### 01 · Establish the comparison

- Check the branch, starting commit, local changes, `AGENTS.md`, `CONTEXT.md`, `DESIGN.md`, [PRD](../product/PRD.md), existing work and check status. Keep the original app running separately from the fictional reference.
- Run [reproduction and captures](VERIFICATION.md). Review actual screens 01, 05, 08, 09, 14, 21, 24 and 26 at phone and desktop sizes. Exercise motion with the film on and off. Run the product check against the starting point.
- **Done when** the reference checksum, frame index, initial failing or passing checks, source contract and financial differences are recorded. Keep the base and candidate provenance separate.

### 02 · Lay out the guide and approved assets

- Map the existing brand in `src/ui/parts/brand-mark.tsx`, configured name in `app.config.ts`, `src/ui/shell/{landing-gate,frame,shell}.tsx`, `src/ui/screens/start`, `src/ui/motion` and the first-load/export constraints.
- Inventory exact assets. Implement reviewed fonts, mark, paper, pocket, cue transitions and stable scene fallback. Keep the closed resource policy. Prepare a measured, narrow proposal if guide art cannot ship under it. Keep the film and motion options intact.
- **Done when** the cover matches 01 with focus, touch and motion. Skip enters the same guide, browser Back is predictable and slow media cannot block a task. Validate no new data-dependent requests.

### 03 · Make one complete path real

- Use existing session and commands to reproduce the [comparison case](SPEC.md). Implement the money picture, first-gap slip, clip, coming-up list and actions in `src/ui/screens/money`. Use two dated bus passes until weekly recurrence is proven.
- Wire the first Wren question, clarification and purchase preview to the existing domain. Add the reusable select and calendar to one real entry path. Keep useful labels and custom paths from [the study](controls/index.html).
- **Done when** a person can enter the fictional numbers through real controls, see $75, $66 and $11 short, ask about a $10 purchase plus $2, see $54 and cancel without mutation. Capture 01 and 08–11. This is the first visual review checkpoint.

### 04 · Complete entry, controls and edits

- Audit native choices and date inputs including `src/ui/parts/{day-picker,date-field,status-choice,option-row}.tsx`, `src/ui/screens/food/zip-form.tsx`, `src/ui/screens/enter` and the motion dialog. Share styles, trigger, focus and validation behavior. Preserve typed entry, unknown, disabled and error states.
- Add the “what I have” choices. Hide irrelevant prompts without dropping previous data. Preserve partial answers within the session on navigation, update and validation errors. Cover guided entry, examples, changes to plan end and one-time and repeated costs.
- **Done when** 02 and 17–20 work with mouse, keys and touch, including zoom, orientation changes, unknown access and editing from a populated plan.

### 05 · Make both forecasts agree everywhere

- Work in `src/packages/domain/{apply,forecast,calendar-days,income,plan-window,return-update,return-values,types}.ts` with tests first. Extend existing occurrence contracts for weekly expenses, end dates, exceptions, delays, partial receipts, already-counted receipts and undo. Test earlier codes. Keep pure trials out of stored session state until confirmation.
- Connect the annual, month-end, local-date and crossed-day cases to both forecasts, daily list, grid, day detail, total, upcoming items, paper and Wren. Label “Pay expected” and “Pay available” precisely. The calendar must change when the forecast changes.
- **Done when** 11–17, all specified numeric cases, boundaries and original Dana/Renee oracles pass. Unknown balances retain their status. A new day's update cannot debit an already-settled occurrence again.

### 06 · Teach card access and connect fees once

- Use the card guide, bank and content modules. Match 03–07 with a useful flip, balance return, issuer steps, direct deposit and banking alternatives. Connect lesson and plan to a single fee entry with explicit practice separation. Extend existing withdrawal handling before adding any independent debit.
- **Done when** changing the same fee from either surface updates both forecasts once. Exercise an inaccessible card, $0, unknown, withdrawal already reflected in balance, recurring charge, fee avoidance, a denied transaction and undo.

### 07 · Finish help, credit and Wren

- Connect `food-help.ts`, `hardship.ts`, `src/packages/content`, food, routes, credit, card-bill and record flows. Preserve current, stale and withdrawn content paths. Remove every active family-split surface. Keep issuer hardship and a way to reach human help.
- Update `src/ui/wren/{match,reply,targets,wren-holder,wren-shown}.ts` and avatar, panel and spotlight components. Reuse local rules, read the selected context and answer one thing at a time. Resolve uncertainty through a plain choice. Do not export conversations or use a model service.
- **Done when** 21–29 and the dialogue tests work, including no budget, unknowns, missed answers, annotated report, real next steps and keyboard return.

### 08 · Protect work and return on paper

- Implement [device and loss rules](PRIVACY.md) through the session store, memory, clear, continue, error and leave paths. Use the real modal primitives. Keep shared and default paths entirely memory-only. Build the [personal save flow](PRIVATE-SAVE.md) with explicit consent, authenticated encryption, lock, reopen, delete, conflict protection, accurate privacy wording and both browser suites. Keep all other storage restrictions. Distinguish serviceable navigation from destructive exits.
- Use `src/packages/sheets`, the domain resume codecs, preview and print components. Measure notes, preserve code readability and show what the copy contains. Update the reviewer, manual re-entry and scan fallback together.
- **Done when** no app-controlled dismissal silently loses work, a confirmed clear removes precisely what it promises, opt-in recovery and its negative cases pass, browser-managed loss is explained, old and new codes round trip and actual print pages are reviewed with and without a code.

### 09 · Prove the entire experience

- Apply the same full/light/still treatment throughout. Add optional bounded swipes only where [specified](VISUAL.md). Complete all production captures without importing the fixture. Inspect every difference. Extend accessibility and privacy coverage rather than deleting checks for replaced UI.
- **Done when** [the release checklist](VERIFICATION.md) has evidence at the exact candidate revision. Include exclusions and unresolved findings. Keep the result local for the owner to compare. No automatic merge.

## Handoff after each item

Record the local revision, screens completed, behavior demonstrated, targeted test result, new screenshot pairs, known deviations and next concrete step. If progress is interrupted, resume at the first unfinished criterion. Preserve source checks, test oracles, content provenance and screenshots from the reference. Keep production changes in their normal source directories, never in the frozen fixture.
