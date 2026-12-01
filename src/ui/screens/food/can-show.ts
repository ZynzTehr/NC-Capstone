// src/ui/screens/food/can-show.ts
import { register } from '../../../packages/content/index'
import type { Memory } from '../../shell/memory'

/** True when the subject's place is the id of a route record, withdrawn or not. */
export function foodCanShow(memory: Memory): boolean {
  const place = memory.subject.place
  return place !== null && register.some((record) => record.kind === 'route' && record.id === place)
}
