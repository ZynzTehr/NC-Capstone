// src/design/layout/side-grid.tsx
// The two columns of the redesign mockup (ticket 55): the top of the main column, the side, then the rest of the main
// column, in that page order. From 64em the side column stays in view as the page scrolls, but only while it is no
// taller than the window, so nothing in it is ever out of reach. It sits in a column of its own, so it covers nothing.
// When it grows too tall just after the person acted on something in it, such as the Total costs fold, it goes back to
// its place in the page and that control is scrolled into view. When the window gets shorter instead, nothing scrolls. What the person acted on is read from their last press
// of a key or a pointer, the last focus and the last fold opened or closed, not from focus alone: Safari, and Firefox on
// macOS, do not focus a summary or a button on a mouse click.
import { useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import grid from './side-grid.module.css'

/** The part to bring into view for an element acted on: a fold's summary for the fold or anything in its summary. */
function inViewTarget(acted: Element): Element {
  const summary = acted.closest('summary')
  if (summary !== null) return summary
  if (acted instanceof HTMLDetailsElement) return acted.querySelector(':scope > summary') ?? acted
  return acted
}

export function SideGrid(props: {
  /** Left out where the side starts the page's two columns, as on Enter, whose assets card comes first. */
  top?: ReactNode
  side: ReactNode
  rest: ReactNode
  restClassName?: string
  /** 'left' puts the side first, in a column of 18.75rem, with the rest beside it: the week sheet's ticks beside the
   *  paper. The side is first in the page too, so page order, screen order and Tab order stay the same. */
  placement?: 'left'
}): ReactElement {
  const side = useRef<HTMLDivElement>(null)
  // An element as tall as the window less the side's top and bottom gaps: its height is the room the side has.
  const room = useRef<HTMLDivElement>(null)
  const [fits, setFits] = useState(false)
  // The element the person last acted on, anywhere on the page.
  const acted = useRef<Element | null>(null)
  // Set to that element when the side stops sticking just after the person acted on something in it: once the side is
  // back in its place in the page, it is scrolled into view, so the person does not lose it.
  const keepInView = useRef<Element | null>(null)

  useLayoutEffect(() => {
    const column = side.current
    const roomBox = room.current
    if (column === null || roomBox === null || typeof ResizeObserver === 'undefined') return undefined
    const note = (event: Event): void => {
      if (event.target instanceof Element) acted.current = event.target
    }
    // The side's height at the last reading. A control is kept in view only when the side itself grew past the room, as
    // when a fold in it opens. When the room shrank instead (the window was resized or zoomed), the page stays put.
    let height = column.getBoundingClientRect().height
    const read = (): void => {
      const now = column.getBoundingClientRect().height
      const grew = now > height + 0.5
      height = now
      const next = now <= roomBox.getBoundingClientRect().height
      const last = acted.current
      if (!next && grew && column.hasAttribute('data-sticky') && last !== null && column.contains(last)) {
        keepInView.current = last
      }
      setFits(next)
    }
    // Capture, so a control that stops a press from bubbling is still noted. A fold's toggle does not bubble.
    document.addEventListener('pointerdown', note, true)
    document.addEventListener('keydown', note, true)
    document.addEventListener('focusin', note, true)
    column.addEventListener('toggle', note, true)
    const observer = new ResizeObserver(read)
    observer.observe(column)
    observer.observe(roomBox)
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', note, true)
      document.removeEventListener('keydown', note, true)
      document.removeEventListener('focusin', note, true)
      column.removeEventListener('toggle', note, true)
    }
  }, [])

  useLayoutEffect(() => {
    const target = keepInView.current
    if (fits || target === null) return
    keepInView.current = null
    if (target.isConnected && side.current?.contains(target) === true) {
      inViewTarget(target).scrollIntoView({ block: 'nearest' })
    }
  }, [fits])

  return (
    <div className={props.placement === 'left' ? `${grid.grid} ${grid.gridLeft}` : grid.grid}>
      {props.top === undefined ? null : <div className={grid.top}>{props.top}</div>}
      <div ref={side} className={grid.side} data-side-column="" data-sticky={fits ? '' : undefined}>
        <div className={grid.probe} aria-hidden="true">
          <div ref={room} className={grid.room} />
        </div>
        {props.side}
      </div>
      <div className={props.restClassName === undefined ? grid.rest : `${grid.rest} ${props.restClassName}`}>
        {props.rest}
      </div>
    </div>
  )
}
