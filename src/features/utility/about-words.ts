// src/features/utility/about-words.ts
// The lines of About that name the libraries behind the resume code's square and the licence each is under (ticket 60, stage D, string
// R60, changed by the owner's yes of 2026-12-08 to name dijkstrajs), and the link to the file of third-party licences served with the
// site (string R64, the owner's yes to "About links to it"). The licence names were checked against each package's own licence text:
// qrcode and dijkstrajs are under the MIT licence and jsQR under the Apache License, Version 2.0. The section's heading is the card's
// own, so no new heading is invented.
import { codeCardWords } from '../../design/primitives/code-card-words'

export const ABOUT_QR_HEADING = codeCardWords.heading
/** R60 */
export const ABOUT_QR_LINE =
  'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).'
/** R64: the link's words. It opens a new tab, and its words say so (the owner's word, 2026-12-08). */
export const ABOUT_LICENCES_LINK = 'The licences of the code and the type this site uses (opens in a new tab)'
/** Where the file is served from: the site's own root, the same origin. public/third-party-licences.txt is copied there by the build. */
export const ABOUT_LICENCES_PATH = '/third-party-licences.txt'

/** The words of "How days are counted" that stay when the counted-pay rule becomes the lead line and two items of ticket 61 (U4 B,
 *  `payRuleWords`, the owner's answer 6 of 2026-12-08, ticket 35): the sentences before the rule and the ones after it, cut from
 *  `howLongCounting` word for word (the paper and the picture keep that sentence whole). */
export const COUNTING_BEFORE =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date.'
export const COUNTING_AFTER =
  'The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'
