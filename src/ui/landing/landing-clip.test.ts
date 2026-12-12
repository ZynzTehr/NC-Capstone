// src/ui/landing/landing-clip.test.ts
// Unit suite landing-clip: the scroll-scrubbing control of one film of the opening page (ticket 59, stage C), run on a plain
// object that stands in for a video element. Proves frame-accurate scrubbing, seek coalescing while the decoder is busy,
// graceful fallback on load/decode failure (row LB14), and last-still handoff at clip end.
import { describe, expect, test } from 'vite-plus/test'
import { createClip, nextStill, type ClipState, type ClipVideo } from './landing-clip'

class FakeVideo extends EventTarget implements ClipVideo {
  private time = 0
  duration = Number.NaN
  readyState = 0
  seeking = false
  error: MediaError | null = null
  pauses = 0
  seeks: number[] = []
  throwOnSeek = false

  get currentTime(): number {
    return this.time
  }
  set currentTime(value: number) {
    if (this.throwOnSeek) throw new Error('seek refused')
    this.time = value
    this.seeks.push(value)
  }
  pause(): void {
    this.pauses += 1
  }
}

function setup(options: { duration?: number; readyState?: number } = {}) {
  const video = new FakeVideo()
  if (options.duration !== undefined) video.duration = options.duration
  if (options.readyState !== undefined) video.readyState = options.readyState
  const seen: ClipState[] = []
  const clip = createClip(video, (state) => seen.push(state))
  return { video, clip, seen }
}

describe('a film scrubs cleanly forward and backward from scroll progress', () => {
  test('starts idle until loadeddata arrives, then reports ready and applies any queued scrub fraction', () => {
    const { video, clip, seen } = setup()
    expect(clip.state()).toBe('idle')
    clip.scrub(0.5)
    expect(video.seeks).toEqual([])
    video.duration = 10
    video.readyState = 2
    video.dispatchEvent(new Event('loadeddata'))
    expect(clip.state()).toBe('ready')
    expect(seen).toEqual(['ready'])
    expect(video.currentTime).toBeCloseTo(4.9995, 4)
    expect(video.pauses).toBe(1)
  })

  test('starts ready immediately when the video already has decoded data and duration', () => {
    const { video, clip } = setup({ duration: 5, readyState: 4 })
    expect(clip.state()).toBe('ready')
    clip.scrub(0.4)
    expect(video.currentTime).toBeCloseTo(0.4 * (5 - 0.001), 4)
    clip.scrub(0)
    expect(video.currentTime).toBe(0)
  })

  test('scrubs forward and backward and clamps fractions outside [0, 1]', () => {
    const { video, clip } = setup({ duration: 10, readyState: 3 })
    clip.scrub(0.25)
    expect(video.currentTime).toBeCloseTo(0.25 * 9.999, 4)
    clip.scrub(1.5)
    expect(video.currentTime).toBeCloseTo(9.999, 4)
    clip.scrub(-0.5)
    expect(video.currentTime).toBe(0)
  })

  test('coalesces scrubs while a seek is in flight and flushes the latest target once seeked fires', () => {
    const { video, clip } = setup({ duration: 10, readyState: 3 })
    clip.scrub(0.2)
    expect(video.seeks.length).toBe(1)
    video.seeking = true
    clip.scrub(0.4)
    clip.scrub(0.6)
    clip.scrub(0.8)
    // Nothing written while the decoder is busy.
    expect(video.seeks.length).toBe(1)
    video.seeking = false
    video.dispatchEvent(new Event('seeked'))
    expect(video.seeks.length).toBe(2)
    expect(video.currentTime).toBeCloseTo(0.8 * 9.999, 4)
  })

  test('skips redundant seeks smaller than one sixty-fps step', () => {
    const { video, clip } = setup({ duration: 10, readyState: 3 })
    clip.scrub(0.5)
    expect(video.seeks.length).toBe(1)
    clip.scrub(0.5005)
    expect(video.seeks.length).toBe(1)
  })
})

describe('LB14 a film that cannot load or seek leaves the poster and raises no error', () => {
  test('an error event marks the film failed and ignores subsequent scrubs', () => {
    const { video, clip, seen } = setup({ duration: 5, readyState: 3 })
    video.dispatchEvent(new Event('error'))
    expect(clip.state()).toBe('failed')
    expect(seen).toEqual(['failed'])
    clip.scrub(0.5)
    expect(video.seeks).toEqual([])
  })

  test('a seek that throws marks the film failed without propagating', () => {
    const { video, clip } = setup({ duration: 5, readyState: 3 })
    video.throwOnSeek = true
    clip.scrub(0.5)
    expect(clip.state()).toBe('failed')
  })

  test('after dispose() the video’s events and scrubs change nothing', () => {
    const { video, clip, seen } = setup()
    clip.dispose()
    video.duration = 5
    video.readyState = 3
    video.dispatchEvent(new Event('loadeddata'))
    video.dispatchEvent(new Event('error'))
    clip.scrub(0.5)
    expect(seen).toEqual([])
    expect(video.seeks).toEqual([])
    expect(clip.state()).toBe('idle')
  })
})

describe('nextStill hands off cleanly between poster, scrubbed video and last still', () => {
  test('with no film, or a film that failed, the scroll crossfade brings the second still in', () => {
    expect(nextStill(null, 0.4)).toBe(0.4)
    expect(nextStill('failed', 0.9)).toBe(0.9)
  })

  test('while a film is loading (idle) the poster stays unless the scroll floor insists on the end still', () => {
    expect(nextStill('idle', 0.8, 0, 0.5)).toBe(0)
    expect(nextStill('idle', 0.8, 1, 0.5)).toBe(1)
  })

  test('while a ready film scrubs across [0, 1) the video shows, and at 1 the crisp last still locks in', () => {
    expect(nextStill('ready', 0.5, 0, 0)).toBe(0)
    expect(nextStill('ready', 0.5, 0, 0.5)).toBe(0)
    expect(nextStill('ready', 0.5, 0, 0.99)).toBe(0)
    expect(nextStill('ready', 0.5, 0, 1)).toBe(1)
  })

  test('held is a floor across every state', () => {
    for (const state of [null, 'idle', 'ready', 'failed'] as const) {
      expect(nextStill(state, 0, 1, 0)).toBe(1)
      expect(nextStill(state, 0, 0.4, 0.5)).toBeGreaterThanOrEqual(0.4)
    }
  })
})
