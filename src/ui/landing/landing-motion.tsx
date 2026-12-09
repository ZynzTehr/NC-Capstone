// src/ui/landing/landing-motion.tsx
// The motion chunk of the opening page (ticket 59, stage B). It is loaded only at the Full level, by the still chunk, after the
// first act is on screen, and it is the only file that imports GSAP (the allowed-packages table of scripts/source-bans.ts).
//
// It lifts the page's own stacked markup into a scrolled film: the stage is fixed, the track under it supplies the scroll, and
// ScrollTrigger turns the scroll position into one smoothed number, `p`, from 0 to 1. Everything the film draws comes from
// `filmAt(p)` in landing-film.ts. Act 3 scales the real app layer, which the gate already mounted under the page, into the
// window and then up to the whole screen, so the last frame of the film is the first frame of the app. When the smoothed
// number reaches 1 the page ends by itself.
//
// The script touches only what the page's own markup marks with `data-part` and the layer the gate marks with
// `data-app-layer`, writes only through the CSSOM (never a `style` attribute), and puts every property it wrote back when the
// film goes: at "Stills only", at a lower level, at a device that asks for less motion, and at the end.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useCallback, useEffect, useLayoutEffect, useRef, type ReactElement, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { DEMONSTRATION_LINE } from '../shell/demonstration-line'
import { windowFraction } from './landing-acts'
import { ACT_TWO_FILES_AT, LANDING_FILES, pictureFor, POSTER_FONT_EVENT } from './landing-assets'
import { createClip, nextStill, type Clip } from './landing-clip'
import {
  actTwoClipAt,
  coverPoint,
  DOORS_IN_SUBURB,
  DOORS_STRAIGHT_ON,
  DOORWAY,
  filmAt,
  objectPositionX,
  SECOND_ACT_AT,
  STILL_ASPECT,
  THIRD_ACT_AT,
  type Film,
} from './landing-film'
import styles from './landing-motion.module.css'
import { LightCanvas, type LightHandle } from './light-canvas'

gsap.registerPlugin(ScrollTrigger)

/** How long the picture takes to catch up with the scroll, in seconds. At least 0.8, so a flick of the wheel cannot flash the
 *  screen between the dark scenes and the cream of the app (ticket 59, decision 17; WCAG 2.3.1). */
const SMOOTHING_SECONDS = 1

/** The gap kept between the window and the words above it and the line below it, as a share of the screen's height. */
const WINDOW_MARGIN = 0.02
/** The width of the window's ink edge, in pixels. */
const EDGE = 2
/** The film of act 1 starts this long after the page shows, in milliseconds (ticket 59, the three acts). */
const FIRST_CLIP_DELAY = 500
/** Where, on the track, the scroll alone brings the open door in over the closed one, when act 1 has no film of the door opening. */
const DOOR_MIX: readonly [number, number] = [0.05, 0.14]

type Props = {
  root: RefObject<HTMLElement | null>
  stage: RefObject<HTMLDivElement | null>
  /** The act (0, 1 or 2) the stacked page shows when the film starts, so a person who has already scrolled keeps their place. */
  startAt: () => number
  /** The film is running (true) or has gone (false). */
  onFilm: (running: boolean) => void
  /** The film is on the stage (true), or the stacked page is. Only a film that runs asks for the clips, the dust and the light's
   *  canvas, so a page that does not fit them never fetches them. */
  running: boolean
  /** The button reads "Open the app" (true) from the start of the window's growth. */
  onLate: (late: boolean) => void
  /** The act more than half in, for the place "Stills only" keeps. */
  onAct: (index: number) => void
  /** The smoothed film reached its end: the page ends. */
  onFinish: () => void
  /** The phone's composition: smaller files, and the light in another place. */
  narrow: boolean
  /** The first act has gone by 60 percent, so act 2's files may be asked for. */
  ahead: boolean
  onAhead: (ahead: boolean) => void
}

type Part = { section: HTMLElement; text: HTMLElement; art: HTMLElement | null; foot: HTMLElement }
type Point = { x: number; y: number }
/** The places the film lays its pictures and its light by, in the pixels of the screen, taken again whenever the page is measured. */
type Spots = {
  /** The doorway of act 1's open door, which is where the walk into the light goes and where the light is. */
  doorway: Point
  /** The library's doors in the suburban still, and where they are carried to: the middle of the still of the doors straight on. */
  suburb: Point
  straightOn: Point
}

/** The still of `layer` in an act's picture, when it is on the page. */
const layerOf = (part: Part | undefined, layer: 'base' | 'mid' | 'next'): HTMLElement | null =>
  part?.art?.querySelector<HTMLElement>(`[data-layer="${layer}"]`) ?? null

/** The page's own markup, by the `data-part` marks of landing.tsx. Null when any of it is missing, and then there is no film. */
function readParts(stage: HTMLElement): Part[] | null {
  const parts: Part[] = []
  for (const number of [1, 2, 3]) {
    const section = stage.querySelector<HTMLElement>(`[data-act="${number}"]`)
    const text = section?.querySelector<HTMLElement>('[data-part="text"]')
    const foot = section?.querySelector<HTMLElement>('[data-part="foot"]')
    if (section == null || text == null || foot == null) return null
    parts.push({ section, text, art: section.querySelector<HTMLElement>('[data-part="art"]'), foot })
  }
  return parts
}

const fixed = (value: number): string => value.toFixed(3)

const mixed = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The film of act 1 or act 2, laid inside the act's picture, between its two stills. It is there only when its file has been made,
 *  and then it plays once, from a poster that is the act's first still. Muted, with no controls, and hidden from assistive
 *  technology: the words carry the meaning. The file and the poster are read from the manifest. */
function ClipSlot(props: {
  host: HTMLElement | null
  index: 0 | 1
  narrow: boolean
  slot: (element: HTMLVideoElement | null) => void
}): ReactElement | null {
  const { host, index, narrow, slot } = props
  const picture = pictureFor(index, 'full', narrow)
  if (host === null || picture.clip === null || LANDING_FILES[picture.clip] === undefined) return null
  return createPortal(
    <video
      // Keyed by its file, so the narrow and the wide composition are two elements, each with a film of its own.
      key={picture.clip}
      ref={slot}
      className={styles.clip}
      src={LANDING_FILES[picture.clip]}
      poster={LANDING_FILES[picture.mid ?? picture.base]}
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      data-part="clip"
    />,
    host,
  )
}

export default function LandingMotion(props: Props): ReactElement | null {
  const { root, stage, startAt, onFilm, running, onLate, onAct, onFinish, narrow: narrowProp, ahead, onAhead } = props
  // The light's canvas, when WebGL is to be had, and the redraw it asks for when its context is lost, so the CSS light shows at once.
  const lightHandle = useRef<LightHandle | null>(null)
  const redraw = useRef<() => void>(() => undefined)
  const onLost = useCallback(() => redraw.current(), [])
  const onHandle = useCallback((handle: LightHandle | null) => {
    lightHandle.current = handle
  }, [])
  // The two films of the acts, and the dust, when their files have been made.
  const videos = useRef<(HTMLVideoElement | null)[]>([null, null])
  const dust = useRef<HTMLVideoElement | null>(null)
  const slotFirst = useCallback((element: HTMLVideoElement | null) => {
    videos.current[0] = element
  }, [])
  const slotSecond = useCallback((element: HTMLVideoElement | null) => {
    videos.current[1] = element
  }, [])
  const glowCold = useRef<HTMLDivElement | null>(null)
  const glowWarm = useRef<HTMLDivElement | null>(null)
  const rays = useRef<HTMLDivElement | null>(null)
  const frame = useRef<HTMLDivElement | null>(null)
  const pin = useRef<HTMLParagraphElement | null>(null)

  // A layout effect, so the stage is set before the first paint of the film and the act on screen does not jump.
  useLayoutEffect(() => {
    const rootElement = root.current
    const stageElement = stage.current
    const layer = document.querySelector<HTMLElement>('[data-app-layer]')
    const cold = glowCold.current
    const warm = glowWarm.current
    const sweep = rays.current
    const edge = frame.current
    const pinned = pin.current
    if (rootElement === null || stageElement === null || layer === null) return undefined
    if (cold === null || warm === null || sweep === null || edge === null || pinned === null) return undefined
    // A film that is not to be shows the stacked page for good, with each act's one still (the open door, the suburban library).
    const decline = (): undefined => {
      onFilm(false)
      return undefined
    }
    const parts = readParts(stageElement)
    const { track, film: filmClass, layer: layerClass } = styles
    if (parts === null || track === undefined || filmClass === undefined || layerClass === undefined) return decline()
    // The brand chip stays at the top while the film runs, as the buttons do, instead of scrolling away with the track.
    const brand = document.querySelector<HTMLElement>('[data-landing-brand]')

    // Every property written is recorded, so the film can put the page back exactly as it found it.
    const written = new Map<HTMLElement, Set<string>>()
    const put = (element: HTMLElement, property: string, value: string): void => {
      element.style.setProperty(property, value)
      const known = written.get(element) ?? new Set<string>()
      known.add(property)
      written.set(element, known)
    }
    const release = (): void => {
      for (const [element, properties] of written) {
        for (const property of properties) element.style.removeProperty(property)
        if (element.getAttribute('style') === '') element.removeAttribute('style')
      }
      written.clear()
    }

    // The film runs only while the device allows motion. A device that asks for less ends it at once, before React has
    // lowered the level; the film is torn down by hand (killed, not reverted, so nothing is drawn on the way out).
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduce.matches) return decline()
    const phone = matchMedia('(max-width: 40em)')
    let narrow = phone.matches

    // The film starts at the act the stacked page shows, or at the start when nothing has moved it. The track is as long as the
    // film, so the place on it is the share of the way to the act's start.
    const first = startAt()
    const startP = first === 2 ? THIRD_ACT_AT : first === 1 ? SECOND_ACT_AT : 0

    rootElement.classList.add(track)
    stageElement.classList.add(filmClass)
    stageElement.setAttribute('data-landing-chrome', '')
    layer.classList.add(layerClass)
    layer.setAttribute('data-landing-chrome', '')
    pinned.setAttribute('data-landing-chrome', '')
    if (brand !== null) {
      put(brand, 'position', 'fixed')
      brand.setAttribute('data-landing-chrome', '')
    }
    const undo = (): void => {
      release()
      rootElement.classList.remove(track)
      stageElement.classList.remove(filmClass)
      stageElement.removeAttribute('data-landing-chrome')
      layer.classList.remove(layerClass)
      layer.removeAttribute('data-landing-chrome')
      pinned.removeAttribute('data-landing-chrome')
      brand?.removeAttribute('data-landing-chrome')
    }
    // The film begins where the page is: at the start, unless a hand has already scrolled the stacked page. A scroll restored by
    // a reload would otherwise open it half way through.
    document.documentElement.scrollTop = startP * (document.documentElement.scrollHeight - innerHeight)

    // The measures the film places things by: the natural size of the app layer, and the places of the three pictures
    // and of the window at rest. They are taken again whenever ScrollTrigger refreshes, which it does on a resize.
    let width = layer.offsetWidth
    let height = layer.offsetHeight
    let spots: Spots = { doorway: { x: 0, y: 0 }, suburb: { x: 0, y: 0 }, straightOn: { x: 0, y: 0 } }
    let windowCentre: Point = { x: 0, y: 0 }
    let rest = { x: 0, y: 0, width: 0, height: 0 }
    const measure = (): void => {
      width = layer.offsetWidth
      height = layer.offsetHeight
      const text = parts[2]?.text.getBoundingClientRect()
      const foot = parts[2]?.foot.getBoundingClientRect()
      const top = (text?.bottom ?? 0) + height * WINDOW_MARGIN
      const bottom = (foot?.top ?? height) - height * WINDOW_MARGIN
      const restWidth = windowFraction(0, narrow) * width
      const restHeight = Math.max(0, Math.min((restWidth * height) / width, bottom - top))
      rest = {
        x: (width - restWidth) / 2,
        y: top + (bottom - top - restHeight) / 2,
        width: restWidth,
        height: restHeight,
      }
      // The places are worked out from the pictures' layout boxes, which a transform does not change, and the way `cover` fills them.
      const spot = (element: HTMLElement | null, aspect: number, x: number, point: { u: number; v: number }): Point => {
        if (element === null) return { x: width / 2, y: height / 2 }
        const place = coverPoint(
          { width: element.offsetWidth, height: element.offsetHeight },
          aspect,
          { x, y: 0.5 },
          point,
        )
        return { x: element.offsetLeft + place.x, y: element.offsetTop + place.y }
      }
      // The suburb's cut is whatever the stylesheet gives it at this window (a phone, or any window taller than it is wide, moves it
      // to the right so the doors stay in view), read from the act's own frame, which is on the page before act 2's files are, so the
      // film and the stylesheet cannot disagree.
      const suburbFrame = parts[1]?.art
      const suburbX =
        suburbFrame == null ? 0.5 : objectPositionX(getComputedStyle(suburbFrame).getPropertyValue('--suburb-cut'))
      spots = {
        doorway: spot(parts[0]?.art ?? null, STILL_ASPECT, 0.5, DOORWAY),
        suburb: spot(parts[1]?.art ?? null, STILL_ASPECT, suburbX, DOORS_IN_SUBURB),
        straightOn: spot(parts[1]?.art ?? null, STILL_ASPECT, 0.5, DOORS_STRAIGHT_ON),
      }
      windowCentre = { x: rest.x + rest.width / 2, y: rest.y + rest.height / 2 }
    }

    // The stage is fixed and does not scroll, so what an act does not show on it is out of reach. The film runs only while every
    // line of every act, and its demonstration line, is whole inside the window and clear of the buttons and the chip: on a short
    // window, a landscape phone or a text size of 200 percent the stacked page, which grows to fit, stays.
    const fits = (): boolean => {
      const covers = [
        ...document.querySelectorAll<HTMLElement>('[data-landing-open] > [data-landing-chrome] button'),
        ...document.querySelectorAll<HTMLElement>('[data-landing-brand] > *'),
      ]
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => element.getBoundingClientRect())
      for (const part of parts) {
        const lines = [...part.text.querySelectorAll<HTMLElement>('h1, h2, h3, p'), part.foot]
        for (const line of lines) {
          const box = line.getBoundingClientRect()
          if (box.top < 0 || box.bottom > innerHeight + 1 || box.left < 0 || box.right > innerWidth + 1) return false
          for (const cover of covers) {
            if (box.left < cover.right && box.right > cover.left && box.top < cover.bottom && box.bottom > cover.top) {
              return false
            }
          }
        }
      }
      return true
    }

    measure()
    if (!fits()) {
      undo()
      return decline()
    }
    onFilm(true)
    onLate(false)

    let late = false
    let act = first
    let ended = false
    let shown = ''
    // The films of the two acts. A film is made for a video element that is there only when its file has been made, so with no
    // file there is no control, and the act keeps its stills. Controls are made when first needed and let go when the film goes.
    const controls: ({ video: HTMLVideoElement; clip: Clip } | null)[] = [null, null]
    const clipOf = (index: 0 | 1): Clip | null => {
      const video = videos.current[index]
      if (video === null || video === undefined) {
        controls[index]?.clip.dispose()
        controls[index] = null
        return null
      }
      // A video that React has replaced (another composition's file) is a new film, not the old one's state.
      if (controls[index]?.video !== video) {
        controls[index]?.clip.dispose()
        controls[index] = { video, clip: createClip(video, () => render()) }
      }
      return controls[index]?.clip ?? null
    }
    // Act 2's files are asked for when the first act has gone by 60 percent of its length.
    const aheadAt = ACT_TWO_FILES_AT * SECOND_ACT_AT
    let aheadSent = false
    let dustPlaying = false
    let opened = false
    const draw = (film: Film, p: number): void => {
      if (!aheadSent && p >= aheadAt) {
        aheadSent = true
        onAhead(true)
      }
      // Act 2's film (the library doors opening, when its file has been made) starts when the daylight doors are whole, plays once,
      // and goes back to its poster, those doors, when the person scrolls up to before they come in.
      const secondClip = actTwoClipAt(p)
      if (secondClip === 'play') clipOf(1)?.play()
      else if (secondClip === 'reset') clipOf(1)?.reset()
      // Act 1's film, once its half second is up, starts whenever it is there and has not started (a video that came later).
      if (opened) clipOf(0)?.play()
      // The second still of each act comes in over the first. Where there is no film (not made, refused, or failed) the scroll alone
      // brings it in; where a film is there, it waits for the film: the poster shows until the film plays, and after the film the
      // still takes the film's last frame, which it is. So a film that arrives later never makes the picture jump back.
      const mixes = [mixed(DOOR_MIX[0], DOOR_MIX[1], p), film.leaves]
      parts.forEach((part, index) => {
        put(part.text, 'opacity', fixed(film.words[index] ?? 0))
        put(part.foot, 'opacity', fixed(film.foot[index] ?? 0))
        put(part.section, '--plate-in', fixed(film.plate[index] ?? 0))
        if (part.art !== null) {
          put(part.art, 'opacity', fixed(film.art[index] ?? 0))
          if (index < 2) {
            const state = (index === 0 ? clipOf(0) : clipOf(1))?.state() ?? null
            // The open door is held in by the scroll before the walk into the light, so the walk never goes into a door that is
            // still opening (the film runs on time, the scroll does not).
            put(part.art, '--next-in', fixed(nextStill(state, mixes[index] ?? 0, index === 0 ? film.opened : 0)))
            const video = videos.current[index]
            if (video !== null && video !== undefined)
              put(video, 'opacity', state === 'playing' || state === 'ended' ? '1' : '0')
          }
        }
      })
      // Act 1: the walk into the light. The whole picture of the open door grows about its doorway, toward the viewer.
      const door = parts[0]?.art
      if (door != null) {
        put(
          door,
          'transform-origin',
          `${fixed(spots.doorway.x - door.offsetLeft)}px ${fixed(spots.doorway.y - door.offsetTop)}px`,
        )
        put(door, 'transform', `scale(${fixed(film.scale.door)})`)
        put(door, '--tint-in', fixed(film.tint))
      }
      // Act 2: the move toward the closed doors. The suburban still grows about its doors while they are carried to the middle of
      // the screen, where the still of the doors straight on lies; that still comes in over it and pushes in a little as the doors
      // open, and the reading room comes in over both and settles. No file has to be there for the scroll alone to do all of it.
      const second = parts[1]
      if (second?.art != null) {
        const art = second.art
        const local = (point: Point): string =>
          `${fixed(point.x - art.offsetLeft)}px ${fixed(point.y - art.offsetTop)}px`
        const base = layerOf(second, 'base')
        if (base !== null) {
          put(base, 'transform-origin', local(spots.suburb))
          put(
            base,
            'transform',
            `translate(${fixed((spots.straightOn.x - spots.suburb.x) * film.centre)}px, ${fixed((spots.straightOn.y - spots.suburb.y) * film.centre)}px) scale(${fixed(film.scale.base)})`,
          )
        }
        const doors = layerOf(second, 'mid')
        if (doors !== null) {
          put(doors, 'opacity', fixed(film.doors))
          put(doors, 'transform-origin', local(spots.straightOn))
          put(doors, 'transform', `scale(${fixed(film.scale.doors)})`)
        }
        // A film of the doors opening, when there is one, is the doors' own picture: it pushes in as they do.
        const opening = videos.current[1]
        if (opening !== null && opening !== undefined) {
          put(opening, 'transform-origin', local(spots.straightOn))
          put(opening, 'transform', `scale(${fixed(film.scale.doors)})`)
        }
        const room = layerOf(second, 'next')
        if (room !== null) {
          put(room, 'transform-origin', local(spots.straightOn))
          put(room, 'transform', `scale(${fixed(film.scale.room)})`)
        }
      }

      // The light follows the picture that is in: the doorway, then the library's doors as the move toward them brings them to the
      // middle, then the window.
      const library = {
        x: spots.suburb.x + (spots.straightOn.x - spots.suburb.x) * film.centre,
        y: spots.suburb.y + (spots.straightOn.y - spots.suburb.y) * film.centre,
      }
      const places = [spots.doorway, library, windowCentre]
      const at = (axis: 'x' | 'y'): number =>
        film.spot.reduce((sum, weight, index) => sum + weight * (places[index]?.[axis] ?? 0), 0)
      const spot = `translate(${fixed(at('x'))}px, ${fixed(at('y'))}px)`
      // The glows of the CSS light spread as the canvas's do.
      const spread = `${spot} scale(${fixed(1 + 0.8 * film.bloom)})`
      const strength = film.light * (0.2 + 0.8 * film.warmth) * 0.7
      // The canvas draws the light when it can. Where it cannot (no WebGL, a shader that will not build, a lost context) the CSS
      // gradients below are the light.
      const live =
        lightHandle.current?.draw({
          x: at('x'),
          y: at('y'),
          amount: film.light,
          warmth: film.warmth,
          rays: strength,
          angle: (film.push * 70 * Math.PI) / 180,
          grow: film.bloom,
        }) ?? false
      put(cold, 'transform', spread)
      put(warm, 'transform', spread)
      put(cold, 'opacity', live ? '0' : fixed(film.light * (1 - film.warmth)))
      put(warm, 'opacity', live ? '0' : fixed(film.light * film.warmth))
      put(sweep, 'transform', `${spot} rotate(${fixed(film.push * 70)}deg)`)
      put(sweep, 'opacity', live ? '0' : fixed(strength))
      // The dust that drifts over acts 2 and 3, when its file has been made: it starts as the second act comes in, and is the
      // light's own colour.
      const motes = dust.current
      if (motes !== null) {
        put(motes, 'opacity', fixed(0.5 * Math.max(film.plate[1], film.plate[2])))
        if (!dustPlaying && p >= SECOND_ACT_AT - 0.05) {
          dustPlaying = true
          motes.play().catch(() => undefined)
        }
      }

      if (brand !== null) put(brand, 'opacity', fixed(film.brand))
      // The demonstration line, pinned over the window from the moment act 3's own line goes, to the end of the film.
      put(pinned, 'opacity', fixed(film.pinned))

      // The window: the real app layer, scaled to the window's rectangle, and the frame behind it.
      const grow = film.window.grow
      const x = rest.x * (1 - grow)
      const y = rest.y * (1 - grow)
      const w = rest.width + (width - rest.width) * grow
      const h = rest.height + (height - rest.height) * grow
      const scale = width > 0 ? w / width : 1
      const radius = 16 * (1 - grow)
      const visible = film.window.shown > 0.01
      put(layer, 'visibility', visible ? 'visible' : 'hidden')
      put(layer, 'opacity', fixed(film.window.shown))
      if (grow >= 1) {
        put(layer, 'transform', 'none')
        put(layer, 'clip-path', 'none')
      } else {
        put(layer, 'transform', `translate(${fixed(x)}px, ${fixed(y)}px) scale(${scale.toFixed(5)})`)
        // Only the top of the app shows in a window that is shorter than the screen, as the picture of a window does.
        put(layer, 'clip-path', `inset(0px 0px ${fixed(height - h / scale)}px 0px round ${fixed(radius / scale)}px)`)
      }
      put(edge, 'visibility', visible && grow < 1 ? 'visible' : 'hidden')
      put(edge, 'opacity', fixed(film.window.shown * (1 - grow)))
      // The frame is a little larger than the window, so its ink edge shows round it.
      const rim = EDGE * (1 - grow)
      put(edge, 'transform', `translate(${fixed(x - rim)}px, ${fixed(y - rim)}px)`)
      put(edge, 'width', `${fixed(w + 2 * rim)}px`)
      put(edge, 'height', `${fixed(h + 2 * rim)}px`)

      const key = `${film.late}${film.act}`
      if (key === shown) return
      shown = key
      if (film.late !== late) {
        late = film.late
        onLate(late)
      }
      if (film.act !== act) {
        act = film.act
        onAct(act)
      }
    }

    const proxy = { p: startP }
    const render = (): void => draw(filmAt(proxy.p, narrow), proxy.p)
    redraw.current = render
    render()
    // The film of act 1 starts a moment after the page shows, once, and holds its last frame.
    const opening = setTimeout(() => {
      opened = true
      clipOf(0)?.play()
    }, FIRST_CLIP_DELAY)
    // The tween is paused and scrubbed: ScrollTrigger moves its playhead to the scroll position through the smoothing, and
    // the page ends only when that playhead reaches the end, not when the raw scroll does.
    // It runs from 0 whatever the start, so the scroll position alone says where the film is: a `to` tween would run from `startP`
    // and a person who began at act 3 would find the film past the growth, with act 1 out of reach.
    const tween = gsap.fromTo(
      proxy,
      { p: 0 },
      {
        p: 1,
        ease: 'none',
        onUpdate: render,
        onComplete: () => {
          if (ended) return
          ended = true
          onFinish()
        },
        scrollTrigger: {
          trigger: rootElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: SMOOTHING_SECONDS,
          onRefresh: () => {
            measure()
            // A window that has become too small for an act ends the film and gives the stacked page back. It is not torn down
            // from inside ScrollTrigger's own refresh.
            if (!fits()) queueMicrotask(stop)
            else render()
          },
        },
      },
    )

    let torn = false
    const stop = (): void => {
      if (torn) return
      torn = true
      reduce.removeEventListener('change', onReduce)
      phone.removeEventListener('change', onPhone)
      removeEventListener(POSTER_FONT_EVENT, onFont)
      // Killed, not reverted, so nothing is drawn on the way out.
      tween.scrollTrigger?.kill()
      tween.kill()
      clearTimeout(opening)
      for (const control of controls) control?.clip.dispose()
      dust.current?.pause()
      redraw.current = () => undefined
      undo()
      onFilm(false)
    }
    const onReduce = (): void => {
      if (reduce.matches) stop()
    }
    const onPhone = (): void => {
      narrow = phone.matches
      measure()
      if (!fits()) stop()
      else render()
    }
    // The poster face may arrive after the film has started: the lines are measured again, and the film ends if they no longer fit.
    const onFont = (): void => ScrollTrigger.refresh()
    reduce.addEventListener('change', onReduce)
    phone.addEventListener('change', onPhone)
    addEventListener(POSTER_FONT_EVENT, onFont)
    return stop
  }, [root, stage, startAt, onFilm, onLate, onAct, onFinish, onAhead])

  // The films, the dust and the canvas come after the film has started, and a composition or a later act brings others: after
  // each render the film is drawn again with them in place (a draw writes the same numbers when nothing has changed).
  useEffect(() => {
    if (running) redraw.current()
  })

  const host = stage.current
  const page = root.current
  if (host === null || page === null) return null
  const art = (number: number): HTMLElement | null =>
    host.querySelector<HTMLElement>(`[data-act="${number}"] [data-part="art"]`)
  // The dust is act 2's file: it is asked for with the rest of act 2's files, and not before.
  const motes = narrowProp || !ahead ? undefined : LANDING_FILES.dust1080
  return (
    <>
      {createPortal(
        <>
          <div className={styles.light} aria-hidden="true">
            <div ref={glowCold} className={`${styles.glow} ${styles.glowCold}`} />
            <div ref={glowWarm} className={`${styles.glow} ${styles.glowWarm}`} />
            <div ref={rays} className={styles.rays} />
            {running ? <LightCanvas onHandle={onHandle} onLost={onLost} /> : null}
            {!running || motes === undefined ? null : (
              <video
                ref={dust}
                className={styles.dust}
                src={LANDING_FILES.dust1080}
                loop
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                aria-hidden="true"
                tabIndex={-1}
              />
            )}
          </div>
          <div ref={frame} className={styles.frame} aria-hidden="true" data-part="frame" />
        </>,
        host,
      )}
      {running ? <ClipSlot host={art(1)} index={0} narrow={narrowProp} slot={slotFirst} /> : null}
      {running && ahead ? <ClipSlot host={art(2)} index={1} narrow={narrowProp} slot={slotSecond} /> : null}
      {/* A second copy of the demonstration line, for the eye alone (act 3's own line is the one read aloud). It is outside the
          stage, so it can stand over the app layer, and a paragraph so the stage stays the page's one chrome div. */}
      {createPortal(
        <p ref={pin} className={styles.pinned} aria-hidden="true" data-part="pinned-foot">
          {DEMONSTRATION_LINE}
        </p>,
        page,
      )}
    </>
  )
}
