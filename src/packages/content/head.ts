// src/packages/content/head.ts
// Internal: the head of a route view and of a county view. Not exported from index.ts.
import { longDate } from './dates.ts'
import { checkedLine, tierHeadingEntryOnly, tierHeadingMaintained } from './strings.ts'
import type { RecordMeta, RouteHead, Tier } from './types.ts'

export function tierHeading(tier: Tier): string {
  return tier === 'maintainedGuide' ? tierHeadingMaintained : tierHeadingEntryOnly
}

export function headOf(
  record: Pick<RecordMeta, 'id' | 'version' | 'tier' | 'status' | 'checked'> & {
    place: string
    program: string | null
  },
): RouteHead {
  return {
    id: record.id,
    version: record.version,
    place: record.place,
    program: record.program,
    tier: record.tier,
    tierHeading: tierHeading(record.tier),
    status: record.status,
    checked: record.checked,
    checkedLine: checkedLine.replaceAll('{date}', longDate(record.checked)),
  }
}
