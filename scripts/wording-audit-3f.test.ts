// scripts/wording-audit-3f.test.ts
// Unit rows of ticket 61, stage 3f: the wording audit's fixes the owner chose on 2026-12-08 (ticket 35, "The owner's answers
// before Gate 3", item 4). Each row names the audit card (F01 to F29), reads the file that holds the string, and checks
// that the new text is there and the old text is gone. The word tables are also imported where they are exported, so the
// text a person reads is checked and not only the source. It lives in scripts/ because a test under src/ may not import node:fs.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../src/packages/content/banned-phrases.ts'
import {
  releaseCardHeading,
  releaseCardLine,
  tierHeadingMaintained,
  unknownLine,
} from '../src/packages/content/strings.ts'
import { foodHelpHintWords } from '../src/packages/content/food-help-hint.ts'
import { creditRouteWords } from '../src/packages/content/credit-strings.ts'
import { zipFieldHint } from '../src/packages/content/strings.ts'
import { errorSummary, MESSAGE_GENERIC } from '../src/ui/screens/enter/entry-form.ts'
import { CHOOSE_ALL, SKIP } from '../src/ui/screens/guided/guided-words.ts'
import { recordWords } from '../src/ui/screens/record/record-words.ts'
import { updateWords } from '../src/ui/screens/update/update-words.ts'
import { codeWords } from '../src/ui/screens/continue/code-words.ts'
import { continueWords } from '../src/ui/screens/continue/continue-words.ts'
import { planWeeksNotice } from '../src/ui/screens/week-sheet/section-options.ts'
import { ENTRIES } from '../src/ui/wren/answers/index.ts'

const read = (path: string): string => readFileSync(path, 'utf8')

/** One row of the stage: the card, the file that holds the string, the text now, and the text it replaced. */
type Row = { card: string; file: string; now: string; was: string }

const ROWS: Row[] = [
  {
    card: 'F07',
    file: 'src/ui/screens/enter/enter.tsx',
    now: 'Check what you have. If you don’t know a balance, choose “Not sure.” Enter 0 only if you know it’s zero.',
    was: "What you have now and what you must pay. Not sure? Choose I don't know.",
  },
  {
    card: 'F08',
    file: 'src/ui/screens/enter/enter.tsx',
    now: 'Also add <small>(optional)</small>: time I counted, pay I expect, cash I took out',
    was: 'Also note down <small>optional</small>',
  },
  {
    card: 'F09',
    file: 'src/ui/screens/enter/enter.tsx',
    now: 'Do my cash and card amounts above already include this withdrawal?',
    was: 'Do the balances above already include this withdrawal?',
  },
  {
    card: 'F04',
    file: 'src/ui/screens/guided/guided.tsx',
    now: 'Your money picture could not be made. Check your answers on each step and try again.',
    was: 'This could not be saved. Check the form and try again.',
  },
  {
    card: 'F06',
    file: 'src/ui/screens/enter/enter.tsx',
    now: 'This did not work. Check the form and try again.',
    was: 'This could not be saved. Check the form and try again.',
  },
  {
    card: 'F13',
    file: 'src/ui/screens/money/money-dialogs.tsx',
    now: 'See the official ways to apply for food assistance. This step asks no money questions.',
    was: 'Official ways to apply for food assistance. No money questions.',
  },
  {
    card: 'F20',
    file: 'src/ui/screens/week-sheet/week-sheet.tsx',
    now: 'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.',
    was: 'If nothing printed, copy the boxed lines by hand. Your work is still here.',
  },
  {
    card: 'F20',
    file: 'src/ui/screens/preview/preview.tsx',
    now: 'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.',
    was: 'If nothing printed, copy the boxed lines by hand. Your work is still here.',
  },
  {
    card: 'saved to kept',
    file: 'src/ui/screens/about/about.tsx',
    now: 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device. Nothing is sent anywhere.',
    was: "What you type stays in this browser tab's memory. It is not saved and it is not sent anywhere.",
  },
]

describe('the rows that read the source of a screen', () => {
  for (const row of ROWS) {
    test(`${row.card} ${row.file}: the new text is in, the old text is out`, () => {
      const text = read(row.file)
      expect(text).toContain(row.now)
      expect(text).not.toContain(row.was)
    })
  }
})

const entry = (
  id: string,
): { chip: string; answer: readonly string[]; callout: string | null; names: readonly string[] } => {
  const found = ENTRIES.find((held) => held.id === id)
  if (found === undefined) throw new Error(`no entry ${id}`)
  return found
}

describe('the word tables, word for word', () => {
  test('F01 the skip button and the answer that names it', () => {
    expect(SKIP).toBe('Skip the questions and enter my money')
    expect(entry('W12').answer).toEqual(['Yes. Skip the questions and enter my money opens the full form instead.'])
    expect(entry('W12').names).toEqual(['Skip the questions and enter my money'])
  })
  test('F02 the legend of the options row', () => {
    expect(CHOOSE_ALL).toBe('Pick each one that applies, then fill it in.')
  })
  test('F03 the error summary says nothing is kept yet, on Enter, Update and the guided start', () => {
    expect(errorSummary(1)).toBe('1 thing to fix. Nothing is kept yet.')
    expect(errorSummary(3)).toBe('3 things to fix. Nothing is kept yet.')
  })
  test('F06 the generic error says "This did not work" on every screen that had "This could not be saved"', () => {
    expect(MESSAGE_GENERIC).toBe('This did not work. Check this part and try again.')
    expect(recordWords.formError).toBe('This did not work. Check the form and try again.')
    expect(updateWords.saveFailed).toBe('This did not work. Check the form and try again.')
    expect(continueWords.saveFailed).toBe('This did not work. Check the form and try again.')
  })
  test('F10 and F11 the Update screen', () => {
    expect(updateWords.sameDayLegend('$50', 'Day 3, Thu Dec 3')).toBe(
      'Do my cash and card amounts above already include the withdrawal of $50 on Day 3, Thu Dec 3?',
    )
    expect(updateWords.payStep).toBe(
      'Ask my employer how I will be paid and the first day I can use the money. Pay from before this count is not added again. If pay did not come, choose Change my costs, then under Pay I expect choose Remove expected pay or change its day.',
    )
    expect(updateWords.changeCosts).toBe('Change my costs')
  })
  test("F12 the record screen: the button is the audit's; the status lines stay as they were (held for the owner)", () => {
    expect(recordWords.save).toBe('Write this record down')
    expect(recordWords.saved(1)).toBe('Record 1 saved.')
    expect(recordWords.full).toBe('Six records are saved. Remove one to add another.')
  })
  test('F19 the plan-over-six-weeks notice names the tick boxes', () => {
    expect(planWeeksNotice).toBeTypeOf('function')
    expect(read('src/ui/screens/week-sheet/section-options.ts')).toContain(
      'To print fewer pages, untick Costs and the calendar.',
    )
  })
  test('F23 to F26 the Food screen', () => {
    expect(tierHeadingMaintained).toBe('Checked steps for applying')
    expect(releaseCardHeading).toBe('Your release card is separate from food assistance')
    expect(releaseCardLine).toBe(
      'This list is only for food assistance. For card fees, check your own card and its agreement.',
    )
    expect(unknownLine).toBe(
      'This page covers California only. Choose your county from the list above to see the ways to apply. Living somewhere else? Use Choose a different place.',
    )
  })
  test('F14 the CalFresh line is two sentences, with the same figure, source and date', () => {
    expect(foodHelpHintWords.incomeUnder).toBe(
      'From what you entered, your expected income this month is under the CalFresh limit for one person. The limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).',
    )
  })
  test('F27 and F28 Continue', () => {
    expect(continueWords.blocked).toBe(
      'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
    )
    expect(continueWords.intro1).toBe(
      'Or type the numbered values from the box "To continue on the website" on my sheet. Nothing is kept on this device.',
    )
  })
  test('F21, F22: Wren says the words of the code and Scan a code (W08, a held medium card, is as it was)', () => {
    expect(entry('W47').answer).toEqual([
      'Bring your sheet back, open Continue my work, and type the words of its code, choose Scan a code, or type its numbered values. On your own device, you can also unlock an encrypted copy.',
    ])
    expect(entry('W50').answer).toEqual([
      'Type or paste the words of the code on your sheet, or choose Scan a code. You can also type the numbered values from "To continue on the website", or unlock an encrypted copy on your own device.',
    ])
    expect(entry('W08').answer[0]).toBe(
      'If you have a sheet this site printed for you, type its numbered values in here. The page then picks up where the sheet left off.',
    )
    expect(entry('W73').answer).toEqual([
      'Put one word in each box in order, six words to a line. Press Space or Enter to move to the next box, or paste your whole code into the first box.',
      'Choose Add another line if your code has more than six words. Once the first line matches, the rest of the lines open on their own.',
      'Capital letters do not matter, and you can choose Scan a code to read the square instead.',
    ])
    expect(entry('W74').answer).toEqual([
      'The last word of each line checks that line. If a line says check it, compare its six boxes with your sheet in order from left to right.',
      'If a word says not a code word, look for a Did you mean button below the boxes or check its spelling on your sheet.',
      'If a line is missing, choose Add another line. You can also choose Scan a code or type the numbered values below.',
    ])
  })
  test('saved to kept: the other places', () => {
    expect(entry('W05').answer[1]).toBe(
      'Print your sheet on paper, or choose Save options on your own device to keep an encrypted copy.',
    )
    expect(entry('W34').answer[1]).toBe('Nothing is kept here, so the paper is how you come back.')
    expect(entry('W39').answer[1]).toBe('This count replaces your last one. Nothing is kept on this device.')
    expect(updateWords.intro).toBe(
      "Type what I have now. Leave a box blank, or choose I don't know, when I am not sure. Nothing is kept on this device.",
    )
    expect(codeWords.intro).toBe(
      'Type or paste the words from my sheet, one word in each box, or choose Scan a code to read the square. Capital letters do not matter. Nothing is kept on this device.',
    )
    expect(zipFieldHint).toBe('Stays on this device. Nothing is kept or sent.')
    expect(creditRouteWords.listNote).toBe('Only the steps for your answer are shown. Nothing here is kept.')
  })
  test('every new or changed string has no banned phrase', () => {
    const texts = [
      SKIP,
      CHOOSE_ALL,
      errorSummary(1),
      errorSummary(3),
      MESSAGE_GENERIC,
      recordWords.formError,
      recordWords.save,
      updateWords.saveFailed,
      updateWords.payStep,
      updateWords.intro,
      updateWords.sameDayLegend('$50', 'Day 3, Thu Dec 3'),
      continueWords.blocked,
      continueWords.intro1,
      continueWords.saveFailed,
      codeWords.intro,
      tierHeadingMaintained,
      releaseCardHeading,
      releaseCardLine,
      unknownLine,
      foodHelpHintWords.incomeUnder,
      zipFieldHint,
      creditRouteWords.listNote,
      ...ROWS.map((row) => row.now),
      ...['W05', 'W12', 'W34', 'W39', 'W47', 'W50', 'W73', 'W74'].flatMap((id) => [
        ...entry(id).answer,
        entry(id).chip,
      ]),
    ]
    for (const text of texts) expect(findBannedPhrases(text), text).toEqual([])
  })
})

/** Every file of src that a person's words can sit in: not a test, not a style sheet. */
function sourceFiles(dir: string): string[] {
  // One listing with the kind of each entry, and no file the planted-violations test writes and deletes while this runs (zz-planted),
  // so a file that is gone before it is read cannot fail the sweep.
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name)
    if (item.isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx)$/.test(item.name) && !/\.(test|spec)\./.test(item.name) && !item.name.startsWith('zz-planted')
      ? [path]
      : []
  })
}

/** The quoted pieces of a line of code, with comment lines left out. */
function literals(line: string): string[] {
  const trimmed = line.trim()
  if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return []
  return [...line.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((hit) =>
    (hit[1] ?? hit[2] ?? hit[3] ?? '').replace(/\$\{[^}]*\}/g, ''),
  )
}

/** The text children of JSX: the words between a `>` or `}` and the next `<` or `{`, with comments cut out first. */
function jsxTexts(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  return [...code.matchAll(/[>}]([^<>{}]+)(?=[<{])/g)]
    .map((hit) => hit[1]!.replace(/\s+/g, ' ').trim())
    .filter((text) => !/[=;`$]/.test(text)) // code that sits between two braces or angle brackets is not text
}

/** Everything in a file a person might read: quoted strings, and JSX text in a .tsx file. */
function pieces(file: string): string[] {
  const source = read(file)
  const quoted = source.split('\n').flatMap(literals)
  return file.endsWith('.tsx') ? [...quoted, ...jsxTexts(source)] : quoted
}

describe('the sweep: no string a person reads says this computer, or says saved where the site keeps nothing', () => {
  /** The strings that keep the word on purpose: PW3 (the owner's line), the question W02 asks, the browser's own
   *  "Save as PDF" printer, and the record and request lines held for the owner. A phrase here is matched inside the string. */
  const KEEP = [
    'Nothing is saved. Reloading clears it.',
    'Is anything saved or sent?',
    'How do I save it as a PDF?',
    'choose Save as PDF as the printer',
    'Six records are saved. Remove one to add another.',
    'Record  saved.',
    'Save without printing',
    // Third-build cover and authorized personal-device saving labels (docs/third-build/PRIVATE-SAVE.md).
    'Save options',
    'Save conflict',
    'Save failed',
    'Save on this device',
    'Save my plan',
    'Saved on this device',
    'Saved copy',
    'Saved on ',
    'saved plan',
    'saved copy',
    'saved browser copy',
    'Open a saved plan',
    'Open a plan saved on this device',
    'Save or print',
    'This tab only · Nothing is saved unless you choose it.',
    'unless you choose to save an encrypted copy on your own device',
    'Saved only if you choose it on your own device.',
    'not saved yet',
    'not yet saved',
    'last saved encrypted',
    'encrypted copy saved',
    'Encrypted copy saved',
    'never saved to this browser',
    'could not be saved',
    'stored in this browser',
    'included in a saved copy',
  ]
  const KEEP_WHOLE = ['Saved.', 'Saved on']
  test('"this computer" is in no source string', () => {
    const hits: string[] = []
    for (const file of sourceFiles('src')) {
      for (const text of pieces(file)) if (/this computer/i.test(text)) hits.push(`${file}: ${text}`)
    }
    expect(hits).toEqual([])
  })
  test('"saved" and "Save" are in no source string or JSX text except the kept ones', () => {
    const hits: string[] = []
    for (const file of sourceFiles('src')) {
      for (const text of pieces(file)) {
        if (!/\bsaved\b|\bSaved\b|\bSave\b|\bsave (?:this|it|my|without)\b/.test(text)) continue
        if (KEEP.some((kept) => text.includes(kept)) || KEEP_WHOLE.includes(text)) continue
        // An element id, and the lowercase words Wren matches a question against, are not a sentence a person reads.
        if (/^[a-z]+(?:-[a-z]+)+$/.test(text)) continue
        if (file.startsWith('src/ui/wren/') && /^[a-z -]+$/.test(text)) continue
        hits.push(`${file}: ${text}`)
      }
    }
    expect(hits).toEqual([])
  })
})
