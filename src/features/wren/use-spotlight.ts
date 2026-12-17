// src/features/wren/use-spotlight.ts
// The spotlight's behaviour (ticket 58, decisions 10 and 11): the six-second timer that a hover or a focus the person moved
// pauses and "Keep it lit" stops, Escape, a click on the veil, the scroll that brings the target into view, and the frame loop
// that keeps the ring and the card on the target. The ring and the card are placed by setting custom properties one at a time
// through the element's style object, never by an attribute. The frame loop runs only while the spotlight does.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { findTarget } from './dom'
import type { TargetId } from '../../design/primitives/targets'

/** How long the dim lasts. */
export const SPOT_MS = 6000
/** The room the scroll leaves between the target and the edge of the window. */
export const SCROLL_MARGIN = 16
/** How far the ring stands outside the target on each side. */
export const OUTSET = 8
/** The gap between the ring and the card. */
const GAP = 14
/** The room the card keeps from the edge of the window. */
const EDGE = 8

/** Scrolls the page so the target is at least the margin from the top of the window and, when it is shorter than the window,
 *  from the bottom too. The scroll is smooth only when motion is allowed. */
export function bringIntoView(element: HTMLElement, smooth: boolean, scope: ParentNode = document): void {
  // Inside the About dialog the page does not scroll: the dialog's own body does, so the element is centred in it.
  if (scope !== document) {
    element.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' })
    return
  }
  const box = element.getBoundingClientRect()
  const height = innerHeight
  let by = 0
  if (box.height > height - 2 * SCROLL_MARGIN || box.top < SCROLL_MARGIN) by = box.top - SCROLL_MARGIN
  else if (box.bottom > height - SCROLL_MARGIN) by = box.bottom - height + SCROLL_MARGIN
  if (by !== 0) scrollBy({ top: by, behavior: smooth ? 'smooth' : 'auto' })
}

type Placed = { x: number; y: number; w: number; h: number; cx: number; cy: number }

/** Where the card goes: below the ring, else above it, else at the bottom of the window; inside the window across. */
function cardPlace(ring: { x: number; y: number; w: number; h: number }, card: DOMRect, width: number, height: number) {
  let y = ring.y + ring.h + GAP
  if (y + card.height > height - EDGE) {
    y = ring.y - GAP - card.height
    if (y < EDGE) y = height - card.height - EDGE
  }
  // The window is the last word: when the page changed under the card (a resize, or a scroll that took the target away), the
  // card stays inside it.
  y = Math.min(Math.max(y, EDGE), Math.max(EDGE, height - card.height - EDGE))
  const x = Math.min(Math.max(ring.x, EDGE), Math.max(EDGE, width - card.width - EDGE))
  return { cx: Math.round(x), cy: Math.round(y) }
}

/** The four elements the spotlight acts on, made by the component that draws them. */
export type Parts = {
  veilRef: RefObject<HTMLDivElement | null>
  ringRef: RefObject<HTMLDivElement | null>
  cardRef: RefObject<HTMLFieldSetElement | null>
  gotRef: RefObject<HTMLButtonElement | null>
}

export type Spotlight = {
  /** True after "Keep it lit". */
  kept: boolean
  keep: () => void
  /** The props of the card that hold the timer while the pointer is over it or a focus the person moved is in it. */
  hold: {
    onPointerEnter: () => void
    onPointerLeave: () => void
    onFocus: () => void
    onBlur: (event: { relatedTarget: EventTarget | null; currentTarget: Element }) => void
  }
}

export function useSpotlight(options: {
  target: TargetId
  smooth: boolean
  onEnd: () => void
  parts: Parts
  /** Where the target is looked for: the page, or the About dialog Wren is drawn inside. */
  scope?: ParentNode
}): Spotlight {
  const { target, smooth, onEnd, parts, scope = document } = options
  const { veilRef, ringRef, cardRef, gotRef } = parts
  const [kept, setKept] = useState(false)
  const end = useRef(onEnd)
  useLayoutEffect(() => {
    end.current = onEnd
  })
  const holds = useRef({ pointer: false, focus: false, kept: false })
  const left = useRef(SPOT_MS)
  const since = useRef<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // True only while the code itself puts focus on "Got it": that first focus does not pause the timer.
  const own = useRef(false)

  const settle = useCallback((): void => {
    const hold = holds.current
    if (hold.pointer || hold.focus || hold.kept) {
      if (since.current !== null) left.current -= Date.now() - since.current
      since.current = null
      clearTimeout(timer.current)
      timer.current = undefined
    } else if (since.current === null) {
      since.current = Date.now()
      timer.current = setTimeout(() => end.current(), Math.max(0, left.current))
    }
  }, [])

  // The timer starts with the spotlight and stops with it.
  useEffect(() => {
    settle()
    return () => {
      clearTimeout(timer.current)
      timer.current = undefined
      since.current = null
    }
  }, [settle])

  // Focus goes to "Got it", which is described by the line. The target scrolls into view.
  useLayoutEffect(() => {
    own.current = true
    gotRef.current?.focus({ preventScroll: true })
    own.current = false
    const element = findTarget(target, scope)
    if (element !== null) bringIntoView(element, smooth, scope)
  }, [target, smooth, gotRef, scope])

  // Escape ends it, and a click on the veil ends it and does nothing else.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      end.current()
    }
    const veil = veilRef.current
    const onClick = (event: Event): void => {
      event.preventDefault()
      event.stopPropagation()
      end.current()
    }
    document.addEventListener('keydown', onKey, true)
    veil?.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      veil?.removeEventListener('click', onClick)
    }
  }, [veilRef])

  // The frame loop: the ring and the card follow the target, which can move or resize. It ends the spotlight when the target
  // leaves the page, and it is cancelled with the spotlight.
  useEffect(() => {
    let frame = 0
    let last: Placed | null = null
    const set = (element: HTMLElement | null, name: string, value: number): void => {
      element?.style.setProperty(name, String(value))
    }
    const place = (): void => {
      const element = findTarget(target, scope)
      if (element === null) {
        end.current()
        return
      }
      const box = element.getBoundingClientRect()
      const ring = { x: box.left - OUTSET, y: box.top - OUTSET, w: box.width + 2 * OUTSET, h: box.height + 2 * OUTSET }
      const card = cardRef.current
      const spot =
        card === null
          ? { cx: 0, cy: 0 }
          : cardPlace(ring, card.getBoundingClientRect(), document.documentElement.clientWidth, innerHeight)
      const next: Placed = { x: ring.x, y: ring.y, w: ring.w, h: ring.h, cx: spot.cx, cy: spot.cy }
      if (last === null || next.x !== last.x || next.y !== last.y || next.w !== last.w || next.h !== last.h) {
        set(ringRef.current, '--wren-x', next.x)
        set(ringRef.current, '--wren-y', next.y)
        set(ringRef.current, '--wren-w', next.w)
        set(ringRef.current, '--wren-h', next.h)
      }
      if (last === null || next.cx !== last.cx || next.cy !== last.cy) {
        set(cardRef.current, '--wren-card-x', next.cx)
        set(cardRef.current, '--wren-card-y', next.cy)
      }
      last = next
    }
    const tick = (): void => {
      place()
      frame = requestAnimationFrame(tick)
    }
    place()
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, ringRef, cardRef, scope])

  return {
    kept,
    keep: () => {
      holds.current.kept = true
      setKept(true)
      settle()
    },
    hold: {
      onPointerEnter: () => {
        holds.current.pointer = true
        settle()
      },
      onPointerLeave: () => {
        holds.current.pointer = false
        settle()
      },
      onFocus: () => {
        if (own.current) return
        holds.current.focus = true
        settle()
      },
      onBlur: (event) => {
        const next = event.relatedTarget
        if (next instanceof Node && event.currentTarget.contains(next)) return
        holds.current.focus = false
        settle()
      },
    },
  }
}
