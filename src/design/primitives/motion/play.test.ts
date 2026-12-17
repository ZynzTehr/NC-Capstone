// src/design/primitives/motion/play.test.ts
// Rows MP1 to MP6 of ticket 62 (stage 3, built on the browser's own element.animate and no library, the owner's word of
// 2026-12-08). `play` is tried on a fake element that records the calls of `animate`: Still makes none, Light keeps opacity and
// colour for at most 150 ms with no delay, Full passes everything through, a finished or cancelled animation resolves the promise,
// and nothing here writes a style attribute or a style element.
import { describe, expect, test } from 'vite-plus/test'
import { grow, play, type Animatable, type Keyframes } from './play'

const noop = (): void => undefined

type Call = { keyframes: Keyframes; options: KeyframeAnimationOptions | undefined }

/** An element that records every `animate` call and hands back an animation the test settles when it likes. */
function fake(): {
  element: Animatable
  calls: Call[]
  finish: () => void
  fail: () => void
} {
  const calls: Call[] = []
  const settle = { finish: noop, fail: noop }
  // Frozen, so a write to it throws: the animation is the only thing play may do to an element.
  const element = Object.freeze({
    animate(keyframes: Keyframes, options?: KeyframeAnimationOptions) {
      calls.push({ keyframes, options })
      return {
        finished: new Promise<unknown>((resolve, reject) => {
          settle.finish = () => resolve(undefined)
          settle.fail = () => reject(new Error('cancelled'))
        }),
      }
    },
  })
  return { element, calls, finish: () => settle.finish(), fail: () => settle.fail() }
}

const MOVING: Keyframes = { opacity: [0, 1], transform: ['translateY(8px)', 'none'] }

describe('MP1 Still', () => {
  test('resolves at once, calls animate not at all, and leaves the element as it is', async () => {
    const { element, calls } = fake()
    await play(element, MOVING, { duration: 400 }, 'still')
    expect(calls).toEqual([])
    expect(Object.keys(element)).toEqual(['animate'])
  })
})

describe('MP2 Light', () => {
  test('keeps opacity only, at 150 ms at most and with no delay', () => {
    const { element, calls } = fake()
    void play(element, MOVING, { duration: 400, delay: 100 }, 'light')
    expect(calls).toHaveLength(1)
    expect(calls[0]?.keyframes).toEqual({ opacity: [0, 1] })
    expect(calls[0]?.options).toMatchObject({ duration: 150, delay: 0 })
  })
  test('keeps opacity and colour of a list of keyframes, and drops every other property', () => {
    const { element, calls } = fake()
    void play(
      element,
      [
        { opacity: 0, color: 'red', transform: 'translateX(16px)', height: '0px', offset: 0 },
        { opacity: 1, color: 'blue', transform: 'none', height: '40px', offset: 1 },
      ],
      { duration: 90, delay: 30, endDelay: 20 },
      'light',
    )
    expect(calls[0]?.keyframes).toEqual([
      { opacity: 0, color: 'red', offset: 0 },
      { opacity: 1, color: 'blue', offset: 1 },
    ])
    expect(calls[0]?.options).toMatchObject({ duration: 90, delay: 0, endDelay: 0 })
  })
  test('a growth of height is a fade at Light', () => {
    const { element, calls } = fake()
    void play(
      element,
      [
        { height: '0px', opacity: 0, overflow: 'clip' },
        { height: '90px', opacity: 1 },
      ],
      {},
      'light',
    )
    expect(calls[0]?.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }])
    expect(calls[0]?.options).toMatchObject({ duration: 150, delay: 0 })
  })
})

describe('MP3 Full', () => {
  test('passes the keyframes and the options through unchanged', () => {
    const { element, calls } = fake()
    const options = { duration: 400, delay: 100, easing: 'ease-out', fill: 'backwards' } as const
    void play(element, MOVING, options, 'full')
    expect(calls).toEqual([{ keyframes: MOVING, options }])
  })
})

describe('MP4 a level change finishes what runs', () => {
  test('a finished animation resolves the promise at once', async () => {
    const { element, finish } = fake()
    const done = play(element, MOVING, { duration: 4000 }, 'full')
    let resolved = false
    void done.then(() => {
      resolved = true
    })
    await Promise.resolve()
    expect(resolved).toBe(false)
    finish()
    await done
    expect(resolved).toBe(true)
  })
})

describe('MP5 an element taken out of the page', () => {
  test('a cancelled animation ends the promise without an exception', async () => {
    const { element, fail } = fake()
    const done = play(element, MOVING, { duration: 400 }, 'full')
    fail()
    await expect(done).resolves.toBeUndefined()
  })
  test('an element that cannot animate resolves without an exception', async () => {
    const broken: Animatable = {
      animate() {
        throw new Error('not attached')
      },
    }
    await expect(play(broken, MOVING, { duration: 400 }, 'full')).resolves.toBeUndefined()
  })
})

describe('MP6 nothing is written to the page', () => {
  test('play only animates: a frozen element, which throws at a write, is left as it is at every level', () => {
    for (const level of ['still', 'light', 'full'] as const) {
      const { element } = fake()
      expect(() => void play(element, MOVING, { duration: 200 }, level), level).not.toThrow()
      expect(Object.isFrozen(element), level).toBe(true)
      expect(Object.keys(element), level).toEqual(['animate'])
    }
  })
  test('a growth at Still does not read the page at all', async () => {
    // A node test has no page: reading one would throw. Still returns before it measures.
    const none: HTMLElement = Object.create(null)
    await expect(grow(none, 'still')).resolves.toBeUndefined()
  })
})
