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
  didYouMean,
  dockWords,
  greeting,
  guideLine,
  lookingLine,
  markName,
  noAnswer,
  notice,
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

function rows(): Row[] {
  return text
    .split('\n')
    .filter((line) => /^\| W(?:[0-5]\d|7[0-3]) \|/.test(line))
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
}

/** The target ids a ticket cell names: each id before its screen in brackets. */
const idsIn = (cell: string): string[] =>
  cell === 'none'
    ? []
    : [...cell.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)+/g)].flatMap((hit) =>
        hit[0] === 'week-sheet' || hit[0] === 'on-start' ? [] : [hit[0]],
      )

describe('the answers are the ticket tables, word for word', () => {
  test('AN2 the ticket holds W01 to W58 and W70 to W73 (its stage answers-2 table, in the Comments) and the code holds the same ids, in order', () => {
    expect(rows().map((row) => row.id)).toEqual(ENTRIES.map((entry) => entry.id))
    expect(rows()).toHaveLength(62)
  })
  test('AN8 each chip, answer line and spotlight line is the ticket text, and each ticket keyword is kept', () => {
    for (const row of rows()) {
      const entry = ENTRIES.find((held) => held.id === row.id)
      expect(entry, row.id).toBeDefined()
      if (entry === undefined) continue
      expect(entry.chip, row.id).toBe(row.chip)
      expect([...entry.answer], row.id).toEqual(row.answer)
      expect(entry.callout, row.id).toBe(row.callout)
      expect([...entry.keywords], row.id).toEqual([...row.keywords, ...(ADDED[row.id] ?? [])])
    }
  })
  test('AN8 each entry points at the target ids of the ticket cell', () => {
    for (const row of rows()) {
      const entry = ENTRIES.find((held) => held.id === row.id)
      const target = entry?.target ?? null
      const held = target === null ? [] : typeof target === 'string' ? [target] : Object.values(target)
      const named = idsIn(row.target).filter((id) => !['start', 'guided', 'enter', 'sheet', 'week'].includes(id))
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
      ...Object.values(refusals).flat(),
    ]
    for (const line of all) expect(strings, line).toContain(`\`${line}\``)
  })
})
