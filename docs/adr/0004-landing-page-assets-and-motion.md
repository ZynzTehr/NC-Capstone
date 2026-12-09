---
status: accepted
---

# The opening page: pictures, films, a font and a motion library, in front of the app

The site opens on a skippable page of three acts (ticket 59): a steel door that shuts (reworked on 2026-12-08: it opens, and a walk into the light leads to a suburban library), a library door that opens on "Free. No sign-up. No account." (reworked on 2026-12-08 as well: the words stand over the suburban library with its doors shut, and the doors then cross, through warm light and without words, into the reading room), and a window onto Start that grows until it is the app. It is not a screen. It adds no history entry, changes no address, holds no field and reads no work. Decided by the owner on 2026-12-06 and 2026-12-07, in these words: "assets and libraries.. you can bring this into the app itself too", "go with the steel door", "yes, change the policy", and "i read the terms, go ahead and add them".

## The policy

The Content-Security-Policy gains `img-src 'self'; media-src 'self'; font-src 'self'` at its end (`scripts/policy.ts`, `public/vercel.json`, pinned equal by row LX9). The owner had removed `img-src` on 2026-11-30 because no request needed it; this puts a narrower form back for the one thing that now does. Files come from the site's own address only: no `data:`, no `blob:`, no other host, and `default-src 'none'` still blocks the rest. Two checks moved with it, on the same word: serve-out answers byte ranges for a `.mp4`, and the privacy guard accepts a `206` for a `.mp4` under `/landing/` and for nothing else.

## Three loads, so the first load does not grow

1. The gate (`src/ui/shell/landing-gate.tsx`) is in the first load, about 2,400 bytes compressed. It draws the dark plate, the brand name, "Skip to the app" and the Motion button in plain CSS, mounts the app inert underneath, and loads the next layer. Skip works before anything else has arrived. If the next layer fails to load, the gate closes and the person sees the app.
2. The still chunk (`landing.tsx`) holds the words, the three acts as stacked screens, and the pictures. It loads at every level of motion.
3. The motion chunk (`landing-motion.tsx`, with `gsap` and ScrollTrigger, the light shader and the films' control) loads only at the Full level, after the first act is on screen. Reduced motion never loads it. Nothing in the first load mentions `gsap`, and the export check fails it if it does.

Pictures, films and the font are files under `public/landing/`, listed in one manifest (`landing-assets.ts`) that is the folder as it stood at the build. A file that has not been made is not in it, and its slot shows the act's own plate (a gradient of the stylesheet); a file dropped in under its name works at the next build with no change to the code. At Full, act 2's files are not asked for until act 1 has gone by 60 percent.

## Libraries

- `gsap` 3.15.1, with ScrollTrigger from the same package, in the motion chunk only. It scrubs the three acts from the scroll with a smoothing of one second and pins the stage. It is the only package the motion chunk may import besides React (the allowed-packages table of `scripts/source-bans.ts`). Its standard "no charge" licence was read from the installed package and from gsap.com on 2026-12-07.
- The light is raw WebGL, one shader and no library, with the CSS gradients that were there first kept as its fallback for a browser without WebGL, a shader that will not build, or a lost context. No texture is loaded into it.
- three.js was not chosen: a fullscreen light needs no scene graph.

## What the owner traded, and what was kept

Traded: "no image files" in the stack, a policy with no `img-src`, no font file, nothing requested after the first load, and `src/ui/` importing only React, each for the narrowest form that let the opening page exist (B27 for two files, B31 for `<img>` and `<video>` under `src/ui/landing/` with every `src` and `poster` read from the manifest, I4 and I5 for `gsap` in one file).

Kept: privacy (the page holds no field and reads no work; nothing typed reaches an address, storage or a request), money correctness (the page shows no figure of the person's own), accessibility (Skip is the first Tab stop and always on screen, 44 by 44; text over a picture sits on a scrim that keeps 4.5 to 1; focus rings show on dark and cream; every motion is behind the device's reduced-motion setting and a still version carries the same words in the same order), and honesty (About says the pictures and films were made with an AI tool and that the site itself uses no AI).

## Consequences

- The export holds image, film and font files under `out/landing/` and nowhere else, within limits the export check reads (250,000 bytes for a still at 2048 wide, 90,000 at 1024, 2,500,000 for a film at 1080, 800,000 at 540, 10,000,000 for the folder).
- A page of this kind makes headless Chromium on a Mac print a graphics-driver warning, which the guard fails; the test browser uses ANGLE's Metal backend there (see `docs/stack.md`).
- The films (the door shutting, the library doors opening, the dust) were not made yet when this was written. The door film now exists, as the door opening (the rework of 2026-12-08, see `docs/stack.md`); the film of the library doors opening and the dust are not made. The page is complete without them.
