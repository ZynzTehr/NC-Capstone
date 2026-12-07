// src/ui/screens/continue/code-form.ts
// The pure state of the "Use my code" part of Continue my work (ticket 60, decisions 2 and 9). No React import. The words
// are read by `analyse`; a code that reads is rebuilt through the same replay as the boxes (`replayReturnValues`, then
// `updateQuestions`), and `continue-form.ts` is not edited.
import {
  replayReturnValues,
  updateQuestions,
  type Analysis,
  type ExampleId,
  type Outcome,
  type PastOccurrence,
  type PlanWindow,
  type ReturnReplay,
  type ReturnValues,
} from '../../../packages/domain'

export type CodeRebuild = { values: ReturnValues; replay: ReturnReplay; questions: PastOccurrence[] }

/** The values of a code sent back through the rebuild that exists. Null when a line is refused, which is a code that
 *  matches and cannot be read. The questions are the costs from before the day counted. */
export function rebuildFromCode(values: ReturnValues): CodeRebuild | null {
  const replay = replayReturnValues(values)
  if (!replay.result.ok) return null
  const questions = updateQuestions(replay.result.session, values.countedOn).past
  return { values, replay, questions }
}

/** What pressing Read my code finds: the code rebuilt, or the one problem to say. */
export type CodeRead =
  | { ok: true; rebuilt: CodeRebuild; plan: PlanWindow; fictional: ExampleId | null }
  | { ok: false; outcome: Exclude<Outcome, { kind: 'read' }> }

export function readCode(analysis: Analysis): CodeRead {
  const { outcome } = analysis
  if (outcome.kind === 'read') {
    const rebuilt = rebuildFromCode(outcome.values)
    if (rebuilt === null) return { ok: false, outcome: { kind: 'unreadable' } }
    const plan: PlanWindow = { start: outcome.values.planStart, lengthDays: outcome.values.planLength }
    return { ok: true, rebuilt, plan, fictional: outcome.fictional }
  }
  return { ok: false, outcome }
}

/** The number of words typed, for the live count. */
export function wordCount(analysis: Analysis): number {
  return analysis.words.length
}
