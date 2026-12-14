// src/ui/parts/top-scrollbar.tsx
// Reusable horizontal top-edge scrollbar for guide pages and modal dialogs: hides the native vertical side scrollbar
// when the scroll target overflows and paints a pointer-draggable, click-to-jump rail on canvas using live --g-* tokens
// so zero inline style attributes ever enter the DOM (CSP / MB10 compliant). Auto-hides whenever content fits without
// scrolling and stays out of the Tab order (aria-hidden="true").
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

type TrackMetrics = {
  trackWidth: number
  thumb: number
  offset: number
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

function roundedPill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  if (!(w > 0 && h > 0)) return
  const r = Math.min(w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y, x + w, y + r, r)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x, y + h, x, y + h - r, r)
  ctx.lineTo(x, y + r)
  ctx.arcTo(x, y, x + r, y, r)
  ctx.closePath()
}

function paintTrack(
  bar: HTMLSpanElement,
  canvas: HTMLCanvasElement,
  metrics: TrackMetrics,
  hovered: boolean,
  dragging: boolean,
): void {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!(width > 0 && height > 0)) return
  const dpr = Math.min(2, devicePixelRatio || 1)
  const pixelW = Math.max(1, Math.round(width * dpr))
  const pixelH = Math.max(1, Math.round(height * dpr))
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW
    canvas.height = pixelH
  }
  const ctx = canvas.getContext('2d')
  if (ctx === null) return

  const computed = getComputedStyle(bar)
  const readToken = (name: string): string => computed.getPropertyValue(name).trim()
  const forced = matchMedia('(forced-colors: active)').matches

  const grooveColor = forced ? 'Canvas' : readToken('--ts-groove')
  const fillStart = forced ? 'CanvasText' : readToken('--ts-fill-start')
  const fillEnd = forced ? 'CanvasText' : readToken('--ts-fill-end')
  const thumbColor = forced
    ? 'Highlight'
    : dragging
      ? readToken('--ts-thumb-drag')
      : hovered
        ? readToken('--ts-thumb-hover')
        : readToken('--ts-thumb')
  const thumbRing = forced ? 'CanvasText' : readToken('--ts-thumb-ring')

  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, width, height)

  // Soft sage groove
  roundedPill(ctx, 0, 0, width, height)
  ctx.fillStyle = grooveColor
  ctx.fill()
  if (forced) {
    ctx.strokeStyle = 'CanvasText'
    ctx.lineWidth = 1
    ctx.stroke()
  }

  // Deep forest green progress fill clipped inside groove
  const fillW = fillScale(metrics.trackWidth, metrics.offset, metrics.thumb) * width
  if (fillW > 0.5) {
    ctx.save()
    roundedPill(ctx, 0, 0, width, height)
    ctx.clip()
    const grad = ctx.createLinearGradient(0, 0, width, 0)
    grad.addColorStop(0, fillStart)
    grad.addColorStop(1, fillEnd)
    ctx.fillStyle = grad
    roundedPill(ctx, 0, 0, fillW, height)
    ctx.fill()
    ctx.restore()
  }

  // Warm terracotta / navy draggable thumb with crisp cream inset ring
  const thumbW = Math.min(width, metrics.thumb)
  const thumbX = clamp(metrics.offset, 0, Math.max(0, width - thumbW))
  roundedPill(ctx, thumbX, 0, thumbW, height)
  ctx.fillStyle = thumbColor
  ctx.fill()
  if (!forced && height >= 4) {
    roundedPill(ctx, thumbX + 0.5, 0.5, Math.max(0, thumbW - 1), Math.max(0, height - 1))
    ctx.strokeStyle = thumbRing
    ctx.lineWidth = 1
    ctx.stroke()
  }

  ctx.restore()
}

function attachScrollbar(
  bar: HTMLSpanElement,
  canvas: HTMLCanvasElement,
  isPage: boolean,
  active: boolean,
  scrollEl: HTMLElement | null,
  metricsRef: RefObject<TrackMetrics>,
  hoverRef: RefObject<boolean>,
  dragRef: RefObject<{ active: boolean; offset: number; pointerId: number }>,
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
    const total = scrollEl.scrollHeight
    const scrollable = isScrollable(viewport, total)

    if (!scrollable) {
      hideBar()
      return
    }

    if (isPage && !root.hasAttribute('data-guide-scroll')) root.setAttribute('data-guide-scroll', '')
    if (bar.hidden) bar.hidden = false
    if (!bar.hasAttribute('data-scroll-visible')) bar.setAttribute('data-scroll-visible', '')

    const trackWidth = canvas.clientWidth
    const maxScroll = Math.max(0, total - viewport)
    const progress = maxScroll > 0 ? clamp(scrollEl.scrollTop / maxScroll, 0, 1) : 0
    const thumb = thumbWidth(trackWidth, viewport, total)
    const offset = thumbOffset(progress, trackWidth, thumb)
    const next: TrackMetrics = { trackWidth, thumb, offset }
    metricsRef.current = next
    paintTrack(bar, canvas, next, hoverRef.current, dragRef.current.active)
  }

  const schedule = (): void => {
    if (frame === 0) frame = requestAnimationFrame(sync)
  }

  sync()
  // Re-sync on the next animation frame so dialogs opening via showModal() measure their laid-out box.
  schedule()

  const resizeObserver = new ResizeObserver(schedule)
  resizeObserver.observe(canvas)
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const metricsRef = useRef<TrackMetrics>({ trackWidth: 0, thumb: MIN_THUMB_PX, offset: 0 })
  const hoverRef = useRef(false)
  const drag = useRef<{ active: boolean; offset: number; pointerId: number }>({
    active: false,
    offset: 0,
    pointerId: -1,
  })

  // Page scrollbars bind in useLayoutEffect so documentElement updates before paint with no layout flash.
  useLayoutEffect(() => {
    if (variant !== 'page') return undefined
    const bar = barRef.current
    const canvas = canvasRef.current
    if (bar === null || canvas === null) return undefined
    return attachScrollbar(bar, canvas, true, active, document.documentElement, metricsRef, hoverRef, drag)
  }, [active, variant])

  // Modal/Wren scrollbars bind in useEffect so later-sibling targetRef nodes and parent showModal() effects have committed.
  useEffect(() => {
    if (variant === 'page') return undefined
    const bar = barRef.current
    const canvas = canvasRef.current
    if (bar === null || canvas === null) return undefined
    return attachScrollbar(bar, canvas, false, active, targetRef?.current ?? null, metricsRef, hoverRef, drag)
  }, [active, targetRef, variant])

  const repaint = (): void => {
    const bar = barRef.current
    const canvas = canvasRef.current
    if (bar !== null && canvas !== null)
      paintTrack(bar, canvas, metricsRef.current, hoverRef.current, drag.current.active)
  }

  const scrollToPointer = (clientX: number, grabOffset: number): void => {
    const canvas = canvasRef.current
    const bar = barRef.current
    const isPage = variant === 'page'
    const scrollEl = isPage ? document.documentElement : (targetRef?.current ?? null)
    if (canvas === null || bar === null || scrollEl === null) return
    const rect = canvas.getBoundingClientRect()
    const viewport = isPage ? innerHeight : scrollEl.clientHeight
    const total = scrollEl.scrollHeight
    const maxScroll = Math.max(0, total - viewport)
    if (!(maxScroll > 0)) return
    const thumb = thumbWidth(rect.width, viewport, total)
    const p = progressFromPointer(clientX, rect.left, rect.width, thumb, grabOffset)
    setScrollTop(scrollEl, p * maxScroll)
    const offset = thumbOffset(p, rect.width, thumb)
    const next: TrackMetrics = { trackWidth: rect.width, thumb, offset }
    metricsRef.current = next
    paintTrack(bar, canvas, next, hoverRef.current, drag.current.active)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLSpanElement>): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const bar = barRef.current
    const canvas = canvasRef.current
    if (bar === null || canvas === null) return
    const rect = canvas.getBoundingClientRect()
    const current = metricsRef.current
    const thumbLeft = rect.left + current.offset
    const thumbRight = thumbLeft + current.thumb
    const hitThumb = event.clientX >= thumbLeft && event.clientX <= thumbRight
    const offset = hitThumb ? event.clientX - thumbLeft : current.thumb / 2
    drag.current = { active: true, offset, pointerId: event.pointerId }
    bar.setAttribute('data-dragging', '')
    try {
      bar.setPointerCapture(event.pointerId)
    } catch {
      // Synthetic pointer events carry no active pointer id; dragging still tracks via move/up events.
    }
    if (!hitThumb) scrollToPointer(event.clientX, offset)
    else repaint()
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
    repaint()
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
      onPointerEnter={() => {
        hoverRef.current = true
        repaint()
      }}
      onPointerLeave={() => {
        hoverRef.current = false
        repaint()
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <canvas ref={canvasRef} className={styles.track} />
    </span>
  )
}
