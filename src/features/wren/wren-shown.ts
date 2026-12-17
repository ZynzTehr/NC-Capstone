// src/features/wren/wren-shown.ts
// Whether Wren is drawn at all (ticket 58, decision 15). No React and no CSS import.
import { SCREEN_IDS, type ScreenId } from '../../app/screen-ids'

/** Wren is drawn on every screen except the error screen (a fault must not carry a helper that may be what faulted). */
export function wrenShown(screen: ScreenId, error: boolean): boolean {
  return !error && SCREEN_IDS.includes(screen)
}
