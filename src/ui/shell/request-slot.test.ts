// Unit suite request-slot: rows V1 to V4 of ticket 17.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession } from '../../packages/domain'
import { draftOfSession } from '../screens/request/request-form'
import { createRequestHolder, type RequestDraftSlot } from './request-slot'

const slotFor = (costId: string): RequestDraftSlot => ({
  draft: { ...draftOfSession(danaExampleSession, 'c4'), costId },
  session: danaExampleSession,
})

describe('the request holder', () => {
  test('V1 a new holder reads null', () => {
    expect(createRequestHolder().read('c4')).toBeNull()
  })

  test('V2 one slot for each cost id', () => {
    const holder = createRequestHolder()
    const a = slotFor('c4')
    const b = slotFor('c5')
    holder.write('c4', a)
    holder.write('c5', b)
    expect(holder.read('c4')).toBe(a)
    expect(holder.read('c5')).toBe(b)
    const again = slotFor('c5')
    holder.write('c5', again)
    expect(holder.read('c4')).toBe(a)
    expect(holder.read('c5')).toBe(again)
  })

  test('V3 drop empties every slot', () => {
    const holder = createRequestHolder()
    holder.write('c4', slotFor('c4'))
    holder.write('c5', slotFor('c5'))
    holder.drop()
    expect(holder.read('c4')).toBeNull()
    expect(holder.read('c5')).toBeNull()
  })

  test('V4 holds is true while any slot is written', () => {
    const holder = createRequestHolder()
    expect(holder.holds()).toBe(false)
    holder.write('c4', slotFor('c4'))
    expect(holder.holds()).toBe(true)
    holder.drop()
    expect(holder.holds()).toBe(false)
  })
})
