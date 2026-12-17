// src/features/food-help/zip-search.test.ts
// The table "How the box and the list work together" of ticket 40, as unit rows. Rows K3 to K9, K40 and K41 are the browser half.
import { describe, expect, test } from 'vite-plus/test'
import {
  chooseAmong,
  chooseFromList,
  cleanZip,
  askAnother,
  pressShow,
  startSearch,
  statusLine,
  typeZip,
  type Search,
} from './zip-search'

const names = (id: string): string => `name of ${id}`
const typed = (state: Search, text: string): Search => typeZip(state, text)

describe('cleanZip', () => {
  test('K40 keeps digits only and then the first five', () => {
    expect(cleanZip(' 94401')).toBe('94401')
    expect(cleanZip('94401-1234')).toBe('94401')
    expect(cleanZip('9440')).toBe('9440')
    expect(cleanZip('abc94401xyz')).toBe('94401')
    expect(cleanZip('')).toBe('')
    expect(cleanZip('９４４０１')).toBe('')
    expect(cleanZip('944011')).toBe('94401')
  })
})

describe('the box and the list', () => {
  test('a ZIP in one county shows the card with the chip, with focus left where it is', () => {
    const state = typed(startSearch(null), '94401')
    expect(state.shown).toEqual({ kind: 'card', county: 'ca-san-mateo', how: 'zip', zip: '94401' })
    expect(state.list).toBe('')
    expect(state.focus.target).toBe('none')
    expect(state.error).toBe(false)
  })

  test('a ZIP in more than one county asks, largest share first, and an unknown ZIP says so', () => {
    expect(typed(startSearch(null), '96161').shown).toEqual({
      kind: 'several',
      zip: '96161',
      counties: ['ca-nevada', 'ca-placer'],
    })
    expect(typed(startSearch(null), '90000').shown).toEqual({ kind: 'unknown', zip: '90000' })
  })

  test('fewer than five digits clears a result that came from a ZIP and keeps a card that came from the list', () => {
    const fromZip = typed(typed(startSearch(null), '94401'), '9440')
    expect(fromZip.shown).toEqual({ kind: 'none' })
    const fromList = typed(chooseFromList(startSearch(null), 'ca-alameda'), '9')
    expect(fromList.shown).toMatchObject({ kind: 'card', county: 'ca-alameda', how: 'list' })
    const several = typed(typed(startSearch(null), '96161'), '9616')
    expect(several.shown).toEqual({ kind: 'none' })
    const unknown = typed(typed(startSearch(null), '90000'), '9000')
    expect(unknown.shown).toEqual({ kind: 'none' })
  })

  test('K8 a new ZIP changes the result and sets the list back, and the next ZIP after a list choice shows its own card', () => {
    const first = typed(startSearch(null), '94401')
    expect(typed(first, '90000').shown).toEqual({ kind: 'unknown', zip: '90000' })
    const listed = chooseFromList(startSearch(null), 'ca-alameda')
    expect(listed.list).toBe('ca-alameda')
    let state = listed
    for (const text of ['9', '94', '944', '9440', '94401']) state = typed(state, text)
    expect(state.shown).toEqual({ kind: 'card', county: 'ca-san-mateo', how: 'zip', zip: '94401' })
    expect(state.list).toBe('')
  })

  test('a press with fewer than five digits shows the error, moves focus to the ZIP box and changes nothing else', () => {
    const base = chooseFromList(startSearch(null), 'ca-alameda')
    const withDigits = typed(base, '944')
    const pressed = pressShow(withDigits)
    expect(pressed.error).toBe(true)
    expect(pressed.shown).toEqual(withDigits.shown)
    expect(pressed.zip).toBe('944')
    expect(pressed.list).toBe(withDigits.list)
    // Ticket 61, stage 3a, D2 (the owner's yes of 2026-12-08): the error is read when focus goes to the box, so the press asks for it.
    expect(pressed.focus.target).toBe('zip')
    expect(typed(pressed, '9440').error).toBe(false)
  })

  test('a press with five digits runs the lookup and moves focus to the result', () => {
    const pressed = pressShow(typed(startSearch(null), '94401'))
    expect(pressed.shown).toMatchObject({ kind: 'card', county: 'ca-san-mateo' })
    expect(pressed.focus.target).toBe('result')
    expect(pressed.error).toBe(false)
  })

  test('K9 choosing a county shows its card, empties the box, clears the error and leaves focus where it is', () => {
    const base = pressShow(typed(startSearch(null), '944'))
    expect(base.error).toBe(true)
    const chose = chooseFromList(base, 'ca-alameda')
    expect(chose.shown).toEqual({ kind: 'card', county: 'ca-alameda', how: 'list', zip: '' })
    expect(chose.zip).toBe('')
    expect(chose.error).toBe(false)
    expect(chose.list).toBe('ca-alameda')
    expect(chose.focus.target).toBe('none')
  })

  test('K41 setting the list back drops a card that came from the list and keeps one that came from a ZIP', () => {
    const fromList = chooseFromList(chooseFromList(startSearch(null), 'ca-alameda'), '')
    expect(fromList.shown).toEqual({ kind: 'none' })
    expect(fromList.list).toBe('')
    const fromZip = chooseFromList(typed(startSearch(null), '94401'), '')
    expect(fromZip.shown).toMatchObject({ kind: 'card', county: 'ca-san-mateo', how: 'zip' })
  })

  test('K6 a county pressed in the choice shows its card with the chip that names both, and focus moves to it', () => {
    const asked = typed(startSearch(null), '96161')
    const chose = chooseAmong(asked, 'ca-placer')
    expect(chose.shown).toEqual({ kind: 'card', county: 'ca-placer', how: 'choice', zip: '96161' })
    expect(chose.focus.target).toBe('result')
    expect(chose.list).toBe('')
  })

  test('Not your county moves focus to the list and changes nothing else', () => {
    const shown = typed(startSearch(null), '94401')
    const asked = askAnother(shown)
    expect(asked.focus.target).toBe('list')
    expect({ ...asked, focus: shown.focus }).toEqual(shown)
  })

  test('K17 a screen opened from a preview shows the card with no chip, an empty box, and keeps it when the list is set back', () => {
    const state = startSearch('ca-san-mateo')
    expect(state.shown).toEqual({ kind: 'card', county: 'ca-san-mateo', how: 'back', zip: '' })
    expect(state.zip).toBe('')
    expect(chooseFromList(state, '').shown).toMatchObject({ kind: 'card', how: 'back' })
    expect(startSearch(null).shown).toEqual({ kind: 'none' })
  })
})

describe('a digit typed into a full box', () => {
  test('changes nothing, so a county chosen among several is kept', () => {
    const asked = typeZip(startSearch(null), '96161')
    const chose = chooseAmong(asked, 'ca-placer')
    expect(typeZip(chose, '961611')).toBe(chose)
    expect(typeZip(chose, '96161x')).toBe(chose)
    const card = typeZip(startSearch(null), '94401')
    expect(typeZip(card, '944019')).toBe(card)
  })
})

describe('statusLine', () => {
  test('F15 to F17 read the state of the result, and nothing when there is none', () => {
    expect(statusLine({ kind: 'none' }, names)).toBe('')
    expect(statusLine({ kind: 'card', county: 'ca-alameda', how: 'zip', zip: '94501' }, () => 'Alameda County')).toBe(
      'Showing the ways to apply for Alameda County.',
    )
    expect(statusLine({ kind: 'several', zip: '96161', counties: ['ca-nevada', 'ca-placer'] }, names)).toBe(
      'That ZIP code is in more than one county. Choose your county.',
    )
    expect(statusLine({ kind: 'unknown', zip: '90000' }, names)).toBe('That ZIP code is not in the California list.')
    expect(statusLine({ kind: 'several', zip: '96161', counties: ['ca-nevada', 'ca-placer'] }, names)).not.toContain(
      '96161',
    )
    expect(statusLine({ kind: 'unknown', zip: '90000' }, names)).not.toContain('90000')
  })
})
