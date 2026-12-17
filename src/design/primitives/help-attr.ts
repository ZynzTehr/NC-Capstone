// src/design/primitives/help-attr.ts
// Lightweight data-help attribute builder so eager screens (Start, AppChrome, ScreenHeading) never pull TARGET_LIST.
import type { TargetId } from './targets'

export function helpAttr(id: TargetId): { 'data-help': TargetId } {
  return { 'data-help': id }
}
