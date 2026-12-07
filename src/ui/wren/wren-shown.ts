// src/ui/wren/wren-shown.ts
// Whether Wren is drawn at all (ticket 58, decision 15). No React and no CSS import.
import { SCREEN_IDS, type ScreenId } from '../shell/screen-ids'

/** Wren is drawn on every screen, except while the opening page is open (a fixed dock inside the layer the gate scales would
 *  move with it) and on the error screen (a fault must not carry a helper that may be what faulted). */
export function wrenShown(screen: ScreenId, landingOpen: boolean, error: boolean): boolean {
  return !landingOpen && !error && SCREEN_IDS.includes(screen)
}
