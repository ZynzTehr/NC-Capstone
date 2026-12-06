// src/packages/content/validate-register.ts
import { daysFrom, isContentDate } from './dates.ts'
import { register } from './register.ts'
import type {
  CalfreshLimitsRecord,
  CountyRecord,
  CountyWay,
  Problem,
  RecordCore,
  RecordMeta,
  Register,
  RouteRecord,
  TimingTemplateRecord,
} from './types.ts'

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

function hasEmptyCountyText(record: CountyRecord): boolean {
  const lines: string[] = [
    record.name,
    record.place,
    record.program,
    record.agency,
    ...record.links.map((link) => link.label),
  ]
  for (const way of [record.phone, record.mail, record.fax, record.inPerson, record.proofReturn]) {
    if (way === null) continue
    if (way.lines.length === 0 && way.links.length === 0) lines.push('')
    lines.push(...way.lines)
    if (way.caution !== null) lines.push(way.caution)
  }
  if (record.readNote !== null) lines.push(record.readNote)
  return lines.some(blank)
}

/** The link ids a route record names, outside its links list. */
function routeNamedLinks(record: RouteRecord): string[] {
  return [...record.channels.map((channel) => channel.link), ...(record.proofReturn?.links ?? []), record.foodNow.link]
}

/** The link ids a county record names: its page, and the source and moved links of each way. */
function countyNamedLinks(record: CountyRecord): string[] {
  const named: string[] = record.page === null ? [] : [record.page]
  const ways: (CountyWay | null)[] = [record.phone, record.mail, record.fax, record.inPerson, record.proofReturn]
  for (const way of ways) {
    if (way !== null) named.push(way.source, ...way.links)
  }
  return named
}

/** The rules every record has: rule 1 fields. */
function checkCore(record: RecordCore, problems: Problem[]): void {
  const { id } = record
  if (!ID_PATTERN.test(id)) problems.push({ kind: 'badId', id })
  if (!Number.isInteger(record.version) || record.version < 1) problems.push({ kind: 'badVersion', id })
  if (blank(record.owner)) problems.push({ kind: 'ownerEmpty', id })
  if (!isContentDate(record.checked)) problems.push({ kind: 'badCheckedDate', id })
}

/** True when the status differs from the one the tier requires. */
function tierStatusMismatch(record: RecordCore): boolean {
  const wanted = record.tier === 'maintainedGuide' ? 'currentGuidance' : 'directoryEntry'
  return record.status !== wanted
}

/** The rules of a record with official pages: the core rules, the address form of each link, the primary source and the tier. */
function checkMeta(record: RecordMeta, named: string[], problems: Problem[]): void {
  const { id } = record
  checkCore(record, problems)
  const linkIds = new Set<string>()
  for (const link of record.links) {
    if (urlBad(link.url)) problems.push({ kind: 'badUrl', id, linkId: link.id })
    if (linkIds.has(link.id)) problems.push({ kind: 'duplicateLinkId', id, linkId: link.id })
    linkIds.add(link.id)
  }
  if (!linkIds.has(record.primarySource)) problems.push({ kind: 'primarySourceMissing', id })
  for (const linkId of new Set(named)) {
    if (!linkIds.has(linkId)) problems.push({ kind: 'linkMissing', id, linkId })
  }
  if (tierStatusMismatch(record)) problems.push({ kind: 'tierStatusMismatch', id })
}

function hasEmptyTimingText(record: TimingTemplateRecord): boolean {
  return (
    record.roles.length === 0 ||
    record.roles.some((role) => blank(role.label)) ||
    blank(record.wording.split) ||
    blank(record.wording.move) ||
    blank(record.source.statement)
  )
}

/** The rules of the CalFresh limits: the figures are whole and above zero, and the dates are real and in order. */
function checkLimits(record: CalfreshLimitsRecord, problems: Problem[]): void {
  const { id } = record
  const figures = [
    record.incomeUnderCents,
    record.expeditedIncomeUnderCents,
    record.expeditedMoneyAtMostCents,
    record.expeditedWithinDays,
  ]
  if (figures.some((figure) => !Number.isInteger(figure) || figure < 1) || record.household !== 1) {
    problems.push({ kind: 'badFigure', id })
  }
  const real = isContentDate(record.effectiveFrom) && isContentDate(record.validThrough)
  if (!real || daysFrom(record.effectiveFrom, record.validThrough) < 0) problems.push({ kind: 'badValidThrough', id })
  if (record.links.some((link) => blank(link.label))) problems.push({ kind: 'emptyText', id })
}

/** A kind without a case above is a compile error here. */
function unknownKind(record: never): never {
  throw new Error(`validateRegister: no case for the record ${JSON.stringify(record)}`)
}

/** One problem for each rule a record breaks, in register order. */
export function validateRegister(from: Register = register): Problem[] {
  const problems: Problem[] = []
  const seen = new Set<string>()
  for (const record of from) {
    const { id } = record
    if (seen.has(id)) problems.push({ kind: 'duplicateId', id })
    seen.add(id)
    switch (record.kind) {
      case 'route': {
        checkMeta(record, routeNamedLinks(record), problems)
        if (record.tier === 'maintainedGuide' && record.channels[0]?.kind !== 'online') {
          problems.push({ kind: 'firstChannelNotOnline', id })
        }
        if (hasEmptyText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'county': {
        checkMeta(record, countyNamedLinks(record), problems)
        if (record.page === null) {
          // countyView needs the county's page, or for an entry-only county the state's county list.
          const needed = record.tier === 'maintainedGuide' ? 'page' : 'state-county-list'
          if (record.tier === 'maintainedGuide' || !record.links.some((link) => link.id === needed)) {
            problems.push({ kind: 'linkMissing', id, linkId: needed })
          }
        }
        if (hasEmptyCountyText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'timingTemplate': {
        checkCore(record, problems)
        if (tierStatusMismatch(record)) problems.push({ kind: 'tierStatusMismatch', id })
        if (hasEmptyTimingText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'calfreshLimits': {
        checkMeta(record, [], problems)
        checkLimits(record, problems)
        break
      }
      default:
        return unknownKind(record)
    }
  }
  return problems
}
