import { describe, expect, it } from 'vite-plus/test'
import { describeMissing, formatAmount, formatMoney, missingGroup } from './format-money'
import type { Missing, Projected } from './types'

const labels: Record<string, string> = { c1: 'Phone', c2: 'Rent', c3: 'Food', c4: 'Contact' }
const labelOf = (id: string) => labels[id] ?? id
const complete = (cents: number): Projected => ({ kind: 'complete', cents })
const twin = (id: string): Missing => ({ reason: 'costUnassigned', costId: id })
const sameLabel = () => 'Phone'
const fmt = (value: Projected) => formatMoney(value, labelOf)

describe('formatMoney', () => {
  it('E23 prints whole and comma amounts', () => {
    expect(fmt(complete(3300))).toEqual({ figure: '$33', lines: [] })
    expect(fmt(complete(125000))).toEqual({ figure: '$1,250', lines: [] })
    expect(fmt(complete(73119))).toEqual({ figure: '$731.19', lines: [] })
  })

  it('E24 prints zero and small cents', () => {
    expect(fmt(complete(0)).figure).toBe('$0')
    expect(fmt(complete(50)).figure).toBe('$0.50')
    expect(fmt(complete(1205)).figure).toBe('$12.05')
  })

  it('E25 prints a short figure with U+2212', () => {
    const { figure } = fmt(complete(-3700))
    expect(figure).toBe('−$37 short')
    expect(figure.codePointAt(0)).toBe(0x2212)
  })

  it('E26 prints short with commas and cents', () => {
    expect(fmt(complete(-125000)).figure).toBe('−$1,250 short')
    expect(fmt(complete(-50)).figure).toBe('−$0.50 short')
  })

  it('E27 partial with a missing amount', () => {
    expect(fmt({ kind: 'partial', cents: -700, missing: [{ reason: 'costAmountMissing', costId: 'c1' }] })).toEqual({
      figure: '−$7 short',
      lines: ['does not include: Phone, amount not known'],
    })
  })

  it('E28 partial with an unresolved method', () => {
    expect(fmt({ kind: 'partial', cents: 13000, missing: [{ reason: 'methodUnresolved', costId: 'c2' }] })).toEqual({
      figure: '$130',
      lines: ['payment method unresolved: Rent'],
    })
  })

  it('E29 two lines in order', () => {
    expect(
      fmt({
        kind: 'partial',
        cents: 8000,
        missing: [{ reason: 'cardAccessUnconfirmed' }, { reason: 'methodUnresolved', costId: 'c2' }],
      }).lines,
    ).toEqual(['does not include: card money, access not confirmed', 'payment method unresolved: Rent'])
  })

  it('E30 joins descriptions with a semicolon', () => {
    expect(
      fmt({
        kind: 'partial',
        cents: 100,
        missing: [
          { reason: 'costUnassigned', costId: 'c3' },
          { reason: 'costUnassigned', costId: 'c4' },
        ],
      }).lines,
    ).toEqual(['does not include: Food, not assigned to cash or card; Contact, not assigned to cash or card'])
  })

  it('E31 unavailable', () => {
    expect(fmt({ kind: 'unavailable', missing: [{ reason: 'cashAmountMissing' }] })).toEqual({
      figure: 'no figure yet',
      lines: ['missing: the cash amount'],
    })
  })

  it('E32 none', () => {
    expect(fmt({ kind: 'none' })).toEqual({ figure: 'No card', lines: [] })
  })

  it('E37 prints a repeated entry once', () => {
    const same: Missing = { reason: 'costUnassigned', costId: 'c3' }
    expect(fmt({ kind: 'partial', cents: 100, missing: [same, { ...same }] }).lines).toEqual([
      'does not include: Food, not assigned to cash or card',
    ])
  })

  it('E38 refuses a bare number', () => {
    // The compile error is the first test. At run time the value is refused, not printed as another kind.
    expect(() => {
      // @ts-expect-error a balance is printed only from a Projected
      formatMoney(3300, labelOf)
    }).toThrow('unrecognised value')
  })

  it('E38b a thrown message names the kind and never the label or the cents', () => {
    let message = ''
    try {
      // @ts-expect-error a balance is printed only from a Projected
      formatMoney({ kind: 'bogus', label: 'SEED-LABEL-KQ7', cents: 73119 }, labelOf)
    } catch (error) {
      message = error instanceof Error ? error.message : ''
    }
    expect(message).toContain('unrecognised value')
    expect(message).not.toContain('SEED-LABEL-KQ7')
    expect(message).not.toContain('73119')
  })

  it('prints two different costs with the same label as two lines', () => {
    expect(formatMoney({ kind: 'partial', cents: 100, missing: [twin('c1'), twin('c2')] }, sameLabel).lines).toEqual([
      'does not include: Phone, not assigned to cash or card; Phone, not assigned to cash or card',
    ])
  })
})

describe('formatAmount', () => {
  it('E33 known amounts', () => {
    expect(formatAmount({ kind: 'known', cents: 0 })).toBe('$0')
    expect(formatAmount({ kind: 'known', cents: 73119 })).toBe('$731.19')
  })

  it('refuses a known negative amount', () => {
    expect(() => formatAmount({ kind: 'known', cents: -1 })).toThrow(RangeError)
  })

  it('E34 amounts without a number', () => {
    expect(formatAmount({ kind: 'unknown' })).toBe("I don't know")
    expect(formatAmount({ kind: 'notEntered' })).toBe('not entered')
    expect(formatAmount({ kind: 'notApplicable' })).toBe('No card')
  })
})

describe('missing descriptions', () => {
  const all: [Missing, string, 'doesNotInclude' | 'methodUnresolved'][] = [
    [{ reason: 'cashAmountMissing' }, 'the cash amount', 'doesNotInclude'],
    [{ reason: 'cardAmountMissing' }, 'the card amount', 'doesNotInclude'],
    [{ reason: 'cardAccessUnavailable' }, 'card money, card not available', 'doesNotInclude'],
    [{ reason: 'cardAccessUnconfirmed' }, 'card money, access not confirmed', 'doesNotInclude'],
    [{ reason: 'costAmountMissing', costId: 'c1' }, 'Phone, amount not known', 'doesNotInclude'],
    [{ reason: 'costDateMissing', costId: 'c1' }, 'Phone, no date', 'doesNotInclude'],
    [{ reason: 'costUnassigned', costId: 'c1' }, 'Phone, not assigned to cash or card', 'doesNotInclude'],
    [{ reason: 'methodUnresolved', costId: 'c1' }, 'Phone', 'methodUnresolved'],
    [
      { reason: 'confirmedEndUnknown', costId: 'c1' },
      'the end date of the confirmed payment for Phone',
      'doesNotInclude',
    ],
    [{ reason: 'feeMissing', withdrawalId: 'w1' }, 'a withdrawal fee, amount not known', 'doesNotInclude'],
  ]

  it('E35 describes each reason', () => {
    for (const [missing, text] of all) expect(describeMissing(missing, labelOf)).toBe(text)
    expect(all).toHaveLength(10)
  })

  it('E36 groups each reason', () => {
    for (const [missing, , group] of all) expect(missingGroup(missing)).toBe(group)
  })
})

const family = (id: string) => (id === 'c4' ? 'Family contribution' : id === 'c5' ? 'Phone' : id)

describe('the words of ticket 26', () => {
  it('G1 a past cost with no answer is described and listed under does not include', () => {
    const missing: Missing = { reason: 'pastCostUnanswered', costId: 'c4' }
    expect(describeMissing(missing, family)).toBe(
      'Family contribution, due before the count, not marked paid or still owed',
    )
    expect(missingGroup(missing)).toBe('doesNotInclude')
  })

  it('G2 two reasons for one cost stay two entries on one line', () => {
    const value: Projected = {
      kind: 'partial',
      cents: 0,
      missing: [
        { reason: 'costAmountMissing', costId: 'c5' },
        { reason: 'pastCostUnanswered', costId: 'c5' },
      ],
    }
    expect(formatMoney(value, family)).toEqual({
      figure: '$0',
      lines: ['does not include: Phone, amount not known; Phone, due before the count, not marked paid or still owed'],
    })
  })
})

describe('the bank amounts left out', () => {
  it('KW2 describeMissing names the account', () => {
    expect(describeMissing({ reason: 'bankAmountMissing', account: 'checking' }, labelOf)).toBe('the checking amount')
    expect(describeMissing({ reason: 'bankAmountMissing', account: 'savings' }, labelOf)).toBe('the savings amount')
    expect(missingGroup({ reason: 'bankAmountMissing', account: 'savings' })).toBe('doesNotInclude')
  })

  it('two accounts left out are two entries in the one line, checking first', () => {
    const value: Projected = {
      kind: 'partial',
      cents: 4000,
      missing: [
        { reason: 'bankAmountMissing', account: 'checking' },
        { reason: 'bankAmountMissing', account: 'savings' },
      ],
    }
    expect(fmt(value)).toEqual({
      figure: '$40',
      lines: ['does not include: the checking amount; the savings amount'],
    })
  })
})

const cardLabel = (id: string) => (id === 'c2' ? 'Credit card minimum' : id)

describe('hardship missing descriptions (ticket 18)', () => {
  it('M1 describes extraMissing and places it under doesNotInclude', () => {
    const missing: Missing = { reason: 'extraMissing', costId: 'c2' }
    expect(describeMissing(missing, cardLabel)).toBe(
      'a fee or catch-up amount for Credit card minimum, amount or date not known',
    )
    expect(missingGroup(missing)).toBe('doesNotInclude')
  })

  it('M2 formats confirmedEndUnknown and extraMissing together on one line', () => {
    const value: Projected = {
      kind: 'partial',
      cents: -500,
      missing: [
        { reason: 'confirmedEndUnknown', costId: 'c2' },
        { reason: 'extraMissing', costId: 'c2' },
      ],
    }
    expect(formatMoney(value, cardLabel)).toEqual({
      figure: '−$5 short',
      lines: [
        'does not include: the end date of the confirmed payment for Credit card minimum; a fee or catch-up amount for Credit card minimum, amount or date not known',
      ],
    })
  })
})
