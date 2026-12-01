import type { Amount, CostId, Missing, MoneyText, Projected } from './types'

const MINUS = '−'

/** The only place cents become dollars. */
function dollars(cents: number): string {
  const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const rest = cents % 100
  return rest === 0 ? `$${whole}` : `$${whole}.${String(rest).padStart(2, '0')}`
}

export function formatAmount(amount: Amount): string {
  switch (amount.kind) {
    case 'known':
      return dollars(amount.cents)
    case 'unknown':
      return "I don't know"
    case 'notEntered':
      return 'not entered'
    default:
      return 'No card'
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
    default:
      return 'a withdrawal fee, amount not known'
  }
}

function figureOf(cents: number): string {
  return cents < 0 ? `${MINUS}${dollars(-cents)} short` : dollars(cents)
}

function describeAll(list: Missing[], labelOf: (costId: CostId) => string): string[] {
  return [...new Set(list.map((m) => describeMissing(m, labelOf)))]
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
    default:
      return { figure: 'No card', lines: [] }
  }
}
