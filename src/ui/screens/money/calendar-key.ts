// src/ui/screens/money/calendar-key.ts
// The entries of the calendar's key. No React and no CSS import, so a unit test can read it.
import { backOnTrackWords } from '../../../packages/domain'

export type KeyMark = 'firstShort' | 'short' | 'pay' | 'oneOff' | 'backOnTrack'
export type KeyEntry = { word: string; mark: KeyMark }

const KEY: readonly KeyEntry[] = [
  { word: 'First short day', mark: 'firstShort' },
  { word: 'Short', mark: 'short' },
  { word: 'Pay expected, not counted', mark: 'pay' },
  { word: 'One-off cost', mark: 'oneOff' },
  { word: backOnTrackWords.key, mark: 'backOnTrack' },
]

/** `pay` is true when a day the calendar draws has expected pay. `backOnTrack` is true when a day carries the what-if
 *  ring. Each of those two entries is in the key only then. */
export function keyEntries(flags: { pay: boolean; backOnTrack: boolean }): KeyEntry[] {
  return KEY.filter(
    (entry) => (entry.mark !== 'pay' || flags.pay) && (entry.mark !== 'backOnTrack' || flags.backOnTrack),
  )
}
