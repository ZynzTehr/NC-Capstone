// Unit suite leave-rules: the draft is dropped when the document is left or restored, and when a clear is accepted.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type ApplyResult, type Command } from '../../packages/domain'
import { clearWork } from '../screens/clear/clear-work'
import { toEntryDraft } from '../screens/enter/entry-form'
import { createEntryHolder } from './entry-slot'
import { armsLeavePrompt, leaveHandlers } from './leave-rules'

function setup() {
  const holder = createEntryHolder()
  holder.write({ draft: toEntryDraft(emptySession, '2026-12-01'), session: emptySession, added: 0 })
  const sent: Command[] = []
  const dispatch = (command: Command): ApplyResult => {
    sent.push(command)
    return apply(emptySession, command)
  }
  let opened = 0
  const handlers = leaveHandlers({ dispatch, dropEntryDraft: holder.drop, openStart: () => (opened += 1) })
  return { holder, sent, handlers, opened: () => opened }
}

describe('the draft slot', () => {
  test('L1 a written slot is read back and a drop empties it', () => {
    const { holder } = setup()
    expect(holder.read()).not.toBeNull()
    holder.drop()
    expect(holder.read()).toBeNull()
  })
  test('L2 pagehide empties the slot and clears the session', () => {
    const { holder, sent, handlers } = setup()
    handlers.leave()
    expect(holder.read()).toBeNull()
    expect(sent).toEqual([{ type: 'clear' }])
  })
  test('L3 a persisted pageshow empties the slot and opens Start', () => {
    const { holder, handlers, opened } = setup()
    handlers.show({ persisted: true })
    expect(holder.read()).toBeNull()
    expect(opened()).toBe(1)
  })
  test('L4 a pageshow that is not persisted leaves the slot', () => {
    const { holder, handlers, opened } = setup()
    handlers.show({ persisted: false })
    expect(holder.read()).not.toBeNull()
    expect(opened()).toBe(0)
  })
  test('L5 an accepted clear empties the slot', () => {
    const { holder } = setup()
    clearWork((command) => apply(emptySession, command), holder.drop)
    expect(holder.read()).toBeNull()
  })
  test('L6 a rejected clear leaves the slot', () => {
    const { holder } = setup()
    const rejected: ApplyResult = { ok: false, session: emptySession, rejection: { kind: 'noPlan' } }
    clearWork(() => rejected, holder.drop)
    expect(holder.read()).not.toBeNull()
  })
})

describe('the leave-page prompt', () => {
  test('U8 a ZIP typed with nothing else in memory arms no prompt, and work in memory does', () => {
    // A ZIP is state of the food screen alone. The session is what the prompt reads, and a typed ZIP is not in it.
    expect(armsLeavePrompt(emptySession)).toBe(false)
    expect(armsLeavePrompt(danaExampleSession)).toBe(true)
    expect(armsLeavePrompt(danaExampleSession, true)).toBe(false)
    expect(armsLeavePrompt(danaExampleSession, false)).toBe(true)
  })
  test('pagehide and persisted pageshow invoke resetPrivateSave to drop keys and invalidate pending writes', () => {
    let resets = 0
    const holder = createEntryHolder()
    const handlers = leaveHandlers({
      dispatch: (command) => apply(emptySession, command),
      dropEntryDraft: holder.drop,
      openStart: () => undefined,
      resetPrivateSave: () => {
        resets += 1
      },
    })
    handlers.leave()
    expect(resets).toBe(1)
    handlers.show({ persisted: false })
    expect(resets).toBe(1)
    handlers.show({ persisted: true })
    expect(resets).toBe(2)
  })
})
