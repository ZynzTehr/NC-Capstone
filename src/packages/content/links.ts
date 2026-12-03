// src/packages/content/links.ts
import type { OfficialLink, RecordMeta } from './types.ts'

/** The link of the record with that id. Throws when the record does not hold it. */
export function linkOf(record: Pick<RecordMeta, 'id' | 'links'>, linkId: string): OfficialLink {
  const found = record.links.find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`${record.id}: link ${linkId} is not in the record`)
  return found
}

/** Every link once: the primary source first, the rest in written order. */
export function sourceIndexOf(record: Pick<RecordMeta, 'links' | 'primarySource'>): OfficialLink[] {
  const primary = record.links.filter((link) => link.id === record.primarySource)
  const rest = record.links.filter((link) => link.id !== record.primarySource)
  return [...primary, ...rest]
}
