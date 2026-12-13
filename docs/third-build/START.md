# Pocketstead · Third build

**Start here for the guide after the existing opening film.** The target is the interactive Pocketstead reference frozen on December 13, 2026. The reference uses fictional data. The existing app owns the money rules, content review, access, paper return and privacy protections.

[Start a fresh session](PROMPT.md) · [Build order](PLAN.md) · [Product specification](SPEC.md) · [Design and motion](VISUAL.md) · [Device and privacy rules](PRIVACY.md) · [Encrypted save](PRIVATE-SAVE.md) · [Tests and comparison](VERIFICATION.md)

![Pocketstead cover on desktop](plates/1280x720/01-cover.png)

## What to try first

1. **Open [the new controls](controls/index.html)** in a browser, or run `node docs/third-build/tools/preview.mjs` and open [the local preview](http://127.0.0.1:4389/controls/index.html). Choose a payment method, move between months, choose an unknown date, tap Keep a copy and try both devices. Leave practice demonstrates the custom warning. This standalone interaction study works with the supplied files. It makes no copy and holds no real data.
2. **Run the exact earlier guide** from the checkout root with `node docs/third-build/tools/reference.mjs serve`. Use an isolated browser profile and fictional inputs only. Open [the cover](http://127.0.0.1:4387/) or [the $11 shortfall](http://127.0.0.1:4387/?example=payday&edition=clarity). Ask Wren “Can I spend $10 today?” and then “What about the $2 fee?” The old guide demonstrates browser storage. Keep it out of the application and production export.
3. **Compare the implementation** with the [capture recipe](VERIFICATION.md). Each browser has its own reference at five sizes. Regenerate the 290 frames locally. The viewer labels every missing candidate. A future implementation must supply its own captures.

| Find the first gap | Wren checks the meaning | Compare daily balances |
| --- | --- | --- |
| ![Phone showing the first short day](plates/375x812/08-payday.png) | ![Wren asking about the fee](plates/375x812/09-clarify.png) | ![Daily plan on a phone](plates/375x812/14-days.png) |

## New interactions

| Inset caret | Date picker | Consent on a personal device | In-app leave warning |
| --- | --- | --- | --- |
| ![Select menu](controls/plates/375x812-select.png) | ![Calendar](controls/plates/375x812-calendar.png) | ![Separate opt-in](controls/plates/375x812-consent.png) | ![Keep working or clear](controls/plates/375x812-warning.png) |

## Three decisions to carry forward

- **The next action is obvious.** Show what is usable now, the next bill or first gap and one step the person can take. Someone who knows the topic can go straight there. A first-time visitor can see an example or ask Wren without starting over.
- **Both devices start in memory.** Only “My own device” plus separate, explicit consent permits an encrypted browser save. Shared, undecided and declined stay memory-only. No session storage. Everyone can use paper and return codes. The browser controls its own close and reload prompt.
- **The guide should look like the reference across the whole journey.** Keep the artwork, typography, character, lighting, materials and timing. Apply the new controls, accessibility and privacy requirements wherever they change a frame. Record those differences explicitly. No family cost sharing, Californian visual theme, cloud assistant or second financial engine.

## Where the materials live

| Path | Contents |
| --- | --- |
| [reference/manifest.json](reference/manifest.json) | 66 original files pinned to keep12 and the original standalone HTML hash. |
| [reference/source](reference/source) | Exact layouts, copy, interactions, inline Wren artwork, behavior examples, 11 regression scripts and offline builder stored as text. |
| [reference/media](reference/media) | 21 WebP images, grain, font declarations, six font files and four licenses. |
| [Logo](reference/Pocketstead-logo.svg) · [Mark](reference/pocketstead.svg) | Reusable brand art. Preserve the configurable product name in live UI. |
| [controls/icons](controls/icons) · [controls](controls) | 18 purpose-drawn SVGs and the separate interaction study. |
| [plates](plates) · [tools](tools) | Selected reference frames, capture runners, verification and comparison viewer generator. |

Read [what was verified](EVIDENCE.md) before judging readiness.

**Branch** `third-build` starts at `1e69ddef1fb25155794effeedb891f6941cff832`. This package changes only documentation, reference materials and tools under `docs/third-build`. It does not change the deployed site. No production parity, privacy, device testing or user research claim follows from the reference alone.
