// src/ui/landing/landing-clip.ts
// The control of one film of the opening page (ticket 59, stage C): it plays once, holds its last frame, and can be reset to its
// poster. A film that cannot play (the browser refuses autoplay, the file is missing or will not decode) is "failed", and the
// poster stays: the page goes on without it, and no error reaches the console. Pure of React and of the DOM: it takes the few
// members of a video element it uses, so a plain object tests it.
export type ClipState = 'idle' | 'playing' | 'ended' | 'failed'

/** The members of an `HTMLVideoElement` the control uses. */
export type ClipVideo = Pick<
  HTMLVideoElement,
  'play' | 'pause' | 'currentTime' | 'addEventListener' | 'removeEventListener'
>

export type Clip = {
  state(): ClipState
  /** Starts the film from its first frame, once. Does nothing while it plays, after it has ended or failed. */
  play(): void
  /** Back to the poster: pauses and rewinds, so the film can play again. Does nothing after a failure. */
  reset(): void
  /** Lets go of the video's events. The video is left as it is. */
  dispose(): void
}

/** How far the second still of an act is in over the first. `state` is the film's state, or null when the act has no film (its file
 *  has not been made, or its video is not on the page). With no film, or a film that failed, the scroll's own number brings the
 *  still in. A film that is there and has not started holds the still out, so the first still (the poster) is what shows until the
 *  film plays; while it plays the still is out under it; and once it has ended the still is whole, which is the film's last frame.
 *  `held` is a number the scroll alone insists on whatever the film does (0 for none): the still is never less than it, so a person
 *  who has scrolled past what the film was to show is not left on the poster. */
export function nextStill(state: ClipState | null, scroll: number, held = 0): number {
  const own = state === null || state === 'failed' ? scroll : state === 'ended' ? 1 : 0
  return Math.max(own, held)
}

export function createClip(video: ClipVideo, onState: (state: ClipState) => void): Clip {
  let state: ClipState = 'idle'
  let disposed = false
  let started = false
  // The count of starts and resets. A refusal that belongs to an earlier start (a reset paused the video and the browser rejected
  // the pending play() with AbortError) is not a failure of the film that may now play again.
  let round = 0
  const set = (next: ClipState): void => {
    if (disposed || next === state) return
    state = next
    onState(next)
  }
  const onPlaying = (): void => {
    // A late event of a film that has been reset or has failed is not a start.
    if (state === 'idle' && started) set('playing')
  }
  const onEnded = (): void => {
    if (state === 'playing') set('ended')
  }
  const onError = (): void => set('failed')
  video.addEventListener('playing', onPlaying)
  video.addEventListener('ended', onEnded)
  video.addEventListener('error', onError)
  return {
    state: () => state,
    play() {
      if (disposed || state !== 'idle' || started) return
      started = true
      round += 1
      const mine = round
      let result: Promise<void> | undefined
      try {
        result = video.play()
      } catch {
        set('failed')
        return
      }
      // A refusal (NotAllowedError) or an abort is a film that does not play, not an error of the page.
      result?.catch(() => {
        if (mine === round) set('failed')
      })
    },
    reset() {
      if (disposed || state === 'failed') return
      started = false
      round += 1
      video.pause()
      video.currentTime = 0
      set('idle')
    },
    dispose() {
      disposed = true
      video.removeEventListener('playing', onPlaying)
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('error', onError)
    },
  }
}
