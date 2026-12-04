// src/packages/content/california.ts
// The California records, the ZIP lookup and the county view. The lookup reads bundled data only.
import { californiaZipMeta, californiaZipTable } from './california-zips.ts'
import { isStale, longDate } from './dates.ts'
import { headOf } from './head.ts'
import { linkOf, sourceIndexOf } from './links.ts'
import { register } from './register.ts'
import { californiaRecord } from './records/california.ts'
import { californiaCounties } from './records/counties/index.ts'
import {
  countyMoreEntryLine,
  countyMoreLine,
  countyNoDetailsLine,
  proofNoneLine,
  staleEntryWarning,
  staleMaintainedWarning,
  wayLabels,
  withdrawnNotice,
} from './strings.ts'
import type {
  ContentDate,
  CountyRecord,
  CountyView,
  CountyWay,
  OfficialLink,
  Register,
  RouteRecord,
  WayRow,
  ZipLookup,
} from './types.ts'

/** The statewide record, then the 58 counties in name order. */
export const californiaRecords: readonly (RouteRecord | CountyRecord)[] = [californiaRecord, ...californiaCounties]

/** The ids of californiaRecords, in that order. The pure mark lets the build drop the records while nothing imports them. */
export const californiaIds: string[] = /* @__PURE__ */ californiaRecords.map((record) => record.id)

const FIVE_DIGITS = /^[0-9]{5}$/

/** Reads exactly five ASCII digits and trims nothing. Anything else is incomplete. */
export function lookupZip(text: string): ZipLookup {
  if (!FIVE_DIGITS.test(text)) return { kind: 'incomplete' }
  if (!Object.hasOwn(californiaZipTable.zips, text)) return { kind: 'unknown', zip: text }
  const counties = californiaZipTable.zips[text] ?? []
  const [first] = counties
  if (first === undefined) return { kind: 'unknown', zip: text }
  if (counties.length === 1) return { kind: 'one', zip: text, county: first }
  return { kind: 'several', zip: text, counties: [...counties] }
}

function countyRecords(from: Register): CountyRecord[] {
  return from.filter((record): record is CountyRecord => record.kind === 'county')
}

/** The county name without the word County, for the order. */
function orderKey(name: string): string {
  return name.replace(/ County$/, '')
}

/** Every county record of the register, withdrawn or not, in name order ignoring the word County. */
export function countyChoices(from: Register = register): { id: string; name: string }[] {
  return countyRecords(from)
    .map((record) => ({ id: record.id, name: record.name }))
    .toSorted((a, b) => {
      const first = orderKey(a.name)
      const second = orderKey(b.name)
      if (first < second) return -1
      return first > second ? 1 : 0
    })
}

function rowOf(record: CountyRecord, id: WayRow['id'], label: string, way: CountyWay | null): WayRow[] {
  if (way === null) return []
  return [
    {
      id,
      label,
      lines: way.lines,
      links: way.links.map((linkId) => linkOf(record, linkId)),
      caution: way.caution,
    },
  ]
}

/** Null for an id that is not a county record. Otherwise the view, picked as route picks: withdrawn, stale, county. */
export function countyView(id: string, today: ContentDate, from: Register = register): CountyView | null {
  const record = countyRecords(from).find((candidate) => candidate.id === id)
  if (record === undefined) return null
  const head = headOf(record)
  const index = sourceIndexOf(record)
  if (record.withdrawn) return { view: 'withdrawn', head, notice: withdrawnNotice, sourceIndex: index }
  const date = longDate(record.checked)
  const stale = isStale(record.checked, today)
  if (record.tier === 'maintainedGuide' && stale) {
    return {
      view: 'staleFallback',
      head,
      warning: staleMaintainedWarning.replaceAll('{date}', date),
      sourceIndex: index,
    }
  }
  const rows = [
    ...rowOf(record, 'phone', wayLabels.phone, record.phone),
    ...rowOf(record, 'mail', wayLabels.mail, record.mail),
    ...rowOf(record, 'fax', wayLabels.fax, record.fax),
    ...rowOf(record, 'in-person', wayLabels.inPerson, record.inPerson),
  ]
  const more: { text: string; link: OfficialLink } =
    record.page === null
      ? { text: countyMoreEntryLine, link: linkOf(record, 'state-county-list') }
      : { text: countyMoreLine, link: linkOf(record, record.page) }
  const proofWay = record.proofReturn
  return {
    view: 'county',
    head,
    agency: record.agency,
    rows,
    noDetailsLine: rows.length === 0 ? countyNoDetailsLine : null,
    more,
    proof:
      proofWay === null
        ? { kind: 'none', line: proofNoneLine }
        : {
            kind: 'options',
            lines: proofWay.lines,
            links: proofWay.links.map((linkId) => linkOf(record, linkId)),
            caution: proofWay.caution,
          },
    readNote: record.readNote,
    warning: record.tier === 'entryOnly' && stale ? staleEntryWarning.replaceAll('{date}', date) : null,
    sourceIndex: index,
  }
}

type ZipTableSource = {
  id: 'california-zip-table'
  version: 1
  source: string
  link: OfficialLink
  checked: ContentDate
}

function sourceOf(meta: typeof californiaZipMeta): ZipTableSource {
  return { id: meta.id, version: meta.version, source: meta.source, link: meta.link, checked: meta.checked }
}

/** The ZIP table's source line, its link, version and checked date, for the source index and the address checks. */
export const zipTableSource: ZipTableSource = /* @__PURE__ */ sourceOf(californiaZipMeta)
