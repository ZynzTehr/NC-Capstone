// src/ui/wren/wren-clarify.ts
// Pure local clarification and purchase-trial evaluator for Wren over src/packages/domain.
// Handles "Can I spend $10 today?", follow-up "What about the $2 fee?" -> "Is the $2 fee extra?" (frames 09-clarify, 10-answer),
// single-turn "$10 with a $2 fee", and direct price follow-ups. Never mutates the session.
import { parseMoney, type Cents, type Session } from '../../packages/domain'
import { balancePhrase, dollarsOf, isShort, shortDate, tryPurchase } from '../screens/money/spending-plan-model'
import { MAX_QUESTION, plain } from './match'

export type ClarifyAction = { kind: 'tryPrice'; cents: Cents } | { kind: 'askAgain' }

export type ClarifyChoice = {
  label: string
  action: ClarifyAction
}

export type LocalWrenMatch =
  | { kind: 'local'; heading?: string; lines: readonly string[]; priceCents?: Cents }
  | { kind: 'clarify'; prompt: string; note: string; choices: readonly ClarifyChoice[] }

const MONEY_TOKEN = /\$?\b(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)\b/g
const PURCHASE_CUE =
  /\b(spend|buy|buying|afford|purchase|cost|costs|extra|try|what if i get|can i get|pay for|okay to spend|ok to spend)\b/
const FEE_CUE = /\b(fee|fees|tax|taxes|tip|charge|charges|extra|plus|add|on top|another|additional)\b/
const ALREADY_CUE = /\b(already paid|already spent|already bought|just paid|just bought|spent it|paid it)\b/
const INCLUDED_CUE = /\b(already included|included|includes|part of the price)\b/
const FOLLOWUP_PRICE_CUE = /^(?:and |what about |how about |try |instead |just |only )?\$?\d/

function extractAmounts(text: string): Cents[] {
  const found: Cents[] = []
  for (const hit of text.matchAll(MONEY_TOKEN)) {
    const raw = hit[1]
    if (raw === undefined) continue
    const parsed = parseMoney(raw)
    if (parsed.ok && parsed.amount.kind === 'known' && parsed.amount.cents > 0) found.push(parsed.amount.cents)
  }
  return found
}

/** Formats a pure purchase-trial result over src/packages/domain into concise Wren answer lines. */
export function evaluatePurchaseForWren(session: Session, cents: Cents): LocalWrenMatch {
  const result = tryPurchase(session, cents)
  if (!result.ok) {
    return {
      kind: 'local',
      heading: `Trying ${dollarsOf(cents)} today`,
      lines: [
        `Start with what you have now and add your costs first. Then I can show what’s left after trying ${dollarsOf(cents)}.`,
      ],
    }
  }
  const labelOf = (id: string): string => session.costs.find((c) => c.id === id)?.label ?? id
  const todayLine = `After today’s costs, you’d ${isShort(result.afterToday) ? 'be ' : 'have '}${balancePhrase(result.afterToday, labelOf)} (down from ${balancePhrase(result.beforeToday, labelOf)}).`
  const focusChanged =
    isShort(result.beforeFocus) && isShort(result.afterFocus)
      ? ` instead of ${balancePhrase(result.beforeFocus, labelOf)}`
      : ''
  const aheadLine = `${result.hasCountedPay ? 'Without new pay, you’d ' : 'Looking ahead, you’d '}${isShort(result.afterFocus) ? 'be ' : 'have '}${balancePhrase(result.afterFocus, labelOf)} on ${shortDate(result.focusDate)}${focusChanged}.`
  const lines = [todayLine, aheadLine]
  if (result.hasCountedPay && result.withPayFocus !== null) {
    lines.push(
      `If pay is ready on time, you’d ${isShort(result.withPayFocus) ? 'be ' : 'have '}${balancePhrase(result.withPayFocus, labelOf)} on ${shortDate(result.focusDate)}.`,
    )
  }
  lines.push('Your plan hasn’t changed.')
  return {
    kind: 'local',
    heading: `Trying ${dollarsOf(cents)} today`,
    lines,
    priceCents: cents,
  }
}

function feeClarification(baseCents: Cents, feeCents: Cents): LocalWrenMatch {
  const totalCents = baseCents + feeCents
  const baseLabel = dollarsOf(baseCents)
  const feeLabel = dollarsOf(feeCents)
  const totalLabel = dollarsOf(totalCents)
  return {
    kind: 'clarify',
    prompt: `Is the ${feeLabel} fee extra?`,
    note: 'Choose how to count it. Your plan won’t change.',
    choices: [
      { label: `Yes, add it to ${baseLabel} · ${totalLabel} total`, action: { kind: 'tryPrice', cents: totalCents } },
      { label: `No, it’s included in ${baseLabel}`, action: { kind: 'tryPrice', cents: baseCents } },
      { label: `Just try ${feeLabel} instead`, action: { kind: 'tryPrice', cents: feeCents } },
      { label: 'Something else', action: { kind: 'askAgain' } },
    ],
  }
}

/** Checks if the typed question should be answered by Wren's local spending/clarification dialogue before generic matching. */
export function matchLocalClarification(
  typed: string,
  session: Session,
  priorPriceCents: Cents | null,
): LocalWrenMatch | null {
  const cut = typed.slice(0, MAX_QUESTION)
  const normalized = plain(cut)
  if (normalized === '' || ALREADY_CUE.test(normalized)) return null
  if (/\b(atm|withdraw|paycheck|payday|income|credit report|30 days|late)\b/.test(normalized)) return null

  const amounts = extractAmounts(cut)
  const wantsPurchase = PURCHASE_CUE.test(normalized)
  const mentionsFee = FEE_CUE.test(normalized)

  // Follow-up fee on a previously discussed price (e.g. "What about the $2 fee?" after "$10")
  if (priorPriceCents !== null && amounts.length === 1 && mentionsFee) {
    const fee = amounts[0]
    if (fee === undefined) return null
    if (INCLUDED_CUE.test(normalized)) return evaluatePurchaseForWren(session, priorPriceCents)
    return feeClarification(priorPriceCents, fee)
  }

  // Single-turn purchase with fee (e.g. "Can I spend $10 today with a $2 fee?")
  if (amounts.length === 2 && wantsPurchase && mentionsFee) {
    const first = amounts[0]
    const second = amounts[1]
    if (first === undefined || second === undefined) return null
    const feeFirst = /\b(?:fee|tax|tip)\b[^0-9]*\d/.test(cut.toLowerCase())
    const base = feeFirst ? second : first
    const fee = feeFirst ? first : second
    if (INCLUDED_CUE.test(normalized)) return evaluatePurchaseForWren(session, base)
    return feeClarification(base, fee)
  }

  // Follow-up asking about a fee without an amount yet
  if (priorPriceCents !== null && amounts.length === 0 && mentionsFee) {
    return {
      kind: 'local',
      heading: 'How much is the fee?',
      lines: [
        `Tell me the fee amount, like “$2”. I’ll check whether to add it to ${dollarsOf(priorPriceCents)} without changing your plan.`,
      ],
      priceCents: priorPriceCents,
    }
  }

  // Direct purchase trial ("Can I spend $10 today?")
  if (amounts.length === 1 && wantsPurchase && !/\b(a day|per day|each day|daily|weekly|monthly)\b/.test(normalized)) {
    const cents = amounts[0]
    if (cents !== undefined) return evaluatePurchaseForWren(session, cents)
  }

  // Direct numeric follow-up after an earlier trial ("What about $15?")
  if (priorPriceCents !== null && amounts.length === 1 && FOLLOWUP_PRICE_CUE.test(normalized)) {
    const cents = amounts[0]
    if (cents !== undefined) return evaluatePurchaseForWren(session, cents)
  }

  return null
}
