// Unit suite record-form: rows F1 to F19 of ticket 22. Expected values are literals from the ticket rows.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { register, type Register } from '../../../packages/content/index'
import {
  actionSubjectWords,
  apply,
  describeAction,
  emptySession,
  responseKindWords,
  type ActionInput,
  type ActionRecord,
  type Command,
  type PlanWindow,
  type Session,
} from '../../../packages/domain'
import { recordWords } from './record-words'
import {
  actionInputOf,
  canAdd,
  channelOptions,
  draftOfRecord,
  newRecordDraft,
  recordErrors,
  recordRow,
  routeOptions,
  setReported,
  setRoute,
  setSubject,
  submitRecord,
  type RecordDraft,
} from './record-form'

const PLAN: PlanWindow = { start: '2026-12-01', lengthDays: 14 }
const unknownDay = { kind: 'unknown' } as const
const notDone = { reported: false, on: unknownDay } as const
const FORM_ERROR = { field: 'rec:form', message: 'This could not be saved. Check the form and try again.' }

const helpInput = (over: Partial<ActionInput> = {}): ActionInput => ({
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
const cardInput = (): ActionInput => ({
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
const BASE: Session = run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
const withRecord = (action: ActionInput): Session => run(BASE, { type: 'addAction', action })
const recordOf = (session: Session): ActionRecord => {
  const found = session.actionRecords[0]
  if (found === undefined) throw new Error('no record')
  return found
}
/** The help record as a draft: assistance, california, online, started on the day 2026-12-02, submitted unknown. */
const helpDraft = (over: Partial<RecordDraft> = {}): RecordDraft => ({
  ...newRecordDraft(),
  subject: 'assistance',
  routeId: 'california',
  channel: { kind: 'channel', id: 'online' },
  started: { reported: true, on: { kind: 'day', date: '2026-12-02' } },
  submitted: { reported: true, on: { kind: 'unknown' } },
  ...over,
})
const started = (on: RecordDraft['started']['on']) => helpDraft({ started: { reported: true, on } })
const errorsOf = (draft: RecordDraft, hasPlan = true) => recordErrors(draft, hasPlan)
const withdrawn = (id: string): Register => register.map((r) => (r.id === id ? { ...r, withdrawn: true } : r))
const labels = (list: { label: string }[]) => list.map((o) => o.label)

describe('the draft', () => {
  test('F1 a new draft', () => {
    expect(newRecordDraft()).toEqual({
      id: null,
      subject: null,
      routeId: null,
      channel: { kind: 'none' },
      started: { reported: false, on: { kind: 'none' } },
      submitted: { reported: false, on: { kind: 'none' } },
      evidenceHeld: false,
      verificationRequested: { reported: false, on: { kind: 'none' } },
      response: { reported: false, on: { kind: 'none' } },
      responseKind: null,
      issued: 'unknown',
      usable: 'unknown',
      access: 'unknown',
      note: '',
    })
  })

  test('F6 changing the subject clears the place, the channel and the access', () => {
    const draft = helpDraft({ access: 'available' })
    expect(setSubject(draft, 'cardBalanceReturn')).toMatchObject({
      subject: 'cardBalanceReturn',
      routeId: null,
      channel: { kind: 'none' },
      access: 'unknown',
    })
  })

  test('F7 changing the place clears the channel', () => {
    const draft = setRoute(helpDraft(), 'somewhere-else')
    expect(draft.routeId).toBe('somewhere-else')
    expect(draft.channel).toEqual({ kind: 'none' })
  })

  test('F8 an answer that is not reported loses its day and its kind', () => {
    const draft = helpDraft({
      response: { reported: true, on: { kind: 'day', date: '2026-12-05' } },
      responseKind: 'approved',
    })
    const cleared = setReported(draft, 'response', false)
    expect(cleared.response).toEqual({ reported: false, on: { kind: 'none' } })
    expect(cleared.responseKind).toBeNull()
    const again = setReported(cleared, 'response', true)
    expect(again.response).toEqual({ reported: true, on: { kind: 'none' } })
  })

  test('F19 a record as a draft', () => {
    const help = recordOf(withRecord(helpInput()))
    expect(draftOfRecord(help, PLAN)).toEqual({
      id: 'a1',
      subject: 'assistance',
      routeId: 'california',
      channel: { kind: 'channel', id: 'online' },
      started: { reported: true, on: { kind: 'day', date: '2026-12-02' } },
      submitted: { reported: true, on: { kind: 'unknown' } },
      evidenceHeld: false,
      verificationRequested: { reported: false, on: { kind: 'none' } },
      response: { reported: false, on: { kind: 'none' } },
      responseKind: null,
      issued: 'unknown',
      usable: 'unknown',
      access: 'unknown',
      note: '',
    })
    const card = draftOfRecord(recordOf(withRecord(cardInput())), PLAN)
    expect(card).toMatchObject({ routeId: null, channel: { kind: 'none' }, access: 'unavailable', usable: 'no' })
    const early = recordOf(
      withRecord(helpInput({ started: { reported: true, on: { kind: 'known', date: '2026-11-28' } } })),
    )
    expect(draftOfRecord(early, PLAN).started).toEqual({ reported: true, on: { kind: 'other', date: '2026-11-28' } })
    expect(draftOfRecord(early, null).started).toEqual({ reported: true, on: { kind: 'other', date: '2026-11-28' } })
  })
})

describe('the errors', () => {
  test('F2 a new draft is not ready to save', () => {
    const result = submitRecord(newRecordDraft(), BASE)
    expect(result).toEqual({ ok: false, errors: [{ field: 'rec:subject', message: 'Choose what this is about.' }] })
  })

  test('F3 the place and the channel are asked for in turn', () => {
    const noPlace = { ...newRecordDraft(), subject: 'assistance' } as RecordDraft
    expect(errorsOf(noPlace)).toEqual([{ field: 'rec:route', message: 'Choose the place.' }])
    const noChannel = { ...noPlace, routeId: 'california' }
    expect(errorsOf(noChannel)).toEqual([{ field: 'rec:channel', message: 'Choose how, or choose Not sure.' }])
    const notSure = submitRecord({ ...noChannel, channel: { kind: 'notSure' } }, BASE)
    expect(notSure.ok).toBe(true)
    if (notSure.ok) {
      const [first] = notSure.commands
      expect(first?.type === 'addAction' ? first.action.channel : 'x').toBeNull()
    }
  })

  test('F4 the day of a reported fact', () => {
    expect(errorsOf(started({ kind: 'none' }))).toEqual([
      { field: 'rec:started:on', message: 'Choose the day, or choose Date not known.' },
    ])
    expect(errorsOf(started({ kind: 'other', date: '' }))).toEqual([
      { field: 'rec:started:on', message: 'Enter the date.' },
    ])
    expect(errorsOf(started({ kind: 'other', date: '2026-02-30' }))).toEqual([
      { field: 'rec:started:on', message: 'Enter a real date.' },
    ])
    expect(errorsOf(started({ kind: 'none' }), false)).toEqual([
      { field: 'rec:started:on', message: 'Choose I know the date, or Date not known.' },
    ])
  })

  test('F4 the other facts name their own field', () => {
    const none = { reported: true, on: { kind: 'none' } } as const
    const fields = errorsOf(helpDraft({ submitted: none, verificationRequested: none, response: none })).map(
      (e) => e.field,
    )
    expect(fields).toEqual(['rec:submitted:on', 'rec:verification:on', 'rec:response:on'])
  })

  test('F11 the note', () => {
    const three = submitRecord(helpDraft({ note: '   ' }), BASE)
    expect(three.ok).toBe(true)
    if (three.ok) expect(recordOf(three.session).note).toBeNull()
    const long = submitRecord(helpDraft({ note: 'x'.repeat(201) }), BASE)
    expect(long).toEqual({
      ok: false,
      errors: [{ field: 'rec:note', message: 'Keep the note to 200 characters or fewer.' }],
    })
    const padded = submitRecord(helpDraft({ note: '  Ask about the paper form ' }), BASE)
    expect(padded.ok).toBe(true)
    if (padded.ok) expect(recordOf(padded.session).note).toBe('Ask about the paper form')
  })
})

describe('saving', () => {
  test('F5 the help record as a draft sends one addAction', () => {
    const result = submitRecord(helpDraft(), BASE)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('not ok')
    expect(result.commands).toEqual([{ type: 'addAction', action: helpInput() }])
    expect(result.id).toBe('a1')
  })

  test('F9 a record submitted unchanged sends nothing', () => {
    const session = withRecord(helpInput())
    const result = submitRecord(draftOfRecord(recordOf(session), PLAN), session)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('not ok')
    expect(result.commands).toEqual([])
    expect(result.session).toBe(session)
    expect(result.id).toBe('a1')
  })

  test('F10 one changed fact sends one editAction', () => {
    const session = withRecord(helpInput())
    const draft = {
      ...draftOfRecord(recordOf(session), PLAN),
      submitted: { reported: false, on: { kind: 'none' } },
    } as RecordDraft
    const result = submitRecord(draft, session)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('not ok')
    expect(result.commands).toEqual([{ type: 'editAction', id: 'a1', action: helpInput({ submitted: notDone }) }])
  })

  test('F12 six records are the most, but a saved one can still change', () => {
    let session = BASE
    for (let i = 0; i < 6; i += 1) session = run(session, { type: 'addAction', action: helpInput() })
    expect(canAdd(session)).toBe(false)
    expect(canAdd(BASE)).toBe(true)
    const edit = submitRecord({ ...helpDraft({ evidenceHeld: true }), id: 'a2' }, session)
    expect(edit.ok).toBe(true)
  })

  test('F16 a rejection is one error with no typed value in it', () => {
    let full = BASE
    for (let i = 0; i < 6; i += 1) full = run(full, { type: 'addAction', action: helpInput() })
    expect(submitRecord(helpDraft({ note: 'SEED-NOTE-W9' }), full)).toEqual({ ok: false, errors: [FORM_ERROR] })
    expect(submitRecord({ ...helpDraft({ note: 'SEED-NOTE-W9' }), id: 'a9' }, BASE)).toEqual({
      ok: false,
      errors: [FORM_ERROR],
    })
    expect(JSON.stringify(FORM_ERROR)).not.toContain('SEED-NOTE-W9')
  })

  test('F17 a card draft builds no route and no channel', () => {
    const draft = { ...setSubject(newRecordDraft(), 'cardBalanceReturn'), access: 'available' as const }
    const result = submitRecord(draft, BASE)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('not ok')
    const [first] = result.commands
    expect(first?.type === 'addAction' ? first.action : null).toMatchObject({
      subject: 'cardBalanceReturn',
      routeId: null,
      channel: null,
      access: 'available',
    })
  })
})

describe('the choices and the rows', () => {
  test('F13 the places offered for a new record', () => {
    expect(routeOptions('2026-12-03', null)).toEqual([
      { value: 'california', label: 'California' },
      { value: 'somewhere-else', label: 'Somewhere else' },
    ])
    const closed = withdrawn('california')
    expect(routeOptions('2026-12-03', null, closed)).toEqual([{ value: 'somewhere-else', label: 'Somewhere else' }])
    const kept = routeOptions('2026-12-03', 'california', closed)
    expect(kept).toHaveLength(2)
    expect(kept.at(-1)).toEqual({ value: 'california', label: 'California (closed to new use)' })
  })

  test('F14 the channels of a place', () => {
    expect(labels(channelOptions('california'))).toEqual([
      'Online',
      'By phone',
      'By mail',
      'By fax',
      'In person',
      'Paper form',
      'Not sure',
    ])
    expect(channelOptions('california').map((o) => o.value)).toEqual([
      'online',
      'phone',
      'mail',
      'fax',
      'in-person',
      'paper-form',
      'not-sure',
    ])
    expect(channelOptions('somewhere-else')).toEqual([
      { value: 'directory', label: "Find my state's agency" },
      { value: 'not-sure', label: 'Not sure' },
    ])
    expect(channelOptions(null)).toEqual([{ value: 'not-sure', label: 'Not sure' }])
    expect(channelOptions('old-place')).toEqual([{ value: 'not-sure', label: 'Not sure' }])
  })

  test('F15 a record of a closed place shows the notice and the sources', () => {
    const record = recordOf(withRecord(helpInput()))
    const row = recordRow(record, 1, PLAN, '2026-12-03', withdrawn('california'))
    expect(row.notice).toBe('This route is closed to new use on this site. The official sources are listed below.')
    expect(row.sources).toHaveLength(8)
    expect(row.sources[0]?.id).toBe('state-calfresh')
    expect(row.sources.map((s) => s.id)).toEqual([
      'state-calfresh',
      'benefitscal',
      'cdss-letter',
      'cf285',
      'county-list',
      'office-finder',
      'food-banks',
      'food-source',
    ])
    expect(row.label).toBe('California, Online')
    expect(row.text).toBe(describeAction(record, PLAN))
    const open = recordRow(record, 1, PLAN, '2026-12-03')
    expect(open.notice).toBeNull()
    expect(open.sources).toEqual([])
  })

  test('F18 no string of the screen is a banned phrase', () => {
    const strings: string[] = []
    const walk = (value: unknown): void => {
      if (typeof value === 'string') strings.push(value)
      else if (typeof value === 'function') strings.push(String(value(3)))
      else if (typeof value === 'object' && value !== null) Object.values(value).forEach(walk)
    }
    walk(recordWords)
    walk(actionSubjectWords)
    walk(responseKindWords)
    const help = recordOf(withRecord(helpInput()))
    strings.push(describeAction(help, PLAN), describeAction(recordOf(withRecord(cardInput())), PLAN))
    expect(strings.length).toBeGreaterThan(50)
    expect(strings.flatMap((text) => findBannedPhrases(text))).toEqual([])
  })
})

const planned = (note: string): RecordDraft => ({
  ...newRecordDraft(),
  subject: 'assistance',
  routeId: 'california',
  channel: { kind: 'channel', id: 'online' },
  started: { reported: true, on: { kind: 'day', date: '2026-12-02' } },
  submitted: { reported: true, on: { kind: 'unknown' } },
  note,
})
const planSession = (): Session => {
  const result = apply(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
  if (!result.ok) throw new Error('plan rejected')
  return result.session
}

describe('actionInputOf, rows J1 and J2 of ticket 27', () => {
  test('J1 the input equals the action submitRecord puts in its command', () => {
    const draft = planned('  typed note  ')
    const submitted = submitRecord(draft, planSession())
    if (!submitted.ok) throw new Error('not ok')
    const command = submitted.commands[0]
    if (command?.type !== 'addAction') throw new Error('no addAction')
    expect(actionInputOf(draft)).toEqual(command.action)
    expect(command.action.note).toBe('  typed note  ')
  })

  test('J2 a typed note is in the input, and no note is null', () => {
    expect(actionInputOf(planned('a note')).note).toBe('a note')
    expect(actionInputOf(planned('')).note).toBeNull()
  })
})
