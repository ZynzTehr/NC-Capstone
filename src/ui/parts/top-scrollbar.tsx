// src/ui/parts/top-scrollbar.tsx
// Reusable horizontal top-edge scrollbar for guide pages and modal dialogs: hides the native vertical side scrollbar
// when the scroll target overflows and renders a pointer-draggable, click-to-jump rail in complementary guide tokens.
// Auto-hides whenever content fits without scrolling and stays out of the Tab order (aria-hidden="true").
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type RefObject,
} from 'react'
import styles from './top-scrollbar.module.css'

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

/** Minimum thumb width in CSS pixels so it stays easy to spot and grab on long tracks and narrow screens. */
export const MIN_THUMB_PX = 48
/** Minimum thumb share of the track width. */
export const MIN_THUMB_SHARE = 0.08
/** Overflow tolerance in CSS pixels; containers within this threshold hide the bar to avoid sub-pixel flicker. */
export const SCROLL_THRESHOLD_PX = 2

export type TopScrollbarVariant = 'page' | 'modal' | 'wren'

export type TopScrollbarProps = {
  targetRef?: RefObject<HTMLElement | null>
  variant: TopScrollbarVariant
  active?: boolean
}

/** True when `scrollHeight` exceeds `viewportHeight` past the sub-pixel tolerance. */
export function isScrollable(viewportHeight: number, scrollHeight: number): boolean {
  return viewportHeight > 0 && scrollHeight > viewportHeight + SCROLL_THRESHOLD_PX
}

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

/** Progress fill scaleX (0 to 1) reaching the thumb's midpoint along the track. */
export function fillScale(trackWidth: number, offset: number, thumb: number): number {
  return trackWidth > 0 ? clamp((offset + thumb / 2) / trackWidth, 0, 1) : 0
}

function setScrollTop(element: HTMLElement, top: number): void {
  element.scrollTop = top
}

function attachScrollbar(
  bar: HTMLSpanElement,
  groove: HTMLSpanElement,
  isPage: boolean,
  active: boolean,
  scrollEl: HTMLElement | null,
): (() => void) | undefined {
  const root = document.documentElement

  const hideBar = (): void => {
    if (isPage && root.hasAttribute('data-guide-scroll')) root.removeAttribute('data-guide-scroll')
    if (!bar.hidden) bar.hidden = true
    if (bar.hasAttribute('data-scroll-visible')) bar.removeAttribute('data-scroll-visible')
  }

  if (!active || scrollEl === null) {
    hideBar()
    return undefined
  }

  let frame = 0
  const sync = (): void => {
    frame = 0
    const viewport = isPage ? innerHeight : scrollEl.clientHeight
    const rawTotal = scrollEl.scrollHeight
    const bodyPad =
      isPage && root.hasAttribute('data-guide-scroll') && document.body !== null
        ? Number.parseFloat(getComputedStyle(document.body).paddingTop) || 0
        : 0
    const scrollable = isScrollable(viewport, rawTotal - bodyPad)

    if (!scrollable) {
      hideBar()
      return
    }

    if (isPage && !root.hasAttribute('data-guide-scroll')) root.setAttribute('data-guide-scroll', '')
    if (bar.hidden) bar.hidden = false
    if (!bar.hasAttribute('data-scroll-visible')) bar.setAttribute('data-scroll-visible', '')

    const trackWidth = groove.clientWidth
    const finalViewport = isPage ? innerHeight : scrollEl.clientHeight
    const finalTotal = scrollEl.scrollHeight
    const maxScroll = Math.max(0, finalTotal - finalViewport)
    const progress = maxScroll > 0 ? clamp(scrollEl.scrollTop / maxScroll, 0, 1) : 0
    const width = thumbWidth(trackWidth, finalViewport, finalTotal)
    const offset = thumbOffset(progress, trackWidth, width)
    const fill = fillScale(trackWidth, offset, width)
    bar.style.setProperty('--scroll-thumb', `${width.toFixed(2)}px`)
    bar.style.setProperty('--scroll-x', `${offset.toFixed(2)}px`)
    bar.style.setProperty('--scroll-fill', fill.toFixed(4))
  }

  const schedule = (): void => {
    if (frame === 0) frame = requestAnimationFrame(sync)
  }

  sync()
  // Re-sync on the next animation frame so dialogs opening via showModal() measure their laid-out box.
  schedule()

  const resizeObserver = new ResizeObserver(schedule)
  resizeObserver.observe(groove)
  resizeObserver.observe(scrollEl)
  const observedChildren = new Set<Element>()
  const observeChildren = (): void => {
    if (isPage) {
      if (document.body !== null && !observedChildren.has(document.body)) {
        observedChildren.add(document.body)
        resizeObserver.observe(document.body)
      }
      return
    }
    const current = new Set<Element>(scrollEl.children)
    for (const prev of observedChildren) {
      if (!current.has(prev)) {
        resizeObserver.unobserve(prev)
        observedChildren.delete(prev)
      }
    }
    for (const child of current) {
      if (!observedChildren.has(child)) {
        observedChildren.add(child)
        resizeObserver.observe(child)
      }
    }
  }
  observeChildren()

  const mutationTarget = isPage ? (document.body ?? root) : scrollEl
  const mutationObserver = new MutationObserver((mutations) => {
    let relevant = false
    for (const mutation of mutations) {
      if (mutation.target === bar || bar.contains(mutation.target)) continue
      relevant = true
      if (!isPage && mutation.type === 'childList' && mutation.target === scrollEl) observeChildren()
    }
    if (relevant) schedule()
  })
  mutationObserver.observe(mutationTarget, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open', 'hidden'],
  })

  if (isPage) addEventListener('scroll', schedule, { passive: true })
  else scrollEl.addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', schedule, { passive: true })

  return () => {
    if (frame !== 0) cancelAnimationFrame(frame)
    if (isPage) removeEventListener('scroll', schedule)
    else scrollEl.removeEventListener('scroll', schedule)
    removeEventListener('resize', schedule)
    resizeObserver.disconnect()
    mutationObserver.disconnect()
    if (isPage) root.removeAttribute('data-guide-scroll')
  }
}

export function TopScrollbar(props: TopScrollbarProps): ReactElement {
  const { targetRef, variant, active = true } = props
  const barRef = useRef<HTMLSpanElement | null>(null)
  const grooveRef = useRef<HTMLSpanElement | null>(null)
  const thumbRef = useRef<HTMLSpanElement | null>(null)
  const drag = useRef<{ active: boolean; offset: number; pointerId: number }>({
    active: false,
    offset: 0,
    pointerId: -1,
  })

  // Page scrollbars bind in useLayoutEffect so documentElement updates before paint with no layout flash.
  useLayoutEffect(() => {
    if (variant !== 'page') return undefined
    const bar = barRef.current
    const groove = grooveRef.current
    if (bar === null || groove === null) return undefined
    return attachScrollbar(bar, groove, true, active, document.documentElement)
  }, [active, variant])

  // Modal/Wren scrollbars bind in useEffect so later-sibling targetRef nodes and parent showModal() effects have committed.
  useEffect(() => {
    if (variant === 'page') return undefined
    const bar = barRef.current
    const groove = grooveRef.current
    if (bar === null || groove === null) return undefined
    return attachScrollbar(bar, groove, false, active, targetRef?.current ?? null)
  }, [active, targetRef, variant])

  const scrollToPointer = (clientX: number, grabOffset: number): void => {
    const groove = grooveRef.current
    const bar = barRef.current
    const isPage = variant === 'page'
    const scrollEl = isPage ? document.documentElement : (targetRef?.current ?? null)
    if (groove === null || bar === null || scrollEl === null) return
    const rect = groove.getBoundingClientRect()
    const viewport = isPage ? innerHeight : scrollEl.clientHeight
    const total = scrollEl.scrollHeight
    const maxScroll = Math.max(0, total - viewport)
    if (!(maxScroll > 0)) return
    const width = thumbWidth(rect.width, viewport, total)
    const p = progressFromPointer(clientX, rect.left, rect.width, width, grabOffset)
    setScrollTop(scrollEl, p * maxScroll)
    const offset = thumbOffset(p, rect.width, width)
    const fill = fillScale(rect.width, offset, width)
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

  const variantClass = variant === 'page' ? styles.page : variant === 'wren' ? styles.wren : styles.modal

  return (
    <span
      ref={barRef}
      className={`${styles.bar} ${variantClass} screen-only`}
      aria-hidden="true"
      data-guide-scrollbar=""
      data-scrollbar-variant={variant}
      data-part="guide-scrollbar"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <span ref={grooveRef} className={styles.groove}>
        <span className={styles.fill} />
        <span ref={thumbRef} className={styles.thumb} data-part="guide-scrollbar-thumb" />
      </span>
    </span>
  )
}
