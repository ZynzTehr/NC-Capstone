// Unit suite memory: rows DW1 and DW2 of ticket 17, and DW5 of ticket 27.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type ApplyResult, type Command } from '../../packages/domain'
import { clearWork } from '../screens/clear/clear-work'
import { toEntryDraft } from '../screens/enter/entry-form'
import { draftOfSession } from '../screens/request/request-form'
import { newContinueDraft } from '../screens/continue/continue-form'
import { createContinueHolder } from './continue-slot'
import { createEntryHolder } from './entry-slot'
import { leaveHandlers } from './leave-rules'
import { dropWork } from './memory'
import { createRequestHolder } from './request-slot'

function written() {
  const entry = createEntryHolder()
  const request = createRequestHolder()
  const continueDraft = createContinueHolder()
  continueDraft.write({ draft: newContinueDraft(), stored: null })
  entry.write({ draft: toEntryDraft(emptySession, '2026-12-01'), session: emptySession, added: 0 })
  request.write('c4', { draft: draftOfSession(danaExampleSession, 'c4'), session: danaExampleSession })
  return { entry, request, continueDraft, drop: () => dropWork({ entry, request, continueDraft }) }
}

const dispatch = (command: Command): ApplyResult => apply(emptySession, command)
const refuse = (): ApplyResult => ({ ok: false, session: emptySession, rejection: { kind: 'noPlan' } })

describe('dropWork', () => {
  test('DW1 one call empties both holders', () => {
    const { entry, request, drop } = written()
    drop()
    expect(entry.read()).toBeNull()
    expect(request.read('c4')).toBeNull()
    expect(request.holds()).toBe(false)
  })

  test('DW2 the leave rules and the Clear screen reach it', () => {
    const leaving = written()
    leaveHandlers({ dispatch, dropEntryDraft: leaving.drop, openStart: () => undefined }).leave()
    expect(leaving.entry.read()).toBeNull()
    expect(leaving.request.holds()).toBe(false)

    const shown = written()
    leaveHandlers({ dispatch, dropEntryDraft: shown.drop, openStart: () => undefined }).show({ persisted: true })
    expect(shown.entry.read()).toBeNull()
    expect(shown.request.holds()).toBe(false)

    const kept = written()
    leaveHandlers({ dispatch, dropEntryDraft: kept.drop, openStart: () => undefined }).show({ persisted: false })
    expect(kept.entry.read()).not.toBeNull()
    expect(kept.request.holds()).toBe(true)

    const accepted = written()
    clearWork(dispatch, accepted.drop)
    expect(accepted.entry.read()).toBeNull()
    expect(accepted.request.holds()).toBe(false)

    const rejected = written()
    clearWork(refuse, rejected.drop)
    expect(rejected.entry.read()).not.toBeNull()
    expect(rejected.request.holds()).toBe(true)
  })

  test('DW5 dropWork with the continue holder written leaves it empty', () => {
    const { continueDraft, drop } = written()
    expect(continueDraft.holds()).toBe(true)
    drop()
    expect(continueDraft.read()).toBeNull()
    expect(continueDraft.holds()).toBe(false)
  })
})
