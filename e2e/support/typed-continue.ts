// e2e/support/typed-continue.ts
// Types a printed sheet's values through Continue my work, by role and name, and reads the reprinted return block.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import type { EntryCounter } from './entry-count.ts'
import { addCost, amountIn, press, typePay, type CostSpec } from './typed-dana.ts'

export type ReturnSpec = {
  start: string // '2026-12-01'
  length?: string // line 2 as typed, a number of days such as '21'. Left out means the starting 14
  countedOn: string // a Day list label, for example 'Day 7, Mon Dec 7'
  cash: string // dollars, or 'unknown'
  card: string // dollars, 'unknown' or 'none' for No card
  access?: 'Available' | 'Not available' | "I don't know"
  /** The accounts typed after line 6: an amount, or 'unknown', and whether the count tick is on. */
  bank?: { checking?: { amount: string; counted: boolean }; savings?: { amount: string; counted: boolean } }
  pay?: true // typed as typePay types it
  costs: CostSpec[] // the CostSpec of typed-dana.ts
  owed?: { cost: string; due: string; on?: string; after?: string }[]
  timing?: {
    cost: string
    status: string
    shape: 'split' | 'move'
    first?: string
    later: { day?: string; after?: string }
    paid: boolean[]
  }[]
  hardship?: {
    cost: string
    status: string
    proposed: string // dollars or 'unknown'
    payment?: string // dollars
    from?: string // Day list label
    through?: string // Day list label or "I don't know"
    on?: string // Day list label or "I don't know"
    paid?: boolean
    extras?: { amount: string; on: string }[]
    unknownTerms?: string[]
  }
}

const COUNT = 'Count this money toward my plan'
const FAMILY = 'Family contribution'
const DAY_7 = 'Day 7, Mon Dec 7'
const FROM_DAY_8 = 'Day 8, Tue Dec 8'
const AGREED_IN_FULL = '[AGREED IN FULL] They agreed to what I asked'

export const costBlock = (page: Page, legend: string) => page.getByRole('group', { name: legend, exact: true })

async function typeAmount(page: Page, c: EntryCounter, legend: string, value: string): Promise<void> {
  if (value === 'unknown' || value === 'none') {
    const word = value === 'none' ? 'No card' : "I don't know"
    await c.check(page.getByRole('group', { name: legend, exact: true }).getByRole('checkbox', { name: word }))
  } else await c.fill(amountIn(page, legend), value)
}

/** The first line to the last of the box, as Rebuild my figures needs them. Presses nothing at the end. */
export async function typeReturn(page: Page, c: EntryCounter, spec: ReturnSpec): Promise<void> {
  await c.fill(page.getByLabel('Line 1: Plan start, Day 1', { exact: true }), spec.start)
  if (spec.length !== undefined) await c.fill(page.getByLabel('Line 2: Plan length', { exact: true }), spec.length)
  await c.select(page.getByLabel('Line 3: Balances counted on', { exact: true }), spec.countedOn)
  await typeAmount(page, c, 'Line 4: Cash', spec.cash)
  await typeAmount(page, c, 'Line 5: Card', spec.card)
  if (spec.access !== undefined) {
    await c.check(
      page
        .getByRole('radiogroup', { name: 'Line 6: Card access', exact: true })
        .getByRole('radio', { name: spec.access, exact: true }),
    )
  }
  for (const account of ['checking', 'savings'] as const) {
    const typed = spec.bank?.[account]
    if (typed === undefined) continue
    const legend = account === 'checking' ? 'Checking' : 'Savings'
    await typeAmount(page, c, legend, typed.amount)
    if (typed.counted) await c.check(page.getByRole('checkbox', { name: `${COUNT}, ${account}`, exact: true }))
  }
  if (spec.pay === true) await typePay(page, c)
  for (const cost of spec.costs) await addCost(page, c, cost)
  for (const owed of spec.owed ?? []) {
    await press(page, 'Add a still owed day')
    const box = costBlock(page, 'Still owed day')
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Which cost line says it is still owed?', exact: true })
        .getByRole('radio', { name: owed.cost, exact: true }),
    )
    await c.select(box.getByLabel('Day it was due', { exact: true }), owed.due)
    if (owed.on !== undefined) await c.select(box.getByLabel('Counts on', { exact: true }), owed.on)
    if (owed.after !== undefined) {
      await c.select(box.getByLabel('Counts on', { exact: true }), 'A date after the plan ends')
      await c.fill(box.getByLabel('Date it counts on', { exact: true }), owed.after)
    }
  }
  for (const request of spec.timing ?? []) {
    await press(page, 'Add a request to move a payment')
    const box = costBlock(page, 'Request to move a payment').last()
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Which cost line is it for?', exact: true })
        .getByRole('radio', { name: request.cost, exact: true }),
    )
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Status on my sheet', exact: true })
        .getByRole('radio', { name: request.status, exact: true }),
    )
    await c.check(
      box.getByRole('radiogroup', { name: 'How was it proposed?', exact: true }).getByRole('radio', {
        name: request.shape === 'split' ? 'Part on the original day, the rest later' : 'All on a later day',
        exact: true,
      }),
    )
    if (request.first !== undefined) await c.fill(amountIn(page, 'Amount paid on the original day'), request.first)
    if (request.later.day !== undefined) await c.select(box.getByLabel('Later day', { exact: true }), request.later.day)
    if (request.later.after !== undefined) {
      await c.select(box.getByLabel('Later day', { exact: true }), 'A date after the plan ends')
      await c.fill(box.getByLabel('Date of the later payment', { exact: true }), request.later.after)
    }
    const marks = box.getByRole('radiogroup', { name: /^Paid or not:/ })
    for (const [index, paid] of request.paid.entries()) {
      if (paid) await c.check(marks.nth(index).getByRole('radio', { name: 'Paid', exact: true }))
    }
  }
  if (spec.hardship !== undefined) {
    const h = spec.hardship
    await press(page, 'Add a card bill request')
    const box = costBlock(page, 'Card bill request')
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Which cost line is the card bill?', exact: true })
        .getByRole('radio', { name: h.cost, exact: true }),
    )
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Status on my sheet', exact: true })
        .getByRole('radio', { name: h.status, exact: true }),
    )
    if (h.proposed === 'unknown') {
      await c.check(
        box
          .getByRole('group', { name: 'Proposed payment', exact: true })
          .getByRole('checkbox', { name: "I don't know" }),
      )
    } else {
      await c.fill(
        box.getByRole('group', { name: 'Proposed payment', exact: true }).getByLabel('Amount in dollars'),
        h.proposed,
      )
    }
    if (h.payment !== undefined) {
      await c.fill(
        box.getByRole('group', { name: 'Confirmed payment', exact: true }).getByLabel('Amount in dollars'),
        h.payment,
      )
      if (h.from !== undefined) await c.select(box.getByLabel('Confirmed from day', { exact: true }), h.from)
      if (h.through !== undefined) await c.select(box.getByLabel('Confirmed through day', { exact: true }), h.through)
      if (h.on !== undefined) await c.select(box.getByLabel('Confirmed on', { exact: true }), h.on)
    }
    if (h.paid === true) {
      await c.check(
        box
          .getByRole('radiogroup', { name: 'Is this card bill paid?', exact: true })
          .getByRole('radio', { name: 'Paid', exact: true }),
      )
    }
    for (const extra of h.extras ?? []) {
      await press(page, 'Add a fee or catch-up amount')
      const row = box.getByRole('group', { name: /^Fee or catch-up amount/ }).last()
      if (extra.amount === 'unknown') {
        await c.check(
          row
            .getByRole('group', { name: 'Amount of the fee or catch-up', exact: true })
            .getByRole('checkbox', { name: "I don't know" }),
        )
      } else {
        await c.fill(
          row
            .getByRole('group', { name: 'Amount of the fee or catch-up', exact: true })
            .getByLabel('Amount in dollars'),
          extra.amount,
        )
      }
      await c.select(row.getByLabel('Day of the fee or catch-up', { exact: true }), extra.on)
    }
    for (const term of h.unknownTerms ?? []) {
      await c.check(
        box
          .getByRole('group', { name: 'Questions still unanswered', exact: true })
          .getByRole('checkbox', { name: term, exact: true }),
      )
    }
  }
}

/** The numbered rows of the return block in the open preview. */
export async function returnLinesOf(page: Page): Promise<{ number: string; label: string; value: string }[]> {
  const rows = page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row]')
  return rows.evaluateAll((all) =>
    all.map((row) => {
      const cells = [...row.querySelectorAll('td')].map((cell) => (cell.textContent ?? '').trim())
      return { number: cells[0] ?? '', label: cells[1] ?? '', value: cells[2] ?? '' }
    }),
  )
}

const dana = (over: Partial<ReturnSpec> = {}): ReturnSpec => ({
  start: '2026-12-01',
  countedOn: DAY_7,
  cash: '32',
  card: '38',
  access: 'Available',
  pay: true,
  costs: [
    { label: 'Food', amount: '6', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash or card' },
    { label: 'Bus', amount: '4', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash only' },
    {
      label: FAMILY,
      amount: '60',
      day: 'Day 5, Sat Dec 5',
      permitted: 'Cash only',
      kind: 'Household payment I choose to make',
    },
  ],
  timing: [
    {
      cost: 'Line 11: Family contribution',
      status: AGREED_IN_FULL,
      shape: 'split',
      first: '23',
      later: { after: '2026-12-15' },
      paid: [true],
    },
  ],
  ...over,
})

/** Row E1: Dana, agreed $37, Day 7 end. */
export const E1: ReturnSpec = dana()
/** Row E2: mid-day Day 7, cash 36 and Bus from Day 7. */
export const E2: ReturnSpec = dana({
  cash: '36',
  costs: [
    { label: 'Food', amount: '6', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash or card' },
    { label: 'Bus', amount: '4', when: 'Every day', first: DAY_7, permitted: 'Cash only' },
    {
      label: FAMILY,
      amount: '60',
      day: 'Day 5, Sat Dec 5',
      permitted: 'Cash only',
      kind: 'Household payment I choose to make',
    },
  ],
})
/** Row E6: card access reads I don't know. No pay, no request. */
export const E6: ReturnSpec = {
  start: '2026-12-01',
  countedOn: DAY_7,
  cash: '32',
  card: '38',
  access: "I don't know",
  costs: [
    { label: 'Food', amount: '6', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash or card' },
    { label: 'Bus', amount: '4', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash only' },
  ],
}
/** Row E9: no costs, cash 0, card 50, one access answer for each sheet. */
export const e9 = (access: NonNullable<ReturnSpec['access']>): ReturnSpec => ({
  start: '2026-12-01',
  countedOn: 'Day 1, Tue Dec 1',
  cash: '0',
  card: '50',
  access,
  costs: [],
})
/** Row E11: E1 on a plan of 21 days, the later day picked from the list. */
export const E11: ReturnSpec = dana({
  length: '21',
  timing: [
    {
      cost: 'Line 11: Family contribution',
      status: AGREED_IN_FULL,
      shape: 'split',
      first: '23',
      later: { day: 'Day 15, Tue Dec 15' },
      paid: [true],
    },
  ],
})
/** Row E12: a Food line split at a paid day. */
export const E12: ReturnSpec = {
  start: '2026-12-01',
  countedOn: 'Day 1, Tue Dec 1',
  cash: '100',
  card: 'none',
  costs: [
    {
      label: 'Food',
      amount: 'unknown',
      when: 'Every day',
      first: 'Day 1, Tue Dec 1',
      last: 'Day 2, Wed Dec 2',
      permitted: 'Cash only',
    },
    { label: 'Food', amount: 'unknown', when: 'Every day', first: 'Day 4, Fri Dec 4', permitted: 'Cash only' },
  ],
}
/** Row Q1: Dana's first sheet at Day 7 values, with Contact and Family contribution due before the count and no request. */
export const Q1: ReturnSpec = dana({
  costs: [
    { label: 'Food', amount: '6', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash or card' },
    { label: 'Bus', amount: '4', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash only' },
    { label: 'Contact', amount: '15', day: 'Day 1, Tue Dec 1', permitted: 'Cash or card' },
    {
      label: FAMILY,
      amount: '60',
      day: 'Day 5, Sat Dec 5',
      permitted: 'Cash only',
      kind: 'Household payment I choose to make',
    },
  ],
  timing: [],
})

/** Row Q8: E1 with the first installment left at Not paid. */
export const Q8: ReturnSpec = dana({
  timing: [
    {
      cost: 'Line 11: Family contribution',
      status: AGREED_IN_FULL,
      shape: 'split',
      first: '23',
      later: { after: '2026-12-15' },
      paid: [],
    },
  ],
})

/** E1 retyped with line 12 left off and Family contribution left at its starting kind, Everyday. */
export const E1_NO_REQUEST: ReturnSpec = dana({
  costs: [
    { label: 'Food', amount: '6', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash or card' },
    { label: 'Bus', amount: '4', when: 'Every day', first: FROM_DAY_8, permitted: 'Cash only' },
    { label: FAMILY, amount: '60', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' },
  ],
  timing: [],
})

const MINIMUM: CostSpec = {
  label: 'Credit card minimum',
  amount: '40',
  day: 'Day 9, Wed Dec 9',
  permitted: 'Cash only',
  kind: 'Credit card minimum',
  issuer: "The card's issuer",
}
const HARDSHIP_PENDING = '[PENDING] The issuer said it is considering my request.'
const HARDSHIP_CONFIRMED = '[CONFIRMED] The issuer confirmed the payment and its dates.'

/** Row E3: Renee, confirmed $15 payment, Day 9 return (paid). */
export const E3: ReturnSpec = {
  start: '2026-12-01',
  countedOn: 'Day 9, Wed Dec 9',
  cash: '45',
  card: 'none',
  costs: [
    { label: 'Essentials', amount: '10', when: 'Every day', first: 'Day 10, Thu Dec 10', permitted: 'Cash only' },
    MINIMUM,
  ],
  hardship: {
    cost: 'Line 10: Credit card minimum',
    status: HARDSHIP_CONFIRMED,
    proposed: '15',
    payment: '15',
    from: 'Day 9, Wed Dec 9',
    through: 'Day 9, Wed Dec 9',
    on: 'Day 2, Wed Dec 2',
    paid: true,
  },
}
/** Row E4: Renee's pending sheet typed unchanged from Day 1, with the pending card bill block. */
export const E4: ReturnSpec = {
  start: '2026-12-01',
  countedOn: 'Day 1, Tue Dec 1',
  cash: '150',
  card: 'none',
  costs: [
    { label: 'Essentials', amount: '10', when: 'Every day', first: 'Day 1, Tue Dec 1', permitted: 'Cash only' },
    MINIMUM,
  ],
  hardship: {
    cost: 'Line 10: Credit card minimum',
    status: HARDSHIP_PENDING,
    proposed: '15',
  },
}
/** Row E5: Renee's confirmed sheet typed unchanged from Day 1 (not paid). */
export const E5: ReturnSpec = {
  ...E4,
  hardship: {
    cost: 'Line 10: Credit card minimum',
    status: HARDSHIP_CONFIRMED,
    proposed: '15',
    payment: '15',
    from: 'Day 9, Wed Dec 9',
    through: 'Day 9, Wed Dec 9',
    on: 'Day 2, Wed Dec 2',
    paid: false,
  },
}
/** Row E8: today's values on Renee's pending sheet. Line 3 Day 9, cash 55, Essentials from Day 10. */
export const E8: ReturnSpec = {
  ...E4,
  countedOn: 'Day 9, Wed Dec 9',
  cash: '55',
  costs: [
    { label: 'Essentials', amount: '10', when: 'Every day', first: 'Day 10, Thu Dec 10', permitted: 'Cash only' },
    MINIMUM,
  ],
}

/** Opens Continue my work from Start. */
export async function openContinue(page: Page): Promise<void> {
  await press(page, 'Continue my work')
  await expect(page.getByRole('heading', { level: 1, name: 'Continue my work' })).toBeFocused()
}
