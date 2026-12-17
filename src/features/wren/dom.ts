// src/features/wren/dom.ts
// Finding a target in the page (ticket 58, decision 12). A target counts only when its element is in the page, has a size above
// zero and is not hidden. It reads the page and writes nothing.
import type { TargetId } from '../../design/primitives/targets'

/** True when the element is drawn: it has a box with a size, it is not hidden, and no ancestor is hidden. */
export function isDrawn(element: Element): boolean {
  const box = element.getBoundingClientRect()
  if (box.width <= 0 || box.height <= 0) return false
  if (element.closest('[hidden]') !== null) return false
  // What a shut fold holds has a box in some browsers and is not drawn. Its summary is.
  const shut = element.closest('details:not([open])')
  if (shut !== null && element.closest('summary')?.parentElement !== shut) return false
  if (typeof element.checkVisibility === 'function' && !element.checkVisibility({ visibilityProperty: true }))
    return false
  return getComputedStyle(element).visibility !== 'hidden'
}

/** The drawn element that carries the target id, or null. Where two carry it, the first drawn one wins. `scope` is where to
 *  look: the page, or the About dialog while Wren is drawn inside it, so Wren never rings what the modal dialog covers. */
export function findTarget(id: TargetId, scope: ParentNode = document): HTMLElement | null {
  for (const element of scope.querySelectorAll(`[data-help="${id}"]`)) {
    if (element instanceof HTMLElement && isDrawn(element)) return element
  }
  return null
}
