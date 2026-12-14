// src/ui/wren/wren-clarify.ts
// Pure local clarification, scenario dialogue, and purchase-trial evaluator for Wren over src/packages/domain.
// Covers all 9 VERIFICATION.md Section 3 dialogue scenarios from blank and populated sessions. Never mutates state.
import {
  formatAmount,
  incomesOf,
  incomeSourceWords,
  parseMoney,
  toForecastInput,
  type Cents,
  type IncomeExpectation,
  type Session,
} from '../../packages/domain'
import { balancePhrase, dollarsOf, isShort, shortDate, tryPurchase } from '../screens/money/spending-plan-model'
import type { Subject } from '../shell/memory'
import type { ScreenId } from '../shell/screen-ids'
import { MAX_QUESTION, plain } from './match'

export type ClarifyAction =
  | { kind: 'tryPrice'; cents: Cents }
  | { kind: 'navigate'; to: ScreenId; subject?: Partial<Subject> }
  | { kind: 'openHumanHelp' }
  | { kind: 'askAgain'; hint?: string }

export type ClarifyChoice = { label: string; action: ClarifyAction }

export type LocalWrenMatch =
  | {
      kind: 'local'
      heading?: string
      lines: readonly string[]
      priceCents?: Cents
      choices?: readonly ClarifyChoice[]
    }
  | { kind: 'clarify'; prompt: string; note: string; choices: readonly ClarifyChoice[]; uncertain?: true }

const MONEY_RE = /\$?\b(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)\b/g
const BUY_RE =
  /\b(spend|buy|buying|afford|purchase|cost|costs|extra|try|what if i get|can i get|pay for|ok(?:ay)? to spend)\b/
const FEE_RE = /\b(fee|fees|tax|taxes|tip|charge|charges|extra|plus|add|on top|another|additional)\b/
const ALREADY_RE = /\b(already (?:paid|spent|bought)|just (?:paid|bought)|spent it|paid it)\b/
const INCL_RE = /\b(already included|included|includes|part of the price)\b/
const FOLLOW_RE = /^(?:and |what about |how about |try |instead |just |only )?\$?\d/
const PAID_RE =
  /\b(got paid|was paid|received (?:my )?pay|paycheck came|pay came in|check came|deposit came|got my (?:check|pay))\b/
const LATE_RE =
  /\b((?:check|paycheck|pay|deposit) (?:isnt|is not) here|(?:pay|check) is late|didnt get paid|hasnt arrived|never came|(?:late|delayed) pay)\b/
const CARD_RE =
  /\b(cant (?:use|access) my card|cannot use my card|card (?:isnt|wont) work|card (?:declined|blocked|locked)|release card isnt working)\b/
const ACCESS_RE = /\b(cant (?:get|access|touch) my money|cannot get my money|money isnt (?:working|there))\b/
const TODAY_RE =
  /\b((?:what|how much) can i use today|how much do i have today|(?:usable|spend|available) today|use right now)\b/
const HUNGRY_RE = /\b(hungry|starving|need food|no food|food (?:today|bank|pantry)|eat today|get food)\b/
const HELP_RE = /^(?:can i get help|i need help|help me|help|need help|where do i get help|who can help)$/
const REPORT_RE =
  /\b(report isnt mine|not mine on my report|account isnt mine|something on my report|unfamiliar account|wrong on my credit report|didnt open|never opened)\b/
const CALL_ME_RE = /\b(can you call|(?:call|talk to|contact) (?:them |my credit card )?for me)\b/
const CALL_CARD_RE =
  /\b(call (?:about )?my credit card|(?:lower|cant pay|pause) my credit card|credit card (?:minimum|hardship))\b/

const go = (label: string, to: ScreenId, subject?: Partial<Subject>): ClarifyChoice => ({
  label,
  action: subject === undefined ? { kind: 'navigate', to } : { kind: 'navigate', to, subject },
})
const tryOpt = (label: string, cents: Cents): ClarifyChoice => ({ label, action: { kind: 'tryPrice', cents } })
const otherOpt = (label = 'Something else'): ClarifyChoice => ({ label, action: { kind: 'askAgain' } })
const loc = (
  heading: string,
  lines: readonly string[],
  choices?: readonly ClarifyChoice[],
  priceCents?: Cents,
): LocalWrenMatch => ({
  kind: 'local',
  heading,
  lines,
  ...(choices === undefined ? {} : { choices }),
  ...(priceCents === undefined ? {} : { priceCents }),
})
const ask = (prompt: string, note: string, choices: readonly ClarifyChoice[], uncertain?: true): LocalWrenMatch => ({
  kind: 'clarify',
  prompt,
  note,
  choices,
  ...(uncertain === true ? { uncertain } : {}),
})

function extractAmounts(text: string): Cents[] {
  const out: Cents[] = []
  for (const hit of text.matchAll(MONEY_RE)) {
    const raw = hit[1]
    if (raw === undefined) continue
    const parsed = parseMoney(raw)
    if (parsed.ok && parsed.amount.kind === 'known' && parsed.amount.cents > 0) out.push(parsed.amount.cents)
  }
  return out
}

const incomeName = (inc: IncomeExpectation): string => incomeSourceWords[inc.source ?? 'job']

export function evaluatePurchaseForWren(session: Session, cents: Cents): LocalWrenMatch {
  const r = tryPurchase(session, cents)
  if (!r.ok) {
    return loc(
      `Trying ${dollarsOf(cents)} today`,
      [
        `Start with what you have now and add your costs first. Then I can show what’s left after trying ${dollarsOf(cents)}.`,
      ],
      [go('Start my spending plan', 'enter')],
    )
  }
  const labelOf = (id: string): string => session.costs.find((c) => c.id === id)?.label ?? id
  const phrase = (b: typeof r.afterToday) => `${isShort(b) ? 'be ' : 'have '}${balancePhrase(b, labelOf)}`
  const prevShort =
    isShort(r.beforeFocus) && isShort(r.afterFocus) ? ` instead of ${balancePhrase(r.beforeFocus, labelOf)}` : ''
  const lines = [
    `After today’s costs, you’d ${phrase(r.afterToday)} (down from ${balancePhrase(r.beforeToday, labelOf)}).`,
    `${r.hasCountedPay ? 'Without new pay, you’d ' : 'Looking ahead, you’d '}${phrase(r.afterFocus)} on ${shortDate(r.focusDate)}${prevShort}.`,
  ]
  if (r.hasCountedPay && r.withPayFocus !== null) {
    lines.push(`If pay is ready on time, you’d ${phrase(r.withPayFocus)} on ${shortDate(r.focusDate)}.`)
  }
  lines.push('Your plan hasn’t changed.')
  return loc(`Trying ${dollarsOf(cents)} today`, lines, undefined, cents)
}

function feeClarification(base: Cents, fee: Cents): LocalWrenMatch {
  const b = dollarsOf(base)
  const f = dollarsOf(fee)
  return ask(`Is the ${f} fee extra?`, 'Choose how to count it. Your plan won’t change.', [
    tryOpt(`Yes, add it to ${b} · ${dollarsOf(base + fee)} total`, base + fee),
    tryOpt(`No, it’s included in ${b}`, base),
    tryOpt(`Just try ${f} instead`, fee),
    otherOpt(),
  ])
}

function gotPaidReply(session: Session, hasPlan: boolean): LocalWrenMatch {
  const incomes = incomesOf(session)
  const dest: ScreenId = hasPlan ? 'picture' : 'enter'
  const subj = hasPlan ? { editCost: 'receipt' } : undefined
  if (incomes.length === 0) {
    return loc(
      'Record money you received',
      ['No expected pay is entered yet. Add your balances or expected pay first — I will not add money automatically.'],
      [go(hasPlan ? 'Update my balances' : 'Start my spending plan', hasPlan ? 'update' : 'enter')],
    )
  }
  if (incomes.length >= 2) {
    return ask(
      'Which payment came in?',
      'Pick the check to open Money received. You will confirm the usable amount and whether your balance already includes it.',
      [
        ...incomes.slice(0, 3).map((inc) => {
          const dt = inc.expectedOn.kind === 'known' ? ` (${shortDate(inc.expectedOn.date)})` : ''
          return go(`${incomeName(inc)}: ${formatAmount(inc.amount)}${dt}`, dest, subj)
        }),
        otherOpt(),
      ],
    )
  }
  const only = incomes[0]
  const label = only === undefined ? 'your payment' : `${incomeName(only)} (${formatAmount(only.amount)})`
  return loc(
    'Confirm what arrived',
    [`To record ${label}, confirm the usable amount and whether your balance already includes it in Money received.`],
    [go('Open Money received', dest, subj)],
  )
}

function useTodayReply(session: Session): LocalWrenMatch {
  const snap = session.snapshot
  if (snap === null) {
    return loc(
      'Nothing entered yet',
      ['Enter your cash, release card, or bank balances first. I never guess or invent available funds.'],
      [go('Start my spending plan', 'enter'), go('Check my release card', 'card-guide')],
    )
  }
  const usable: string[] = []
  const excluded: string[] = []
  if (snap.cash.kind === 'known') usable.push(`${formatAmount(snap.cash)} in cash`)
  else excluded.push('cash (unknown)')
  if (snap.card.amount.kind !== 'notApplicable') {
    if (snap.card.access === 'available' && snap.card.amount.kind === 'known') {
      usable.push(`${formatAmount(snap.card.amount)} on your release card`)
    } else if (snap.card.access === 'unknown') {
      excluded.push(`release card (${formatAmount(snap.card.amount)}) — excluded until access is known`)
    } else if (snap.card.access === 'unavailable') {
      excluded.push(`release card (${formatAmount(snap.card.amount)}) — unavailable`)
    } else excluded.push('release card (unknown)')
  }
  for (const [label, acct] of [
    ['checking', snap.bank?.checking],
    ['savings', snap.bank?.savings],
  ] as const) {
    if (acct === undefined) continue
    if (acct.counted && acct.amount.kind === 'known') usable.push(`${formatAmount(acct.amount)} in ${label}`)
    else excluded.push(`${label} (${acct.counted ? 'unknown' : 'not counted'})`)
  }
  if (incomesOf(session).length > 0) excluded.push('expected pay (excluded until received)')
  const lines = [
    usable.length > 0 ? `Known usable money today: ${usable.join(' and ')}.` : 'No confirmed usable money yet.',
  ]
  if (excluded.length > 0) lines.push(`Excluded from today’s total: ${excluded.join('; ')}.`)
  const choices: ClarifyChoice[] = []
  if (snap.card.access === 'unknown' || snap.card.access === 'unavailable') {
    choices.push(go('Answer the card access question', 'card-guide'))
  }
  choices.push(go('Update my balances', 'enter'))
  return loc('What you can use today', lines, choices)
}

export function buildUncertainClarification(uncertainStreak: number, hasPlan: boolean): LocalWrenMatch {
  const choices: ClarifyChoice[] = [
    go(hasPlan ? 'Check my spending plan' : 'Plan my money', hasPlan ? 'picture' : 'enter'),
    go('Get food today', 'routes'),
    go('Credit card or report help', 'credit'),
    ...(uncertainStreak >= 1
      ? [{ label: 'Talk to a real person (211)', action: { kind: 'openHumanHelp' as const } }]
      : []),
    otherOpt('Never mind — let me retype'),
  ]
  return ask(
    uncertainStreak >= 1
      ? 'I’m still not sure I understood. Which fits best, or talk to a person?'
      : 'I’m not sure which part you mean. Which one would help right now?',
    'I only work in English with built-in guides. Pick a choice or retype below.',
    choices,
    true,
  )
}

export function matchLocalClarification(
  typed: string,
  session: Session,
  priorPriceCents: Cents | null,
): LocalWrenMatch | null {
  const cut = typed.slice(0, MAX_QUESTION)
  const norm = plain(cut)
  if (norm === '' || ALREADY_RE.test(norm)) return null
  const hasPlan = toForecastInput(session) !== null

  if (PAID_RE.test(norm)) return gotPaidReply(session, hasPlan)
  if (LATE_RE.test(norm)) {
    return loc(
      'If expected pay is late',
      ['Expected pay never counts as cash until received. I will not add money to your plan.'],
      [
        go(
          hasPlan ? 'Try if pay is late' : 'Start my spending plan',
          hasPlan ? 'picture' : 'enter',
          hasPlan ? { editCost: 'delay' } : undefined,
        ),
      ],
    )
  }
  if (CARD_RE.test(norm)) {
    return loc(
      'If you can’t use your release card',
      ['Keep an unusable card out of today’s money. I will not suggest a withdrawal amount or count blocked funds.'],
      [go('Open Release Card guide', 'card-guide'), go('Update card access', 'enter')],
    )
  }
  if (ACCESS_RE.test(norm)) {
    return ask('Is this about delayed pay or your release card?', 'I will not add money or suggest a withdrawal.', [
      go('My paycheck or benefit is late', hasPlan ? 'picture' : 'enter', hasPlan ? { editCost: 'delay' } : undefined),
      go('I can’t use my release card', 'card-guide'),
      otherOpt(),
    ])
  }
  if (TODAY_RE.test(norm)) return useTodayReply(session)
  if (HUNGRY_RE.test(norm)) {
    return loc(
      'Where to get food today',
      ['Dial or text 211 for local food pantries today, or open Food today. Your spending plan stays safe here.'],
      [go('Open Food today', 'routes'), { label: 'People who can help (211)', action: { kind: 'openHumanHelp' } }],
    )
  }
  if (HELP_RE.test(norm)) {
    return ask('What kind of help do you need right now?', 'Your spending plan stays intact.', [
      go('Food today', 'routes'),
      go(hasPlan ? 'My money plan' : 'Plan my money', hasPlan ? 'picture' : 'enter'),
      go('A credit card bill', 'card-bill'),
      { label: 'Talk to a person (211)', action: { kind: 'openHumanHelp' } },
    ])
  }
  if (REPORT_RE.test(norm)) {
    return loc(
      'An unfamiliar line on a credit report',
      ['An unfamiliar line can be a mistake or identity theft. Do not type your real report or account numbers here.'],
      [
        go('See the sample credit report', 'credit'),
        go('Steps for an unfamiliar debt', 'credit-route', { credit: { route: 'credit-debt', step: 1 } }),
        go('Identity theft help', 'credit-route', { credit: { route: 'credit-identity', step: 1 } }),
      ],
    )
  }
  if (CALL_ME_RE.test(norm)) {
    return loc(
      'I can’t call for you',
      [
        'I work offline in this tab and cannot place a call or make a request for you. I can prepare a short script so you can call.',
      ],
      [go('Prepare my credit card call script', 'card-bill')],
    )
  }
  if (CALL_CARD_RE.test(norm)) {
    return loc(
      'Calling your credit card company',
      [
        'I can prepare a short script and questions to ask your issuer — no call or request is made unless you contact them yourself.',
      ],
      [go('Prepare my credit card call script', 'card-bill')],
    )
  }
  if (/\b(atm|withdraw|paycheck|payday|income|credit report|30 days|late)\b/.test(norm)) return null

  const amounts = extractAmounts(cut)
  const wantsBuy = BUY_RE.test(norm)
  const mentionsFee = FEE_RE.test(norm)

  if (priorPriceCents !== null && amounts.length === 1 && mentionsFee) {
    const fee = amounts[0]
    if (fee !== undefined)
      return INCL_RE.test(norm)
        ? evaluatePurchaseForWren(session, priorPriceCents)
        : feeClarification(priorPriceCents, fee)
  }
  if (amounts.length === 2 && wantsBuy && mentionsFee) {
    const [a, b] = amounts
    if (a !== undefined && b !== undefined) {
      const feeFirst = /\b(?:fee|tax|tip)\b[^0-9]*\d/.test(cut.toLowerCase())
      const base = feeFirst ? b : a
      const fee = feeFirst ? a : b
      return INCL_RE.test(norm) ? evaluatePurchaseForWren(session, base) : feeClarification(base, fee)
    }
  }
  if (amounts.length === 2 && (wantsBuy || /\bor\b/.test(norm))) {
    const [a, b] = amounts
    if (a !== undefined && b !== undefined) {
      return ask('Which amount should I try?', 'Pick one amount to test. Your plan won’t change.', [
        tryOpt(`Try ${dollarsOf(a)} today`, a),
        tryOpt(`Try ${dollarsOf(b)} today`, b),
        tryOpt(`Try both · ${dollarsOf(a + b)} total`, a + b),
        otherOpt(),
      ])
    }
  }
  if (
    amounts.length === 0 &&
    wantsBuy &&
    /\b(buy|spend|afford|purchase|get it|pay for it)\b/.test(norm) &&
    !/\b(took out|withdraw|withdrew|atm|moved)\b/.test(norm)
  ) {
    return loc('How much does it cost?', [
      'Tell me the dollar amount, like “$10 today”. I never guess a price or change your plan.',
    ])
  }
  if (priorPriceCents !== null && amounts.length === 0 && mentionsFee) {
    return loc(
      'How much is the fee?',
      [`Tell me the fee amount, like “$2”, to test with ${dollarsOf(priorPriceCents)}.`],
      undefined,
      priorPriceCents,
    )
  }
  if (amounts.length === 1 && wantsBuy && !/\b(a day|per day|each day|daily|weekly|monthly)\b/.test(norm)) {
    const c = amounts[0]
    if (c !== undefined) return evaluatePurchaseForWren(session, c)
  }
  if (priorPriceCents !== null && amounts.length === 1 && FOLLOW_RE.test(norm)) {
    const c = amounts[0]
    if (c !== undefined) return evaluatePurchaseForWren(session, c)
  }
  if (priorPriceCents === null && amounts.length === 1 && /^\$?\d+(?:\.\d{1,2})?$/.test(cut.trim())) {
    const c = amounts[0]
    if (c !== undefined) {
      return ask(`What is the ${dollarsOf(c)} for?`, 'I will not guess or reuse an earlier number.', [
        tryOpt(`Try spending ${dollarsOf(c)} today`, c),
        go('Add or edit a cost in my plan', 'enter'),
        otherOpt(),
      ])
    }
  }
  return null
}
