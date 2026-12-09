// src/ui/screens/money/code-card-model.ts
// What the code card shows, from the session alone. No React import. The code is made from `toReturnValues(session)` and the
// session's fictional mark, so the card carries what the paper's return values carry and no action summary (ticket 60,
// decision 1). It is computed on every render and kept nowhere.
import { compactOf, encodeResume, toReturnValues, type Session } from '../../../packages/domain'

export type CodeCard =
  /** `square` is the same code in its compact spelling, which the card draws as a square (stage D). */
  | { kind: 'words'; lines: string[][]; words: number; square: string; fictional: boolean }
  /** The numbers do not fit in a code. The card says so and the rest of the picture is unchanged. */
  | { kind: 'cannot'; fictional: boolean }

/** Null when the session has no plan or no count, so there is no card. */
export function codeCard(session: Session): CodeCard | null {
  const values = toReturnValues(session)
  if (values === null) return null
  const fictional = session.fictional !== null
  const code = encodeResume(values, session.fictional)
  if (!code.ok) return { kind: 'cannot', fictional }
  return { kind: 'words', lines: code.lines, words: code.words.length, square: compactOf(code.words), fictional }
}
