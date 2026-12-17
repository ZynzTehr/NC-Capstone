// src/features/wren/wren-runtime-helpers.ts
// Pure mood, callout, spotlight-arrival, and question-resolution helpers for WrenRuntime.
import type { ScreenId } from '../../app/screen-ids'
import { screens } from '../../app/screens'
import type { Reply, Turn } from '../../app/wren-holder'
import type { TargetId, WrenScreen } from '../../design/primitives/targets'
import { toForecastInput, type Session } from '../../domain'
import { entryById, targetFor } from './knowledge'
import { answerFor } from './match'
import {
  buildUncertainClarification,
  evaluatePayDelayForWren,
  evaluatePurchaseForWren,
  matchLocalClarification,
} from './plan-queries'
import { replyFor, type Facts } from './reply'

export const LOOK_MS = 550
export const MOOD_MS = 2500
export const ARRIVAL_FRAMES = 8

export type Mood = 'glad' | 'unsure' | 'pointing' | 'thinking' | null
export type Spot = { key: number; target: TargetId; callout: string }

export const titleOf = (to: ScreenId): string => screens[to]?.title ?? to

export function moodOf(reply: Reply): Mood {
  if (reply.kind === 'refusal' || reply.kind === 'none') return 'unsure'
  if (reply.kind === 'clarify') return 'thinking'
  if (reply.kind === 'local') return 'glad'
  return reply.point?.kind === 'here' || reply.point?.kind === 'hop' ? 'pointing' : 'glad'
}

export function calloutOf(reply: Reply): string | null {
  if (reply.kind === 'entry') return entryById(reply.id)?.callout ?? null
  if (reply.kind === 'refusal' && reply.id === 'OO3') return entryById('W67')?.callout ?? null
  return null
}

export function arrivalTargetOf(reply: Reply, to: ScreenId): TargetId | null {
  if (reply.kind === 'entry') {
    const entry = entryById(reply.id)
    return entry === undefined ? null : targetFor(entry, to)
  }
  if (reply.kind === 'refusal' && reply.id === 'OO3' && to === 'credit') return 'credit-questions'
  return null
}

export function resolveClarifyReply(
  choice: { action: { kind: string; cents?: number; days?: number } },
  session: Session,
): Reply | null {
  if (choice.action.kind === 'tryPrice' && choice.action.cents !== undefined) {
    return evaluatePurchaseForWren(session, choice.action.cents)
  }
  if (choice.action.kind === 'tryPayDelay' && choice.action.days !== undefined) {
    return evaluatePayDelayForWren(session, choice.action.days)
  }
  if (choice.action.kind === 'askAgain') {
    return {
      kind: 'local',
      heading: 'Tell me what to check',
      lines: ['Type a question or dollar amount below, like “$12 today”. Your plan stays unchanged.'],
    }
  }
  return null
}

export function resolveAskReply(
  text: string,
  screen: WrenScreen,
  inside: boolean,
  session: Session,
  log: readonly Turn[],
  facts: Facts,
): Reply {
  const prevReply = log.at(-1)?.reply
  const priorCents = prevReply !== undefined && prevReply.kind === 'local' ? (prevReply.priceCents ?? null) : null
  const local = !inside ? matchLocalClarification(text, session, priorCents) : null
  if (local !== null) return local

  const matched = replyFor(answerFor(text, screen), screen, facts)
  if (matched.kind === 'none' && !inside) {
    let streak = 0
    for (let i = log.length - 1; i >= 0; i -= 1) {
      const rep = log[i]?.reply
      if (rep?.kind === 'none' || (rep?.kind === 'clarify' && rep.uncertain === true)) streak += 1
      else break
    }
    return buildUncertainClarification(streak, toForecastInput(session) !== null)
  }
  return matched
}
