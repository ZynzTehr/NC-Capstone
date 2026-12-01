// src/packages/content/validate-register.ts
import { isContentDate } from './dates.ts'
import { register } from './register.ts'
import type { Problem, Register, RouteRecord } from './types.ts'

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

function urlBad(text: string): boolean {
  if (!text.startsWith('https://')) return true
  if (text.includes('?') || text.includes('#')) return true
  try {
    const parsed = new URL(text)
    return parsed.username !== '' || parsed.password !== '' || parsed.search !== '' || parsed.hash !== ''
  } catch {
    return true
  }
}

const blank = (text: string): boolean => text.trim() === ''

function hasEmptyText(record: RouteRecord): boolean {
  const lines: string[] = [
    record.place,
    ...record.chooserLines,
    ...record.intro,
    ...record.beforeTrip,
    record.foodNow.heading,
    record.foodNow.action,
    ...record.foodNow.lines,
    ...record.links.map((link) => link.label),
  ]
  for (const channel of record.channels) lines.push(channel.label, channel.action, ...channel.lines)
  if (record.proofReturn !== null) lines.push(record.proofReturn.heading, ...record.proofReturn.lines)
  return record.channels.length === 0 || lines.some(blank)
}

/** One problem for each rule a record breaks, in register order. */
export function validateRegister(from: Register = register): Problem[] {
  const problems: Problem[] = []
  const seen = new Set<string>()
  for (const record of from) {
    const { id } = record
    if (seen.has(id)) problems.push({ kind: 'duplicateId', id })
    seen.add(id)
    if (!ID_PATTERN.test(id)) problems.push({ kind: 'badId', id })
    if (!Number.isInteger(record.version) || record.version < 1) problems.push({ kind: 'badVersion', id })
    if (blank(record.owner)) problems.push({ kind: 'ownerEmpty', id })
    if (!isContentDate(record.checked)) problems.push({ kind: 'badCheckedDate', id })
    const linkIds = new Set<string>()
    for (const link of record.links) {
      if (urlBad(link.url)) problems.push({ kind: 'badUrl', id, linkId: link.id })
      if (linkIds.has(link.id)) problems.push({ kind: 'duplicateLinkId', id, linkId: link.id })
      linkIds.add(link.id)
    }
    if (!linkIds.has(record.primarySource)) problems.push({ kind: 'primarySourceMissing', id })
    const named = [
      ...record.channels.map((channel) => channel.link),
      ...(record.proofReturn?.links ?? []),
      record.foodNow.link,
    ]
    for (const linkId of new Set(named)) {
      if (!linkIds.has(linkId)) problems.push({ kind: 'linkMissing', id, linkId })
    }
    const wanted = record.tier === 'maintainedGuide' ? 'currentGuidance' : 'directoryEntry'
    if (record.status !== wanted) problems.push({ kind: 'tierStatusMismatch', id })
    if (record.tier === 'maintainedGuide' && record.channels[0]?.kind !== 'online') {
      problems.push({ kind: 'firstChannelNotOnline', id })
    }
    if (hasEmptyText(record)) problems.push({ kind: 'emptyText', id })
  }
  return problems
}
