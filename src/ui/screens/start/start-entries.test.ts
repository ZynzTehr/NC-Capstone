// src/ui/screens/start/start-entries.test.ts
// Unit suite start-entries: rows N1 to N3, and rows ST1 to ST3 and ST6 of ticket 57.
import { describe, expect, test } from 'vite-plus/test'
import { creditReadsConfirmed } from '../../../packages/content/records/credit-gate'
import { danaExampleSession, emptySession } from '../../../packages/domain'
import { emptySubject, type Memory } from '../../shell/memory'
import { screens, type Registry, type ScreenDef, type ScreenId } from '../../shell/screens'
import { startEntries, targetOf, visibleEntries } from './start-entries'

const Nothing = () => null
function add(id: ScreenId): ScreenDef {
  return { id, title: id, canShow: () => true, Component: Nothing }
}
const built: Registry = { start: screens.start, clear: screens.clear }

describe('visibleEntries', () => {
  test('N1 the registry of this build shows no entry', () => {
    expect(visibleEntries(startEntries, built)).toEqual([])
  })
  test('N2 a registered routes screen shows one entry', () => {
    const shown = visibleEntries(startEntries, { ...built, routes: add('routes') })
    expect(shown.map((entry) => entry.label)).toEqual(['Start food assistance'])
  })
  test('N3 entries come back in list order', () => {
    const registry: Registry = { ...built, 'card-guide': add('card-guide'), routes: add('routes'), enter: add('enter') }
    expect(visibleEntries(startEntries, registry).map((entry) => entry.label)).toEqual([
      'Work on my money',
      'Start food assistance',
      'Check release-card terms',
    ])
  })
  test('ST1 the list holds the eight entries in order: money, credit, then food and the quiet five', () => {
    expect(startEntries.map((entry) => [entry.id, entry.label, entry.to])).toEqual([
      ['money', 'Work on my money', 'enter'],
      ['credit', 'Check my credit and identity', 'credit'],
      ['food', 'Start food assistance', 'routes'],
      ['card-bill', 'Ask about a card bill', 'card-bill'],
      ['continue', 'Continue my work', 'continue'],
      ['card-terms', 'Check release-card terms', 'card-guide'],
      ['example', 'Try a fictional example', 'examples'],
      ['blank-sheet', 'Print a blank week sheet', 'sheet'],
    ])
  })
})

const withCredit = (canShow: boolean): Registry => ({
  ...built,
  credit: { id: 'credit', title: 'credit', canShow: () => canShow, Component: Nothing },
})

describe('visibleEntries with the memory, rows ST2 and ST6 of ticket 57', () => {
  const nothing: Memory = { subject: emptySubject, session: emptySession }
  test('ST2 the credit entry is shown with the real registry, and not when its screen is not registered', () => {
    expect(visibleEntries(startEntries, screens, nothing).map((entry) => entry.id)).toContain('credit')
    expect(visibleEntries(startEntries, built).map((entry) => entry.id)).not.toContain('credit')
    expect(visibleEntries(startEntries, withCredit(true)).map((entry) => entry.id)).toEqual(['credit'])
  })
  test('ST6 the credit entry is hidden when its screen cannot show (every route withdrawn)', () => {
    expect(visibleEntries(startEntries, withCredit(false), nothing).map((entry) => entry.id)).toEqual([])
    expect(visibleEntries(startEntries, withCredit(true), nothing).map((entry) => entry.id)).toEqual(['credit'])
  })
  test('with the memory, the blank sheet and every other entry the real registry registers still show', () => {
    expect(visibleEntries(startEntries, screens, nothing).map((entry) => entry.id)).toEqual([
      'money',
      'credit',
      'food',
      'card-bill',
      'continue',
      'card-terms',
      'example',
      'blank-sheet',
    ])
  })
})

describe('targetOf, rows GL1 and GL2 of ticket 43', () => {
  const money = startEntries.find((entry) => entry.id === 'money')
  if (money === undefined) throw new Error('no money entry')
  test('GL1 the money entry goes to the guided start when the session is empty', () => {
    expect(targetOf(money, emptySession, screens, false)).toBe('guided')
  })
  test('GL1b it goes to Enter when the guided start is not registered', () => {
    expect(targetOf(money, emptySession, built, false)).toBe('enter')
  })
  test('GL2 the money entry goes to Enter when the session holds work, and no other entry changes', () => {
    expect(targetOf(money, danaExampleSession, screens, false)).toBe('enter')
    expect(targetOf(money, { ...emptySession, plan: { start: '2026-12-01', lengthDays: 14 } }, screens, false)).toBe(
      'enter',
    )
    for (const entry of startEntries.filter((other) => other.id !== 'money')) {
      expect(targetOf(entry, emptySession, screens, true)).toBe(entry.to)
      expect(targetOf(entry, danaExampleSession, screens, true)).toBe(entry.to)
    }
  })
  test('ST3 the credit entry opens the credit question for an empty session, for Dana and while an Enter draft is held', () => {
    const credit = startEntries.find((entry) => entry.id === 'credit')
    if (credit === undefined) throw new Error('no credit entry')
    expect(credit).toMatchObject({
      label: 'Check my credit and identity',
      description: creditReadsConfirmed
        ? 'Get my free reports, look into a debt, and protect my name.'
        : 'Get my free reports and protect my name.',
      to: 'credit',
    })
    expect(targetOf(credit, emptySession, screens, false)).toBe('credit')
    expect(targetOf(credit, danaExampleSession, screens, false)).toBe('credit')
    expect(targetOf(credit, emptySession, screens, true)).toBe('credit')
  })
  test('an Enter draft that was not reviewed opens Enter, not the guided start', () => {
    expect(targetOf(money, emptySession, screens, true)).toBe('enter')
  })
  test('the entry keeps its label, its description and its place in the list', () => {
    expect(startEntries[0]).toMatchObject({
      label: 'Work on my money',
      description: 'See what can be used and what needs to last.',
      to: 'enter',
    })
  })
})
