// src/ui/landing/landing-clip.ts
// The scrub control of one film of the opening page (ticket 59, stage C): it seeks the video directly to a scroll fraction
// between 0 and 1, coalescing seeks while the decoder is busy so fast wheel flicks or scrollbar drags never stall it. It never
// calls play(), so autoplay refusal cannot break it. A film that fails to load or decode is "failed", and the stills take over
// with no console error. Pure of React and of the DOM: it takes the few members of a video element it uses, so a plain object
// tests it.
export type ClipState = 'idle' | 'ready' | 'failed'

/** The members of an `HTMLVideoElement` the scrub control uses. */
export type ClipVideo = Pick<
  HTMLVideoElement,
  'pause' | 'currentTime' | 'duration' | 'readyState' | 'seeking' | 'error' | 'addEventListener' | 'removeEventListener'
>

export type Clip = {
  state(): ClipState
  /** Seeks the film to `fraction` (0 to 1) of its length. Coalesces while a seek is in flight. */
  scrub(fraction: number): void
  /** Lets go of the video's events. The video is left as it is. */
  dispose(): void
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

/** Keeps fraction 1 inside the final frame instead of past EOF where decoders may drop the picture. */
const END_TRIM = 0.001
/** Smallest time delta worth starting a seek for (finer than 24 fps, avoids redundant seeks on tiny jitter). */
const MIN_SEEK_STEP = 1 / 60

/** How far the second still of an act is in over the first. `state` is the film's state, or null when the act has no film (its file
 *  has not been made, or its video is not on the page). With no film, or a film that failed, the scroll's own number brings the
 *  still in. While a film is loading (`idle`) the poster stays until it is ready. Once ready, the video carries every frame across
 *  `0 <= clipFraction < 1`, and at `clipFraction >= 1` the crisp high-resolution last still locks in on top. `held` is a floor the
 *  scroll insists on whatever the film is doing (e.g. holding the open door before the doorway zoom). */
export function nextStill(state: ClipState | null, scroll: number, held = 0, clipFraction = 0): number {
  const own = state === null || state === 'failed' ? scroll : state === 'ready' ? (clipFraction >= 1 ? 1 : 0) : 0
  return Math.max(own, held)
}

export function createClip(video: ClipVideo, onState: (state: ClipState) => void): Clip {
  const limit = (): number | null => {
    const duration = video.duration
    if (!Number.isFinite(duration) || duration <= 0) return null
    return Math.max(0, duration - END_TRIM)
  }

  let state: ClipState = video.error !== null ? 'failed' : video.readyState >= 2 && limit() !== null ? 'ready' : 'idle'
  let disposed = false
  let wanted = 0

  const set = (next: ClipState): void => {
    if (disposed || next === state) return
    state = next
    onState(next)
  }

  const flush = (): void => {
    if (disposed || state === 'failed') return
    if (video.error !== null) {
      set('failed')
      return
    }
    const maxTime = limit()
    if (maxTime === null || video.readyState < 1 || video.seeking) return
    const target = wanted * maxTime
    const atStart = wanted === 0 && video.currentTime > 1e-4
    const atEnd = wanted === 1 && Math.abs(video.currentTime - maxTime) > 1e-3
    if (!atStart && !atEnd && Math.abs(video.currentTime - target) < MIN_SEEK_STEP) return
    try {
      video.pause()
      video.currentTime = target
    } catch {
      set('failed')
    }
  }

  const onReady = (): void => {
    if (disposed || state === 'failed') return
    if (video.error !== null) {
      set('failed')
      return
    }
    if (video.readyState >= 2 && limit() !== null) set('ready')
    flush()
  }
  const onMetadata = (): void => flush()
  const onError = (): void => set('failed')

  video.addEventListener('loadedmetadata', onMetadata)
  video.addEventListener('loadeddata', onReady)
  video.addEventListener('canplay', onReady)
  video.addEventListener('seeked', onReady)
  video.addEventListener('error', onError)

  return {
    state: () => state,
    scrub(fraction: number) {
      if (disposed || state === 'failed') return
      wanted = clamp(fraction, 0, 1)
      flush()
    },
    dispose() {
      disposed = true
      video.removeEventListener('loadedmetadata', onMetadata)
      video.removeEventListener('loadeddata', onReady)
      video.removeEventListener('canplay', onReady)
      video.removeEventListener('seeked', onReady)
      video.removeEventListener('error', onError)
    },
  }
}
