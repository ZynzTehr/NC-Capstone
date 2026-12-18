// src/app/card-bill-slot.test.ts
// Unit suite card-bill-slot: rows H1, H2 and H6 of ticket 19.
import { describe, expect, test } from 'vite-plus/test'
import { apply, emptySession, type Command } from '../domain'
import { reneeDraftedSession } from '../domain/fixtures'
import { clearWork } from './clear-work'
import { toCardBillDraft } from '../features/card-bill/card-bill-form'
import { createCardBillHolder } from './card-bill-slot'

const accept = (command: Command) => apply(emptySession, command)
const wording = { text: 'Please call me on weekdays.', reasonId: 'incomeLower' }

describe('createCardBillHolder, rows H1, H2 and H6 of ticket 19', () => {
  test('H1 starts empty, holds a draft, and drop empties both draft and wording', () => {
    const holder = createCardBillHolder()
    expect(holder.readDraft()).toBeNull()
    expect(holder.readWording()).toBeNull()
    expect(holder.holds()).toBe(false)

    const slot = {
      draft: toCardBillDraft(reneeDraftedSession, reneeDraftedSession.costs[1] ?? null),
      session: reneeDraftedSession,
    }
    holder.writeDraft(slot)
    expect(holder.readDraft()).toBe(slot)
    expect(holder.holds()).toBe(true)

    holder.writeWording(wording)
    expect(holder.readWording()).toEqual(wording)
    expect(holder.holds()).toBe(true)

    holder.drop()
    expect(holder.readDraft()).toBeNull()
    expect(holder.readWording()).toBeNull()
    expect(holder.holds()).toBe(false)
  })

  test('H2 dropWording empties wording alone and leaves a held draft intact', () => {
    let changes = 0
    const holder = createCardBillHolder(() => {
      changes += 1
    })
    holder.writeWording(wording)
    expect(holder.readWording()).toEqual(wording)
    expect(holder.holds()).toBe(true)
    expect(changes).toBe(1)

    holder.dropWording()
    expect(holder.readWording()).toBeNull()
    expect(holder.holds()).toBe(false)
    expect(changes).toBe(2)

    const slot = { draft: toCardBillDraft(emptySession, null), session: emptySession }
    holder.writeDraft(slot)
    holder.writeWording(wording)
    expect(changes).toBe(3)

    holder.dropWording()
    expect(holder.readWording()).toBeNull()
    expect(holder.readDraft()).toBe(slot)
    expect(holder.holds()).toBe(true)
    expect(changes).toBe(3)
  })

  test('H6 an accepted clear through clearWork empties both draft and wording', () => {
    const holder = createCardBillHolder()
    holder.writeDraft({ draft: toCardBillDraft(emptySession, null), session: emptySession })
    holder.writeWording(wording)
    clearWork(accept, holder.drop)
    expect(holder.readDraft()).toBeNull()
    expect(holder.readWording()).toBeNull()
    expect(holder.holds()).toBe(false)
  })
})
