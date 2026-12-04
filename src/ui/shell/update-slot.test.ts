// Unit suite update-slot: rows L1 to L3 and L5 of ticket 28.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, emptySession } from '../../packages/domain'
import { holdsWork } from '../screens/clear/clear-work'
import { newUpdateDraft } from '../screens/update/update-form'
import { createUpdateHolder, draftFor } from './update-slot'

const session = danaExampleSession
const build = () => newUpdateDraft(session, '2026-12-07')

describe('the update holder', () => {
  test('L1 read, write, read, drop, read', () => {
    const holder = createUpdateHolder()
    expect(holder.read()).toBeNull()
    const slot = { draft: build(), session }
    holder.write(slot)
    expect(holder.read()).toBe(slot)
    holder.drop()
    expect(holder.read()).toBeNull()
  })

  test('L2 a draft is reused only for the session object it was built from', () => {
    let built = 0
    const counted = () => {
      built += 1
      return build()
    }
    const fresh = draftFor(null, session, counted)
    expect(fresh.session).toBe(session)
    expect(fresh.draft).toEqual(build())
    expect(built).toBe(1)
    const held = { draft: build(), session }
    expect(draftFor(held, session, counted)).toBe(held)
    expect(built).toBe(1)
    const copy: typeof session = JSON.parse(JSON.stringify(session))
    expect(copy).toEqual(session)
    const other = draftFor(held, copy, counted)
    expect(other).not.toBe(held)
    expect(other.session).toBe(copy)
    expect(built).toBe(2)
  })

  test('L3 holds follows the slot', () => {
    const holder = createUpdateHolder()
    expect(holder.holds()).toBe(false)
    holder.write({ draft: build(), session })
    expect(holder.holds()).toBe(true)
    holder.drop()
    expect(holder.holds()).toBe(false)
  })

  test('L5 an update draft makes the Clear screen offer to clear', () => {
    const holder = createUpdateHolder()
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
    holder.write({ draft: build(), session })
    expect(holdsWork(emptySession, null, holder.holds())).toBe(true)
    holder.drop()
    expect(holdsWork(emptySession, null, holder.holds())).toBe(false)
  })
})
