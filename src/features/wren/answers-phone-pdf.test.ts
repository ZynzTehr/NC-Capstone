// Unit suite answers-phone-pdf: the four answers the owner approved on 2026-12-08 (ticket 58, stage answers-2, ids W70 to W73): moving
// work to a phone, saving a PDF, no printer, and the code on Continue. Each row holds an entry's words exactly as the owner approved
// them (the pin in scripts/wren-words-pin.test.ts holds them equal to the ticket's table), its screens, its target, and that typed
// questions find it. The words here are copied from the owner's approval, not from the code under test.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../content/banned-phrases'
import { chipsOf, ENTRIES, entryById, pointedScreens, suggestedFor, targetFor } from './knowledge'
import { answerFor } from './match'
import { targetOnScreen, TARGET_LIST, MARKED_SCREENS, type WrenScreen } from '../../design/primitives/targets'

const A =
  'On your phone, open this site and choose Continue my work, then Scan a code. Point it at the square on this screen or your sheet.'
const B =
  'Press Print this sheet, then choose Save as PDF as the printer. On a shared computer, delete the file when you are done.'
const C = 'At a library, ask a library worker to help you print. Or use Copy by hand to write the lines down.'
const D = [
  'Put one word in each box in order, six words to a line. Press Space or Enter to move to the next box, or paste your whole code into the first box.',
  'Choose Add another line if your code has more than six words. Once the first line matches, the rest of the lines open on their own.',
  'Capital letters do not matter, and you can choose Scan a code to read the square instead.',
]
const E = [
  'The last word of each line checks that line. If a line says check it, compare its six boxes with your sheet in order from left to right.',
  'If a word says not a code word, look for a Did you mean button below the boxes or check its spelling on your sheet.',
  'If a line is missing, choose Add another line. You can also choose Scan a code or type the numbered values below.',
]

const entryOf = (typed: string, screen: WrenScreen): string | null => {
  const found = answerFor(typed, screen)
  return found.kind === 'entry' ? found.id : null
}

describe('PA1 each answer is the owner approved words, on the screens the owner named', () => {
  test('W70 moves work to a phone, on Continue and the money picture, and points at Scan a code', () => {
    const entry = entryById('W70')
    expect(entry?.chip).toBe('How do I move my work to my phone?')
    expect(entry?.answer).toEqual([A])
    expect(entry?.callout).toBe('Press this to scan a code.')
    expect(entry?.screens).toEqual(['continue', 'picture'])
    expect(entry?.target).toEqual({ continue: 'continue-scan' })
  })
  test('W71 saves a PDF, on My week sheet and the sheet preview, and points at Print this sheet', () => {
    const entry = entryById('W71')
    expect(entry?.chip).toBe('How do I save it as a PDF?')
    expect(entry?.answer).toEqual([B])
    expect(entry?.callout).toBe('Press this to print.')
    expect(entry?.screens).toEqual(['week-sheet', 'sheet'])
    expect(entry?.target).toBe('sheet-print')
  })
  test('W72 answers no printer wherever printing comes up, and points at the print button where there is one', () => {
    const entry = entryById('W72')
    expect(entry?.chip).toBe("I don't have a printer")
    expect(entry?.answer).toEqual([C])
    expect(entry?.callout).toBe('Press this to print.')
    expect(entry?.screens).toEqual(['week-sheet', 'sheet', 'copy'])
    expect(entry?.target).toEqual({ 'week-sheet': 'sheet-print', sheet: 'sheet-print' })
  })
  test('W73 and W74 explain the 6-box word grid and code troubleshooting on Continue, pointing at continue-code', () => {
    const w73 = entryById('W73')
    expect(w73?.chip).toBe('How do I use my code?')
    expect(w73?.answer).toEqual(D)
    expect(w73?.callout).toBe('Type one word in each box here.')
    expect(w73?.target).toEqual({ continue: 'continue-code' })
    expect(w73?.screens).toEqual(['continue'])
    const w74 = entryById('W74')
    expect(w74?.chip).toBe("My code won't work")
    expect(w74?.answer).toEqual(E)
    expect(w74?.callout).toBe('Check the marked boxes here.')
    expect(w74?.target).toEqual({ continue: 'continue-code' })
    expect(w74?.screens).toEqual(['continue'])
    expect(entryById('W50')?.answer).toEqual([
      'Type or paste the words of the code on your sheet, or choose Scan a code. You can also type the numbered values from "To continue on the website", or unlock an encrypted copy on your own device.',
    ])
    expect(entryById('W50')?.chip).toBe('How do I use my sheet here?')
  })
  test('W70 to W72 stay under More questions, while W73 and W74 are surfaced in Continue suggested four', () => {
    for (const screen of ['continue', 'picture', 'week-sheet', 'sheet', 'copy'] as const) {
      for (const id of ['W70', 'W71', 'W72']) expect(suggestedFor(screen), `${id} on ${screen}`).not.toContain(id)
    }
    expect(suggestedFor('continue')).toEqual(['W73', 'W74', 'W50', 'W02'])
    expect(chipsOf('continue')).toEqual(expect.arrayContaining(['W70', 'W73', 'W74']))
    expect(chipsOf('picture')).toContain('W70')
    expect(chipsOf('week-sheet')).toEqual(expect.arrayContaining(['W71', 'W72']))
    expect(chipsOf('sheet')).toEqual(expect.arrayContaining(['W71', 'W72']))
    expect(chipsOf('copy')).toContain('W72')
    expect(chipsOf('start')).not.toEqual(expect.arrayContaining(['W71']))
  })
})

describe('PA2 the limits and the words rules hold for the code, phone and PDF answers', () => {
  const five = ['W70', 'W71', 'W72', 'W73', 'W74'].map((id) => entryById(id))
  test('AN3 one to three lines each of at most 200 characters, a chip of at most 60 and a callout of at most 50', () => {
    for (const entry of five) {
      expect(entry, 'entry').toBeDefined()
      if (entry === undefined) continue
      expect(entry.answer.length, entry.id).toBeGreaterThanOrEqual(1)
      expect(entry.answer.length, entry.id).toBeLessThanOrEqual(3)
      for (const line of entry.answer) expect(line.length, entry.id).toBeLessThanOrEqual(200)
      expect(entry.chip.length, entry.id).toBeLessThanOrEqual(60)
      expect(entry.callout?.length ?? 0, entry.id).toBeLessThanOrEqual(50)
    }
  })
  test('ST1 the banned-phrase guard finds nothing, and no chip holds a word the guard answers', () => {
    for (const entry of five) {
      if (entry === undefined) continue
      for (const text of [entry.chip, ...entry.answer, ...(entry.callout === null ? [] : [entry.callout])]) {
        expect(findBannedPhrases(text), `${entry.id}: ${text}`).toEqual([])
      }
      expect(answerFor(entry.chip, 'continue').kind, entry.id).not.toBe('refusal')
    }
  })
  test('each name an answer lists is in its text, and no answer holds a figure, an address or a fee', () => {
    for (const entry of five) {
      if (entry === undefined) continue
      const text = [entry.chip, ...entry.answer].join(' ')
      for (const name of entry.names) expect(text, entry.id).toContain(name)
      expect(text, entry.id).not.toMatch(/\d|\$|http|www\.|\bfees?\b|\bdeadline\b/i)
    }
  })
})

describe('PA3 the targets are in the closed list, on the screens the answers use', () => {
  test('continue-scan is the Scan a code button of Continue, and the print buttons are on the screens W71 and W72 point at', () => {
    expect(TARGET_LIST.find((spec) => spec.id === 'continue-scan')?.screens).toEqual(['continue'])
    expect(targetOnScreen('continue-scan', 'continue')).toBe(true)
    expect(targetOnScreen('continue-scan', 'picture')).toBe(false)
    expect(MARKED_SCREENS).toContain('continue')
    const w70 = entryById('W70')
    const w71 = entryById('W71')
    const w72 = entryById('W72')
    expect(w70 && targetFor(w70, 'continue')).toBe('continue-scan')
    // The money picture has no fitting spotlight line for the code card's square, so its answer has no Show me.
    expect(w70 && targetFor(w70, 'picture')).toBeNull()
    expect(w70 && pointedScreens(w70)).toEqual(['continue'])
    expect(w71 && targetFor(w71, 'week-sheet')).toBe('sheet-print')
    expect(w71 && targetFor(w71, 'sheet')).toBe('sheet-print')
    expect(w72 && targetFor(w72, 'week-sheet')).toBe('sheet-print')
    expect(w72 && targetFor(w72, 'sheet')).toBe('sheet-print')
    expect(w72 && targetFor(w72, 'copy')).toBeNull()
  })
})

describe('PA4 typed questions find the answers', () => {
  test('how do i get this on my phone finds W70 on Continue, the picture and from the screens that lead there', () => {
    for (const screen of ['continue', 'picture', 'start', 'enter', 'week-sheet'] as const) {
      expect(entryOf('how do i get this on my phone', screen), screen).toBe('W70')
    }
    for (const typed of [
      'move my work to my phone',
      'can i transfer this to another device',
      'how do i scan a code',
      'qr',
    ]) {
      expect(entryOf(typed, 'continue'), typed).toBe('W70')
    }
  })
  test('can i save a pdf finds W71 on My week sheet and the sheet preview', () => {
    for (const screen of ['week-sheet', 'sheet', 'picture', 'start'] as const) {
      expect(entryOf('can i save a pdf', screen), screen).toBe('W71')
    }
    for (const typed of ['pdf', 'download', 'can i save it as a file', 'save as pdf']) {
      expect(entryOf(typed, 'week-sheet'), typed).toBe('W71')
      expect(entryOf(typed, 'sheet'), typed).toBe('W71')
    }
  })
  test('i have no printer and where can i print find W72 wherever printing comes up', () => {
    for (const screen of ['week-sheet', 'sheet', 'copy', 'picture'] as const) {
      expect(entryOf('i have no printer', screen), screen).toBe('W72')
      expect(entryOf('where can i print', screen), screen).toBe('W72')
    }
    for (const typed of ['is there a library that can print', 'can a librarian print this', 'print at the library']) {
      for (const screen of ['week-sheet', 'sheet', 'copy'] as const) {
        expect(entryOf(typed, screen), `${typed} on ${screen}`).toBe('W72')
      }
    }
  })
  test('the code grid is W73, troubleshooting is W74, the numbered values stay W50, and scanning is W70', () => {
    for (const typed of [
      'how do i use my code',
      'what do i do with my words',
      'does the word order matter',
      'what if there are no spaces',
      'how do i add another line',
      'more than six words',
      'how do i paste my code',
    ]) {
      expect(entryOf(typed, 'continue'), typed).toBe('W73')
    }
    for (const typed of [
      'trouble with my code',
      'my code is not working',
      'my code wont work',
      'line 2 check it',
      'not a code word',
      'line 2 does not match',
      'did you mean',
      'i made a typo in my code',
      'missing a word',
    ]) {
      expect(entryOf(typed, 'continue'), typed).toBe('W74')
    }
    expect(['W73', 'W50', 'W45']).toContain(entryOf('type the words from my sheet', 'continue'))
    expect(entryOf('numbered values', 'continue')).toBe('W50')
    expect(entryOf('scan a code', 'continue')).toBe('W70')
  })
  test('the five chips find themselves on each of their screens', () => {
    for (const id of ['W70', 'W71', 'W72', 'W73', 'W74']) {
      const entry = ENTRIES.find((held) => held.id === id)
      if (entry === undefined || entry.screens === 'any') throw new Error(`${id} is not an entry of named screens`)
      for (const screen of entry.screens) {
        expect(answerFor(entry.chip, screen), `${id} on ${screen}`).toMatchObject({ kind: 'entry', id })
      }
    }
  })
})

describe('PA5 the words of the four do not take other entries questions (review round 1, findings 1, 3 and 5)', () => {
  test('About keeps what words should i not type for W58', () => {
    for (const typed of [
      'what words should i not type',
      'which words should i not type',
      'what words can i not type',
      'what words not to type',
    ]) {
      expect(entryOf(typed, 'about'), typed).toBe('W58')
    }
  })
  test('Find food keeps its ZIP code questions for W55', () => {
    for (const typed of [
      'what code do i need',
      'what is the code for',
      'where do i type the code',
      'enter my code',
      'what code',
    ]) {
      expect(entryOf(typed, 'food'), typed).toBe('W55')
    }
    expect(entryOf('what is my zip code', 'food')).toBe('W55')
  })
  test('is my code saved still gets W02, the privacy answer, on every screen', () => {
    for (const screen of ['start', 'continue', 'picture', 'week-sheet', 'food', 'about'] as const) {
      expect(entryOf('is my code saved', screen), screen).toBe('W02')
    }
  })
  test('a loose word question is not answered by the code entry, and the picture square is not asked for in one word', () => {
    expect(entryOf('what does this word mean', 'start')).not.toBe('W73')
    expect(entryOf('what do these words mean', 'picture')).not.toBe('W73')
    expect(entryOf('what is the square', 'enter')).not.toBe('W73')
    expect(entryOf('what is the code', 'picture')).not.toBe('W73')
    expect(entryOf('what is the code', 'food')).not.toBe('W73')
  })
  test('privacy questions that hold the word words keep W02 and W47, and W04 keeps being stuck (review round 2, finding 1)', () => {
    for (const typed of ['are my words saved', 'is my word list saved']) {
      expect(entryOf(typed, 'continue'), typed).toBe('W02')
    }
    for (const screen of ['start', 'continue', 'picture', 'enter'] as const) {
      expect(entryOf('do you keep my words', screen), screen).toBe('W47')
    }
    for (const screen of ['start', 'enter', 'picture'] as const) {
      expect(entryOf('i lost my words', screen), screen).toBe('W04')
    }
    expect(entryOf('what words should i not type', 'continue')).toBe('W58')
  })
  test('will my phone keep it still reaches W47, at worst as the Did you mean, now W70 has no phrase for my phone (review round 2, finding 2)', () => {
    for (const screen of ['start', 'enter', 'picture', 'week-sheet', 'copy', 'continue'] as const) {
      const found = answerFor('will my phone keep it', screen)
      expect(found.kind, screen).toBe('entry')
      if (found.kind === 'entry') expect([found.id, found.alt], screen).toContain('W47')
    }
    // 'does my phone save it' holds two of the owner's words, phone and save, so W70 and W71 compete with W47 on the screens
    // that are not the sheet's or Continue's: that is held for the coordinator, and only these screens are pinned.
    for (const screen of ['week-sheet', 'sheet', 'continue'] as const) {
      const found = answerFor('does my phone save it', screen)
      expect(found.kind, screen).toBe('entry')
      if (found.kind === 'entry') expect([found.id, found.alt], screen).toContain('W47')
    }
  })
  test('the code entry is found by its own phrases only on Continue', () => {
    for (const typed of ['use my code', 'what do i do with my words']) {
      expect(entryOf(typed, 'continue'), typed).toBe('W73')
    }
  })
})

describe('PA6 single words on the four do not take other questions (the coordinator, after review round 2)', () => {
  const NOT: [string, WrenScreen, string][] = [
    ['move a cost', 'enter', 'W70'],
    ['how do i move a cost to another day', 'enter', 'W70'],
    ['how do i move to the next step', 'continue', 'W70'],
    ['how do i enter a bank transfer', 'continue', 'W70'],
    ['money transfer', 'picture', 'W70'],
    ['is my phone safe', 'start', 'W70'],
    ['does my phone save it', 'start', 'W70'],
    ['does my phone save it', 'start', 'W71'],
    ['does it save a file', 'week-sheet', 'W71'],
    ['does it save a file', 'start', 'W71'],
    ['will you save my answers', 'week-sheet', 'W71'],
    ['save my plan', 'sheet', 'W71'],
    ['is my file saved', 'week-sheet', 'W71'],
    ['delete the file', 'sheet', 'W71'],
    ['are the words from my sheet saved', 'continue', 'W73'],
    ['i lost the words from my sheet', 'continue', 'W73'],
    ['do you keep the words from my sheet', 'continue', 'W73'],
  ]
  for (const [typed, screen, id] of NOT) {
    test(`${typed} on ${screen} is not ${id}`, () => {
      expect(entryOf(typed, screen)).not.toBe(id)
    })
  }
  test('the questions the four are for still find them', () => {
    expect(entryOf('how do i get this on my phone', 'continue')).toBe('W70')
    expect(entryOf('how do i move my work to my phone', 'picture')).toBe('W70')
    expect(entryOf('can i continue on my phone', 'continue')).toBe('W70')
    expect(entryOf('how do i scan the qr code', 'continue')).toBe('W70')
    expect(entryOf('can i save a pdf', 'week-sheet')).toBe('W71')
    expect(entryOf('how do i save it as a pdf', 'sheet')).toBe('W71')
    expect(entryOf('i have no printer', 'week-sheet')).toBe('W72')
    expect(entryOf('where can i print', 'sheet')).toBe('W72')
    expect(entryOf('can i print at the library', 'copy')).toBe('W72')
    expect(entryOf('how do i use my code', 'continue')).toBe('W73')
  })
})
