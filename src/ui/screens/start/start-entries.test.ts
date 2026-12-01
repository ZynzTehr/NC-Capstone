// src/ui/screens/start/start-entries.test.ts
// Unit suite start-entries: rows N1 to N3.
import { describe, expect, test } from 'vite-plus/test'
import { screens, type Registry, type ScreenDef, type ScreenId } from '../../shell/screens'
import { startEntries, visibleEntries } from './start-entries'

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
