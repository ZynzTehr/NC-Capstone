// src/ui/screens/money/calendar-key.ts
// The entries of the calendar's key. No React and no CSS import, so a unit test can read it.
import { backOnTrackWords, countedPayWords } from '../../../packages/domain'

export type KeyMark = 'firstShort' | 'short' | 'pay' | 'payCounted' | 'oneOff' | 'backOnTrack' | 'includesPay'
export type KeyEntry = { word: string; mark: KeyMark }

/** The mockup's order: Short, First short day, Pay, One-off cost, the green circle. Pay that counts and the green bar follow
 *  the pay that does not (ticket 64). */
const KEY: readonly KeyEntry[] = [
  { word: 'Short', mark: 'short' },
  { word: 'First short day', mark: 'firstShort' },
  { word: 'Pay expected, not counted', mark: 'pay' },
  { word: countedPayWords.keyCounted, mark: 'payCounted' },
  { word: 'One-off cost', mark: 'oneOff' },
  { word: backOnTrackWords.key, mark: 'backOnTrack' },
  { word: countedPayWords.keyAfter, mark: 'includesPay' },
]

/** The word of the entry for the costs listed under a date, when a monthly cost is one of them. */
export const COST_DUE_WORD = 'Cost due that day'

/** The marks a drawn day carries: only those have a line in the key. `oneOff` is true when a drawn day lists a one-off or
 *  a monthly cost; `monthly` is true when one lists a monthly cost, and the entry then reads "Cost due that day", because
 *  it no longer holds one-off costs only. */
export type KeyFlags = {
  short: boolean
  firstShort: boolean
  /** A pay day that is not counted is drawn. */
  pay: boolean
  /** A pay day that is counted is drawn. */
  payCounted?: boolean
  /** A drawn day's figure counts the expected pay. */
  includesPay?: boolean
  oneOff: boolean
  backOnTrack: boolean
  monthly?: boolean
}

export function keyEntries(flags: KeyFlags): KeyEntry[] {
  const drawn: Record<KeyMark, boolean> = {
    short: flags.short,
    firstShort: flags.firstShort,
    pay: flags.pay,
    payCounted: flags.payCounted === true,
    includesPay: flags.includesPay === true,
    oneOff: flags.oneOff,
    backOnTrack: flags.backOnTrack,
  }
  return KEY.filter((entry) => drawn[entry.mark]).map((entry) =>
    entry.mark === 'oneOff' && flags.monthly === true ? { ...entry, word: COST_DUE_WORD } : entry,
  )
}
