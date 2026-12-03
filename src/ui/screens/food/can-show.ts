// src/ui/screens/food/can-show.ts
import { register } from '../../../packages/content/index'
import type { Memory } from '../../shell/memory'

/** True when the subject's place is the id of a route record, withdrawn or not, and, when a county is set, the id of a
 *  county record. A county is not a place. */
export function foodCanShow(memory: Memory): boolean {
  const { place, county } = memory.subject
  if (place === null || !register.some((record) => record.kind === 'route' && record.id === place)) return false
  return county === null || register.some((record) => record.kind === 'county' && record.id === county)
}
