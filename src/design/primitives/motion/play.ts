// src/design/primitives/motion/play.ts
// The one place imperative motion is honoured by level (ticket 62, decision 12; the owner's word of 2026-12-08: the browser's own
// element.animate and no library). Everything that cannot be a CSS rule goes through `play`: a height that has to be measured, a
// step that slides from the side the person travelled from, the app's arrival after the opening page, a door that grows into the
// window. At Still it makes no animation and returns at once. At Light it keeps only opacity and colour, takes at most 150 ms and
// never waits. At Full it passes everything through. It writes no style attribute and no style element: the Web Animations API
// is a script's own animation and not an inline style. It is the only file under src/ that calls `.animate(` (row MX3).
import type { MotionLevel } from './motion-level'

/** What `play` needs of an element: the browser's own `animate`. A test stands in for it. */
export type Animatable = {
  animate: (keyframes: Keyframe[] | PropertyIndexedKeyframes, options?: KeyframeAnimationOptions) => PlayingAnimation
}
/** What `play` needs of what `animate` returns. */
export type PlayingAnimation = { finished: Promise<unknown> }
export type Keyframes = Keyframe[] | PropertyIndexedKeyframes

/** Light changes opacity and colour only. These are the keys a Light animation keeps, with the timing keys of a keyframe. */
const LIGHT_KEYS = new Set(['opacity', 'color', 'offset', 'easing', 'composite'])
const LIGHT_LIMIT_MS = 150

/** The level the page is at now: what the provider put on the root element, and Still when nothing is there. */
export function levelNow(): MotionLevel {
  const value = document.documentElement.dataset['motion']
  return value === 'full' || value === 'light' ? value : 'still'
}

/** True when the device asks for less motion right now, whatever the root element says: the second gate (decision 9). */
function reducedNow(): boolean {
  return (
    typeof matchMedia === 'function' &&
    (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('print').matches)
  )
}

function lightFrame(frame: Keyframe): Keyframe {
  const kept: Keyframe = {}
  for (const [key, value] of Object.entries(frame)) if (LIGHT_KEYS.has(key)) kept[key] = value
  return kept
}

function lightIndexed(frames: PropertyIndexedKeyframes): PropertyIndexedKeyframes {
  const kept: PropertyIndexedKeyframes = {}
  for (const [key, value] of Object.entries(frames)) if (LIGHT_KEYS.has(key)) kept[key] = value
  return kept
}

function lightFrames(frames: Keyframes): Keyframes {
  return Array.isArray(frames) ? frames.map(lightFrame) : lightIndexed(frames)
}

/** Plays `keyframes` on `element` at the level's own strength and resolves when it has ended. It never rejects: an element taken out
 *  of the page, a level change that finishes every running animation, or a cancel all end it. `level` is read from the page when
 *  not given. */
export function play(
  element: Animatable,
  keyframes: Keyframes,
  options: KeyframeAnimationOptions = {},
  level: MotionLevel = levelNow(),
): Promise<void> {
  if (level === 'still' || reducedNow()) return Promise.resolve()
  const light = level === 'light'
  const timing: KeyframeAnimationOptions = light
    ? {
        ...options,
        duration: Math.min(Number(options.duration ?? LIGHT_LIMIT_MS), LIGHT_LIMIT_MS),
        delay: 0,
        endDelay: 0,
      }
    : options
  try {
    const animation = element.animate(light ? lightFrames(keyframes) : keyframes, timing)
    return animation.finished.then(
      () => undefined,
      () => undefined,
    )
  } catch {
    return Promise.resolve()
  }
}

/** A time or a length from tokens.css, in milliseconds or pixels, or `fallback` where there is no page or no value. The built
 *  stylesheet may write 340ms as .34s, so a time in seconds is read as milliseconds. */
export function token(name: string, fallback: number): number {
  if (typeof document === 'undefined') return fallback
  return readToken(getComputedStyle(document.documentElement).getPropertyValue(name), fallback)
}

/** The number in a token's text: milliseconds for a time, pixels for a length, and `fallback` for anything else. */
export function readToken(text: string, fallback: number): number {
  const found = /^(-?\d*\.?\d+)(ms|s|px)?$/.exec(text.trim())
  if (found?.[1] === undefined) return fallback
  const value = Number(found[1])
  return found[2] === 's' ? value * 1000 : value
}

/** The easing of what arrives, read from tokens.css. */
export function easing(): string {
  if (typeof document === 'undefined') return 'ease-out'
  const text = getComputedStyle(document.documentElement).getPropertyValue('--motion-ease').trim()
  return text === '' ? 'ease-out' : text
}

/** An element whose end height is `auto` grows from nothing to the height it has now, with its padding, margin and border widths and
 *  its opacity. This is the one movement that is not opacity or transform: the height of a panel, a new cost and a part of the paper,
 *  measured and animated by the browser, for `--motion-grow`. Light fades the same element for at most 150 ms. It leaves no style behind: the
 *  animation ends and the element is as it was. */
export function grow(element: HTMLElement, level: MotionLevel = levelNow()): Promise<void> {
  if (level === 'still') return Promise.resolve()
  const style = getComputedStyle(element)
  const height = element.offsetHeight
  if (height === 0) return Promise.resolve()
  const none = {
    height: '0px',
    paddingTop: '0px',
    paddingBottom: '0px',
    marginTop: '0px',
    marginBottom: '0px',
    borderTopWidth: '0px',
    borderBottomWidth: '0px',
    opacity: 0,
    overflow: 'clip',
  }
  const full = {
    height: `${height}px`,
    paddingTop: style.paddingTop,
    paddingBottom: style.paddingBottom,
    marginTop: style.marginTop,
    marginBottom: style.marginBottom,
    borderTopWidth: style.borderTopWidth,
    borderBottomWidth: style.borderBottomWidth,
    opacity: 1,
    overflow: 'clip',
  }
  return play(
    element,
    [none, full],
    { id: 'panel-grow', duration: token('--motion-grow', 220), easing: easing(), fill: 'backwards' },
    level,
  )
}

/** The ref of an element that grows when it is put on the page. Its identity never changes, so React calls it on a mount and a
 *  removal and not on every render. */
export function growIn(element: HTMLElement | null): void {
  if (element !== null) void grow(element)
}
