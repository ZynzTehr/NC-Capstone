// Unit suite clear-work: rows K1 to K3.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type Command } from '../../../packages/domain'
import { createCardBillHolder } from '../../shell/card-bill-slot'
import { createEntryHolder } from '../../shell/entry-slot'
import { createContinueHolder } from '../../shell/continue-slot'
import { createQuestionHolder } from '../../shell/question-slot'
import { createRequestHolder } from '../../shell/request-slot'
import { draftOfSession } from '../request/request-form'
import { toEntryDraft } from '../enter/entry-form'
import { clearWork, holdsWork } from './clear-work'

const slot = { draft: toEntryDraft(emptySession, '2026-12-01'), session: emptySession, added: 0 }

const accept = (command: Command) => apply(emptySession, command)

describe('holdsWork', () => {
  test('K1 an empty session with no draft holds nothing', () => {
    expect(holdsWork(emptySession, null)).toBe(false)
  })
  test('K2 an empty session with a draft that was not reviewed still holds work', () => {
    expect(holdsWork(emptySession, slot)).toBe(true)
    expect(holdsWork(danaExampleSession, null)).toBe(true)
  })
})

describe('clearWork', () => {
  test('K3 it drops the draft even when the session is already empty', () => {
    const holder = createEntryHolder()
    holder.write(slot)
    clearWork(accept, holder.drop)
    expect(holder.read()).toBeNull()
  })
})

describe('holdsWork, the third argument, rows CW1 and CW2 of ticket 17', () => {
  test('CW1 another holder that holds typing counts as work', () => {
    expect(holdsWork(emptySession, null)).toBe(false)
    expect(holdsWork(emptySession, null, true)).toBe(true)
    expect(holdsWork(danaExampleSession, null, false)).toBe(true)
  })

  test('CW2 the request holder counts once it is written', () => {
    const holder = createRequestHolder()
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
    holder.write('c4', { draft: draftOfSession(danaExampleSession, 'c4'), session: danaExampleSession })
    expect(holdsWork(emptySession, null, holder.holds())).toBe(true)
  })
})

describe('holdsWork, the continue holder, row H3 of ticket 27', () => {
  test('H3 the continue holder counts once it is written', () => {
    const holder = createContinueHolder()
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
    expect(holdsWork(emptySession, null, true)).toBe(true)
    expect(holdsWork(emptySession, null, false)).toBe(false)
  })
})

describe('holdsWork, the card bill holder, row H15 of ticket 19', () => {
  test('H15 card bill wording alone or a request draft alone counts as work', () => {
    const cardBill = createCardBillHolder()
    const request = createRequestHolder()
    expect(holdsWork(emptySession, null, request.holds() || cardBill.holds())).toBe(false)
    cardBill.writeWording({ text: 'Please call me.', reasonId: null })
    expect(holdsWork(emptySession, null, request.holds() || cardBill.holds())).toBe(true)
    cardBill.drop()
    expect(holdsWork(emptySession, null, request.holds() || cardBill.holds())).toBe(false)
    request.write('c4', { draft: draftOfSession(danaExampleSession, 'c4'), session: danaExampleSession })
    expect(holdsWork(emptySession, null, request.holds() || cardBill.holds())).toBe(true)
  })
})

describe('holdsWork, the guide question holder, row Q11 of ticket 20', () => {
  test('Q11 held question counts as work and clears on drop', () => {
    const question = createQuestionHolder()
    expect(holdsWork(emptySession, null, question.holds())).toBe(false)
    question.write('x')
    expect(holdsWork(emptySession, null, question.holds())).toBe(true)
    question.drop()
    expect(holdsWork(emptySession, null, question.holds())).toBe(false)
  })
})
