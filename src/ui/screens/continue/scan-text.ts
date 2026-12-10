// src/ui/screens/continue/scan-text.ts
// What a square may be (ticket 60, stage D, decision 6). No React import, so a test can reach it.
import { decodeResume, fromReturnValues, wordsOfCompact } from '../../../packages/domain'

/** The words of a scanned square, or null when the square is not a code that this site made and can read: not the compact spelling,
 *  or a spelling whose lines do not check, or a version this site does not read, or values outside the domain's rules. The text of
 *  a square that is anything else is never kept, shown, logged or sent: the caller has only this answer. */
export function wordsOfSquare(text: string): string[] | null {
  const words = wordsOfCompact(text)
  if (words === null) return null
  const decoded = decodeResume(words)
  if (!decoded.ok) return null
  return fromReturnValues(decoded.values).ok ? words : null
}
