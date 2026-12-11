// src/packages/content/worksheet-content.test.ts
// Unit suite worksheet-content: rows W1 to W13 of ticket 21.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import * as content from './index.ts'
import {
  assistanceWorksheet,
  californiaRecords,
  longDate,
  printWorksheet,
  register,
  route,
  routes,
  staleWorksheetWarning,
  validateRegister,
  worksheetOfferHeading,
  worksheetOfferLine,
} from './index.ts'
import { assistanceWorksheetRecord } from './records/assistance-worksheet.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'
import type { WorksheetRecord } from './types.ts'

const DIRECTORY_URL = 'https://www.usa.gov/state-social-services'
const PREVIEW_COPY_LINE = 'If you cannot print it, copy it by hand from this screen.'
const SKIPPED_KEYS = new Set(['id', 'url', 'kind', 'checked', 'owner', 'primarySource', 'status', 'tier'])

function collectWorksheetStrings(value: unknown, key = ''): string[] {
  if (SKIPPED_KEYS.has(key)) return []
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap((item) => collectWorksheetStrings(item, key))
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([childKey, child]) => collectWorksheetStrings(child, childKey))
  }
  return []
}

function planted(change: Partial<WorksheetRecord>): WorksheetRecord {
  return { ...assistanceWorksheetRecord, ...change }
}

describe('assistanceWorksheet', () => {
  test('W1 current view has expected head, sections in order and single official source', () => {
    const worksheet = assistanceWorksheet('2026-12-02')
    expect(worksheet).not.toBeNull()
    if (worksheet === null) return
    expect(worksheet.head).toEqual({
      id: 'assistance-worksheet',
      version: 1,
      title: 'Blank assistance worksheet',
      checked: checkedDate('assistance-worksheet'),
      checkedLine: `Official sources checked ${longDate(checkedDate('assistance-worksheet'))}.`,
    })
    expect(worksheet.warning).toBeNull()
    expect(worksheet.sections.map((section) => section.id)).toEqual([
      'about',
      'dates',
      'items',
      'unknowns',
      'help',
      'interview',
      'questions',
      'trip',
      'ways',
      'unresolved',
      'check',
    ])
    expect(worksheet.sourceIndex).toEqual([
      { id: 'state-directory', label: 'USAGov: state social services agencies', url: DIRECTORY_URL },
    ])
  })

  test('W2 day 30 is current and day 31 warns while keeping every section', () => {
    const day30 = assistanceWorksheet(lastCurrentDay('assistance-worksheet'))
    const day31 = assistanceWorksheet(firstStaleDay('assistance-worksheet'))
    expect(day30).not.toBeNull()
    expect(day31).not.toBeNull()
    if (day30 === null || day31 === null) return
    expect(day30.warning).toBeNull()
    expect(day31.warning).toBe(
      `This worksheet was last checked on ${longDate(checkedDate('assistance-worksheet'))}. That is more than 30 days ago. Check the official sources below for anything that has changed.`,
    )
    expect(day31.sections).toEqual(day30.sections)
  })

  test('W3 a date before checked is current', () => {
    const early = assistanceWorksheet('2026-11-20')
    expect(early).not.toBeNull()
    expect(early?.warning).toBeNull()
  })

  test('W4 shipped register validates and appends assistance-worksheet with required metadata', () => {
    expect(validateRegister()).toEqual([])
    const ids = register.map((record) => record.id)
    expect(ids).toEqual([
      ...californiaRecords.map((record) => record.id),
      'somewhere-else',
      'timing-request',
      'calfresh-limits',
      'credit-report',
      'credit-debt',
      'credit-support',
      'credit-identity',
      'credit-protect',
      'credit-reader',
      'hardship-request',
      'card-guide',
      'jpy8',
      'release-pay',
      'assistance-worksheet',
    ])
    expect(ids).toHaveLength(73)
    const found = register.find((record) => record.id === 'assistance-worksheet')
    expect(found).toMatchObject({
      kind: 'worksheet',
      id: 'assistance-worksheet',
      version: 1,
      owner: 'project owner',
      checked: checkedDate('assistance-worksheet'),
      status: 'directoryEntry',
      tier: 'entryOnly',
      withdrawn: false,
      primarySource: 'state-directory',
    })
  })

  test('W5 record strings hold no digit, no forbidden place or promise word, and only the one address', () => {
    const texts = collectWorksheetStrings(assistanceWorksheetRecord)
    expect(texts.length).toBeGreaterThan(30)
    const forbidden = [
      'san mateo',
      'smcgov',
      'calfresh',
      'benefitscal',
      'second harvest',
      'shfb',
      'california',
      'indiana',
      ['in', 'gov'].join('.'),
      'dfr',
      'benefits portal',
      'eligible',
      'approved',
    ]
    for (const text of texts) {
      expect(text, text).not.toMatch(/\d/)
      const lower = text.toLowerCase()
      for (const word of forbidden) expect(lower, `${text} holds ${word}`).not.toContain(word)
    }
    expect(assistanceWorksheetRecord.links.map((link) => link.url)).toEqual([DIRECTORY_URL])
  })

  test('W6 every worksheet string, offer string and preview line passes findBannedPhrases', () => {
    const texts = collectWorksheetStrings(assistanceWorksheetRecord)
    expect(texts.some((text) => text.includes('Submitted does not mean accepted.'))).toBe(true)
    const all = [
      ...texts,
      staleWorksheetWarning,
      worksheetOfferHeading,
      worksheetOfferLine,
      printWorksheet,
      PREVIEW_COPY_LINE,
    ]
    for (const text of all) {
      expect(findBannedPhrases(text), text).toEqual([])
    }
  })

  test('W7 withdrawn or missing worksheet returns null', () => {
    expect(assistanceWorksheet('2026-12-02', [planted({ withdrawn: true })])).toBeNull()
    expect(assistanceWorksheet('2026-12-02', [])).toBeNull()
  })

  test('W8 empty text checks catch blank paragraph, empty sections, blank table cell and empty checklist item', () => {
    const blankParagraph = planted({
      sections: [{ id: 'about', heading: 'About', parts: [{ kind: 'paragraph', text: '   ' }] }],
    })
    const noSections = planted({ sections: [] })
    const blankCell = planted({
      sections: [
        {
          id: 'ways',
          heading: 'Ways',
          parts: [{ kind: 'table', caption: 'Cap', columns: ['A'], rows: [['']] }],
        },
      ],
    })
    const blankItem = planted({
      sections: [
        {
          id: 'trip',
          heading: 'Trip',
          parts: [{ kind: 'checklist', items: [''] }],
        },
      ],
    })
    for (const bad of [blankParagraph, noSections, blankCell, blankItem]) {
      expect(validateRegister([bad])).toEqual([{ kind: 'emptyText', id: 'assistance-worksheet' }])
    }
  })

  test('W9 tier/status, primary source and URL checks apply without firstChannelNotOnline', () => {
    expect(validateRegister([planted({ tier: 'maintainedGuide', status: 'directoryEntry' })])).toEqual([
      { kind: 'tierStatusMismatch', id: 'assistance-worksheet' },
    ])
    expect(validateRegister([planted({ primarySource: 'nope' })])).toEqual([
      { kind: 'primarySourceMissing', id: 'assistance-worksheet' },
    ])
    expect(
      validateRegister([planted({ links: [{ id: 'state-directory', label: 'Dir', url: 'http://x.example' }] })]),
    ).toEqual([{ kind: 'badUrl', id: 'assistance-worksheet', linkId: 'state-directory' }])
    expect(validateRegister([planted({ tier: 'maintainedGuide', status: 'currentGuidance' })])).toEqual([])
  })

  test('W10 routes excludes the worksheet and route returns null for its id', () => {
    expect(routes('2026-12-03').map((choice) => choice.id)).toEqual(['california', 'somewhere-else'])
    expect(route('assistance-worksheet', '2026-12-03')).toBeNull()
  })

  test('W11 items table has six labelled columns and six rows of six null cells', () => {
    const items = assistanceWorksheetRecord.sections.find((section) => section.id === 'items')
    const table = items?.parts.find((part) => part.kind === 'table')
    expect(table).toEqual({
      kind: 'table',
      caption: 'Requested items',
      columns: ['Item', 'Have it', 'Handed in', 'Need help', 'Receipt held', 'Agency accepted'],
      rows: Array.from({ length: 6 }, () => [null, null, null, null, null, null]),
    })
  })

  test('W12 questions and interview checklists hold the exact authored items in order', () => {
    const questions = assistanceWorksheetRecord.sections
      .find((section) => section.id === 'questions')
      ?.parts.find((part) => part.kind === 'checklist')
    expect(questions).toEqual({
      kind: 'checklist',
      items: [
        'What other proof do you accept if I cannot get an item on my notice?',
        'How can I get help getting that proof?',
        'If I have no job or no wages, so there is no paystub, which evidence applies to me?',
        'Was my application screened for expedited handling? What was decided?',
        'How can I arrange an interview if I do not have a phone of my own?',
        'How can I receive notices if I do not have a phone of my own?',
      ],
    })
    const interview = assistanceWorksheetRecord.sections
      .find((section) => section.id === 'interview')
      ?.parts.find((part) => part.kind === 'checklist')
    expect(interview).toEqual({
      kind: 'checklist',
      items: ['Interview not arranged', 'Interview requested', 'Interview scheduled'],
    })
  })

  test('W13 content/index exports the worksheet API and constants, not the raw record', () => {
    const names = Object.keys(content)
    for (const wanted of [
      'assistanceWorksheet',
      'staleWorksheetWarning',
      'worksheetOfferHeading',
      'worksheetOfferLine',
      'printWorksheet',
    ]) {
      expect(names).toContain(wanted)
    }
    expect(names).not.toContain('assistanceWorksheetRecord')
    expect(worksheetOfferHeading).toBe('A worksheet to keep by hand')
    expect(worksheetOfferLine).toBe(
      'Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.',
    )
    expect(printWorksheet).toBe('Print the blank assistance worksheet')
  })
})
