// Unit suite memory: rows DW1 and DW2 of ticket 17, DW5 of ticket 27 and DW6 of ticket 28.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type ApplyResult, type Command } from '../../packages/domain'
import { clearWork } from '../screens/clear/clear-work'
import { toEntryDraft } from '../screens/enter/entry-form'
import { draftOfSession } from '../screens/request/request-form'
import { newContinueDraft } from '../screens/continue/continue-form'
import { createCardBillHolder } from './card-bill-slot'
import { createContinueHolder } from './continue-slot'
import { createEntryHolder } from './entry-slot'
import { createGuidedHolder } from './guided-slot'
import { createQuestionHolder } from './question-slot'
import { emptyAnswers } from '../screens/guided/guided-form'
import { toCardBillDraft } from '../screens/card-bill/card-bill-form'
import { leaveHandlers } from './leave-rules'
import { dropWork } from './memory'
import { createRequestHolder } from './request-slot'
import { createUpdateHolder } from './update-slot'
import { createWrenHolder } from '../wren/wren-holder'
import { newUpdateDraft } from '../screens/update/update-form'

function written() {
  const entry = createEntryHolder()
  const request = createRequestHolder()
  const continueDraft = createContinueHolder()
  const update = createUpdateHolder()
  const guided = createGuidedHolder()
  const cardBill = createCardBillHolder()
  const question = createQuestionHolder()
  const wren = createWrenHolder()
  wren.setOpen(true)
  wren.add({ ask: 'plan end', word: false, reply: { kind: 'none' } })
  guided.write({ answers: emptyAnswers(), step: 3 })
  continueDraft.write({ draft: newContinueDraft(), stored: null })
  update.write({ draft: newUpdateDraft(danaExampleSession, '2026-12-07'), session: danaExampleSession })
  entry.write({ draft: toEntryDraft(emptySession, '2026-12-01'), session: emptySession, added: 0 })
  request.write('c4', { draft: draftOfSession(danaExampleSession, 'c4'), session: danaExampleSession })
  cardBill.writeDraft({ draft: toCardBillDraft(emptySession, null), session: emptySession })
  cardBill.writeWording({ text: 'Please call me on weekdays.', reasonId: 'incomeLower' })
  question.write('x')
  return {
    entry,
    request,
    continueDraft,
    update,
    guided,
    cardBill,
    question,
    wren,
    drop: () => dropWork({ entry, request, continueDraft, update, guided, cardBill, question, wren }),
  }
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

  test('DW6 dropWork empties the update holder, and the leave rules and Clear reach it', () => {
    const { update, entry, drop } = written()
    expect(update.holds()).toBe(true)
    drop()
    expect(update.read()).toBeNull()
    expect(entry.read()).toBeNull()

    const leaving = written()
    leaveHandlers({ dispatch, dropEntryDraft: leaving.drop, openStart: () => undefined }).leave()
    expect(leaving.update.read()).toBeNull()

    const shown = written()
    leaveHandlers({ dispatch, dropEntryDraft: shown.drop, openStart: () => undefined }).show({ persisted: true })
    expect(shown.update.read()).toBeNull()

    const accepted = written()
    clearWork(dispatch, accepted.drop)
    expect(accepted.update.read()).toBeNull()

    const rejected = written()
    clearWork(refuse, rejected.drop)
    expect(rejected.update.holds()).toBe(true)
  })

  test('DW7 dropWork empties what was typed to Wren, so Clear my work and a leave end its log (ticket 58, PV2)', () => {
    const { wren, drop } = written()
    expect(wren.read().log).toHaveLength(1)
    expect(wren.read().open).toBe(true)
    drop()
    expect(wren.read().log).toEqual([])
    expect(wren.read().open).toBe(false)
  })

  test('GL6 dropWork empties the guided holder, and the leave rules and Clear reach it', () => {
    const { guided, drop } = written()
    expect(guided.holds()).toBe(true)
    drop()
    expect(guided.read()).toBeNull()

    const leaving = written()
    leaveHandlers({ dispatch, dropEntryDraft: leaving.drop, openStart: () => undefined }).leave()
    expect(leaving.guided.read()).toBeNull()

    const accepted = written()
    clearWork(dispatch, accepted.drop)
    expect(accepted.guided.read()).toBeNull()

    const rejected = written()
    clearWork(refuse, rejected.drop)
    expect(rejected.guided.holds()).toBe(true)
  })

  test('DW3 dropWork empties the card bill holder draft and wording, and leave rules and Clear reach it (row H4 of ticket 19)', () => {
    const { cardBill, drop } = written()
    expect(cardBill.holds()).toBe(true)
    drop()
    expect(cardBill.readDraft()).toBeNull()
    expect(cardBill.readWording()).toBeNull()
    expect(cardBill.holds()).toBe(false)

    const leaving = written()
    leaveHandlers({ dispatch, dropEntryDraft: leaving.drop, openStart: () => undefined }).leave()
    expect(leaving.cardBill.holds()).toBe(false)

    const shown = written()
    leaveHandlers({ dispatch, dropEntryDraft: shown.drop, openStart: () => undefined }).show({ persisted: true })
    expect(shown.cardBill.holds()).toBe(false)

    const accepted = written()
    clearWork(dispatch, accepted.drop)
    expect(accepted.cardBill.holds()).toBe(false)

    const rejected = written()
    clearWork(refuse, rejected.drop)
    expect(rejected.cardBill.holds()).toBe(true)
  })

  test('DW4 dropWork empties the question holder, and leave rules and Clear reach it (ticket 20)', () => {
    const { question, drop } = written()
    expect(question.read()).toBe('x')
    expect(question.holds()).toBe(true)
    drop()
    expect(question.read()).toBeNull()
    expect(question.holds()).toBe(false)

    const leaving = written()
    leaveHandlers({ dispatch, dropEntryDraft: leaving.drop, openStart: () => undefined }).leave()
    expect(leaving.question.holds()).toBe(false)

    const shown = written()
    leaveHandlers({ dispatch, dropEntryDraft: shown.drop, openStart: () => undefined }).show({ persisted: true })
    expect(shown.question.holds()).toBe(false)

    const kept = written()
    leaveHandlers({ dispatch, dropEntryDraft: kept.drop, openStart: () => undefined }).show({ persisted: false })
    expect(kept.question.holds()).toBe(true)

    const accepted = written()
    clearWork(dispatch, accepted.drop)
    expect(accepted.question.holds()).toBe(false)

    const rejected = written()
    clearWork(refuse, rejected.drop)
    expect(rejected.question.holds()).toBe(true)
  })
})
