// src/design/layout/scene-transition.ts
// Coordinated screen-to-screen travel cues (S01–S09, F03): remembers the last chapter scene, snapshots departing room/prop boxes,
// plays bounded WAAPI travel through src/ui/motion/play.ts at Full motion only, and cuts cleanly on any user interruption.
import { useLayoutEffect, type RefObject } from 'react'
import { levelNow, play, type Keyframes } from '../primitives/motion/play'
import type { GuideSceneKey } from './guide-assets'

export type SceneRect = {
  left: number
  top: number
  width: number
  height: number
}

export type SceneDeparture = {
  at: number
  scene: GuideSceneKey
  roomRect: SceneRect | null
  propRect: SceneRect | null
  fromPocket: boolean
  wasTable: boolean
  skipTravel: boolean
}

const TRAVEL_EASE = 'cubic-bezier(.19,.8,.24,1)'
const DEPARTURE_WINDOW_MS = 160
const POPSTATE_SKIP_MS = 260

let lastScene: GuideSceneKey = 'ride'
let pendingDeparture: SceneDeparture | null = null
let clearScheduled = false
let skipTravelUntil = 0
let lastPopAt = -1
let cueSeq = 0
let listenersBound = false

const activeCuts = new Set<() => void>()

export function isReducedMotion(): boolean {
  return (
    typeof matchMedia === 'function' &&
    (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('print').matches)
  )
}

export function isFullMotion(): boolean {
  return levelNow() === 'full' && !isReducedMotion()
}

export function isWideViewport(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(min-width: 901px)').matches
}

export function getLastScene(): GuideSceneKey {
  return lastScene
}

export function setLastScene(scene: GuideSceneKey): void {
  lastScene = scene
}

export function toSceneRect(el: Element | null): SceneRect | null {
  if (el === null) return null
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
}

export function isSameSideRoom(oldRect: SceneRect | null, nextRect: SceneRect | null): boolean {
  return oldRect !== null && nextRect !== null && Math.abs(nextRect.left - oldRect.left) < 90
}

/** Stops every in-flight scene travel cue immediately and runs its cleanup callback (S09, F03). */
export function stopScene(): void {
  for (const cut of activeCuts) cut()
}

function bindGlobalInterrupts(): void {
  if (listenersBound || typeof document === 'undefined') return
  listenersBound = true
  for (const type of ['input', 'keydown', 'wheel', 'pointerdown'] as const) {
    document.addEventListener(type, stopScene, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stopScene()
  })
  if (typeof addEventListener === 'function') {
    addEventListener('resize', stopScene, { passive: true })
    addEventListener('beforeprint', stopScene)
    addEventListener('popstate', () => {
      lastPopAt = performance.now()
      stopScene()
    })
  }
}

bindGlobalInterrupts()

/** Marks the very next scene change to skip travel (for example Try Fees -> Release Card, C08). */
export function skipNextSceneTravel(): void {
  skipTravelUntil = performance.now() + 260
}

/** Captures the departing scene box and physical prop box just before unmount or in-screen transition. */
export function captureSceneDeparture(info: {
  scene: GuideSceneKey
  room?: Element | null
  prop?: Element | null
  fromPocket?: boolean
  wasTable?: boolean
}): void {
  stopScene()
  const now = performance.now()
  const docProp = typeof document === 'undefined' ? null : document.querySelector('[data-scene-prop]')
  const docTable = typeof document === 'undefined' ? null : document.querySelector('[data-scene-table]')
  pendingDeparture = {
    at: now,
    scene: info.scene,
    roomRect: toSceneRect(info.room ?? null),
    propRect: toSceneRect(info.prop ?? docProp),
    fromPocket: info.fromPocket === true,
    wasTable: info.wasTable === true || docTable !== null,
    skipTravel: now <= skipTravelUntil,
  }
  clearScheduled = false
}

/** Reads the active departure snapshot for the current commit; clears automatically on the next microtask so all layout effects in
 *  one React commit share the same handoff without leaking to later renders. */
export function readSceneDeparture(): SceneDeparture | null {
  if (pendingDeparture === null) return null
  const now = performance.now()
  if (
    pendingDeparture.skipTravel ||
    now - pendingDeparture.at > DEPARTURE_WINDOW_MS ||
    (lastPopAt >= 0 && now - lastPopAt < POPSTATE_SKIP_MS)
  ) {
    pendingDeparture = null
    return null
  }
  if (!clearScheduled) {
    clearScheduled = true
    queueMicrotask(() => {
      pendingDeparture = null
      clearScheduled = false
    })
  }
  return pendingDeparture
}

/** Runs one interruptible Full-motion travel cue through play.ts (MX3) with the shared ease-out curve. */
export function playSceneCue(
  node: HTMLElement | null,
  frames: Keyframes,
  ms = 480,
  onFinish?: () => void,
  id?: string,
): () => void {
  if (node === null || !isFullMotion()) {
    onFinish?.()
    return () => undefined
  }
  cueSeq += 1
  const animId = id ?? `scene-cue-${cueSeq}`
  let settled = false
  const end = (cancelRunning: boolean): void => {
    if (settled) return
    settled = true
    activeCuts.delete(cut)
    if (cancelRunning && typeof node.getAnimations === 'function') {
      for (const anim of node.getAnimations()) {
        if (anim.id === animId) anim.cancel()
      }
    }
    onFinish?.()
  }
  const cut = (): void => end(true)
  activeCuts.add(cut)
  void play(node, frames, { id: animId, duration: ms, easing: TRAVEL_EASE }, 'full').then(() => end(false))
  return cut
}

/** Travels a physical prop (release card, fee disclosure, mail check, ATM receipt) into place on arrival (S05). */
export function usePropCue(ref: RefObject<HTMLElement | null>, key: string | number): void {
  useLayoutEffect(() => {
    const node = ref.current
    if (node === null || !isFullMotion()) return undefined
    const departure = readSceneDeparture()
    if (departure === null) return undefined
    const dest = toSceneRect(node)
    if (dest === null) return undefined
    const roomEl = typeof document === 'undefined' ? null : document.querySelector('[data-lightroom]')
    const sameSide = isSameSideRoom(departure.roomRect, toSceneRect(roomEl))
    const wide = isWideViewport()
    const origin = departure.propRect
    const fromOrigin = origin !== null && wide && sameSide
    const delta = fromOrigin ? origin.left + origin.width / 2 - dest.left - dest.width / 2 : 0
    const rise = fromOrigin ? origin.top + origin.height / 2 - dest.top - dest.height / 2 : 42
    const startSize = fromOrigin ? Math.max(0.72, Math.min(1, origin.width / dest.width)) : 0.93
    const fromPocket = departure.fromPocket
    return playSceneCue(
      node,
      [
        {
          translate: `${delta}px ${rise}px`,
          rotate: fromPocket ? '-7deg' : '5deg',
          scale: startSize,
          opacity: fromPocket ? 1 : 0.28,
        },
        { translate: '0 0', rotate: '0deg', scale: 1, opacity: 1 },
      ],
      595,
      undefined,
      `scene-prop-${key}`,
    )
  }, [ref, key])
}
