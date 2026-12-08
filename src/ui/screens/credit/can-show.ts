// src/ui/screens/credit/can-show.ts
import { hasLiveCreditRoute, isCreditRouteId, register, type Register } from '../../../packages/content/index'
import type { Memory } from '../../shell/memory'

/** The question can show while at least one credit route is not withdrawn: with none, it has nothing to offer, so the door
 *  and the tab are hidden. The memory is not read. `from` is for the tests. */
export function creditCanShow(memory: Memory, from: Register = register): boolean {
  void memory
  return hasLiveCreditRoute(from)
}

/** The route screen can show when the subject names one of the five credit route records, withdrawn or not, so the view can
 *  draw the withdrawn notice. A subject with no such record (none, an unknown id, the reader's id, a food id) cannot, and the
 *  shell then shows Start. */
export function creditRouteCanShow(memory: Memory, from: Register = register): boolean {
  const { credit } = memory.subject
  return credit !== null && isCreditRouteId(credit.route, from)
}
