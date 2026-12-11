// src/packages/sheets/card-guide.test.ts
// Unit rows P1 to P12 of ticket 20.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import {
  cardGuide,
  exampleNotices,
  guideWithdrawnNotice,
  longDate,
  register,
  type CardExampleRecord,
  type CardGuideRecord,
  type CardGuideView,
  type Register,
} from '../content/index'
import { checkedDate, firstStaleDay } from '../content/register-dates'
import {
  balanceQuestionsSection,
  bankQuestionsSection,
  cardGuideSheet,
  printedQuestion,
  toPlainText,
  type Block,
  type SheetModel,
  type SheetSection,
} from './index'

const INPUT = { siteUrl: 'site.invalid', printDate: '2026-12-02' }

const mustGuide = (today: string, from: Register = register): CardGuideView => {
  const found = cardGuide(today, from)
  if (found === null) throw new Error('expected guide view')
  return found
}

const registerUrls = (): Set<string> =>
  new Set(register.flatMap((record) => ('links' in record ? record.links.map((link) => link.url) : [])))

const guideLinkUrl = (id: string): string => {
  const rec = register.find((record): record is CardGuideRecord => record.kind === 'cardGuide')
  const found = rec?.links.find((link) => link.id === id)
  if (found === undefined) throw new Error(`missing link ${id}`)
  return found.url
}

const textOfSection = (sec: SheetSection): string[] => {
  const out: string[] = [sec.heading]
  const walkBlock = (block: Block): void => {
    switch (block.kind) {
      case 'paragraph':
        out.push(block.text)
        break
      case 'fields':
        if (block.heading !== null) out.push(block.heading)
        for (const r of block.rows) {
          out.push(r.label)
          if (r.hint !== null) out.push(r.hint)
          if (r.cell.kind === 'text') out.push(r.cell.text)
        }
        break
      case 'checklist':
        out.push(...block.items)
        break
      case 'writeIn':
        out.push(block.label)
        break
      case 'source':
        out.push(block.label)
        break
      case 'numbered':
      case 'table':
      case 'calendar':
      case 'code':
        break
    }
  }
  for (const block of sec.blocks) walkBlock(block)
  return out
}

const hasMoneyCell = (sheet: SheetModel): boolean =>
  sheet.sections.some((sec) =>
    sec.blocks.some(
      (block) =>
        (block.kind === 'fields' && block.rows.some((r) => r.cell.kind === 'money')) ||
        (block.kind === 'table' && block.rows.some((row) => row.some((c) => c.kind === 'money'))),
    ),
  )

describe('cardGuideSheet and guide sections (P1 to P12)', () => {
  test('P1 balance sheet on 2026-12-02', () => {
    const guide = mustGuide('2026-12-02')
    if (!('defaultQuestion' in guide)) throw new Error('expected guide')
    const sheet = cardGuideSheet(guide, 'balance', guide.defaultQuestion, INPUT)
    expect(sheet.kind).toBe('cardGuide')
    expect(sheet.title).toBe('Get my remaining balance')
    expect(sheet.fictional).toBe(false)
    expect(sheet.pages).toBeNull()
    expect(sheet.sections.map((sec) => sec.id)).toEqual([
      'intro',
      'balanceReturnQuestions',
      'example-jpy8',
      'example-release-pay',
      'pending',
    ])
    expect(sheet.footer.versions).toEqual([
      { id: 'card-guide', version: 1 },
      { id: 'jpy8', version: 1 },
      { id: 'release-pay', version: 1 },
    ])
    const balance = sheet.sections[1]
    if (balance === undefined) throw new Error('missing balance section')
    expect(balance.blocks[0]).toEqual({
      kind: 'fields',
      heading: null,
      rows: [{ label: 'My question', hint: null, cell: { kind: 'text', text: guide.defaultQuestion } }],
    })
    expect(balance.blocks[2]).toEqual({ kind: 'checklist', items: guide.asks })
    expect(sheet.sections[2]?.blocks[0]).toEqual({
      kind: 'fields',
      heading: null,
      rows: [
        { label: 'Issuer named in the source', hint: null, cell: { kind: 'text', text: 'JPay' } },
        { label: 'Scope', hint: null, cell: { kind: 'text', text: 'A California-labeled card agreement.' } },
        {
          label: 'Agreement',
          hint: null,
          cell: { kind: 'text', text: 'JPY8. Version and date not recorded here.' },
        },
        { label: 'Checked', hint: null, cell: { kind: 'text', text: longDate(checkedDate('jpy8')) } },
      ],
    })
    expect(sheet.sections[3]?.blocks[0]).toEqual({
      kind: 'fields',
      heading: null,
      rows: [
        { label: 'Issuer named in the source', hint: null, cell: { kind: 'text', text: 'Release Pay' } },
        {
          label: 'Scope',
          hint: null,
          cell: {
            kind: 'text',
            text: 'The Release Pay public website. This site has not matched it to any facility or state.',
          },
        },
        { label: 'Agreement', hint: null, cell: { kind: 'text', text: 'Not named in the source this site uses.' } },
        { label: 'Checked', hint: null, cell: { kind: 'text', text: longDate(checkedDate('release-pay')) } },
      ],
    })
  })

  test('P2 bank sheet on 2026-12-02', () => {
    const guide = mustGuide('2026-12-02')
    if (!('defaultQuestion' in guide)) throw new Error('expected guide')
    const sheet = cardGuideSheet(guide, 'bank', guide.defaultQuestion, INPUT)
    expect(sheet.title).toBe('Do I want a bank account?')
    expect(sheet.sections.map((sec) => sec.id)).toEqual(['bankingQuestions'])
    expect(sheet.footer.versions).toEqual([{ id: 'card-guide', version: 1 }])
    const bank = sheet.sections[0]
    if (bank === undefined) throw new Error('missing bank section')
    expect(bank.blocks[0]).toEqual({
      kind: 'paragraph',
      text: `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
    })
    expect(bank.blocks[1]).toEqual({ kind: 'paragraph', text: guide.bank.intro[0] })
    expect(bank.blocks[2]).toEqual({ kind: 'paragraph', text: guide.bank.intro[1] })
    expect(bank.blocks[4]).toEqual({ kind: 'checklist', items: guide.bank.topics })
    const sources = bank.blocks.filter((block) => block.kind === 'source')
    expect(sources.map((block) => block.url)).toEqual([guideLinkUrl('cfpb-checklist'), guideLinkUrl('bank-on')])
    expect(bank.blocks.at(-1)).toEqual({ kind: 'writeIn', label: 'What I was told, and when', lines: 1 })
  })

  test('P3 printedQuestion normalizes spaces and caps at 200 chars', () => {
    expect(printedQuestion('  Can I   get\nmy money?  ')).toBe('Can I get my money?')
    expect(printedQuestion('a'.repeat(250))).toBe('a'.repeat(200))
    expect(printedQuestion(`${'a'.repeat(199)} more`)).toBe('a'.repeat(199))
    expect(printedQuestion('')).toBe('')
    expect(printedQuestion('   ')).toBe('')
  })

  test('P4 empty question prints a 2-line writeIn and not the default question', () => {
    const guide = mustGuide('2026-12-02')
    if (!('defaultQuestion' in guide)) throw new Error('expected guide')
    const sheet = cardGuideSheet(guide, 'balance', '', INPUT)
    const balance = sheet.sections[1]
    expect(balance?.blocks[0]).toEqual({ kind: 'writeIn', label: 'My question', lines: 2 })
    expect(JSON.stringify(sheet)).not.toContain(guide.defaultQuestion)
  })

  test('P5 stale view on day 31 prints warnings and omits example terms and questions', () => {
    const guide = mustGuide(firstStaleDay('card-guide'))
    if (!('defaultQuestion' in guide)) throw new Error('expected guide')
    const sheet = cardGuideSheet(guide, 'balance', guide.defaultQuestion, INPUT)
    expect(sheet.sections[0]?.blocks[1]).toEqual({
      kind: 'paragraph',
      text: `The questions on this page were last checked on ${longDate(checkedDate('card-guide'))}. That is more than 30 days ago. The official pages may have changed.`,
    })
    for (const id of ['example-jpy8', 'example-release-pay']) {
      const sec = sheet.sections.find((candidate) => candidate.id === id)
      expect(sec?.blocks.map((block) => block.kind)).toEqual(['fields', 'paragraph', 'source'])
      expect(JSON.stringify(sec)).not.toContain('Section one')
      expect(sec?.blocks.some((block) => block.kind === 'checklist')).toBe(false)
    }
    const balance = sheet.sections.find((candidate) => candidate.id === 'balanceReturnQuestions')
    expect(balance?.blocks.some((block) => block.kind === 'checklist')).toBe(true)
  })

  test('P6 planted conflict example prints notice, questions checklist, source, and no provisions', () => {
    const planted: Register = register.map((record) =>
      record.kind === 'cardExample' && record.id === 'jpy8' ? { ...record, status: 'conflict' } : record,
    )
    const guide = mustGuide('2026-12-02', planted)
    const sheet = cardGuideSheet(guide, 'balance', 'Q', INPUT)
    const jpy8 = sheet.sections.find((candidate) => candidate.id === 'example-jpy8')
    if (jpy8 === undefined) throw new Error('missing jpy8 section')
    expect(jpy8.blocks.map((block) => block.kind)).toEqual(['fields', 'paragraph', 'fields', 'checklist', 'source'])
    expect(jpy8.blocks[1]).toEqual({ kind: 'paragraph', text: exampleNotices.conflict })
    expect(JSON.stringify(jpy8)).not.toContain('Section one')
    expect(JSON.stringify(jpy8)).not.toContain('zero dollars')
  })

  test('P7 withdrawn view prints intro and sources and no checklist for both parts', () => {
    const planted: Register = register.map((record) =>
      record.kind === 'cardGuide' ? { ...record, withdrawn: true } : record,
    )
    const guide = mustGuide('2026-12-02', planted)
    for (const part of ['balance', 'bank'] as const) {
      const sheet = cardGuideSheet(guide, part, 'Q', INPUT)
      expect(sheet.sections.map((sec) => sec.id)).toEqual(['intro', 'sources'])
      expect(sheet.sections[0]?.blocks).toEqual([
        { kind: 'paragraph', text: `Official sources checked ${longDate(checkedDate('card-guide'))}.` },
        { kind: 'paragraph', text: guideWithdrawnNotice },
      ])
      expect(sheet.sections[1]?.blocks.every((block) => block.kind === 'source')).toBe(true)
      expect(sheet.sections.some((sec) => sec.blocks.some((block) => block.kind === 'checklist'))).toBe(false)
    }
  })

  test('P8 no boxed/copyByHand, empty plain text, no money cell, and no banned phrases', () => {
    for (const day of ['2026-12-02', firstStaleDay('card-guide')]) {
      const guide = mustGuide(day)
      const q = 'defaultQuestion' in guide ? guide.defaultQuestion : ''
      for (const part of ['balance', 'bank'] as const) {
        const sheet = cardGuideSheet(guide, part, q, INPUT)
        expect(sheet.sections.every((sec) => !sec.boxed && !sec.copyByHand)).toBe(true)
        expect(toPlainText(sheet)).toBe('')
        expect(hasMoneyCell(sheet)).toBe(false)
        for (const sec of sheet.sections) {
          for (const text of textOfSection(sec)) expect(findBannedPhrases(text), text).toEqual([])
        }
      }
    }
  })

  test('P9 every source block url is in the register', () => {
    const allowed = registerUrls()
    const guide = mustGuide('2026-12-02')
    const q = 'defaultQuestion' in guide ? guide.defaultQuestion : ''
    const sheets = [
      cardGuideSheet(guide, 'balance', q, INPUT),
      cardGuideSheet(guide, 'bank', q, INPUT),
      { ...cardGuideSheet(guide, 'balance', q, INPUT), sections: [balanceQuestionsSection(guide, q, true)] },
      { ...cardGuideSheet(guide, 'bank', q, INPUT), sections: [bankQuestionsSection(guide, true)] },
    ]
    for (const sheet of sheets) {
      const urls = sheet.sections.flatMap((sec) =>
        sec.blocks.flatMap((block) => (block.kind === 'source' ? [block.url] : [])),
      )
      expect(urls.length).toBeGreaterThan(0)
      for (const url of urls) expect(allowed.has(url), url).toBe(true)
    }
  })

  test('P10 ACH and teller lines match the records verbatim', () => {
    const guide = mustGuide('2026-12-02')
    if (!('defaultQuestion' in guide)) throw new Error('expected guide')
    const sheet = cardGuideSheet(guide, 'balance', guide.defaultQuestion, INPUT)
    const jpy8Rec = register.find((r): r is CardExampleRecord => r.kind === 'cardExample' && r.id === 'jpy8')
    const rpRec = register.find((r): r is CardExampleRecord => r.kind === 'cardExample' && r.id === 'release-pay')
    if (jpy8Rec === undefined || rpRec === undefined) throw new Error('missing records')
    const allTexts = sheet.sections.flatMap(textOfSection)
    for (const line of [
      ...guide.askNotes,
      ...jpy8Rec.provisions.flatMap((p) => p.lines),
      ...jpy8Rec.questions,
      ...rpRec.provisions.flatMap((p) => p.lines),
      ...rpRec.questions,
    ]) {
      if (/ACH|teller/i.test(line)) expect(allTexts).toContain(line)
    }
  })

  test('P11 balanceQuestionsSection withChecked true vs false', () => {
    const guide = mustGuide('2026-12-02')
    const withChecked = balanceQuestionsSection(guide, 'Q', true)
    const withoutChecked = balanceQuestionsSection(guide, 'Q', false)
    expect(withChecked.blocks[0]).toEqual({
      kind: 'paragraph',
      text: `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
    })
    expect(withoutChecked.blocks[0]?.kind).toBe('fields')
  })

  test('P12 deterministic and does not mutate the input view', () => {
    const guide = mustGuide('2026-12-02')
    const before = JSON.stringify(guide)
    const first = cardGuideSheet(guide, 'balance', 'Question', INPUT)
    const second = cardGuideSheet(guide, 'balance', 'Question', INPUT)
    expect(first).toEqual(second)
    expect(JSON.stringify(guide)).toBe(before)
  })
})
