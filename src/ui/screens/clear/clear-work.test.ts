// Unit suite clear-work: rows K1 to K3.
import { describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type Command } from '../../../packages/domain'
import { createEntryHolder } from '../../shell/entry-slot'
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
