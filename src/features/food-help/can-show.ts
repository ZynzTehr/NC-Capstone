// src/features/food-help/can-show.ts
import { register } from '../../content/index'
import type { Memory } from '../../app/memory'

/** True when the subject's place is the id of a route record, withdrawn or not. */
export function foodCanShow(memory: Memory): boolean {
  const { place } = memory.subject
  return place !== null && register.some((record) => record.kind === 'route' && record.id === place)
}
