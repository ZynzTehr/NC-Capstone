// Unit suite wren-holder: rows HD1 to HD6 of ticket 58.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, isEmptySession } from '../../packages/domain'
import { armsLeavePrompt } from '../shell/leave-rules'
import { createWrenHolder, LOG_LIMIT, type Reply } from './wren-holder'

const none: Reply = { kind: 'none' }
const turn = (ask: string, reply: Reply = none) => ({ ask, word: false, reply })

describe('the Wren holder', () => {
  test('HD1 a new holder is closed, with an empty log and no pending hop', () => {
    const state = createWrenHolder().read()
    expect(state.open).toBe(false)
    expect(state.log).toEqual([])
    expect(state.hop).toBeNull()
  })
  test('HD2 thirteen turns leave the last twelve', () => {
    const holder = createWrenHolder()
    for (let at = 1; at <= LOG_LIMIT + 1; at += 1) holder.add(turn(`q${at}`))
    const log = holder.read().log
    expect(log).toHaveLength(12)
    expect(log[0]?.ask).toBe('q2')
    expect(log.at(-1)?.ask).toBe('q13')
  })
  test('HD3 a change of screen empties the log and closes the panel', () => {
    const holder = createWrenHolder()
    holder.enter('enter')
    holder.setOpen(true)
    holder.add(turn('hello'))
    expect(holder.enter('picture')).toBeNull()
    expect(holder.read().log).toEqual([])
    expect(holder.read().open).toBe(false)
    expect(holder.read().screen).toBe('picture')
  })
  test('HD3 the same screen again changes nothing', () => {
    const holder = createWrenHolder()
    holder.enter('enter')
    holder.setOpen(true)
    holder.add(turn('hello'))
    holder.enter('enter')
    expect(holder.read().log).toHaveLength(1)
    expect(holder.read().open).toBe(true)
  })
  test('HD4 a pending hop to the screen the person reaches leaves that one answer, and the hop is cleared', () => {
    const holder = createWrenHolder()
    holder.enter('enter')
    holder.add(turn('earlier'))
    const crossing = holder.add(turn('red circle'))
    holder.setHop({ to: 'picture', turn: crossing })
    const arrived = holder.enter('picture')
    expect(arrived?.turn.ask).toBe('red circle')
    expect(holder.read().log.map((held) => held.ask)).toEqual(['red circle'])
    expect(holder.read().hop).toBeNull()
  })
  test('HD4 a hop to another screen than the one reached is dropped with the log', () => {
    const holder = createWrenHolder()
    holder.enter('enter')
    const crossing = holder.add(turn('red circle'))
    holder.setHop({ to: 'picture', turn: crossing })
    expect(holder.enter('start')).toBeNull()
    expect(holder.read().log).toEqual([])
    expect(holder.read().hop).toBeNull()
  })
  test('HD5 drop empties the holder', () => {
    const holder = createWrenHolder()
    holder.enter('enter')
    holder.setOpen(true)
    const held = holder.add(turn('a'))
    holder.setHop({ to: 'picture', turn: held })
    holder.drop()
    const state = holder.read()
    expect(state.open).toBe(false)
    expect(state.log).toEqual([])
    expect(state.hop).toBeNull()
  })
  test('PS-12 drop increments drops counter while keeping screen, so Wren cancels pending timers and spotlight', () => {
    const holder = createWrenHolder()
    holder.enter('clear')
    expect(holder.read().drops).toBe(0)
    holder.drop()
    expect(holder.read().drops).toBe(1)
    expect(holder.read().screen).toBe('clear')
    holder.drop()
    expect(holder.read().drops).toBe(2)
  })
  test('HD6 a full log arms no leave prompt: only the session does', () => {
    const holder = createWrenHolder()
    for (let at = 0; at < 20; at += 1) holder.add(turn(`ssn ${at}`))
    expect(holder.read().log.length).toBe(LOG_LIMIT)
    expect(isEmptySession(emptySession)).toBe(true)
    expect(armsLeavePrompt(emptySession)).toBe(false)
  })
  test('a listener hears each change and stops when removed', () => {
    const holder = createWrenHolder()
    let heard = 0
    const stop = holder.subscribe(() => {
      heard += 1
    })
    holder.setOpen(true)
    holder.add(turn('a'))
    stop()
    holder.setOpen(false)
    expect(heard).toBe(2)
  })
  test('stage D askWord delivers one word request with its focus callback to onWord listeners until removed', () => {
    const holder = createWrenHolder()
    holder.enter('enter')
    const seen: string[] = []
    let focused = 0
    const stop = holder.onWord((request) => {
      seen.push(request.entryId)
      request.returnFocus?.()
    })
    holder.askWord('W13', () => {
      focused += 1
    })
    expect(seen).toEqual(['W13'])
    expect(focused).toBe(1)
    stop()
    holder.askWord('W18', () => {
      focused += 1
    })
    expect(seen).toEqual(['W13'])
    expect(focused).toBe(1)
  })
})
