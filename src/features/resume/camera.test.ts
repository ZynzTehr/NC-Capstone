// Unit suite camera: rows RM1 to RM9 and RM6 of ticket 60 (stage D), against the camera's own logic with a stream and a reader that
// the test supplies. The browser rows (the real video element, the real camera call replaced by a canvas stream) are in
// e2e/resume-code.spec.ts. Nothing here touches a device.
import { describe, expect, test } from 'vite-plus/test'
import {
  chooseReader,
  createCamera,
  frameSize,
  FRAME_LONG_SIDE,
  FRAMES_PER_SECOND,
  type Camera,
  type CameraEnv,
  type CameraEvents,
  type Frame,
  type Reader,
  type ScanFailure,
} from './camera'

// ---- fakes

/** A stand-in with only what the camera touches. The guard says what it stands in for, so nothing here is a type assertion. */
function standIn<T>(guard: (value: unknown) => value is T, value: unknown): T {
  if (!guard(value)) throw new Error('not a stand-in')
  return value
}
const isStream = (value: unknown): value is MediaStream => typeof value === 'object' && value !== null
const isVideo = (value: unknown): value is HTMLVideoElement => typeof value === 'object' && value !== null
const isCanvas = (value: unknown): value is HTMLCanvasElement => typeof value === 'object' && value !== null
const isFrame = (value: unknown): value is Frame => typeof value === 'object' && value !== null

type FakeTrack = {
  stopped: number
  ended: (() => void)[]
  stop: () => void
  addEventListener: (type: string, run: () => void) => void
}
function fakeTrack(): FakeTrack {
  const track: FakeTrack = {
    stopped: 0,
    ended: [],
    stop: () => {
      track.stopped++
    },
    addEventListener: (type, run) => {
      if (type === 'ended') track.ended.push(run)
    },
  }
  return track
}
function fakeStream(count = 1): { stream: MediaStream; tracks: FakeTrack[] } {
  const tracks = Array.from({ length: count }, fakeTrack)
  return { stream: standIn(isStream, { getTracks: () => tracks }), tracks }
}

type FakeVideo = {
  srcObject: unknown
  videoWidth: number
  videoHeight: number
  plays: number
  pauses: number
  rejectPlay: boolean
}
function fakeVideo(width = 1280, height = 720): { video: HTMLVideoElement; state: FakeVideo } {
  const state: FakeVideo = {
    srcObject: null,
    videoWidth: width,
    videoHeight: height,
    plays: 0,
    pauses: 0,
    rejectPlay: false,
  }
  const video = {
    get srcObject() {
      return state.srcObject
    },
    set srcObject(value: unknown) {
      state.srcObject = value
    },
    videoWidth: width,
    videoHeight: height,
    play: () => {
      state.plays++
      return state.rejectPlay ? Promise.reject(new Error('blocked')) : Promise.resolve()
    },
    pause: () => {
      state.pauses++
    },
  }
  return { video: standIn(isVideo, video), state }
}

type FakeCanvas = { width: number; height: number; draws: number; clears: number; contexts: number }
function fakeCanvas(): { canvas: HTMLCanvasElement; state: FakeCanvas } {
  const state: FakeCanvas = { width: 300, height: 150, draws: 0, clears: 0, contexts: 0 }
  const context = {
    drawImage: () => {
      state.draws++
    },
    clearRect: () => {
      state.clears++
    },
  }
  const canvas = {
    get width() {
      return state.width
    },
    set width(value: number) {
      state.width = value
    },
    get height() {
      return state.height
    },
    set height(value: number) {
      state.height = value
    },
    getContext: () => {
      state.contexts++
      return context
    },
  }
  return { canvas: standIn(isCanvas, canvas), state }
}

type RigState = {
  opens: number
  loads: number
  canvases: FakeCanvas[]
  intervals: { milliseconds: number; stopped: boolean; run: () => void }[]
  hide: () => void
  unwatched: number
  settle: (stream: MediaStream) => void
  /** Lets a reader that was held (option `reader: 'held'`) arrive. */
  arrive: () => void
  refuse: (name: string) => void
  reads: (string | null | Error)[]
  events: string[]
  texts: string[]
  failures: ScanFailure[]
  isCode: (text: string) => boolean
}

function rig(
  options: { open?: 'pending' | 'none'; reader?: 'none' | 'held'; isCode?: (text: string) => boolean } = {},
): Rig {
  const pending: { resolve: (stream: MediaStream) => void; reject: (error: Error) => void }[] = []
  const state: RigState = {
    opens: 0,
    loads: 0,
    canvases: [],
    intervals: [],
    hide: () => undefined,
    unwatched: 0,
    settle: (stream) => pending[0]?.resolve(stream),
    arrive: () => undefined,
    refuse: (name) => pending[0]?.reject(Object.assign(new Error(name), { name })),
    reads: [],
    events: [],
    texts: [],
    failures: [],
    isCode: options.isCode ?? ((text) => text.startsWith('CODE')),
  }
  const reader: Reader = (frame: Frame) => {
    void frame
    const next = state.reads.shift() ?? null
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next)
  }
  const env: CameraEnv = {
    open: () => {
      state.opens++
      if (options.open === 'none') return null
      return new Promise<MediaStream>((resolve, reject) => {
        pending.push({ resolve, reject })
      })
    },
    loadReader: () => {
      state.loads++
      if (options.reader === 'held')
        return new Promise<Reader | null>((resolve) => {
          state.arrive = () => resolve(reader)
        })
      return Promise.resolve(options.reader === 'none' ? null : reader)
    },
    makeCanvas: () => {
      const made = fakeCanvas()
      state.canvases.push(made.state)
      return made.canvas
    },
    every: (milliseconds, run) => {
      const entry = { milliseconds, stopped: false, run }
      state.intervals.push(entry)
      return () => {
        entry.stopped = true
      }
    },
    whenHidden: (run) => {
      state.hide = run
      return () => {
        state.unwatched++
      }
    },
  }
  return Object.assign(state, { camera: createCamera(env), env })
}

type Rig = RigState & { camera: Camera; env: CameraEnv }

const envOf = (state: Rig): CameraEnv => state.env

const eventsOf = (state: Rig): CameraEvents => ({
  onLooking: () => state.events.push('looking'),
  onText: (text) => {
    state.texts.push(text)
    return state.isCode(text)
  },
  onFailure: (why) => state.failures.push(why),
  onEnded: () => state.events.push('ended'),
})

/** Lets the pending promises of a start run to their end. */
const later = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

async function looking(state: Rig, count = 1) {
  const { stream, tracks } = fakeStream(count)
  const video = fakeVideo()
  const started = state.camera.start(video.video, eventsOf(state))
  state.settle(stream)
  await started
  return { tracks, video, tick: () => state.intervals.at(-1)?.run() ?? undefined }
}

// ---- rows

describe('RM1 a code is read, and the camera is off at once', () => {
  test('start asks for the camera, says looking, reads a frame about 8 times a second and stops on a code', async () => {
    const state = rig()
    const { tracks, video, tick } = await looking(state, 2)
    expect(state.opens).toBe(1)
    expect(state.events).toEqual(['looking'])
    expect(state.intervals).toHaveLength(1)
    expect(state.intervals[0]?.milliseconds).toBe(1000 / FRAMES_PER_SECOND)
    expect(FRAMES_PER_SECOND).toBe(8)
    expect(video.state.srcObject).not.toBeNull()
    expect(video.state.plays).toBe(1)
    state.reads.push(null, 'CODE-OF-THIS-SITE')
    tick()
    await later()
    expect(state.texts).toEqual([])
    tick()
    await later()
    expect(state.texts).toEqual(['CODE-OF-THIS-SITE'])
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(video.state.srcObject).toBeNull()
    expect(state.intervals[0]?.stopped).toBe(true)
    expect(state.camera.active()).toBe(false)
  })
  test('the frame is drawn to one canvas, which is cleared and set to 0 by 0 when the camera stops', async () => {
    const state = rig()
    const { tick } = await looking(state)
    state.reads.push(null)
    tick()
    await later()
    expect(state.canvases).toHaveLength(1)
    expect(state.canvases[0]?.draws).toBe(1)
    expect([state.canvases[0]?.width, state.canvases[0]?.height]).toEqual([640, 360])
    state.camera.stop()
    expect([state.canvases[0]?.width, state.canvases[0]?.height]).toEqual([0, 0])
    expect(state.canvases[0]?.clears).toBeGreaterThan(0)
  })
})

describe('RM2 and RM3 the camera does not open', () => {
  for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'OverconstrainedError', 'AbortError']) {
    test(`${name} is the one failure refused, nothing is thrown, and the camera can be asked again`, async () => {
      const state = rig()
      const started = state.camera.start(fakeVideo().video, eventsOf(state))
      state.refuse(name)
      await started
      expect(state.failures).toEqual(['refused'])
      expect(state.events).toEqual([])
      expect(state.camera.active()).toBe(false)
      expect(state.intervals).toHaveLength(0)
      const again = state.camera.start(fakeVideo().video, eventsOf(state))
      expect(state.opens).toBe(2)
      void again
    })
  }
  test('a page with no media devices at all is unsupported, and asks for nothing', async () => {
    const state = rig({ open: 'none' })
    await state.camera.start(fakeVideo().video, eventsOf(state))
    expect(state.failures).toEqual(['unsupported'])
    expect(state.loads).toBe(0)
  })
  test('a browser that throws when asked for the camera is unsupported, nothing is thrown, and the camera can be asked again', async () => {
    const state = rig()
    const throwing = createCamera({
      ...envOf(state),
      open: () => {
        throw new TypeError('getUserMedia is not a function')
      },
    })
    await expect(throwing.start(fakeVideo().video, eventsOf(state))).resolves.toBeUndefined()
    expect(state.failures).toEqual(['unsupported'])
    expect(throwing.active()).toBe(false)
    await throwing.start(fakeVideo().video, eventsOf(state))
    expect(state.failures).toEqual(['unsupported', 'unsupported'])
  })
  test('no reader at all (no browser reader, and the library did not load) is unsupported and stops the stream', async () => {
    const state = rig({ reader: 'none' })
    const { stream, tracks } = fakeStream()
    const started = state.camera.start(fakeVideo().video, eventsOf(state))
    state.settle(stream)
    await started
    expect(state.failures).toEqual(['unsupported'])
    expect(tracks[0]?.stopped).toBe(1)
    expect(state.camera.active()).toBe(false)
  })
  test('a video that will not play is a refusal, and the stream is stopped', async () => {
    const state = rig()
    const { stream, tracks } = fakeStream()
    const video = fakeVideo()
    video.state.rejectPlay = true
    const started = state.camera.start(video.video, eventsOf(state))
    state.settle(stream)
    await started
    expect(state.failures).toEqual(['refused'])
    expect(tracks[0]?.stopped).toBe(1)
    expect(video.state.srcObject).toBeNull()
  })
})

describe('RM4 a square that is not a code of this site', () => {
  test('its text goes to one callback, which says no: the camera goes on looking and nothing keeps the text', async () => {
    const state = rig()
    const { tracks, tick } = await looking(state)
    state.reads.push('a text that is not a code', 'a text that is not a code')
    tick()
    await later()
    tick()
    await later()
    expect(state.texts).toEqual(['a text that is not a code', 'a text that is not a code'])
    expect(tracks[0]?.stopped).toBe(0)
    expect(state.camera.active()).toBe(true)
    expect(state.events).toEqual(['looking'])
    expect(state.failures).toEqual([])
  })
})

describe('RM5 every track is stopped, whatever stops the camera', () => {
  test('Stop the camera stops every track, clears the video and the loop, and a second stop does nothing', async () => {
    const state = rig()
    const { tracks, video } = await looking(state, 3)
    state.camera.stop()
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1, 1])
    expect(video.state.srcObject).toBeNull()
    expect(video.state.pauses).toBeGreaterThan(0)
    expect(state.intervals[0]?.stopped).toBe(true)
    expect(state.unwatched).toBe(1)
    state.camera.stop()
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1, 1])
  })
  test('a stop while the browser is still asking stops the stream the moment it arrives', async () => {
    const state = rig()
    const { stream, tracks } = fakeStream(2)
    const started = state.camera.start(fakeVideo().video, eventsOf(state))
    state.camera.stop()
    state.settle(stream)
    await started
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(state.events).toEqual([])
    expect(state.intervals).toHaveLength(0)
    expect(state.camera.active()).toBe(false)
  })
  test('the page being hidden stops every track and says the camera ended', async () => {
    const state = rig()
    const { tracks, video } = await looking(state, 2)
    state.hide()
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(video.state.srcObject).toBeNull()
    expect(state.events).toEqual(['looking', 'ended'])
    expect(state.camera.active()).toBe(false)
  })
  test('the page hidden while the browser is still asking: the stream is stopped the moment it arrives, and the page is told', async () => {
    const state = rig()
    const { stream, tracks } = fakeStream(2)
    const started = state.camera.start(fakeVideo().video, eventsOf(state))
    state.hide()
    expect(state.events).toEqual(['ended'])
    state.settle(stream)
    await started
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(state.intervals).toHaveLength(0)
    expect(state.unwatched).toBe(1)
    expect(state.camera.active()).toBe(false)
  })
  test('the page hidden while the reader is still loading: every track stops at once and the camera never reaches looking', async () => {
    const state = rig({ reader: 'held' })
    const { stream, tracks } = fakeStream(2)
    const video = fakeVideo()
    const started = state.camera.start(video.video, eventsOf(state))
    state.settle(stream)
    await later()
    state.hide()
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(state.events).toEqual(['ended'])
    state.arrive()
    await started
    expect(state.events).toEqual(['ended'])
    expect(state.intervals).toHaveLength(0)
    expect(video.state.plays).toBe(0)
    expect(state.camera.active()).toBe(false)
  })
  test('a track that ends while the reader is still loading is noticed: the camera never reaches looking', async () => {
    const state = rig({ reader: 'held' })
    const { stream, tracks } = fakeStream(2)
    const started = state.camera.start(fakeVideo().video, eventsOf(state))
    state.settle(stream)
    await later()
    tracks[1]?.ended.forEach((run) => run())
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    state.arrive()
    await started
    expect(state.events).toEqual(['ended'])
    expect(state.camera.active()).toBe(false)
  })
  test('a track that ends by itself (the device is taken away) stops the rest and says the camera ended', async () => {
    const state = rig()
    const { tracks } = await looking(state, 2)
    tracks[0]?.ended.forEach((run) => run())
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(state.events).toEqual(['looking', 'ended'])
  })
  test('a code that is read stops every track before the page is told anything else', async () => {
    const state = rig()
    const { tracks, tick } = await looking(state, 2)
    let stoppedWhenTold: number[] = []
    state.isCode = () => {
      stoppedWhenTold = tracks.map((track) => track.stopped)
      return true
    }
    state.reads.push('CODE')
    tick()
    await later()
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    // The callback decides, and the camera stops straight after it; both happen in one turn, before the next frame.
    expect(stoppedWhenTold).toEqual([0, 0])
    expect(state.intervals[0]?.stopped).toBe(true)
  })
  test('a page that throws while the code is handed over still has its camera stopped: no track runs without a Stop button', async () => {
    const state = rig()
    const { tracks, tick } = await looking(state, 2)
    state.isCode = () => {
      throw new Error('the page failed after the code was read')
    }
    state.reads.push('CODE')
    tick()
    await later()
    expect(tracks.map((track) => track.stopped)).toEqual([1, 1])
    expect(state.intervals[0]?.stopped).toBe(true)
    expect(state.camera.active()).toBe(false)
  })
  test('a frame that finishes after the camera was stopped is dropped: its text goes nowhere', async () => {
    const state = rig()
    const { tick } = await looking(state)
    state.reads.push('CODE-LATE')
    tick()
    state.camera.stop()
    await later()
    expect(state.texts).toEqual([])
  })
  test('PS-11 start does not open the camera when the page is already hidden', async () => {
    const state = rig()
    const hiddenCam = createCamera({ ...envOf(state), isHidden: () => true })
    await hiddenCam.start(fakeVideo().video, eventsOf(state))
    expect(state.opens).toBe(0)
    expect(state.loads).toBe(0)
    expect(state.events).toEqual(['ended'])
    expect(hiddenCam.active()).toBe(false)
  })
})

describe('RM8 two presses give one camera and one loop', () => {
  test('the second start does nothing until the first stops', async () => {
    const state = rig()
    const first = state.camera.start(fakeVideo().video, eventsOf(state))
    const second = state.camera.start(fakeVideo().video, eventsOf(state))
    expect(state.opens).toBe(1)
    state.settle(fakeStream().stream)
    await first
    await second
    expect(state.opens).toBe(1)
    expect(state.intervals).toHaveLength(1)
    expect(state.events).toEqual(['looking'])
    await state.camera.start(fakeVideo().video, eventsOf(state))
    expect(state.opens).toBe(1)
    state.camera.stop()
    const third = state.camera.start(fakeVideo().video, eventsOf(state))
    expect(state.opens).toBe(2)
    void third
  })
})

describe('RM9 a frame the reader cannot parse', () => {
  test('the loop goes on and says nothing', async () => {
    const state = rig()
    const { tracks, tick } = await looking(state)
    state.reads.push(new Error('cannot parse'), null, new Error('again'), 'CODE-AFTER')
    for (let at = 0; at < 4; at++) {
      tick()
      await later()
    }
    expect(state.texts).toEqual(['CODE-AFTER'])
    expect(state.failures).toEqual([])
    expect(tracks[0]?.stopped).toBe(1)
  })
  test('a frame still being read is not read again: one read at a time', async () => {
    const state = rig()
    const { tick } = await looking(state)
    state.reads.push(null, null)
    tick()
    tick()
    await later()
    expect(state.reads).toHaveLength(1)
  })
  test('a video that has no picture yet is skipped', async () => {
    const state = rig()
    const { stream } = fakeStream()
    const video = fakeVideo(0, 0)
    const started = state.camera.start(video.video, eventsOf(state))
    state.settle(stream)
    await started
    state.reads.push('CODE')
    state.intervals[0]?.run()
    await later()
    expect(state.texts).toEqual([])
    expect(state.reads).toHaveLength(1)
  })
})

describe('the size of a frame', () => {
  test('the long side is at most 640 pixels and the shape is kept', () => {
    expect(FRAME_LONG_SIDE).toBe(640)
    expect(frameSize(1280, 720)).toEqual({ width: 640, height: 360 })
    expect(frameSize(720, 1280)).toEqual({ width: 360, height: 640 })
    expect(frameSize(640, 480)).toEqual({ width: 640, height: 480 })
    expect(frameSize(320, 240)).toEqual({ width: 320, height: 240 })
    expect(frameSize(1920, 1080)).toEqual({ width: 640, height: 360 })
  })
  test('a video with no size has no frame', () => {
    expect(frameSize(0, 0)).toBeNull()
    expect(frameSize(640, 0)).toBeNull()
    expect(frameSize(Number.NaN, 480)).toBeNull()
  })
})

/** A library whose reader finds `text` in every picture that has a size, or nothing when `text` is null. */
const jsqr = (text: string | null) => () =>
  Promise.resolve((_data: Uint8ClampedArray, width: number, height: number) =>
    text !== null && width > 0 && height > 0 ? { data: text } : null,
  )

describe('RM7 the browser reader when it lists qr_code, and the library otherwise', () => {
  const frame = standIn(isFrame, {
    canvas: {},
    context: { getImageData: () => ({ data: new Uint8ClampedArray(16), width: 4, height: 4 }) },
    width: 4,
    height: 4,
  })

  test('a browser reader that lists qr_code is used, and the library is never asked for', async () => {
    let imports = 0
    const reader = await chooseReader({
      detector: {
        formats: () => Promise.resolve(['aztec', 'qr_code']),
        read: () => Promise.resolve('FROM-BROWSER'),
      },
      importJsqr: () => {
        imports++
        return jsqr('FROM-LIBRARY')()
      },
    })
    expect(await reader?.(frame)).toBe('FROM-BROWSER')
    expect(imports).toBe(0)
  })
  test('a browser reader without qr_code sends the page to the library, asked for once', async () => {
    let imports = 0
    const reader = await chooseReader({
      detector: { formats: () => Promise.resolve(['ean_13']), read: () => Promise.resolve('FROM-BROWSER') },
      importJsqr: () => {
        imports++
        return jsqr('FROM-LIBRARY')()
      },
    })
    expect(await reader?.(frame)).toBe('FROM-LIBRARY')
    expect(imports).toBe(1)
  })
  test('no browser reader at all sends the page to the library, asked for once', async () => {
    let imports = 0
    const reader = await chooseReader({
      detector: null,
      importJsqr: () => {
        imports++
        return jsqr('FROM-LIBRARY')()
      },
    })
    expect(await reader?.(frame)).toBe('FROM-LIBRARY')
    expect(imports).toBe(1)
  })
  test('a browser reader that fails to list its formats falls to the library', async () => {
    const reader = await chooseReader({
      detector: { formats: () => Promise.reject(new Error('no')), read: () => Promise.resolve('FROM-BROWSER') },
      importJsqr: jsqr('FROM-LIBRARY'),
    })
    expect(await reader?.(frame)).toBe('FROM-LIBRARY')
  })
  test('a library that does not load, with no browser reader, is no reader', async () => {
    expect(await chooseReader({ detector: null, importJsqr: () => Promise.reject(new Error('offline')) })).toBeNull()
  })
  test('the library reads the picture and returns its text, or null for a picture with no code', async () => {
    const image = { data: new Uint8ClampedArray(16), width: 2, height: 2 }
    const framed = standIn(isFrame, { canvas: {}, context: { getImageData: () => image }, width: 2, height: 2 })
    const found = await chooseReader({
      detector: null,
      importJsqr: () =>
        Promise.resolve((_data, width, height) => (width === 2 && height === 2 ? { data: 'TEXT' } : null)),
    })
    expect(await found?.(framed)).toBe('TEXT')
    const none = await chooseReader({ detector: null, importJsqr: jsqr(null) })
    expect(await none?.(framed)).toBeNull()
  })
})
