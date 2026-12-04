// src/ui/screens/start/start-entries.test.ts
// Unit suite start-entries: rows N1 to N3.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, emptySession } from '../../../packages/domain'
import { screens, type Registry, type ScreenDef, type ScreenId } from '../../shell/screens'
import { startEntries, targetOf, visibleEntries } from './start-entries'

const Nothing = () => null
function add(id: ScreenId): ScreenDef {
  return { id, title: id, canShow: () => true, Component: Nothing }
}
const built: Registry = { start: screens.start, about: screens.about }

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
  test('the list holds the seven entries of this build with the fixed wording', () => {
    expect(startEntries.map((entry) => [entry.id, entry.label, entry.to])).toEqual([
      ['money', 'Work on my money', 'enter'],
      ['food', 'Start food assistance', 'routes'],
      ['card-bill', 'Ask about a card bill', 'card-bill'],
      ['continue', 'Continue my work', 'continue'],
      ['card-terms', 'Check release-card terms', 'card-guide'],
      ['example', 'Try a fictional example', 'examples'],
      ['blank-sheet', 'Print a blank week sheet', 'sheet'],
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
