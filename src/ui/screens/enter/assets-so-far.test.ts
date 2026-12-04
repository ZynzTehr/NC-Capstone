// Unit suite assets-so-far: rows CE1 to CE4 of ticket 42. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, emptySession, moneyPictureInputs } from './test-support'
import { assetsSoFar } from './assets-so-far'
import { toEntryDraft, tryReview, type EntryDraft } from './entry-form'

const CARD_LINE = '† does not include: card money, access not confirmed'
const blank = toEntryDraft(emptySession, '2026-12-01')
const typed = (over: Partial<EntryDraft>): EntryDraft => ({ ...blank, ...over })

describe('assetsSoFar', () => {
  test('CE1 nothing typed: the heading, the nothing line and no costs', () => {
    const card = assetsSoFar(blank, emptySession)
    expect(card.heading).toBe('Assets so far')
    expect(card.nothing).toBe('Nothing counted yet.')
    expect(card.costs).toBe('Costs listed: none yet')
    expect(card.strip).toBe('Assets so far: nothing counted yet')
    expect(card.usable).toBeNull()
  })

  test('CE2 Dana typed through the form: $140, $38 and $178, four costs, and the picture agrees', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const card = assetsSoFar(draft, danaExampleSession)
    expect(card.nothing).toBeNull()
    expect(card.cash).toBe('$140')
    expect(card.card).toBe('$38')
    expect(card.usable).toEqual({ figure: '$178', lines: [] })
    expect(card.dagger).toBe(false)
    expect(card.costs).toBe('Costs listed: 4')
    expect(card.strip).toBe('Usable total $178 · 4 costs')
    const produced = tryReview(draft, danaExampleSession)
    expect(produced).not.toBeNull()
    expect(moneyPictureInputs(produced)).toBe('$178')
  })

  test('CE3 cash 100 and card 200 with the access untouched: $100 with a dagger and its legend', () => {
    const card = assetsSoFar(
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
    const card = assetsSoFar(draft, emptySession)
    expect(card.cash).toBe('12x')
    expect(card.card).toBe('not entered')
    expect(card.usable).toBeNull()
    expect(card.strip).toBe('Assets so far: nothing counted yet')
    expect(draft.cash).toEqual({ text: '12x', choice: 'typed' })
  })

  test('one cost reads in the singular', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const one = { ...draft, costs: draft.costs.slice(0, 1) }
    expect(assetsSoFar(one, danaExampleSession).strip.endsWith('· 1 cost')).toBe(true)
  })
})
