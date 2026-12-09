// src/ui/shell/tabs.test.ts
// Unit suite tabs: rows TB1 to TB8, the top bar's tabs (ticket 55, rulings 3, 7 and 20).
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, emptySession } from '../../packages/domain'
import { emptySubject, type Memory } from './memory'
import { SCREEN_IDS, screens, type Registry, type ScreenDef, type ScreenId } from './screens'
import { currentTab, tabTarget, TABS, visibleTabs, type TabId } from './tabs'

const nothing: Memory = { subject: emptySubject, session: emptySession }
const dana: Memory = { subject: emptySubject, session: danaExampleSession }
const planOnly: Memory = {
  subject: emptySubject,
  session: { ...emptySession, plan: { start: '2026-12-01', lengthDays: 14 } },
}

const Nothing = () => null
const def = (id: ScreenId, canShow: boolean): ScreenDef => ({
  id,
  title: id,
  canShow: () => canShow,
  Component: Nothing,
})

const ids = (memory: Memory, registry: Registry, draft = false): TabId[] =>
  visibleTabs(memory, registry, draft).map((tab) => tab.id)

describe('the tabs', () => {
  test('TB1 the five tabs: the four of the mockup, then Credit and ID', () => {
    expect(TABS.map((tab) => [tab.id, tab.label])).toEqual([
      ['enter', 'Enter'],
      ['calendar', 'Calendar'],
      ['week-sheet', 'Week sheet'],
      ['food', 'Food'],
      ['credit', 'Credit and ID'],
    ])
  })
  test('TB2 with nothing held: Enter opens the guided start, Food opens the routes, and Calendar and Week sheet are hidden', () => {
    expect(ids(nothing, screens)).toEqual(['enter', 'food', 'credit'])
    expect(tabTarget('enter', emptySession, screens, false)).toBe('guided')
    expect(tabTarget('food', emptySession, screens, false)).toBe('routes')
  })
  test('TB3 an Enter draft that was not reviewed sends Enter to Enter, as Work on my money does', () => {
    expect(ids(nothing, screens, true)).toEqual(['enter', 'food', 'credit'])
    expect(tabTarget('enter', emptySession, screens, true)).toBe('enter')
  })
  test('TB9 the tab of the section a person is already in keeps them where they are', () => {
    // After "Skip the questions and enter my money" nothing is held yet, so "Work on my money" would reopen the guided start. The
    // Enter tab is the current tab on Enter and must not send the person back to the questions they skipped.
    expect(tabTarget('enter', emptySession, screens, false, 'enter')).toBe('enter')
    expect(tabTarget('enter', emptySession, screens, false, 'guided')).toBe('guided')
    // From any other screen the Enter tab still goes where "Work on my money" goes.
    expect(tabTarget('enter', emptySession, screens, false, 'routes')).toBe('guided')
    expect(tabTarget('enter', emptySession, screens, false, 'start')).toBe('guided')
    // The other tabs always open their own screen.
    expect(tabTarget('food', emptySession, screens, false, 'food')).toBe('routes')
  })
  test('TB4 work with no money picture yet: Enter opens Enter, and Calendar and Week sheet stay hidden', () => {
    expect(ids(planOnly, screens)).toEqual(['enter', 'food', 'credit'])
    expect(tabTarget('enter', planOnly.session, screens, false)).toBe('enter')
  })
  test('TB5 with a money picture every tab shows and each opens its screen', () => {
    expect(ids(dana, screens)).toEqual(['enter', 'calendar', 'week-sheet', 'food', 'credit'])
    expect(TABS.map((tab) => tabTarget(tab.id, danaExampleSession, screens, false))).toEqual([
      'enter',
      'picture',
      'week-sheet',
      'routes',
      'credit',
    ])
  })
  test('TB6 a tab whose screen is not registered or cannot show is hidden, never shown dead', () => {
    const registry: Registry = {
      start: def('start', true),
      enter: def('enter', true),
      picture: def('picture', false),
      'week-sheet': def('week-sheet', true),
    }
    expect(ids(dana, registry)).toEqual(['enter', 'week-sheet'])
    expect(ids(nothing, { start: def('start', true) })).toEqual([])
  })
  test('TB7 the current tab follows the parent of each screen', () => {
    const parents: Record<ScreenId, TabId | null> = {
      start: null,
      enter: 'enter',
      guided: 'enter',
      picture: 'calendar',
      update: 'calendar',
      record: 'calendar',
      request: 'calendar',
      'week-sheet': 'week-sheet',
      sheet: 'week-sheet',
      copy: 'week-sheet',
      routes: 'food',
      food: 'food',
      credit: 'credit',
      'credit-route': 'credit',
      'card-bill': null,
      'card-guide': null,
      bank: null,
      continue: null,
      clear: null,
      examples: null,
    }
    for (const screen of SCREEN_IDS) expect(currentTab(screen), screen).toBe(parents[screen])
  })
  test('TB8 the tab of a screen is one of the five tabs or none', () => {
    const known = TABS.map((tab) => tab.id)
    for (const screen of SCREEN_IDS) {
      const tab = currentTab(screen)
      if (tab !== null) expect(known).toContain(tab)
    }
  })
  test('TB10 the credit tab is current on both credit screens, and opens the question from any screen', () => {
    expect(currentTab('credit')).toBe('credit')
    expect(currentTab('credit-route')).toBe('credit')
    for (const from of SCREEN_IDS) {
      expect(tabTarget('credit', emptySession, screens, false, from), from).toBe('credit')
      expect(tabTarget('credit', danaExampleSession, screens, true, from), from).toBe('credit')
    }
  })
  test('ST6 a credit tab whose question cannot show is hidden, never shown dead', () => {
    const registry: Registry = { start: def('start', true), enter: def('enter', true), credit: def('credit', false) }
    expect(ids(nothing, registry)).toEqual(['enter'])
    expect(ids(nothing, { ...registry, credit: def('credit', true) })).toEqual(['enter', 'credit'])
  })
})
