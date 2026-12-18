// src/features/utility/withdrawn-record.test.ts
// Unit suite withdrawn-record: rows O1 to O3 of ticket 29.
import { describe, expect, test } from 'vite-plus/test'
import { route } from '../../content/index'
import { withdrawnRegister } from '../../content/test-registers/withdrawn'
import {
  apply,
  forecast,
  fromReturnValues,
  toForecastInput,
  toReturnValues,
  type ActionInput,
  type PlanWindow,
} from '../../domain'
import { prdDanaSession } from '../../domain/fixtures'
import { actionSummariesSection, routeCardSheet } from '../../sheets/index'
import { recordRow, routeOptions } from '../../design/primitives/forms/record-form'

const PLAN: PlanWindow = { start: '2026-12-01', lengthDays: 14 }
const WITHDRAWN_NOTICE = 'This route is closed to new use on this site. The official sources are listed below.'
const HELP_INPUT: ActionInput = {
  subject: 'assistance',
  routeId: 'california',
  channel: 'online',
  started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
  submitted: { reported: true, on: { kind: 'unknown' } },
  evidenceHeld: false,
  verificationRequested: { reported: false, on: { kind: 'unknown' } },
  response: { reported: false, on: { kind: 'unknown' } },
  issued: 'unknown',
  usable: 'unknown',
  access: 'notApplicable',
  note: null,
}

function danaWithHelp() {
  const added = apply(prdDanaSession, { type: 'addAction', action: HELP_INPUT })
  if (!added.ok || added.createdId === null) throw new Error('expected help record to save')
  const record = added.session.actionRecords.find((candidate) => candidate.id === added.createdId)
  if (record === undefined) throw new Error('missing saved record')
  return { session: added.session, record }
}

describe('saved action record for a withdrawn route: rows O1 to O3', () => {
  test('O1 route view, recordRow, actionSummariesSection and routeCardSheet all hold withdrawnNotice and 9 sources', () => {
    const { record } = danaWithHelp()
    expect(record.id).toBe('a5')
    const routeResult = route('california', '2026-12-02', withdrawnRegister)
    if (routeResult === null || !('notice' in routeResult)) throw new Error('expected withdrawn route')
    expect(routeResult.notice).toBe(WITHDRAWN_NOTICE)
    expect(routeResult.sourceIndex).toHaveLength(9)
    expect(routeResult.sourceIndex[0]?.id).toBe('state-calfresh')

    const row = recordRow(record, 1, PLAN, '2026-12-02', withdrawnRegister)
    expect(row.notice).toBe(WITHDRAWN_NOTICE)
    expect(row.sources).toEqual(routeResult.sourceIndex)

    const summary = actionSummariesSection([record], PLAN, [], '2026-12-02', withdrawnRegister)
    expect(summary).not.toBeNull()
    const summaryParagraphs = (summary?.blocks ?? []).flatMap((block) =>
      block.kind === 'paragraph' ? [block.text] : [],
    )
    const checkedAt = summaryParagraphs.findIndex((text) => text.startsWith('Official sources checked '))
    expect(checkedAt).toBeGreaterThanOrEqual(0)
    expect(summaryParagraphs[checkedAt + 1]).toBe(WITHDRAWN_NOTICE)

    const card = routeCardSheet(routeResult, { siteUrl: 'site.invalid', printDate: '2026-12-02' })
    const firstParagraphs = (card.sections[0]?.blocks ?? []).flatMap((block) =>
      block.kind === 'paragraph' ? [block.text] : [],
    )
    expect(firstParagraphs.at(-1)).toBe(WITHDRAWN_NOTICE)
    const sourcesSection = card.sections.find((section) => section.id === 'sources')
    const sourceUrls = (sourcesSection?.blocks ?? []).flatMap((block) => (block.kind === 'source' ? [block.url] : []))
    expect(sourceUrls).toEqual(routeResult.sourceIndex.map((link) => link.url))
  })

  test('O2 routeOptions omits withdrawn California for a new record and labels it closed when kept', () => {
    expect(routeOptions('2026-12-02', null, withdrawnRegister)).toEqual([
      { value: 'somewhere-else', label: 'Somewhere else' },
    ])
    expect(routeOptions('2026-12-02', 'california', withdrawnRegister)).toEqual([
      { value: 'somewhere-else', label: 'Somewhere else' },
      { value: 'california', label: 'California (closed to new use)' },
    ])
  })

  test('O3 return values round-trip a record whose route is withdrawn and preserve Dana forecast figures', () => {
    const { session, record } = danaWithHelp()
    const values = toReturnValues(session, { actionIds: ['a5'] })
    expect(values).not.toBeNull()
    if (values === null) return
    const rebuilt = fromReturnValues(values)
    expect(rebuilt.ok).toBe(true)
    if (!rebuilt.ok) return
    expect(rebuilt.session.actionRecords).toHaveLength(1)
    const back = rebuilt.session.actionRecords[0]
    expect(back?.routeId).toBe('california')
    expect({ ...back, id: record.id, note: record.note }).toEqual(record)

    const input = toForecastInput(rebuilt.session)
    expect(input).not.toBeNull()
    if (input === null) return
    const result = forecast(input)
    const endOf = (dayNumber: number) => result.days[dayNumber - 1]?.combined
    expect(endOf(7)).toEqual({ kind: 'complete', cents: 3300 })
    expect(endOf(11)).toEqual({ kind: 'complete', cents: -700 })
    expect(endOf(14)).toEqual({ kind: 'complete', cents: -3700 })
  })
})
