// Unit suite words: rows D1 to D8. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, reneeExampleSession } from './fixtures'
import type { ReturnCost } from './return-values'
import {
  assignedWords,
  costKindWords,
  describeCost,
  describePay,
  issuerWords,
  permittedWords,
  unresolvedWords,
} from './words'
import type { PlanWindow, Session } from './types'

const plan: PlanWindow = { start: '2026-12-01', lengthDays: 14 }
type Body = Omit<ReturnCost, 'line' | 'label'>
const base: Body = {
  amount: { kind: 'known', cents: 1000 },
  schedule: { kind: 'noDate' },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
}
const EVERYDAY = 'Everyday (food, transport or contact)'

const dana = (session: Session, label: string): Body => {
  const found = session.costs.find((cost) => cost.label === label)
  if (found === undefined) throw new Error('no such cost')
  const { amount, permitted, assigned, kind, issuer, schedule } = found
  const shape: ReturnCost['schedule'] =
    schedule.kind === 'daily'
      ? schedule
      : schedule.on.kind === 'known'
        ? { kind: 'once', on: schedule.on.date }
        : { kind: 'noDate' }
  return { amount, schedule: shape, permitted, assigned, kind, issuer }
}

describe('describeCost', () => {
  test('D1 Dana food', () => {
    expect(describeCost(dana(danaExampleSession, 'Food'), plan)).toBe(
      `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: ${EVERYDAY}`,
    )
  })
  test('D2 Dana family contribution', () => {
    expect(describeCost(dana(danaExampleSession, 'Family contribution'), plan)).toBe(
      '$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make',
    )
  })
  test('D3 Renee credit card minimum', () => {
    expect(describeCost(dana(reneeExampleSession, 'Credit card minimum'), plan)).toBe(
      "$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer",
    )
  })
  test('D4 a daily cost with a fixed last day', () => {
    const cost: Body = {
      ...base,
      schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'date', date: '2026-12-10' } },
    }
    expect(describeCost(cost, plan)).toBe(
      `$10; Every day from Day 8, Tue Dec 8 through Day 10, Thu Dec 10; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
    )
  })
  test('D5 an unknown amount with no date', () => {
    const cost: Body = {
      ...base,
      amount: { kind: 'unknown' },
      permitted: 'otherOrBank',
      assigned: 'unassigned',
      kind: 'otherBill',
    }
    expect(describeCost(cost, plan)).toBe(
      "I don't know; No date yet; Can be paid by: Needs a bank or another way; Paid from: Not decided; Kind: Another bill",
    )
  })
  test('D6 a date after the plan end', () => {
    const cost: Body = {
      ...base,
      amount: { kind: 'known', cents: 2000 },
      schedule: { kind: 'once', on: '2026-12-20' },
      permitted: 'card',
      assigned: 'card',
    }
    expect(describeCost(cost, plan)).toBe(
      `$20; One day: Sun Dec 20, 2026; Can be paid by: Card only; Paid from: Card; Kind: ${EVERYDAY}`,
    )
  })
})

describe('the word maps', () => {
  test('D7 each map has exactly the keys of its type and the strings of the Words section', () => {
    expect(permittedWords).toEqual({
      cash: 'Cash only',
      card: 'Card only',
      either: 'Cash or card',
      otherOrBank: 'Needs a bank or another way',
      unknown: "I don't know",
    })
    expect(assignedWords).toEqual({ cash: 'Cash', card: 'Card', unassigned: 'Not decided' })
    expect(costKindWords).toEqual({
      everyday: 'Everyday (food, transport or contact)',
      voluntaryHousehold: 'Household payment I choose to make',
      currentCardMinimum: 'Credit card minimum',
      otherBill: 'Another bill',
      oldDormant: 'Old or dormant debt',
      collector: 'Debt with a collector',
      courtOrdered: 'Court-ordered payment',
      uncertain: 'Not sure',
    })
    expect(issuerWords).toEqual({ original: "The card's issuer", other: 'Someone else', unknown: "I don't know" })
    expect(unresolvedWords).toEqual({
      unassigned: 'not assigned to cash or card',
      needsBankOrOther: 'needs a bank or another way to pay',
      methodUnknown: 'way to pay not known',
      cardNotUsable: 'set to card, and no card can be used',
    })
  })
  test('D8 the maps the money picture reads equal its earlier literals', () => {
    expect(Object.keys(permittedWords)).toEqual(['cash', 'card', 'either', 'otherOrBank', 'unknown'])
    expect(permittedWords.cash).toBe('Cash only')
    expect(permittedWords.card).toBe('Card only')
    expect(permittedWords.either).toBe('Cash or card')
    expect(permittedWords.otherOrBank).toBe('Needs a bank or another way')
    expect(permittedWords.unknown).toBe("I don't know")
    expect(assignedWords.cash).toBe('Cash')
    expect(assignedWords.card).toBe('Card')
    expect(assignedWords.unassigned).toBe('Not decided')
    expect(unresolvedWords.unassigned).toBe('not assigned to cash or card')
    expect(unresolvedWords.needsBankOrOther).toBe('needs a bank or another way to pay')
    expect(unresolvedWords.methodUnknown).toBe('way to pay not known')
    expect(unresolvedWords.cardNotUsable).toBe('set to card, and no card can be used')
  })
})

describe('describePay', () => {
  test('W1 Dana expected pay on her plan', () => {
    const income = danaExampleSession.income
    if (income === null) throw new Error('no income')
    expect(describePay(income, plan)).toBe(
      "Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No",
    )
  })
  test('W2 a known amount, days, method and confirmation', () => {
    expect(
      describePay(
        {
          amount: { kind: 'known', cents: 20000 },
          expectedOn: { kind: 'known', date: '2026-12-10' },
          usableOn: { kind: 'known', date: '2026-12-12' },
          method: 'check',
          confirmed: 'yes',
        },
        plan,
      ),
    ).toBe('Day: Day 10, Thu Dec 10; Amount: $200; Usable day: Day 12, Sat Dec 12; Method: Check; Confirmed: Yes')
  })
  test('W3 not entered and unknown parts all read as I do not know', () => {
    expect(
      describePay(
        {
          amount: { kind: 'notEntered' },
          expectedOn: { kind: 'unknown' },
          usableOn: { kind: 'unknown' },
          method: 'unknown',
          confirmed: 'unknown',
        },
        plan,
      ),
    ).toBe(
      "Day: I don't know; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: I don't know",
    )
  })
})
