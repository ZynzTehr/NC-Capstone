// Unit suite resume-text: rows RP1 to RP13 of ticket 60, and the chips of decision 9. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, noorExampleSession, reneeExampleSession } from './fixtures'
import {
  checkWordOf,
  dataWordsOf,
  encodeResume,
  headerOf,
  resumeWord,
  resumeWordNumber,
  wordsOfStream,
  resumeStream,
  DATA_PER_LINE,
  WORDS_PER_LINE,
} from './resume-code'
import { analyse, nearestWords, readTyped, replaceWord, SUGGEST_FOR, type Analysis } from './resume-text'
import { RESUME_WORDS } from './resume-words'
import { toReturnValues } from './return-values'
import type { ReturnValues } from './return-values'
import type { ExampleId, Session } from './types'

const wordsOf = (session: Session, fictional: ExampleId): string[] => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  const code = encodeResume(values, fictional)
  if (!code.ok) throw new Error(code.reason)
  return code.words
}
const other = (word: string | undefined, by: number): string =>
  RESUME_WORDS[(RESUME_WORDS.indexOf(word ?? '') + by) % 1024] ?? ''
const dana = wordsOf(danaExampleSession, 'dana')
const renee = wordsOf(reneeExampleSession, 'renee')
/** A code whose last line is short by one word (five): since the mark became 4 bits Renee's is two whole lines. */
const noor = wordsOf(noorExampleSession, 'noor')
const danaValues: ReturnValues | null = toReturnValues(danaExampleSession)
const lineText = (words: readonly string[], join = ' '): string[] => {
  const lines: string[] = []
  for (let at = 0; at < words.length; at += WORDS_PER_LINE) lines.push(words.slice(at, at + WORDS_PER_LINE).join(join))
  return lines
}
const isRead = (analysis: Analysis, values: ReturnValues | null, fictional: ExampleId): void => {
  expect(analysis.outcome.kind).toBe('read')
  if (analysis.outcome.kind !== 'read') return
  expect(analysis.outcome.values).toEqual({ ...values, countedTime: null })
  expect(analysis.outcome.fictional).toBe(fictional)
}
const numbersOf = (words: readonly string[]): number[] => words.map((word) => resumeWordNumber(word) ?? 0)
/** The numbers with every check word made right again, for a code of `data` data words. */
const withChecks = (numbers: number[], data: number): number[] => {
  const out = [...numbers]
  const lines = Math.ceil(data / DATA_PER_LINE)
  for (let line = 1; line <= lines; line++) {
    const own = line < lines ? DATA_PER_LINE : data - (lines - 1) * DATA_PER_LINE
    const at = (line - 1) * WORDS_PER_LINE
    out[at + own] = checkWordOf(out.slice(at, at + own), line, data)
  }
  return out
}
/** Dana's values with eight more costs: a longer code, the last line short. */
const bigWords = (): string[] => {
  const values = danaValues
  if (values === null) throw new Error('no values')
  const costs = Array.from({ length: 8 }, (_entry, at) => {
    const found = values.costs[at % values.costs.length]
    if (found === undefined) throw new Error('no cost')
    return { ...found, line: 9 + values.costs.length + at }
  })
  const code = encodeResume({ ...values, costs: [...values.costs, ...costs] }, 'dana')
  if (!code.ok) throw new Error(code.reason)
  return code.words
}

describe('typing and pasting', () => {
  test("RP1: Dana's words in capitals, two spaces apart, a comma after each, a line break every sixth", () => {
    const text = lineText(
      dana
        .map((word) => word.toUpperCase() + ',')
        .join('  ')
        .split('  ')
        .filter(Boolean),
    ).join('\n')
    isRead(analyse(text), danaValues, 'dana')
  })

  test('RP2: words pasted with line numbers, from the card and from the plain-text view, are read', () => {
    const card = lineText(dana)
      .map((line, at) => `${at + 1} ${line}`)
      .join('\n')
    isRead(analyse(card), danaValues, 'dana')
    const sheet = lineText(dana)
      .map((line, at) => `Line ${at + 1}: ${line}`)
      .join('\n')
    isRead(analyse(sheet), danaValues, 'dana')
    expect(readTyped('Line 1: frame millpond').map((word) => word.text)).toEqual(['frame', 'millpond'])
    expect(readTyped('Lines of words: line one').map((word) => word.text)).toEqual([
      'lines',
      'of',
      'words',
      'line',
      'one',
    ])
  })

  test('RP3: words joined by dashes, tabs or an em dash, with a full stop at the end, are read', () => {
    isRead(analyse(dana.join('-') + '.'), danaValues, 'dana')
    isRead(analyse(dana.join('\t')), danaValues, 'dana')
    isRead(analyse(dana.join(' — ')), danaValues, 'dana')
  })

  test('RP4: a word with a typo is pointed at, with the nearest code words, nearest first', () => {
    expect(nearestWords('baana')[0]).toBe('banana')
    const words = [...dana]
    words[7] = 'baana'
    const analysis = analyse(words.join(' '))
    expect(analysis.outcome).toMatchObject({ kind: 'unlisted' })
    if (analysis.outcome.kind !== 'unlisted') return
    expect(analysis.outcome.marks).toHaveLength(1)
    const [mark] = analysis.outcome.marks
    expect(mark).toMatchObject({ line: 2, place: 2 })
    expect(mark?.near?.[0]).toBe('banana')
    expect(mark?.near?.length).toBeLessThanOrEqual(3)
    expect(analysis.words[7]).toMatchObject({ text: 'baana', listed: false })
  })

  test('RP5: a word with no close code word has no suggestion', () => {
    const analysis = analyse(['frame', 'zzzzzz'].join(' '))
    expect(analysis.outcome).toMatchObject({ kind: 'unlisted', marks: [{ line: 1, place: 2, near: [] }] })
  })

  test('RP6: two words not on the list are both marked', () => {
    const words = [...dana]
    words[1] = 'qzxwv'
    words[9] = 'plumek'
    const analysis = analyse(words.join(' '))
    expect(analysis.outcome.kind).toBe('unlisted')
    if (analysis.outcome.kind !== 'unlisted') return
    expect(analysis.outcome.marks.map((mark) => [mark.line, mark.place])).toEqual([
      [1, 2],
      [2, 4],
    ])
  })

  test('RP7: a word with an accent that is not on the list is not a code word', () => {
    expect(analyse('café banyan dogwood jonquil').outcome.kind).toBe('unlisted')
    expect(analyse('café banyan dogwood jonquil').outcome.kind).toBe('unlisted')
  })

  test('RP8: the words on one line, or five to a line, are cut into lines of six by their order', () => {
    isRead(analyse(dana.join(' ')), danaValues, 'dana')
    const five: string[] = []
    for (let at = 0; at < dana.length; at += 5) five.push(dana.slice(at, at + 5).join(' '))
    isRead(analyse(five.join('\n')), danaValues, 'dana')
  })

  test('RP9: nothing, or only spaces, digits and commas, is an empty box', () => {
    expect(analyse('').outcome).toEqual({ kind: 'empty' })
    expect(analyse('  12, 3 \n 456 ,').outcome).toEqual({ kind: 'empty' })
  })

  test('RP10: a suggestion replaces the typed word and the text reads again', () => {
    const typed = [...dana]
    const first = dana[0] ?? ''
    typed[0] = first.slice(0, -1)
    const text = typed.join(' ')
    const analysis = analyse(text)
    expect(analysis.outcome.kind).toBe('unlisted')
    if (analysis.outcome.kind !== 'unlisted') return
    const [mark] = analysis.outcome.marks
    expect(mark?.near).toContain(first)
    if (mark === undefined) return
    const fixed = replaceWord(text, mark.start, mark.end, first)
    isRead(analyse(fixed), danaValues, 'dana')
  })

  test('RP11: no message holds a typed word: the outcome has only numbers and code words', () => {
    const junk = ['qzxwv', 'plumek', 'zzzzzz', 'xkcdq']
    for (const word of junk) {
      const found = analyse(['banyan', word, 'jonquil', 'nutria', 'papyrus'].join(' '))
      expect(JSON.stringify(found.outcome)).not.toContain(word)
      if (found.outcome.kind === 'unlisted') {
        for (const mark of found.outcome.marks) for (const near of mark.near ?? []) expect(RESUME_WORDS).toContain(near)
      }
    }
    const wrong = [...dana]
    wrong[9] = RESUME_WORDS[(RESUME_WORDS.indexOf(wrong[9] ?? '') + 7) % 1024] ?? ''
    expect(analyse(wrong.join(' ')).outcome).toEqual({ kind: 'oneLine', line: 2 })
    const many = analyse(dana.slice(0, 12).join(' ')).outcome
    expect(Object.values(many).every((value) => typeof value === 'number' || typeof value === 'string')).toBe(true)
  })

  test('RP12: a text of 5,000 letters is judged quickly, reaches R42 or R33 and never throws', () => {
    const started = performance.now()
    const one = analyse('a'.repeat(5000))
    // Dana's whole code followed by listed words up to 5,000 letters: more words than the code has (R42).
    const extra: string[] = [...dana]
    let letters = dana.join('').length
    for (let at = 0; letters < 5000; at++) {
      const word = RESUME_WORDS[(at * 37) % 1024] ?? ''
      extra.push(word)
      letters += word.length
    }
    const many = analyse(extra.join(' '))
    const elapsed = performance.now() - started
    expect(elapsed).toBeLessThan(50)
    expect(one.outcome.kind).toBe('unlisted')
    expect(many.outcome).toEqual({ kind: 'more', total: 3 })
  })

  test('RP12: a pasted page with hundreds of words not on the list is marked once and gives no buttons, quickly', () => {
    const page = Array.from({ length: 600 }, (_, at) => `plumek${'xyz'.charAt(at % 3)}${at}q`).join(' ')
    const prose = 'The usable money in the first week is shown on one page with a count of the days left. '.repeat(30)
    for (const text of [page, prose, `${dana.join(' ')}\n${prose}`]) {
      const started = performance.now()
      const found = analyse(text)
      expect(performance.now() - started).toBeLessThan(50)
      expect(found.outcome.kind).toBe('unlisted')
      if (found.outcome.kind !== 'unlisted') continue
      expect(found.outcome.marks.length).toBeGreaterThan(SUGGEST_FOR)
      for (const mark of found.outcome.marks) expect(mark.near).toBeNull()
    }
  })

  test('suggestions are given for up to SUGGEST_FOR unlisted words, quickly, and for no more', () => {
    const slips = Array.from({ length: SUGGEST_FOR }, () => 'baana')
    const started = performance.now()
    const some = analyse(dana.map((word, at) => (at < SUGGEST_FOR ? 'baana' : word)).join(' ')).outcome
    expect(performance.now() - started).toBeLessThan(50)
    const more = analyse([...slips, 'banan'].join(' ')).outcome
    if (some.kind !== 'unlisted' || more.kind !== 'unlisted') throw new Error('expected unlisted')
    expect(some.marks).toHaveLength(SUGGEST_FOR)
    expect(some.marks.every((mark) => mark.near !== null && mark.near[0] === 'banana')).toBe(true)
    expect(more.marks).toHaveLength(SUGGEST_FOR + 1)
    expect(more.marks.every((mark) => mark.near === null)).toBe(true)
  })

  test('RP13: the order of decision 9', () => {
    const words = [...dana]
    // an unlisted word and a wrong line: the unlisted word first.
    const both = [...words]
    both[1] = 'zzzzzz'
    both[9] = RESUME_WORDS[(RESUME_WORDS.indexOf(both[9] ?? '') + 1) % 1024] ?? ''
    expect(analyse(both.join(' ')).outcome.kind).toBe('unlisted')
    // a wrong line 1 and a missing middle line: line 1 first.
    const numbers = numbersOf(words)
    const noMiddle = numbers.filter((_, at) => Math.floor(at / WORDS_PER_LINE) !== 1)
    noMiddle[2] = ((noMiddle[2] ?? 0) + 1) % 1024
    expect(analyse(noMiddle.map(resumeWord).join(' ')).outcome.kind).toBe('firstLine')
    // a version 0 code with a missing line: the version first.
    const early = [...numbers]
    early[0] = headerOf(numbers[0] ?? 0).count
    const checked = withChecks(early, dataWordsOf(numbers)).slice(0, early.length - WORDS_PER_LINE)
    expect(analyse(checked.map(resumeWord).join(' ')).outcome.kind).toBe('earlier')
  })
})

describe('the chips and the messages', () => {
  test('a typo in line 2 leaves the other whole lines judged, and the line with the typo not judged', () => {
    const typo = [...dana]
    typo[10] = 'grwo'
    const found = analyse(typo.join(' '))
    expect(found.outcome.kind).toBe('unlisted')
    expect(found.chips.map((chip) => chip.state)).toEqual(['matches', 'open', 'matches'])
  })

  test('a wrong real word in line 2 is the only line named, and the other chips match', () => {
    const wrong = [...dana]
    wrong[9] = RESUME_WORDS[(RESUME_WORDS.indexOf(wrong[9] ?? '') + 11) % 1024] ?? ''
    const found = analyse(wrong.join(' '))
    expect(found.outcome).toEqual({ kind: 'oneLine', line: 2 })
    expect(found.chips.map((chip) => chip.state)).toEqual(['matches', 'check', 'matches'])
  })

  test('two wrong lines are named together', () => {
    const wrong = [...dana]
    wrong[9] = RESUME_WORDS[(RESUME_WORDS.indexOf(wrong[9] ?? '') + 11) % 1024] ?? ''
    wrong[15] = RESUME_WORDS[(RESUME_WORDS.indexOf(wrong[15] ?? '') + 5) % 1024] ?? ''
    expect(analyse(wrong.join(' ')).outcome).toEqual({ kind: 'someLines', lines: [2, 3] })
  })

  test('the last line left off, and a short last line, counted against the six words of a whole line', () => {
    expect(analyse(dana.slice(0, 12).join(' ')).outcome).toEqual({ kind: 'fewer', total: 3, have: 2, from: 3 })
    expect(analyse(dana.slice(0, 13).join(' ')).outcome).toEqual({ kind: 'shortLine', line: 3, have: 1, need: 6 })
    const short = analyse(dana.slice(0, 17).join(' '))
    expect(short.outcome).toEqual({ kind: 'shortLine', line: 3, have: 5, need: 6 })
    expect(short.chips.at(-1)).toEqual({ line: 3, state: 'short', have: 5, need: 6 })
  })

  test("Noor's last line has five words, so it is short at four and a sixth word is one too many", () => {
    expect(noor).toHaveLength(17)
    const four = analyse(noor.slice(0, 16).join(' '))
    expect(four.outcome).toEqual({ kind: 'shortLine', line: 3, have: 4, need: 5 })
    expect(four.chips).toEqual([
      { line: 1, state: 'matches', have: 6, need: 6 },
      { line: 2, state: 'matches', have: 6, need: 6 },
      { line: 3, state: 'short', have: 4, need: 5 },
    ])
    const whole = analyse(noor.join(' '))
    expect(whole.chips).toEqual([
      { line: 1, state: 'matches', have: 6, need: 6 },
      { line: 2, state: 'matches', have: 6, need: 6 },
      { line: 3, state: 'matches', have: 5, need: 5 },
    ])
    const extra = analyse([...noor, RESUME_WORDS[0] ?? ''].join(' '))
    expect(extra.outcome).toEqual({ kind: 'more', total: 3 })
    expect(extra.chips.at(-1)).toEqual({ line: 3, state: 'matches', have: 6, need: 5 })
  })

  test("Noor's whole short last line is never called short while line 1 does not check (it is open)", () => {
    const cases: [string, string[]][] = [
      ['a word not on the list in line 1', noor.map((word, at) => (at === 2 ? `${word}x` : word))],
      ['another listed word in line 1', noor.map((word, at) => (at === 2 ? other(word, 7) : word))],
      ['another listed word as the header', noor.map((word, at) => (at === 0 ? other(word, 3) : word))],
    ]
    for (const [name, words] of cases) {
      const found = analyse(words.join(' '))
      const last = found.chips.at(-1)
      expect(last, name).toEqual({ line: 3, state: 'open', have: 5, need: 6 })
      expect(found.chips[0]?.state, name).not.toBe('matches')
    }
    const first = analyse(noor.map((word, at) => (at === 2 ? other(word, 7) : word)).join(' '))
    expect(first.outcome).toEqual({ kind: 'firstLine' })
    const short = analyse(
      noor
        .slice(0, 15)
        .map((word, at) => (at === 2 ? other(word, 7) : word))
        .join(' '),
    )
    expect(short.chips.at(-1)?.state).toBe('open')
    expect(analyse(noor.slice(0, 4).join(' ')).chips).toEqual([{ line: 1, state: 'short', have: 4, need: 6 }])
  })

  test('a long code: every chip matches, the last line is short at its own size, and a missing middle line is found', () => {
    const big = bigWords()
    const lines = Math.ceil(big.length / WORDS_PER_LINE)
    expect(lines).toBeGreaterThanOrEqual(5)
    const found = analyse(big.join(' '))
    expect(found.outcome.kind).toBe('read')
    expect(found.chips.map((chip) => chip.state)).toEqual(Array.from({ length: lines }, () => 'matches'))
    const lastWords = big.length - (lines - 1) * WORDS_PER_LINE
    const cut = analyse(big.slice(0, big.length - 1).join(' '))
    expect(cut.outcome).toEqual({ kind: 'shortLine', line: lines, have: lastWords - 1, need: lastWords })
    expect(cut.chips.at(-1)).toEqual({ line: lines, state: 'short', have: lastWords - 1, need: lastWords })
    const noMiddle = analyse(big.filter((_, at) => Math.floor(at / WORDS_PER_LINE) !== 2).join(' '))
    expect(noMiddle.outcome.kind).toBe('fewer')
  })

  test('fewer than six words is a short first line', () => {
    expect(analyse('banyan dogwood').outcome).toEqual({ kind: 'shortLine', line: 1, have: 2, need: 6 })
    expect(analyse(dana.slice(0, 5).join(' ')).outcome).toEqual({ kind: 'shortLine', line: 1, have: 5, need: 6 })
  })

  test("Renee's words read as Renee's values, marked renee", () => {
    isRead(analyse(renee.join(' ')), toReturnValues(reneeExampleSession), 'renee')
  })

  test('a changed line 1 judges no other line', () => {
    const wrong = [...dana]
    wrong[1] = RESUME_WORDS[(RESUME_WORDS.indexOf(wrong[1] ?? '') + 3) % 1024] ?? ''
    const found = analyse(wrong.join(' '))
    expect(found.outcome).toEqual({ kind: 'firstLine' })
    expect(found.chips.map((chip) => chip.state)).toEqual(['check', 'open', 'open'])
  })

  test('numbers of the stream round trip through words', () => {
    expect(wordsOfStream(resumeStream(dana))).toEqual(dana)
  })
})
