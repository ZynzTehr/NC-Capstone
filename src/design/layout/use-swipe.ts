// src/design/layout/use-swipe.ts
// Bounded horizontal touch/pen swipe helper matching docs/third-build/VISUAL.md:
// primary touch/pen only, >= 48 CSS px horizontal and > 1.5x vertical, ignores 24px edges, text entry, and selection,
// cancels on second pointer or pointercancel, suppresses synthetic click after swipe (even at bounds).
import { useEffect } from 'react'

export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < 48 || Math.abs(dx) <= 1.5 * Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return target.closest('input, textarea, select, [contenteditable="true"]') !== null
}

/** Attaches a bounded horizontal touch/pen swipe listener to `node` when `enabled`. */
export function useSwipe(node: HTMLElement | null, enabled: boolean, onStep: (delta: -1 | 1) => void): void {
  useEffect(() => {
    if (!enabled || node === null) return undefined
    const active = new Set<number>()
    let start: { id: number; x: number; y: number } | null = null
    let suppressClick = false

    const cancel = (): void => {
      start = null
    }
    const onDown = (event: PointerEvent): void => {
      suppressClick = false
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
      active.add(event.pointerId)
      if (!event.isPrimary || active.size > 1) {
        start = null
        return
      }
      const width = document.documentElement.clientWidth
      if (event.clientX <= 24 || event.clientX >= width - 24) return
      if (isEditableTarget(event.target)) return
      const sel = document.getSelection()
      if (sel !== null && !sel.isCollapsed) return
      start = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
    const onUp = (event: PointerEvent): void => {
      active.delete(event.pointerId)
      if (start === null || start.id !== event.pointerId) return
      const dir = swipeDirection(event.clientX - start.x, event.clientY - start.y)
      start = null
      if (dir === 0) return
      suppressClick = true
      onStep(dir)
    }
    const onCancel = (event: PointerEvent): void => {
      active.delete(event.pointerId)
      cancel()
    }
    const onClickCapture = (event: MouseEvent): void => {
      if (!suppressClick) return
      suppressClick = false
      event.preventDefault()
      event.stopPropagation()
    }

    node.addEventListener('pointerdown', onDown)
    node.addEventListener('pointerup', onUp)
    node.addEventListener('pointercancel', onCancel)
    node.addEventListener('click', onClickCapture, true)
    return () => {
      node.removeEventListener('pointerdown', onDown)
      node.removeEventListener('pointerup', onUp)
      node.removeEventListener('pointercancel', onCancel)
      node.removeEventListener('click', onClickCapture, true)
    }
  }, [node, enabled, onStep])
}
