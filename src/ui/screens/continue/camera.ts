// src/ui/screens/continue/camera.ts
// The camera of "Scan a code" (ticket 60, stage D). It is the one file of the app that asks the browser for a camera, and the one
// that loads the reader of last resort, a QR library, by a dynamic import, so the reader is a separate file that is
// requested only when a person presses Scan a code and the browser has no reader of its own. Both are narrow, named exceptions to
// the privacy scan and the lint rules, each with planted violations in every other file (scripts/source-bans.ts, vite.config.ts).
//
// What it keeps: nothing. A frame is drawn to one small canvas (its long side at most 640 pixels), read, and drawn over by the next;
// the canvas is cleared and set to 0 by 0 when the camera stops. The text of a square goes to one callback, which says whether it
// is a code of this site; nothing here stores, shows, logs or sends it. Every track of the stream is stopped when a code is read,
// when the person stops the camera, when the page is hidden, when a track ends by itself and when the screen is left.
import { onPageHide } from '../../shell/leave-rules'

/** The most frames read in a second. */
export const FRAMES_PER_SECOND = 8
/** The longest side of the canvas a frame is drawn to, in pixels. */
export const FRAME_LONG_SIDE = 640

/** Why the camera cannot be used: the browser refused it, or has none, or is busy (all three are one thing to say), or the page
 *  cannot scan at all (no media devices, or no reader). */
export type ScanFailure = 'refused' | 'unsupported'

/** One frame, drawn to the canvas, for a reader to read. */
export type Frame = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; width: number; height: number }
/** A reader gives the text of the square in a frame, or null when it finds none. It may reject on a frame it cannot parse. */
export type Reader = (frame: Frame) => Promise<string | null>

/** What a page hands the camera to hear back. */
export type CameraEvents = {
  /** The camera is open and looking. */
  onLooking: () => void
  /** The text of a square. True when it is a code of this site, which stops the camera; false to keep looking. */
  onText: (text: string) => boolean
  onFailure: (why: ScanFailure) => void
  /** The camera was stopped by something other than the person's own press or a code: the page was hidden, or the device left. */
  onEnded: () => void
}

/** The parts the camera needs from the browser, so a test can supply its own. */
export type CameraEnv = {
  /** Asks for the camera, or null when this page has no way to ask. */
  open: () => Promise<MediaStream> | null
  loadReader: () => Promise<Reader | null>
  makeCanvas: () => HTMLCanvasElement
  /** Runs `run` every `milliseconds` until the returned function is called. */
  every: (milliseconds: number, run: () => void) => () => void
  /** Calls `run` when the page is hidden, until the returned function is called. */
  whenHidden: (run: () => void) => () => void
  /** True when the page is already hidden before opening the camera (PS-11). */
  isHidden?: () => boolean
}

export type Camera = {
  start: (video: HTMLVideoElement, events: CameraEvents) => Promise<void>
  /** Stops everything. Safe to call at any time and more than once. */
  stop: () => void
  active: () => boolean
}

/** The canvas size for a video of this size: the same shape, the long side at most 640. Null when there is no picture yet. */
export function frameSize(videoWidth: number, videoHeight: number): { width: number; height: number } | null {
  if (!(videoWidth > 0) || !(videoHeight > 0)) return null
  const scale = Math.min(1, FRAME_LONG_SIDE / Math.max(videoWidth, videoHeight))
  return { width: Math.max(1, Math.round(videoWidth * scale)), height: Math.max(1, Math.round(videoHeight * scale)) }
}

/** The library's reader: the pixels in, the code it found (with its text) or null out. */
export type PixelReader = (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null

export type ReaderParts = {
  /** The browser's own reader, or null when it has none. */
  detector: { formats: () => Promise<string[]>; read: (frame: Frame) => Promise<string | null> } | null
  /** Loads the library. Called only when the browser has no reader that lists qr_code, and at most once. */
  importJsqr: () => Promise<PixelReader>
}

/** The browser's reader when it lists qr_code, and otherwise the library, which is asked for here and nowhere before. */
export async function chooseReader(parts: ReaderParts): Promise<Reader | null> {
  const { detector } = parts
  if (detector !== null) {
    try {
      if ((await detector.formats()).includes('qr_code')) return (frame) => detector.read(frame)
    } catch {
      // the browser's reader would not say what it reads: use the library
    }
  }
  try {
    const read = await parts.importJsqr()
    return (frame) => {
      const picture = frame.context.getImageData(0, 0, frame.width, frame.height)
      return Promise.resolve(read(picture.data, picture.width, picture.height)?.data ?? null)
    }
  } catch {
    return null
  }
}

function stopTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop()
}

/** The camera, over the parts it is given. */
export function createCamera(env: CameraEnv): Camera {
  type Running = {
    stream: MediaStream
    video: HTMLVideoElement
    canvas: HTMLCanvasElement
    context: CanvasRenderingContext2D
    stopTimer: () => void
    unwatch: () => void
  }
  /** What a start holds while it is still opening: the hidden watcher from the first moment, and the stream as soon as it arrives. */
  type Opening = { stream: MediaStream | null; video: HTMLVideoElement; unwatch: () => void }
  let phase: 'idle' | 'opening' | 'looking' = 'idle'
  /** Each start and each stop moves this on, so a promise from an earlier start finds it has been left behind. */
  let generation = 0
  let running: Running | null = null
  let opening: Opening | null = null

  const release = (): void => {
    const current = running
    running = null
    if (current === null) return
    current.stopTimer()
    current.unwatch()
    stopTracks(current.stream)
    current.video.pause()
    current.video.srcObject = null
    current.context.clearRect(0, 0, current.canvas.width, current.canvas.height)
    current.canvas.width = 0
    current.canvas.height = 0
  }

  /** Ends an opening: the watcher goes and any stream that has arrived is stopped, whatever the reader or the video is doing. */
  const abandon = (): void => {
    const current = opening
    opening = null
    if (current === null) return
    current.unwatch()
    if (current.stream !== null) stopTracks(current.stream)
    current.video.srcObject = null
  }

  const stop = (): void => {
    generation++
    abandon()
    release()
    phase = 'idle'
  }

  const start = async (video: HTMLVideoElement, events: CameraEvents): Promise<void> => {
    if (phase !== 'idle') return
    if (env.isHidden?.() === true) {
      events.onEnded()
      return
    }
    phase = 'opening'
    const mine = ++generation
    // A browser that has media devices but cannot open them can throw here, at once: that is the same as having none.
    let asked: Promise<MediaStream> | null
    try {
      asked = env.open()
    } catch {
      asked = null
    }
    if (asked === null) {
      phase = 'idle'
      events.onFailure('unsupported')
      return
    }
    // From the first moment the page being hidden, or a track ending, stops the camera, however far the opening has come: the
    // camera never runs in a tab nobody is looking at, and a stream that arrives after that is stopped as it arrives.
    const ended = (): void => {
      if (mine !== generation) return
      stop()
      events.onEnded()
    }
    const held: Opening = { stream: null, video, unwatch: env.whenHidden(ended) }
    opening = held
    // The reader is loaded while the browser asks the person, so a slow connection waits once, not twice.
    const reading = env.loadReader()
    let stream: MediaStream
    try {
      stream = await asked
    } catch {
      if (mine === generation) {
        abandon()
        phase = 'idle'
        events.onFailure('refused')
      }
      return
    }
    if (mine !== generation) {
      stopTracks(stream)
      return
    }
    held.stream = stream
    for (const track of stream.getTracks()) track.addEventListener('ended', ended)
    const reader = await reading
    // A stop, the page hidden or a track ending has already stopped the stream (abandon), so a stale start only leaves.
    if (mine !== generation) return
    const fail = (why: ScanFailure): void => {
      abandon()
      video.srcObject = null
      phase = 'idle'
      events.onFailure(why)
    }
    if (reader === null) {
      fail('unsupported')
      return
    }
    video.srcObject = stream
    try {
      await video.play()
    } catch {
      if (mine === generation) fail('refused')
      return
    }
    if (mine !== generation) return
    const canvas = env.makeCanvas()
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context === null) {
      fail('unsupported')
      return
    }
    let busy = false
    const tick = (): void => {
      if (busy || mine !== generation || running === null) return
      const size = frameSize(video.videoWidth, video.videoHeight)
      if (size === null) return
      busy = true
      if (canvas.width !== size.width) canvas.width = size.width
      if (canvas.height !== size.height) canvas.height = size.height
      context.drawImage(video, 0, 0, size.width, size.height)
      reader({ canvas, context, width: size.width, height: size.height })
        .then((text) => {
          if (text === null || mine !== generation) return
          // The camera stops after a code, and also when the page throws while it is handed the text: the page may already have
          // taken the Stop button away, so no track is left running without a way to stop it.
          let stops = true
          try {
            stops = events.onText(text)
          } finally {
            if (stops) stop()
          }
        })
        .catch(() => undefined)
        .finally(() => {
          busy = false
        })
    }
    opening = null
    running = {
      stream,
      video,
      canvas,
      context,
      stopTimer: env.every(1000 / FRAMES_PER_SECOND, tick),
      unwatch: held.unwatch,
    }
    phase = 'looking'
    events.onLooking()
  }

  return { start, stop, active: () => phase !== 'idle' }
}

/** The camera of the page: the device's own, the browser's reader if it has one, and the library otherwise. */
export function pageCamera(): Camera {
  return createCamera({
    open: () =>
      navigator.mediaDevices === undefined
        ? null
        : navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }),
    loadReader: () => {
      let detectorInstance: BarcodeDetector | null = null
      return chooseReader({
        detector:
          typeof BarcodeDetector === 'undefined'
            ? null
            : {
                formats: () => BarcodeDetector.getSupportedFormats(),
                read: async (frame) => {
                  detectorInstance ??= new BarcodeDetector({ formats: ['qr_code'] })
                  const found = await detectorInstance.detect(frame.canvas)
                  return found[0]?.rawValue ?? null
                },
              },
        importJsqr: async () => (await import('jsqr')).default,
      })
    },
    makeCanvas: () => document.createElement('canvas'),
    every: (milliseconds, run) => {
      const id = setInterval(run, milliseconds)
      return () => clearInterval(id)
    },
    isHidden: () => document.hidden,
    whenHidden: (run) => {
      const listener = (): void => {
        if (document.hidden) run()
      }
      document.addEventListener('visibilitychange', listener)
      const unPageHide = onPageHide(run)
      return () => {
        document.removeEventListener('visibilitychange', listener)
        unPageHide()
      }
    },
  })
}
