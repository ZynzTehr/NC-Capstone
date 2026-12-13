# Verification record · December 13, 2026

**Handoff only.** The app used for the baseline is `1e69ddef1fb25155794effeedb891f6941cff832`. The plan, design study and tools are in `docs/third-build`. The production guide, the encrypted save adapter and its new privacy tests have not been implemented. No deployment was made.

| Item | Result | Limit of the evidence |
| --- | --- | --- |
| Reference integrity | 66 files verified against SHA-256. The extracted builder produced 4,654,790 bytes matching the original standalone hash. All 11 archived test scripts passed after isolating the CommonJS fixture from the ESM app. | Reproducible prototype only. Its storage policy differs from the approved target. |
| Visual capture | 50 reference journeys passed across Chromium and WebKit, 5 sizes, 29 states per combination. 290 actual PNGs. Ten representative captures are tracked with the package. | Fixed date, reduced motion, viewport only. No candidate has been captured. |
| Viewer | 0 of 290 paired, as expected. Both browsers loaded the controls and viewer, selected a different engine, size and frame, decoded the requested image and advanced to the next frame. | A pair is not proof of equivalence. Actual differences need review. |
| Controls | 40 of 40 browser checks passed across the same two engines and five sizes. Custom choices, calendar, gestures, dirty-exit example, separate consent, cancel and shared path. Four additional phone captures are included. | Pointer events in automation simulate swipes. No physical-device or screen-reader sign-off. The study does not collect a passphrase or implement encryption. |
| Browser storage in the consent study | Both fresh browsers showed zero local and session entries after trying consent in the hosted study. | This is a limited UI smoke check. It does not test real encryption, failed writes, storage probes or deletion. |
| Existing app `vp run check` | Rerun passed all 10 stages. 3,631 unit tests passed, 1 todo. Export checks passed on 32 files. Chromium 1,629 passed, 13 skipped. Accessibility coverage verified. WebKit 1,579 passed, 63 skipped. | The check stamped the base revision as dirty because handoff files were present. WebKit reported that the OPFS storage probe was unavailable. A passing baseline does not certify the future implementation. |
| First baseline attempt | The Chromium film transition test LB10 reported 0.640759 against the less-than-0.6 limit. It passed in isolation and in the full rerun. | No threshold or production code changed. Track recurrence before attributing a future failure to the new guide. |

## Local evidence on the preparing machine

The ignored `artifacts/third-build/` folder contains `baseline-check.log`, `landing-rerun.log`, `baseline-recheck.log`, `controls.log`, `expected/`, `previews/` and `review.html`. Recreate the reference and controls captures in another checkout with the [verification commands](VERIFICATION.md). No generated runs, toolkit files, private research or test transcripts belong in the shipped app.

## Still required after implementation

Obtain fresh app-side captures for the 290 pairs, plus separate evidence of new controls and saved-plan states. Review every material discrepancy. Run actual encryption, recovery, clearing, privacy, content, accessibility, print and motion tests. Check on physical phones and tablets, and observe first-time users with fictional numbers. Re-run the entire app check on a clean candidate revision. Report anything unverified. The quality bar is an accurate, recoverable plan someone can understand and use without coaching.
