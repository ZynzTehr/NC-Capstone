// src/design/primitives/motion/motion-words.ts
// Every sentence of the Motion setting (ticket 62, strings M1 to M10). The setting says what the page chose and why in
// words, never in numbers, and says "looks slow", never "is". It claims only what this build reads: the device's
// reduce-motion setting, the hints a browser may give about the connection and the device, how fast the page draws, and
// the person's choice.
import type { MotionChoice, MotionLevel, Reason } from './motion-level'

const LEVEL_WORD: Record<MotionLevel, string> = { full: 'Full', light: 'Light', still: 'Still' }

/** M1: the foot button's text and accessible name, the level now in force. */
export const footLabel = (level: MotionLevel): string => `Motion: ${LEVEL_WORD[level]}`

/** M2: the dialog's heading and accessible name. */
export const HEADING = 'Motion'
/** M3 */
export const INTRO =
  'Choose how much of this site moves. This changes how a screen looks as it changes. It never changes a figure.'
/** M4 */
export const LEGEND = 'How much should move?'
/** M5b: Automatic's hint from stage 2, which reads the device, the connection and how fast the page draws. It says "may", because
 *  a browser that gives no connection or memory is not read for them. (Stage 1's hint, M5a, claimed only the device's setting.) */
export const AUTOMATIC_HINT =
  'The page chooses. It may check your device, your connection and how fast this page draws. It does this in this page and sends nothing.'
/** M5b and the three hints that did not change: the four choices, each a label and a hint. */
export const CHOICES: { value: MotionChoice; label: string; hint: string }[] = [
  { value: 'auto', label: 'Automatic', hint: AUTOMATIC_HINT },
  { value: 'full', label: 'Full', hint: 'Every movement.' },
  { value: 'light', label: 'Light', hint: 'Short fades only. No sliding and no moving pictures.' },
  { value: 'still', label: 'Still', hint: 'Nothing moves.' },
]
/** M8: under Full and Light when the device asks for less motion. */
export const DEVICE_NOTE =
  "Full and Light are off because your device asks for less motion. That is set in your device's accessibility settings."
/** M9 */
export const LAST_LINE = 'This choice lasts until you reload or close the page. Then it goes back to Automatic.'
/** M10 */
export const CLOSE_LABEL = 'Close'

/** M7: the reason, one sentence for each reason id. */
const SENTENCES: Record<Reason, (word: string) => string> = {
  nothing: (word) => `Automatic chose ${word}. Nothing suggested a need for less.`,
  device: () => 'Your device asks for less motion, so everything stays still.',
  choice: (word) => `You chose ${word}.`,
  'save-data': (word) => `Automatic chose ${word} because your browser is set to save data.`,
  connection: (word) => `Automatic chose ${word} because your connection looks slow.`,
  memory: (word) => `Automatic chose ${word} because your device looks short of memory.`,
  'probe-slow': (word) => `Automatic chose ${word} because this page drew slowly on your device.`,
  'probe-very-slow': (word) => `Automatic chose ${word} because this page drew very slowly on your device.`,
}

export const reasonSentence = (reason: Reason, level: MotionLevel): string => SENTENCES[reason](LEVEL_WORD[level])

/** M6 and M7: the status line, "Now using Light." and then why. */
export const statusLine = (level: MotionLevel, reason: Reason): string =>
  `Now using ${LEVEL_WORD[level]}. ${reasonSentence(reason, level)}`
