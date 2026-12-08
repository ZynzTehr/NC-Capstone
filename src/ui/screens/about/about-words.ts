// src/ui/screens/about/about-words.ts
// The line of About that names the two libraries behind the resume code's square, and the licence each is under (ticket 60, stage D,
// string R60). The licence names were checked against each package's own licence text at the install: qrcode is under the MIT
// licence and jsQR under the Apache License, Version 2.0. The section's heading is the card's own, so no new heading is invented.
import { codeCardWords } from '../money/code-card-words'

export const ABOUT_QR_HEADING = codeCardWords.heading
/** R60 */
export const ABOUT_QR_LINE = 'Squares are drawn with qrcode (MIT licence) and read with jsQR (Apache 2.0 licence).'
