// src/ui/screens/continue/code-panel-marks.ts
// Linear-time indexing of unlisted word marks and suggestions for CodePanel (PS-10). No React import, so a unit test can time it.
import type { TypedWord, UnlistedMark } from '../../../packages/domain'

/** Cap on #code-words textarea length (well above the 63-line / 378-word protocol ceiling of ~4 KB). */
export const MAX_CODE_TEXT = 6000

export type WordSuggestion = { word: TypedWord; near: readonly string[] }

export function codePanelMarks(
  words: readonly TypedWord[],
  marks: readonly UnlistedMark[],
): { nearByStart: ReadonlyMap<number, readonly string[] | null>; suggestions: WordSuggestion[] } {
  const nearByStart = new Map<number, readonly string[] | null>()
  let hasSuggestions = false
  for (const mark of marks) {
    nearByStart.set(mark.start, mark.near)
    if (mark.near !== null && mark.near.length > 0) hasSuggestions = true
  }
  if (!hasSuggestions) return { nearByStart, suggestions: [] }
  const wordsByStart = new Map<number, TypedWord>()
  for (const word of words) wordsByStart.set(word.start, word)
  const suggestions: WordSuggestion[] = []
  for (const mark of marks) {
    if (mark.near === null || mark.near.length === 0) continue
    const word = wordsByStart.get(mark.start)
    if (word !== undefined) suggestions.push({ word, near: mark.near })
  }
  return { nearByStart, suggestions }
}
