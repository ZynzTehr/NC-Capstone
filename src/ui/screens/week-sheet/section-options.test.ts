// Unit suite section-options: rows SO1 to SO3 and SO5 of ticket 17. Row SO4 needs the card bill session of ticket 18, which is not built.
import { describe, expect, test } from 'vite-plus/test'
import { danaAsked37Session, danaExampleSession } from '../../../packages/domain'
import { SECTION_OPTIONS, START_SECTIONS, sectionOptionsFor, startSectionsFor } from './section-options'

const values = (session: Parameters<typeof sectionOptionsFor>[0]) =>
  sectionOptionsFor(session).map((entry) => entry.value)

describe('the boxes of My week sheet', () => {
  test('SO1 no request, no Requests box', () => {
    expect(values(danaExampleSession).slice(0, 6)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
      'applicationSummary',
    ])
    expect(values(danaExampleSession)).not.toContain('requests')
  })

  test('SO2 a request adds the box after First gap and before the return values', () => {
    const list = sectionOptionsFor(danaAsked37Session)
    expect(list.slice(0, 7).map((entry) => entry.value)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'requests',
      'returnBlock',
      'handwriting',
      'applicationSummary',
    ])
    expect(list[3]).toEqual({ value: 'requests', label: 'Requests and their terms' })
  })

  test('SO3 the sections that start ticked', () => {
    expect(startSectionsFor(danaExampleSession)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
    ])
    expect(startSectionsFor(danaAsked37Session)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
      'requests',
    ])
  })

  test('SO5 the constants are the ones week-sheet.tsx held before the move', () => {
    expect(START_SECTIONS).toEqual(['balances', 'costs', 'firstGap', 'returnBlock', 'handwriting'])
    expect(SECTION_OPTIONS.slice(0, 6)).toEqual([
      { value: 'balances', label: 'Assets' },
      { value: 'costs', label: 'Costs and the calendar' },
      { value: 'firstGap', label: 'First gap and payment restrictions' },
      { value: 'returnBlock', label: 'Return values, to continue on the website' },
      { value: 'handwriting', label: 'Handwriting space' },
      {
        value: 'applicationSummary',
        label: 'Facts for an official application (money on hand, not income)',
      },
    ])
  })

  test("SO4b a card bill request also adds the box (row SO4 needs ticket 18's Renee fixture, so Dana is used)", () => {
    const withCardBill = {
      ...danaExampleSession,
      hardshipRequest: {
        costId: 'c4',
        proposed: { kind: 'known' as const, cents: 1500 },
        unknownTerms: [],
        reportedExtras: [],
        confirmed: null,
        status: 'drafted' as const,
      },
    }
    expect(values(withCardBill)).toContain('requests')
  })
})
