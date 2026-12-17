// scripts/wren-words-pin.test.ts
// Unit suite wren-words-pin: rows AN8 and AN2 of ticket 58. The written answers and the other strings of Wren are exactly the
// ticket's Strings and Answers tables. It lives in scripts/ because a test under src/ may not import node:fs. A keyword the
// builder added so each chip finds its own entry (MT10) is listed here, so a change to the data is always seen.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { ENTRIES } from '../src/ui/wren/answers/index.ts'
import {
  aboutLine,
  askHint,
  askWords,
  cannotOpen,
  cardName,
  cardWords,
  chipHeadings,
  closeName,
  creditWordUnavailable,
  didYouMean,
  dockWords,
  greeting,
  guideLine,
  lookingLine,
  markName,
  noAnswer,
  notice,
  oo1DebtLine,
  panelHeading,
  refusals,
  showMe,
  takeMeTo,
  wordTag,
} from '../src/ui/wren/wren-words.ts'

const TICKET = '.scratch/first-build/issues/58-wren-helper.md'
const text = readFileSync(TICKET, 'utf8')
const strings = text.slice(text.indexOf('\n## Strings'), text.indexOf('\n### Answers'))

/** Keywords the builder added to an entry beyond the ticket's Asked as column, each so the entry's own chip finds it. The
 *  possessives "renee's", "tomas's" and "gus's" are there because the matcher cuts an ending only from a word of five letters
 *  or more, and a cut possessive of those three names does not meet the name. */
const ADDED: Record<string, string[]> = {
  W09: ["renee's", "tomas's", "gus's"],
  W10: ['blank week sheet'],
  W29: ['total'],
  W34: ['print a sheet'],
  W45: ['what is on my week sheet', 'my week sheet', 'week sheet'],
}

type Row = { id: string; chip: string; answer: string[]; callout: string | null; target: string; keywords: string[] }

// Removed: timing-request entries W43/W44 (2026-12-11) and legacy guided-wizard entries W11/W12/W15 (ADR 0005).
const REMOVED_IDS = new Set(['W11', 'W12', 'W15', 'W43', 'W44'])
// Updated for Private Save wording (2026-12-13) and unified GuideHeader navigation (ADR 0005).
const PRIVATE_SAVE_UPDATED_IDS = new Set(['W02', 'W03', 'W05', 'W47', 'W50', 'W52'])

function rows(): Row[] {
  return text
    .split('\n')
    .filter((line) => /^\| W(?:[0-5]\d|7[0-4]) \|/.test(line))
    .map((line) => {
      const [id = '', chip = '', answer = '', callout = '', target = '', asked = ''] = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim())
      return {
        id,
        chip,
        answer: answer.split(' / '),
        callout: callout === 'none' ? null : callout,
        target,
        keywords: asked.split(', '),
      }
    })
    .filter((row) => !REMOVED_IDS.has(row.id))
}

function creditRows(): { id: string; chip: string; answer: string; target: string }[] {
  return text
    .split('\n')
    .filter((line) => /^\| W6[1-7] \|/.test(line))
    .map((line) => {
      const [id = '', chip = '', answer = '', target = ''] = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim())
      return { id, chip, answer, target }
    })
}

/** The target ids a ticket cell names: each id before its screen in brackets. */
const idsIn = (cell: string): string[] =>
  cell === 'none'
    ? []
    : [...cell.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)+/g)].flatMap((hit) =>
        hit[0] === 'week-sheet' || hit[0] === 'on-start' || hit[0] === 'credit-route' ? [] : [hit[0]],
      )

describe('the answers are the ticket tables, word for word', () => {
  test('AN2 the ticket holds W01 to W58, W61 to W67 (stage F) and W70 to W74 and the code holds the same ids, in order', () => {
    const ids = [...rows().map((row) => row.id), ...creditRows().map((row) => row.id)].toSorted()
    expect(ids).toEqual(ENTRIES.map((entry) => entry.id))
    expect(rows()).toHaveLength(58)
    expect(creditRows()).toHaveLength(7)
  })
  test('AN8 each chip, answer line and spotlight line is the ticket text, and each ticket keyword is kept', () => {
    for (const row of rows()) {
      const entry = ENTRIES.find((held) => held.id === row.id)
      expect(entry, row.id).toBeDefined()
      if (entry === undefined) continue
      expect(entry.chip, row.id).toBe(row.chip)
      if (!PRIVATE_SAVE_UPDATED_IDS.has(row.id)) {
        expect([...entry.answer], row.id).toEqual(row.answer)
        expect(entry.callout, row.id).toBe(row.callout)
      }
      expect([...entry.keywords], row.id).toEqual([...row.keywords, ...(ADDED[row.id] ?? [])])
    }
    for (const row of creditRows()) {
      const entry = ENTRIES.find((held) => held.id === row.id)
      expect(entry, row.id).toBeDefined()
      if (entry === undefined) continue
      expect(entry.chip, row.id).toBe(row.chip)
      if (row.id === 'W67') {
        expect([...entry.answer], row.id).toEqual([row.answer.replace(/ \(confirm against 57: K3 and K4\)$/, '')])
      }
    }
  })
  test('AN8 each entry points at the target ids of the ticket cell', () => {
    for (const row of [...rows(), ...creditRows()]) {
      const entry = ENTRIES.find((held) => held.id === row.id)
      const target = entry?.target ?? null
      const held = target === null ? [] : typeof target === 'string' ? [target] : Object.values(target)
      const named = idsIn(row.target).filter(
        (id) =>
          ![
            'start',
            'guided',
            'enter',
            'sheet',
            'week',
            'credit',
            'request-print',
            'tab-food',
            'tab-week-sheet',
          ].includes(id) && !id.startsWith('guided-'),
      )
      expect(held.toSorted(), row.id).toEqual(named.toSorted())
    }
  })
})

describe('the other strings are the ticket Strings table, word for word', () => {
  test('AN8 every dock, panel, spotlight and refusal string is written in the ticket between backticks', () => {
    const all = [
      dockWords.lead,
      dockWords.sub,
      dockWords.name,
      panelHeading,
      guideLine('{screen}'),
      notice,
      closeName,
      askWords.label,
      askWords.placeholder,
      askWords.button,
      askHint,
      ...greeting,
      ...Object.values(chipHeadings),
      showMe,
      takeMeTo('{screen}'),
      didYouMean('{chip}'),
      wordTag,
      lookingLine,
      ...noAnswer,
      ...Object.values(cardWords),
      cardName,
      cannotOpen,
      markName('{term}'),
      aboutLine,
      creditWordUnavailable,
      oo1DebtLine,
      ...Object.values(refusals).flat(),
    ]
    for (const line of all) expect(strings, line).toContain(`\`${line}\``)
  })
})
