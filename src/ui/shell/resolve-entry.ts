// src/ui/shell/resolve-entry.ts
import type { Memory } from './memory'
import { isScreenId, type Registry, type ScreenId } from './screens'

export type Resolution = { screen: ScreenId; replace: boolean }

const START: Resolution = { screen: 'start', replace: true }

/** Decides what a Back or Forward step shows. Anything that is not a good entry of this page load opens Start. */
export function resolveEntry(state: unknown, loadId: string, memory: Memory, registry: Registry): Resolution {
  if (typeof state !== 'object' || state === null || Array.isArray(state)) return START
  if (Object.getPrototypeOf(state) !== Object.prototype) return START
  const fields = new Map(Object.entries(state))
  if (fields.size !== 3) return START
  const screen = fields.get('screen')
  if (fields.get('app') !== true || fields.get('load') !== loadId || !isScreenId(screen)) return START
  const def = registry[screen]
  if (def === undefined || !def.canShow(memory)) return START
  return { screen, replace: false }
}
