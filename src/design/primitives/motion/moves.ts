// src/design/primitives/motion/moves.ts
// The named move that needs a script: the Wren dock's one breath per visit.
import { levelNow } from './play'

const DOCK_BREATH_DELAY_MS = 1600
const DOCK_BREATH_MS = 400

/** Whether the dock has breathed in this visit. It lives here and not on the dock, which is drawn again when a dialog closes. */
let breathed = false

/** The dock breathes once per visit, at Full only: 1.6 s after it first shows, a 400 ms swell and back. Nothing loops. Returns the
 *  function that cancels a breath still waiting, for a dock that goes before its time. */
export function breatheOnce(dock: () => HTMLElement | null): () => void {
  if (breathed || levelNow() !== 'full') return () => undefined
  const id = setTimeout(() => {
    const element = dock()
    // The level is read again when the breath is due: a change to Light or Still in the 1.6 s wait means no breath.
    // Nor while a dialog covers the page (About, Motion): the dock is behind it, and the person is busy there.
    if (
      breathed ||
      levelNow() !== 'full' ||
      document.querySelector('dialog:modal') !== null ||
      element === null ||
      element.getClientRects().length === 0
    )
      return
    breathed = true
    element.dataset['breathe'] = ''
    setTimeout(() => {
      delete element.dataset['breathe']
    }, DOCK_BREATH_MS + 50)
  }, DOCK_BREATH_DELAY_MS)
  return () => clearTimeout(id)
}
