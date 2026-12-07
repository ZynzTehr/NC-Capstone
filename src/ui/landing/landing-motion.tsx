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
import { useLayoutEffect, useRef, type ReactElement, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { DEMONSTRATION_LINE } from '../shell/demonstration-line'
import { windowFraction } from './landing-acts'
import { filmAt, SECOND_ACT_AT, THIRD_ACT_AT, type Film } from './landing-film'
import styles from './landing-motion.module.css'

gsap.registerPlugin(ScrollTrigger)

/** How long the picture takes to catch up with the scroll, in seconds. At least 0.8, so a flick of the wheel cannot flash the
 *  screen between the dark scenes and the cream of the app (ticket 59, decision 17; WCAG 2.3.1). */
const SMOOTHING_SECONDS = 1

/** The gap kept between the window and the words above it and the line below it, as a share of the screen's height. */
const WINDOW_MARGIN = 0.02
/** The width of the window's ink edge, in pixels. */
const EDGE = 2
/** How far the leaves of the library doors reach when they are shut, as the multiple of their open width. */
const LEAVES_SHUT = 4.5
/** How far the pictures move toward the viewer over the whole film. */
const PUSH_IN = 0.2

type Props = {
  root: RefObject<HTMLElement | null>
  stage: RefObject<HTMLDivElement | null>
  /** The act (0, 1 or 2) the stacked page shows when the film starts, so a person who has already scrolled keeps their place. */
  startAt: () => number
  /** The film is running (true) or has gone (false). */
  onFilm: (running: boolean) => void
  /** The button reads "Open the app" (true) from the start of the window's growth. */
  onLate: (late: boolean) => void
  /** The act more than half in, for the place "Stills only" keeps. */
  onAct: (index: number) => void
  /** The smoothed film reached its end: the page ends. */
  onFinish: () => void
}

type Part = { section: HTMLElement; text: HTMLElement; art: HTMLElement | null; foot: HTMLElement }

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

export default function LandingMotion(props: Props): ReactElement | null {
  const { root, stage, startAt, onFilm, onLate, onAct, onFinish } = props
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
    const parts = readParts(stageElement)
    const { track, film: filmClass, layer: layerClass } = styles
    if (parts === null || track === undefined || filmClass === undefined || layerClass === undefined) return undefined
    const leaves = [...stageElement.querySelectorAll<HTMLElement>('[data-part="leaf"]')]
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
    if (reduce.matches) return undefined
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
    let centres: { x: number; y: number }[] = []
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
      const centre = (element: HTMLElement | null): { x: number; y: number } => {
        const box = element?.getBoundingClientRect()
        return box === undefined
          ? { x: width / 2, y: height / 2 }
          : { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      }
      centres = [
        centre(parts[0]?.art ?? null),
        centre(parts[1]?.art ?? null),
        { x: rest.x + rest.width / 2, y: rest.y + rest.height / 2 },
      ]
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
      return undefined
    }
    onFilm(true)
    onLate(false)

    let late = false
    let act = first
    let ended = false
    let shown = ''
    const draw = (film: Film): void => {
      parts.forEach((part, index) => {
        put(part.text, 'opacity', fixed(film.words[index] ?? 0))
        put(part.foot, 'opacity', fixed(film.foot[index] ?? 0))
        put(part.section, '--plate-in', fixed(film.plate[index] ?? 0))
        if (part.art !== null) {
          put(part.art, 'opacity', fixed(film.art[index] ?? 0))
          put(part.art, 'transform', `scale(${fixed(1 + PUSH_IN * film.push)})`)
        }
      })
      // The leaves of the library doors swing open on the reading room: shut, each takes half the arch.
      const reach = 1 + (LEAVES_SHUT - 1) * (1 - film.leaves)
      leaves.forEach((leaf, index) => {
        put(leaf, 'transform-origin', index === 0 ? 'left center' : 'right center')
        put(leaf, 'transform', `scaleX(${fixed(reach)})`)
      })

      // The light follows the picture that is in: the door's edge, the reading room, the window.
      const weights = [film.art[0], film.art[1], film.window.shown]
      const total = weights.reduce((sum, weight) => sum + weight, 0) || 1
      const at = (axis: 'x' | 'y'): number =>
        weights.reduce((sum, weight, index) => sum + weight * (centres[index]?.[axis] ?? 0), 0) / total
      const spot = `translate(${fixed(at('x'))}px, ${fixed(at('y'))}px)`
      put(cold, 'transform', spot)
      put(warm, 'transform', spot)
      put(cold, 'opacity', fixed(film.light * (1 - film.warmth)))
      put(warm, 'opacity', fixed(film.light * film.warmth))
      put(sweep, 'transform', `${spot} rotate(${fixed(film.push * 70)}deg)`)
      put(sweep, 'opacity', fixed(film.light * (0.2 + 0.8 * film.warmth) * 0.7))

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
    const render = (): void => draw(filmAt(proxy.p, narrow))
    render()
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
      // Killed, not reverted, so nothing is drawn on the way out.
      tween.scrollTrigger?.kill()
      tween.kill()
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
    reduce.addEventListener('change', onReduce)
    phone.addEventListener('change', onPhone)
    return stop
  }, [root, stage, startAt, onFilm, onLate, onAct, onFinish])

  const host = stage.current
  const page = root.current
  if (host === null || page === null) return null
  return (
    <>
      {createPortal(
        <>
          <div className={styles.light} aria-hidden="true">
            <div ref={glowCold} className={`${styles.glow} ${styles.glowCold}`} />
            <div ref={glowWarm} className={`${styles.glow} ${styles.glowWarm}`} />
            <div ref={rays} className={styles.rays} />
          </div>
          <div ref={frame} className={styles.frame} aria-hidden="true" data-part="frame" />
        </>,
        host,
      )}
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
