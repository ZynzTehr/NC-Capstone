import { assertNever } from './assert-never'
import type { Amount, CostId, Missing, MoneyText, Projected } from './types'

const MINUS = '−'

/** The only place cents become dollars. */
function dollars(cents: number): string {
  if (!Number.isInteger(cents) || cents < 0) throw new RangeError('domain: not a whole non-negative cents amount')
  const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const rest = cents % 100
  return rest === 0 ? `$${whole}` : `$${whole}.${String(rest).padStart(2, '0')}`
}

export function formatAmount(amount: Amount): string {
  switch (amount.kind) {
    case 'known':
      if (amount.cents < 0) throw new RangeError('domain: a known amount is never below zero')
      return dollars(amount.cents)
    case 'unknown':
      return "I don't know"
    case 'notEntered':
      return 'not entered'
    case 'notApplicable':
      return 'No card'
    default:
      return assertNever(amount)
  }
}

export function missingGroup(missing: Missing): 'doesNotInclude' | 'methodUnresolved' {
  return missing.reason === 'methodUnresolved' ? 'methodUnresolved' : 'doesNotInclude'
}

export function describeMissing(missing: Missing, labelOf: (costId: CostId) => string): string {
  switch (missing.reason) {
    case 'cashAmountMissing':
      return 'the cash amount'
    case 'cardAmountMissing':
      return 'the card amount'
    case 'cardAccessUnavailable':
      return 'card money, card not available'
    case 'cardAccessUnconfirmed':
      return 'card money, access not confirmed'
    case 'bankAmountMissing':
      return `the ${missing.account} amount`
    case 'costAmountMissing':
      return `${labelOf(missing.costId)}, amount not known`
    case 'costDateMissing':
      return `${labelOf(missing.costId)}, no date`
    case 'costUnassigned':
      return `${labelOf(missing.costId)}, not assigned to cash or card`
    case 'methodUnresolved':
      return labelOf(missing.costId)
    case 'confirmedEndUnknown':
      return `the end date of the confirmed payment for ${labelOf(missing.costId)}`
    case 'extraMissing':
      return `a fee or catch-up amount for ${labelOf(missing.costId)}, amount or date not known`
    case 'feeMissing':
      return 'a withdrawal fee, amount not known'
    case 'pastCostUnanswered':
      return `${labelOf(missing.costId)}, due before the count, not marked paid or still owed`
    default:
      return assertNever(missing)
  }
}

function figureOf(cents: number): string {
  return cents < 0 ? `${MINUS}${dollars(-cents)} short` : dollars(cents)
}

function entryKey(missing: Missing): string {
  const id =
    'costId' in missing
      ? missing.costId
      : 'withdrawalId' in missing
        ? missing.withdrawalId
        : 'account' in missing
          ? missing.account
          : ''
  return missing.reason + '|' + id
}

/** One description per entry. Two entries with the same text stay two lines. */
function describeAll(list: Missing[], labelOf: (costId: CostId) => string): string[] {
  const seen = new Set<string>()
  const lines: string[] = []
  for (const m of list) {
    const key = entryKey(m)
    if (seen.has(key)) continue
    seen.add(key)
    lines.push(describeMissing(m, labelOf))
  }
  return lines
}

export function formatMoney(value: Projected, labelOf: (costId: CostId) => string): MoneyText {
  switch (value.kind) {
    case 'complete':
      return { figure: figureOf(value.cents), lines: [] }
    case 'partial': {
      const lines: string[] = []
      const not = describeAll(
        value.missing.filter((m) => missingGroup(m) === 'doesNotInclude'),
        labelOf,
      )
      const unresolved = describeAll(
        value.missing.filter((m) => missingGroup(m) === 'methodUnresolved'),
        labelOf,
      )
      if (not.length > 0) lines.push('does not include: ' + not.join('; '))
      if (unresolved.length > 0) lines.push('payment method unresolved: ' + unresolved.join('; '))
      return { figure: figureOf(value.cents), lines }
    }
    case 'unavailable':
      return { figure: 'no figure yet', lines: ['missing: ' + describeAll(value.missing, labelOf).join('; ')] }
    case 'none':
      return { figure: 'No card', lines: [] }
    default:
      return assertNever(value)
  }
}

/** A total of money taken out: the figure of formatMoney with a minus before any amount above zero, as a debit line
 *  reads. A total of exactly $0 has no minus. A partial total keeps its lines. A partial total whose known part is $0
 *  has no figure, because $0 would read as nothing taken out. */
export function formatDebits(value: Projected, labelOf: (costId: CostId) => string): MoneyText {
  if (value.kind === 'partial' && value.cents === 0)
    return formatMoney({ kind: 'unavailable', missing: value.missing }, labelOf)
  const text = formatMoney(value, labelOf)
  const taken = (value.kind === 'complete' || value.kind === 'partial') && value.cents > 0
  return taken ? { figure: `${MINUS}${text.figure}`, lines: text.lines } : text
}
