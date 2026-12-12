// src/ui/landing/landing-scrollbar.tsx
// The top-of-viewport scrollbar for the opening page: hides the native vertical scrollbar on the right while the landing page is
// open and draws a full-width horizontal track along the top edge in the app's warm cream, ink, amber and primary tokens.
// Pointer-draggable and click-to-jump; stays out of the Tab order so keyboard stops remain Skip, Motion and Stills only while
// Space/PageDown/Arrow keys scroll the page and move the thumb.
import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactElement } from 'react'
import styles from './landing.module.css'

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

/** Minimum thumb width in CSS pixels so it remains easy to see and grab on long tracks and narrow screens. */
const MIN_THUMB_PX = 48
/** Minimum thumb share of the track width. */
const MIN_THUMB_SHARE = 0.08

/** The thumb width in pixels for a track of `trackWidth`, proportional to the viewport's share of `scrollHeight`. */
export function thumbWidth(trackWidth: number, viewportHeight: number, scrollHeight: number): number {
  if (!(trackWidth > 0)) return 0
  const ratio = scrollHeight > 0 ? clamp(viewportHeight / scrollHeight, 0, 1) : 1
  const floor = Math.min(trackWidth, Math.max(MIN_THUMB_PX, trackWidth * MIN_THUMB_SHARE))
  return clamp(trackWidth * ratio, floor, trackWidth)
}

/** The thumb's left offset in pixels at scroll progress `p` (0 to 1). */
export function thumbOffset(progress: number, trackWidth: number, thumb: number): number {
  return clamp(progress, 0, 1) * Math.max(0, trackWidth - thumb)
}

/** The scroll progress (0 to 1) for a pointer at `pointerX` with grab offset `grabOffset` inside the thumb. */
export function progressFromPointer(
  pointerX: number,
  trackLeft: number,
  trackWidth: number,
  thumb: number,
  grabOffset: number,
): number {
  const travel = trackWidth - thumb
  if (!(travel > 0)) return 0
  return clamp((pointerX - trackLeft - grabOffset) / travel, 0, 1)
}

export function LandingScrollbar(): ReactElement {
  const barRef = useRef<HTMLSpanElement | null>(null)
  const grooveRef = useRef<HTMLSpanElement | null>(null)
  const thumbRef = useRef<HTMLSpanElement | null>(null)
  const drag = useRef<{ active: boolean; offset: number; pointerId: number }>({
    active: false,
    offset: 0,
    pointerId: -1,
  })

  useLayoutEffect(() => {
    const bar = barRef.current
    const groove = grooveRef.current
    if (bar === null || groove === null) return undefined
    const root = document.documentElement
    root.setAttribute('data-landing-scroll', '')

    let frame = 0
    const sync = (): void => {
      frame = 0
      const trackWidth = groove.clientWidth
      const viewport = innerHeight
      const total = root.scrollHeight
      const maxScroll = Math.max(0, total - viewport)
      const progress = maxScroll > 0 ? clamp(root.scrollTop / maxScroll, 0, 1) : 0
      const width = thumbWidth(trackWidth, viewport, total)
      const offset = thumbOffset(progress, trackWidth, width)
      const fill = trackWidth > 0 ? clamp((offset + width / 2) / trackWidth, 0, 1) : 0
      bar.style.setProperty('--scroll-thumb', `${width.toFixed(2)}px`)
      bar.style.setProperty('--scroll-x', `${offset.toFixed(2)}px`)
      bar.style.setProperty('--scroll-fill', fill.toFixed(4))
    }

    const schedule = (): void => {
      if (frame === 0) frame = requestAnimationFrame(sync)
    }

    sync()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule, { passive: true })
    const observer = new ResizeObserver(schedule)
    observer.observe(root)
    observer.observe(groove)

    return () => {
      root.removeAttribute('data-landing-scroll')
      if (frame !== 0) cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [])

  const scrollToPointer = (clientX: number, grabOffset: number): void => {
    const groove = grooveRef.current
    const bar = barRef.current
    if (groove === null || bar === null) return
    const rect = groove.getBoundingClientRect()
    const root = document.documentElement
    const viewport = innerHeight
    const total = root.scrollHeight
    const maxScroll = Math.max(0, total - viewport)
    if (!(maxScroll > 0)) return
    const width = thumbWidth(rect.width, viewport, total)
    const p = progressFromPointer(clientX, rect.left, rect.width, width, grabOffset)
    root.scrollTop = p * maxScroll
    const offset = thumbOffset(p, rect.width, width)
    const fill = rect.width > 0 ? clamp((offset + width / 2) / rect.width, 0, 1) : 0
    bar.style.setProperty('--scroll-thumb', `${width.toFixed(2)}px`)
    bar.style.setProperty('--scroll-x', `${offset.toFixed(2)}px`)
    bar.style.setProperty('--scroll-fill', fill.toFixed(4))
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLSpanElement>): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const bar = barRef.current
    const groove = grooveRef.current
    const thumb = thumbRef.current
    if (bar === null || groove === null || thumb === null) return
    event.preventDefault()
    const thumbRect = thumb.getBoundingClientRect()
    const hitThumb = event.clientX >= thumbRect.left && event.clientX <= thumbRect.right
    const offset = hitThumb ? event.clientX - thumbRect.left : thumbRect.width / 2
    drag.current = { active: true, offset, pointerId: event.pointerId }
    bar.setAttribute('data-dragging', '')
    try {
      bar.setPointerCapture(event.pointerId)
    } catch {
      // Synthetic pointer events carry no active pointer id; dragging still tracks via move/up events.
    }
    if (!hitThumb) scrollToPointer(event.clientX, offset)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLSpanElement>): void => {
    if (!drag.current.active || event.pointerId !== drag.current.pointerId) return
    scrollToPointer(event.clientX, drag.current.offset)
  }

  const endDrag = (event: ReactPointerEvent<HTMLSpanElement>): void => {
    if (!drag.current.active || event.pointerId !== drag.current.pointerId) return
    drag.current.active = false
    const bar = barRef.current
    bar?.removeAttribute('data-dragging')
    try {
      if (bar?.hasPointerCapture(event.pointerId)) bar.releasePointerCapture(event.pointerId)
    } catch {
      // Ignore release errors when capture was not active.
    }
  }

  return (
    <span
      ref={barRef}
      className={styles.scrollbar}
      aria-hidden="true"
      data-landing-chrome=""
      data-part="scrollbar"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <span ref={grooveRef} className={styles.scrollGroove}>
        <span className={styles.scrollFill} />
        <span ref={thumbRef} className={styles.scrollThumb} data-part="scrollbar-thumb" />
      </span>
    </span>
  )
}
