// Unit suite assets-so-far: rows CE1 to CE4 of ticket 42. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, forecast, formatMoney, toForecastInput } from '../../domain'
import { prdDanaSession as danaExampleSession } from '../../domain/fixtures'
import { assetsSummary } from './assets-so-far'
import { newCostDraft, newCostOnDay, toEntryDraft, tryReview, type EntryDraft } from './entry-form'

const CARD_LINE = '† does not include: card money, access not confirmed'
const blank = toEntryDraft(emptySession, '2026-12-01')
const typed = (over: Partial<EntryDraft>): EntryDraft => ({ ...blank, ...over })

describe('assetsSummary', () => {
  test('CE1 nothing typed: the heading, the nothing line and no costs', () => {
    const card = assetsSummary(blank, emptySession)
    expect(card.heading).toBe('Assets so far')
    expect(card.nothing).toBe('Nothing counted yet.')
    expect(card.costs).toBe('Costs listed: none yet')
    expect(card.strip).toBe('Assets so far: nothing counted yet')
    expect(card.usable).toBeNull()
  })

  test('CE2 Dana typed through the form: $140, $38 and $178, four costs, and the picture agrees', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const card = assetsSummary(draft, danaExampleSession)
    expect(card.nothing).toBeNull()
    expect(card.cash).toBe('$140')
    expect(card.card).toBe('$38')
    expect(card.usable).toEqual({ figure: '$178', lines: [] })
    expect(card.dagger).toBe(false)
    expect(card.costs).toBe('Costs listed: 4')
    expect(card.strip).toBe('Usable total $178 · 4 costs')
    const produced = tryReview(draft, danaExampleSession)
    expect(produced).not.toBeNull()
    const input = produced === null ? null : toForecastInput(produced)
    expect(input).not.toBeNull()
    expect(formatMoney(forecast(input!).usableTotal, (id) => id).figure).toBe('$178')
  })

  test('CE3 cash 100 and card 200 with the access untouched: $100 with a dagger and its legend', () => {
    const card = assetsSummary(
      typed({ cash: { text: '100', choice: 'typed' }, card: { text: '200', choice: 'typed' } }),
      emptySession,
    )
    expect(card.cash).toBe('$100')
    expect(card.card).toBe('$200')
    expect(card.usable).toEqual({ figure: '$100', lines: ['does not include: card money, access not confirmed'] })
    expect(card.dagger).toBe(true)
    expect(card.legend).toEqual([CARD_LINE])
    expect(card.strip).toBe('Usable total $100† · 0 costs')
  })

  test('CE4 an amount that does not parse: what each box holds, no figure yet, nothing cleared', () => {
    const draft = typed({ cash: { text: '12x', choice: 'typed' }, card: { text: '', choice: 'typed' } })
    const card = assetsSummary(draft, emptySession)
    expect(card.cash).toBe('12x')
    expect(card.card).toBe('not entered')
    expect(card.usable).toBeNull()
    expect(card.strip).toBe('Assets so far: nothing counted yet')
    expect(draft.cash).toEqual({ text: '12x', choice: 'typed' })
  })

  test('one cost reads in the singular', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const one = { ...draft, costs: draft.costs.slice(0, 1) }
    expect(assetsSummary(one, danaExampleSession).strip.endsWith('· 1 cost')).toBe(true)
  })

  test('E22 an unfinished cost does not hide the total the balances already give', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const open = { ...draft, costs: [...draft.costs, newCostDraft('new1')] }
    const card = assetsSummary(open, danaExampleSession)
    expect(tryReview(open, danaExampleSession)).toBeNull()
    expect(card.cash).toBe('$140')
    expect(card.card).toBe('$38')
    expect(card.usable).toEqual({ figure: '$178', lines: [] })
    expect(card.dagger).toBe(false)
    // The box "Add a cost" just opened is not a listed cost until something is typed in it.
    expect(card.costs).toBe('Costs listed: 4')
    expect(card.strip).toBe('Usable total $178 · 4 costs')
  })

  test('E22 a cost that is started but the review would refuse does not hide the total, whatever it is refused for', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const noName = { ...newCostOnDay(draft, 'n1', draft.start), permitted: 'cash' as const }
    const noDate = { ...newCostDraft('n2'), when: 'noDate' as const, permitted: 'cash' as const }
    const longName = { ...noName, key: 'n3', label: 'x'.repeat(61) }
    const outside = { ...noName, key: 'n4', label: 'Bus', on: { kind: 'other' as const, date: '2020-01-01' } }
    const lateDaily = {
      ...noName,
      key: 'n5',
      label: 'Bus',
      when: 'daily' as const,
      first: { kind: 'other' as const, date: '2030-01-01' },
    }
    for (const cost of [noName, noDate, longName, outside, lateDaily]) {
      const open = { ...draft, costs: [...draft.costs, cost] }
      const card = assetsSummary(open, danaExampleSession)
      expect(tryReview(open, danaExampleSession), cost.key).toBeNull()
      expect(card.cash).toBe('$140')
      expect(card.usable).toEqual({ figure: '$178', lines: [] })
      expect(card.strip).toBe('Usable total $178 · 5 costs')
    }
  })

  test('E22 a cost the review accepts stays in, and a refused one beside it is set aside on its own', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const good = { ...newCostOnDay(draft, 'n1', draft.start), label: 'Bus', permitted: 'cash' as const }
    const refused = { ...good, key: 'n2', label: '' }
    const open = { ...draft, costs: [...draft.costs, good, refused] }
    const card = assetsSummary(open, danaExampleSession)
    expect(card.usable).not.toBeNull()
    expect(card.usable?.figure).toBe('$178')
  })

  test('E22 an unfinished cost does not hide a partial total, and its dagger stays', () => {
    const open = typed({
      cash: { text: '100', choice: 'typed' },
      card: { text: '200', choice: 'typed' },
      costs: [newCostDraft('new1')],
    })
    const card = assetsSummary(open, emptySession)
    expect(card.usable).toEqual({ figure: '$100', lines: ['does not include: card money, access not confirmed'] })
    expect(card.dagger).toBe(true)
    expect(card.strip).toBe('Usable total $100† · 0 costs')
  })

  test('E22 a balance that does not parse still gives no figure, with a cost open or not', () => {
    const open = typed({ cash: { text: '12x', choice: 'typed' }, costs: [newCostDraft('new1')] })
    expect(assetsSummary(open, emptySession).usable).toBeNull()
  })
})
