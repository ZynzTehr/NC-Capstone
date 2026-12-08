// src/ui/landing/landing-words.ts
// Every person-facing string of the opening page (ticket 59, strings L1 to L14). The product name comes from app.config.ts
// and is never typed here (invariant 8). The demonstration line (L16) keeps its existing words in
// ../shell/demonstration-line.ts. The two lines of Start's own that the window's drawing repeats are pinned to the Start
// screen's source by scripts/landing-words-pin.test.ts.
import { name } from '../../../app.config'

/** L1: the skip button, from the first frame to the start of act 3's growth. */
export const SKIP_LABEL = 'Skip to the app'
/** L2: the same button once act 3 is half in view (or its growth has begun). */
export const OPEN_LABEL = 'Open the app'
/** L3: the brand chip is the product name. */
export const BRAND_NAME = name
/** L4: the landing region's accessible name. */
export const REGION_NAME = `Introduction to ${name}`
/** L5: the document title while the opening page is open, in the shell's `Title - Name` pattern. */
export const WELCOME_TITLE = `Welcome - ${name}`

/** L6: act 1, the page's level 1 heading. */
export const DOOR_SHUTS = 'The door shuts behind you.'
/** L7, L7a, L7b: act 1's line under it. The owner's answer to Question 1 is L7, so no first-screen line names the place. */
export const FIRST_LINE_PLAIN = 'Coming home starts with a sound like that.'
export const FIRST_LINE_JAIL_OR_PRISON = 'Coming home after jail or prison starts with a sound like that.'
export const FIRST_LINE_PRISON = 'Coming home after prison starts with a sound like that.'
export const FIRST_LINE_OPTIONS: readonly string[] = [FIRST_LINE_PLAIN, FIRST_LINE_JAIL_OR_PRISON, FIRST_LINE_PRISON]
/** The live line: exactly one of the three. */
export const FIRST_LINE = FIRST_LINE_PLAIN

/** L8: act 2's level 2 heading. */
export const FREE = 'Free.'
/** L9: act 2's level 3 heading. */
export const NO_SIGN_UP = 'No sign-up. No account.'
/** L10: act 2's small line. */
export const LIBRARY_LINE = "Made to work in a library computer's browser. Nothing you type leaves the page."
/** L12: act 3's level 2 heading. */
export const COME_IN = 'Come in.'
/** L13: act 3's small line. */
export const DAY_ONE = 'Day one is today.'
/** L14: the stop control, level `full` only (stage B). */
export const STILLS_ONLY = 'Stills only'

/** L17: About and limits, a section for the opening page's pictures and films (stage C). The credit keeps the owner's promise of
 *  "no AI" exact: the art was made with an AI tool before the build, and nothing in the site calls one. */
export const CREDIT_HEADING = 'The opening page'
export const CREDIT_LINE =
  'The pictures and short films on the opening page were made with an AI tool. The site itself uses no AI.'

/** The lines of the window's drawing that are Start's own words, for the eye alone. */
export const START_HEADING = 'What do you need today?'
export const START_PURPOSE = 'No account, personal phone or AI needed.'

/** Every string above that a person reads on the opening page, for the tests. */
export const EVERY_LINE: readonly string[] = [
  SKIP_LABEL,
  OPEN_LABEL,
  BRAND_NAME,
  REGION_NAME,
  WELCOME_TITLE,
  DOOR_SHUTS,
  ...FIRST_LINE_OPTIONS,
  FREE,
  NO_SIGN_UP,
  LIBRARY_LINE,
  COME_IN,
  DAY_ONE,
  STILLS_ONLY,
  CREDIT_HEADING,
  CREDIT_LINE,
]
