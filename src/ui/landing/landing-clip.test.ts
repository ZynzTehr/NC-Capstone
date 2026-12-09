// src/ui/landing/landing-clip.test.ts
// Unit suite landing-clip: the film's control (ticket 59, stage C), run on a plain object that stands in for a video element.
// It is the logic behind row LB14: a refused or failed film leaves the poster, and a film plays once.
import { describe, expect, test } from 'vite-plus/test'
import { createClip, nextStill, type ClipState, type ClipVideo } from './landing-clip'

class FakeVideo extends EventTarget implements ClipVideo {
  currentTime = 0
  plays = 0
  pauses = 0
  refuse: 'no' | 'reject' | 'throw' | 'pending' = 'no'
  private abort: (() => void) | null = null
  play(): Promise<void> {
    this.plays += 1
    // A film that has not buffered: its promise stays pending until the video is paused, which the HTML spec answers with an
    // AbortError.
    if (this.refuse === 'pending')
      return new Promise((_done, fail) => {
        this.abort = () => fail(new DOMException('interrupted by a call to pause()', 'AbortError'))
      })
    if (this.refuse === 'throw') throw new Error('refused at once')
    if (this.refuse === 'reject') return Promise.reject(new DOMException('refused', 'NotAllowedError'))
    return Promise.resolve()
  }
  pause(): void {
    this.pauses += 1
    this.abort?.()
    this.abort = null
  }
}

function setup(refuse: 'no' | 'reject' | 'throw' | 'pending' = 'no') {
  const video = new FakeVideo()
  video.refuse = refuse
  const seen: ClipState[] = []
  const clip = createClip(video, (state) => seen.push(state))
  return { video, clip, seen }
}
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0))

describe('a film plays once and holds its last frame', () => {
  test('it starts idle, plays on play(), and is "playing" once the video says so, then "ended"', () => {
    const { video, clip, seen } = setup()
    expect(clip.state()).toBe('idle')
    clip.play()
    expect(video.plays).toBe(1)
    video.dispatchEvent(new Event('playing'))
    expect(clip.state()).toBe('playing')
    video.dispatchEvent(new Event('ended'))
    expect(clip.state()).toBe('ended')
    expect(seen).toEqual(['playing', 'ended'])
  })
  test('a second play(), while it plays and after it has ended, does nothing', () => {
    const { video, clip } = setup()
    clip.play()
    clip.play()
    video.dispatchEvent(new Event('playing'))
    clip.play()
    video.dispatchEvent(new Event('ended'))
    clip.play()
    expect(video.plays).toBe(1)
    expect(clip.state()).toBe('ended')
  })
  test('reset() goes back to the poster: it pauses, rewinds and lets the film play again', () => {
    const { video, clip } = setup()
    clip.play()
    video.dispatchEvent(new Event('playing'))
    video.currentTime = 3
    clip.reset()
    expect(clip.state()).toBe('idle')
    expect(video.currentTime).toBe(0)
    expect(video.pauses).toBe(1)
    clip.play()
    expect(video.plays).toBe(2)
  })
  test('a "playing" event that arrives after a reset is not a start', () => {
    const { video, clip } = setup()
    clip.play()
    clip.reset()
    video.dispatchEvent(new Event('playing'))
    expect(clip.state()).toBe('idle')
  })
})

describe('LB14 a film that cannot play leaves the poster and raises no error', () => {
  test('a refused play() (autoplay not allowed) is "failed", with no unhandled rejection', async () => {
    const { clip, seen } = setup('reject')
    clip.play()
    await settle()
    expect(clip.state()).toBe('failed')
    expect(seen).toEqual(['failed'])
  })
  test('a play() that throws is "failed"', () => {
    const { clip } = setup('throw')
    clip.play()
    expect(clip.state()).toBe('failed')
  })
  test('an error event (a missing or undecodable file) is "failed", and a failed film neither plays nor resets', () => {
    const { video, clip } = setup()
    video.dispatchEvent(new Event('error'))
    expect(clip.state()).toBe('failed')
    clip.play()
    clip.reset()
    expect(video.plays).toBe(0)
    expect(video.pauses).toBe(0)
    expect(clip.state()).toBe('failed')
  })
  test('after dispose() the video’s events change nothing', () => {
    const { video, clip, seen } = setup()
    clip.play()
    clip.dispose()
    video.dispatchEvent(new Event('playing'))
    video.dispatchEvent(new Event('error'))
    expect(seen).toEqual([])
    expect(clip.state()).toBe('idle')
  })
})

describe('scrolling back before a film has started is a reset, not a failure', () => {
  test('a play() still pending when reset() pauses the video rejects with AbortError, and the film stays idle and can play again', async () => {
    const { video, clip, seen } = setup('pending')
    clip.play()
    clip.reset()
    await settle()
    expect(clip.state()).toBe('idle')
    expect(seen).toEqual([])
    video.refuse = 'no'
    clip.play()
    expect(video.plays).toBe(2)
    video.dispatchEvent(new Event('playing'))
    expect(clip.state()).toBe('playing')
  })
  test('a play() that is aborted with no reset (the file was swapped under it) is still "failed"', async () => {
    const { video, clip } = setup('pending')
    clip.play()
    video.pause()
    await settle()
    expect(clip.state()).toBe('failed')
  })
})

describe('LB7c the second still of an act waits for a film that is there', () => {
  test('with no film, or a film that failed, the scroll alone brings the second still in', () => {
    expect(nextStill(null, 0.4)).toBe(0.4)
    expect(nextStill('failed', 0.9)).toBe(0.9)
  })
  test('with a film that has not started, the second still stays out at every point of the scroll (the poster shows)', () => {
    for (const scroll of [0, 0.3, 0.85, 1]) expect(nextStill('idle', scroll)).toBe(0)
  })
  test('while the film plays the second still is out, and once it has ended it is whole', () => {
    expect(nextStill('playing', 0.7)).toBe(0)
    expect(nextStill('ended', 0)).toBe(1)
  })
  test('a still the scroll holds in (the open door before the walk into the light) is whole whatever the film does, and never less than the film says', () => {
    for (const state of [null, 'idle', 'playing', 'failed', 'ended'] as const) {
      expect(nextStill(state, 0, 1)).toBe(1)
      expect(nextStill(state, 0.2, 0)).toBe(nextStill(state, 0.2))
    }
    expect(nextStill('playing', 0, 0.4)).toBe(0.4)
    expect(nextStill('ended', 0, 0.4)).toBe(1)
  })
})
