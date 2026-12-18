// Unit suite action-summaries: rows H1 to H17 of ticket 22. Expected values are literals from the ticket rows.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import { longDate, register } from '../content/index'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../content/register-dates.ts'
import type { Register } from '../content/index'
import { apply, type ActionInput, type Command, type Session } from '../domain'
import { prdDanaSession, reneeConfirmedSession } from '../domain/fixtures'
import {
  actionLabel,
  actionSummariesClosing,
  actionSummariesHeading,
  actionSummariesIntro,
  cardReturnLabel,
  nextStepHeadingPrefix,
  unlistedPlaceLabel,
} from './action-summaries'
import { toPlainText } from './to-plain-text'
import type { Block, FieldRow, SheetFooter, SheetModel, SheetSection } from './types'
import { checkLine, weekSheet, type WeekSheetOptions } from './week-sheet'

const MINUS = '−'
const FOOTER: SheetFooter = { siteUrl: 'site.invalid', printDate: '2026-12-03', versions: [] }
const CHECKED_LINE = `Official sources checked ${longDate(checkedDate('california'))}.`
const unknownDay = { kind: 'unknown' } as const
const notDone = { reported: false, on: unknownDay } as const

const help = (over: Partial<ActionInput> = {}): ActionInput => ({
  subject: 'assistance',
  routeId: 'california',
  channel: 'online',
  started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
  submitted: { reported: true, on: unknownDay },
  evidenceHeld: false,
  verificationRequested: notDone,
  response: notDone,
  issued: 'unknown',
  usable: 'unknown',
  access: 'notApplicable',
  note: null,
  ...over,
})
const card = (): ActionInput => ({
  subject: 'cardBalanceReturn',
  routeId: null,
  channel: null,
  started: notDone,
  submitted: { reported: true, on: unknownDay },
  evidenceHeld: false,
  verificationRequested: notDone,
  response: notDone,
  issued: 'unknown',
  usable: 'no',
  access: 'unavailable',
  note: null,
})
const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const add = (session: Session, ...actions: ActionInput[]): Session =>
  run(session, ...actions.map((action): Command => ({ type: 'addAction', action })))

const BOTH = add(prdDanaSession, help(), card())
const T1 =
  "Started: Yes, Day 2, Wed Dec 2; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: I don't know"
const T2 =
  "Started: No; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: No; Card access: Not available"
const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`
const SIX: WeekSheetOptions = {
  sections: ['balances', 'costs', 'firstGap', 'actionSummaries', 'returnBlock', 'handwriting'],
  applicationFacts: [],
  actionIds: ['a5', 'a6'],
}

const build = (
  session: Session,
  options: WeekSheetOptions = SIX,
  footer = FOOTER,
  from: Register = register,
): SheetModel => {
  const model = weekSheet(session, options, footer, from)
  if (model === null) throw new Error('no sheet')
  return model
}
const sectionOf = (model: SheetModel, id: string): SheetSection => {
  const found = model.sections.find((s) => s.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}
const textOf = (row: FieldRow): string => (row.cell.kind === 'text' ? row.cell.text : '')
const rowsOf = (block: Block | undefined): FieldRow[] =>
  block !== undefined && block.kind === 'fields' ? block.rows : []
const sourceVersions = (model: SheetModel): string => {
  const block = sectionOf(model, 'returnBlock').blocks.find((b) => b.kind === 'fields')
  const found = rowsOf(block).find((r) => r.label === 'Source versions')
  if (found === undefined) throw new Error('no Source versions row')
  return textOf(found)
}
const numbered = (model: SheetModel) => {
  const block = sectionOf(model, 'returnBlock').blocks.find((b) => b.kind === 'numbered')
  if (block === undefined || block.kind !== 'numbered') throw new Error('no numbered block')
  return block.lines.map((l) => ({
    number: l.number,
    label: l.label,
    value: l.values[0]?.cell.kind === 'text' ? l.values[0].cell.text : '',
  }))
}
const nextSteps = (model: SheetModel): Block[] =>
  sectionOf(model, 'actionSummaries').blocks.filter(
    (b) => b.kind === 'fields' && (b.heading ?? '').startsWith('Next official step: '),
  )
const fact = (label: string, text: string): FieldRow => ({ label, hint: null, cell: { kind: 'text', text } })
/** The primary source of California, read from the register: the source bans forbid an address written in a test. */
const primarySource = (() => {
  const record = register.find((r) => r.id === 'california')
  const link =
    record !== undefined && 'links' in record ? record.links.find((l) => l.id === 'state-calfresh') : undefined
  if (link === undefined) throw new Error('no primary source')
  return { kind: 'source', label: link.label, url: link.url } as const
})()
const withdrawn = (id: string): Register => register.map((r) => (r.id === id ? { ...r, withdrawn: true } : r))

describe('H1 actionLabel', () => {
  test('the labels', () => {
    expect(actionLabel({ subject: 'assistance', routeId: 'california', channel: 'online' })).toBe('California, Online')
    expect(actionLabel({ subject: 'assistance', routeId: 'california', channel: 'paper-form' })).toBe(
      'California, Paper form',
    )
    expect(actionLabel({ subject: 'assistance', routeId: 'somewhere-else', channel: 'directory' })).toBe(
      "Somewhere else, Find my state's agency",
    )
    expect(actionLabel({ subject: 'assistance', routeId: 'california', channel: null })).toBe('California')
    expect(actionLabel({ subject: 'cardBalanceReturn', routeId: null, channel: null })).toBe('Card balance return')
    expect(actionLabel({ subject: 'assistance', routeId: 'old-place', channel: 'online' })).toBe(
      'A place no longer listed',
    )
    expect(actionLabel({ subject: 'assistance', routeId: 'california', channel: 'fax-by-night' })).toBe('California')
  })
})

describe('the fixed lines', () => {
  test('no fixed line is a banned phrase, and each is the ticket text', () => {
    const lines = [
      actionSummariesHeading,
      actionSummariesIntro,
      actionSummariesClosing,
      nextStepHeadingPrefix,
      cardReturnLabel,
      unlistedPlaceLabel,
    ]
    expect(lines.flatMap((line) => findBannedPhrases(line))).toEqual([])
    expect(actionSummariesIntro).toBe('Self-reported. Nothing here shows that an agency received or accepted anything.')
    expect(actionSummariesClosing).toBe('Money that becomes usable counts only after I count my balances again.')
  })
})

describe('the week sheet with action summaries', () => {
  test('H2 the section sits after First gap and before the return block', () => {
    expect(build(BOTH).sections.map((s) => s.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'actionSummaries',
      'returnBlock',
      'handwriting',
    ])
  })

  test('H3 the blocks of the action summaries section', () => {
    const section = sectionOf(build(BOTH), 'actionSummaries')
    expect(section.heading).toBe('Action summaries')
    expect(section.boxed).toBe(false)
    expect(section.copyByHand).toBe(false)
    expect(section.blocks).toEqual([
      { kind: 'paragraph', text: 'Self-reported. Nothing here shows that an agency received or accepted anything.' },
      {
        kind: 'fields',
        heading: 'California, Online',
        rows: [
          fact('Started', 'Yes, Day 2, Wed Dec 2'),
          fact('Reported submitted', 'Yes, date not known'),
          fact('Evidence held', 'No'),
          fact('Verification requested', 'No'),
          fact('Response', 'No'),
          fact('Issued', "I don't know"),
          fact('Usable', "I don't know"),
        ],
      },
      {
        kind: 'fields',
        heading: 'Card balance return',
        rows: [
          fact('Started', 'No'),
          fact('Reported submitted', 'Yes, date not known'),
          fact('Evidence held', 'No'),
          fact('Verification requested', 'No'),
          fact('Response', 'No'),
          fact('Issued', "I don't know"),
          fact('Usable', 'No'),
          fact('Card access', 'Not available'),
        ],
      },
      { kind: 'fields', heading: 'Next official step: California', rows: [] },
      { kind: 'paragraph', text: CHECKED_LINE },
      primarySource,
      { kind: 'paragraph', text: 'The agency decides eligibility and timing. This site does not.' },
      { kind: 'paragraph', text: 'Money that becomes usable counts only after I count my balances again.' },
    ])
  })

  test('H4 the return block numbers the action lines 13 and 14', () => {
    const lines = numbered(build(BOTH))
    expect(lines.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    expect(lines[12]).toEqual({ number: 13, label: 'California, Online', value: T1 })
    expect(lines[13]).toEqual({ number: 14, label: 'Card balance return', value: T2 })
    const model = build(BOTH)
    expect(sourceVersions(model)).toBe('california, version 3')
    const printed = sectionOf(model, 'returnBlock').blocks.find((b) => b.kind === 'fields')
    expect(textOf(rowsOf(printed).find((r) => r.label === 'Check')!)).toBe(CHECK_DANA)
  })

  test('H5 the copy text holds the action lines and not the section', () => {
    const text = toPlainText(build(BOTH))
    expect(text).toContain(`13. California, Online: ${T1}`)
    expect(text).toContain(`14. Card balance return: ${T2}`)
    expect(text).toContain('Source versions: california, version 3')
    expect(text).not.toContain('Action summaries')
  })

  test('H6 the footer gains the route version once', () => {
    expect(build(BOTH).footer.versions).toEqual([{ id: 'california', version: 3 }])
    const already = { ...FOOTER, versions: [{ id: 'california', version: 1 }] }
    expect(build(BOTH, SIX, already).footer.versions).toEqual([{ id: 'california', version: 1 }])
    const none = build(BOTH, { ...SIX, actionIds: undefined })
    expect(none.footer).toEqual(FOOTER)
  })

  test('H7 a note prints only when chosen and never in the return block', () => {
    const noted = add(prdDanaSession, help({ note: 'Ask about the paper form' }))
    const options: WeekSheetOptions = { ...SIX, actionIds: ['a5'] }
    const without = build(noted, { ...options, noteIds: [] })
    const withNote = build(noted, { ...options, noteIds: ['a5'] })
    const labels = (model: SheetModel) => rowsOf(sectionOf(model, 'actionSummaries').blocks[1]).map((r) => r.label)
    expect(labels(without)).not.toContain('Note')
    const row = rowsOf(sectionOf(withNote, 'actionSummaries').blocks[1]).find((r) => r.label === 'Note')
    expect(row === undefined ? null : textOf(row)).toBe('Ask about the paper form')
    expect(JSON.stringify(sectionOf(without, 'returnBlock'))).not.toContain('Ask about the paper form')
    expect(JSON.stringify(sectionOf(withNote, 'returnBlock'))).not.toContain('Ask about the paper form')
  })

  test('H8 past 90 days the next step shows the stale warning', () => {
    const stale = nextSteps(build(BOTH, SIX, { ...FOOTER, printDate: firstStaleDay('california') }))
    const section = sectionOf(
      build(BOTH, SIX, { ...FOOTER, printDate: firstStaleDay('california') }),
      'actionSummaries',
    )
    const at = section.blocks.findIndex((b) => b.kind === 'paragraph' && b.text === CHECKED_LINE)
    expect(stale).toHaveLength(1)
    expect(section.blocks[at + 1]).toEqual({
      kind: 'paragraph',
      text: `The steps for this place were last checked on ${longDate(checkedDate('california'))}. That is more than 90 days ago, so they are not shown here. Use the official sources below.`,
    })
    const fresh = sectionOf(build(BOTH, SIX, { ...FOOTER, printDate: lastCurrentDay('california') }), 'actionSummaries')
    const freshAt = fresh.blocks.findIndex((b) => b.kind === 'paragraph' && b.text === CHECKED_LINE)
    expect(fresh.blocks[freshAt + 1]?.kind).toBe('source')
    expect(JSON.stringify(fresh)).not.toContain('more than 90 days ago')
  })

  test('H9 a withdrawn route shows its notice and the primary source', () => {
    const section = sectionOf(build(BOTH, SIX, FOOTER, withdrawn('california')), 'actionSummaries')
    const at = section.blocks.findIndex((b) => b.kind === 'paragraph' && b.text.startsWith('Official sources checked'))
    expect(section.blocks[at + 1]).toEqual({
      kind: 'paragraph',
      text: 'This route is closed to new use on this site. The official sources are listed below.',
    })
    expect(section.blocks[at + 2]).toEqual(primarySource)
    expect(primarySource.label).toBe('California CalFresh: how to apply')
  })

  test('H10 no chosen record is the earlier sheet', () => {
    const plain = build(prdDanaSession, { ...SIX, actionIds: undefined })
    expect(plain.sections.map((s) => s.id)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
    ])
    expect(plain.footer).toEqual(FOOTER)
    expect(sourceVersions(plain)).toBe('None used on this sheet')
    expect(numbered(plain).map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  test('H11 ids that name no record build no section', () => {
    const model = build(BOTH, { ...SIX, actionIds: ['a1', 'a9'] })
    expect(model.sections.map((s) => s.id)).not.toContain('actionSummaries')
    expect(model.footer).toEqual(FOOTER)
    expect(sourceVersions(model)).toBe('None used on this sheet')
  })

  test('H12 a route that is no longer listed has no next step and no version', () => {
    const gone = add(prdDanaSession, help({ routeId: 'old-place' }))
    const model = build(gone, { ...SIX, actionIds: ['a5'] })
    const section = sectionOf(model, 'actionSummaries')
    expect(section.blocks[1]).toMatchObject({ kind: 'fields', heading: 'A place no longer listed' })
    expect(nextSteps(model)).toHaveLength(0)
    expect(sourceVersions(model)).toBe('None used on this sheet')
    expect(model.footer).toEqual(FOOTER)
  })

  test('H13 two records on one route print one next step and one version', () => {
    const two = add(prdDanaSession, help(), help({ channel: 'phone' }))
    const model = build(two, { ...SIX, actionIds: ['a5', 'a6'] })
    expect(nextSteps(model)).toHaveLength(1)
    expect(model.footer.versions).toEqual([{ id: 'california', version: 3 }])
  })

  test('H14 two routes print two next steps, in order', () => {
    const two = add(prdDanaSession, help(), help({ routeId: 'somewhere-else', channel: 'directory' }))
    const model = build(two, { ...SIX, actionIds: ['a5', 'a6'] })
    expect(sourceVersions(model)).toBe('california, version 3; somewhere-else, version 2')
    expect(nextSteps(model).map((b) => (b.kind === 'fields' ? b.heading : null))).toEqual([
      'Next official step: California',
      'Next official step: Somewhere else',
    ])
  })

  test('H15 a version already in the footer comes first', () => {
    const one = add(prdDanaSession, help())
    const footer = { ...FOOTER, versions: [{ id: 'hardship-request', version: 1 }] }
    const model = build(one, { ...SIX, actionIds: ['a5'] }, footer)
    expect(sourceVersions(model)).toBe('hardship-request, version 1; california, version 3')
    expect(model.footer.versions).toEqual([
      { id: 'hardship-request', version: 1 },
      { id: 'california', version: 3 },
    ])
  })

  test('H16 another earlier version also comes first', () => {
    const one = add(prdDanaSession, help())
    const footer = { ...FOOTER, versions: [{ id: 'card-guide', version: 1 }] }
    const model = build(one, { ...SIX, actionIds: ['a5'] }, footer)
    expect(sourceVersions(model)).toBe('card-guide, version 1; california, version 3')
    expect(model.footer.versions).toEqual([
      { id: 'card-guide', version: 1 },
      { id: 'california', version: 3 },
    ])
  })

  test('H17 a card bill request precedes the two action lines', () => {
    const session = add(reneeConfirmedSession, help(), card())
    const model = build(session, {
      sections: ['returnBlock', 'actionSummaries'],
      applicationFacts: [],
      actionIds: ['a3', 'a4'],
    })
    const lines = numbered(model)
    expect(lines.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    expect(lines[10]?.label.startsWith('Card bill request for line 10,')).toBe(true)
    expect(lines[11]).toEqual({ number: 12, label: 'California, Online', value: T1 })
    expect(lines[12]).toEqual({ number: 13, label: 'Card balance return', value: T2 })
    const printed = sectionOf(model, 'returnBlock').blocks.find((b) => b.kind === 'fields')
    const rows = rowsOf(printed)
    expect(rows.map((r) => r.label)).toEqual(['Source versions', 'Check'])
    expect(textOf(rows[0]!)).toBe('california, version 3')
    expect(textOf(rows[1]!)).toBe(checkLine(session))
  })
})
