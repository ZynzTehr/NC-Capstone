// src/packages/content/records/counties/county.ts
// Lossless builder for California county CalFresh CountyRecord entries so invariant fields are declared once.
import type { CountyRecord, CountyWay } from '../../types.ts'

type CountyChannel = CountyRecord['applicability']['channels'][number]
type Link = CountyRecord['links'][number]

type WayTuple = [lines: string[], links?: string[], source?: string, caution?: string | null] | null
type LinkTuple = [id: string, label: string, url: string]

export type CountySpec = {
  id: string
  name: string
  fips: string
  agency: string
  checked?: string
  version?: number
  withdrawn?: boolean
  page?: string | null
  readNote?: string | null
  channels: CountyChannel[]
  links: LinkTuple[]
  ways: [phone: WayTuple, mail: WayTuple, fax: WayTuple, inPerson: WayTuple, proofReturn: WayTuple]
}

function toWay(tuple: WayTuple): CountyWay | null {
  if (tuple === null) return null
  return {
    lines: tuple[0],
    links: tuple[1] ?? [],
    source: tuple[2] ?? 'source-a',
    caution: tuple[3] ?? null,
  }
}

function toLinks(name: string, tuples: LinkTuple[]): Link[] {
  return tuples.map(([id, label, url]) => ({
    id,
    label: label.startsWith('~') ? `${name}: ${label.slice(1)}` : label,
    url,
  }))
}

/** Builds a full CountyRecord identical in structure and key order to the hand-written county records. */
export function county(spec: CountySpec): CountyRecord {
  const [phone, mail, fax, inPerson, proofReturn] = spec.ways
  return {
    kind: 'county',
    id: spec.id,
    version: spec.version ?? 1,
    owner: 'project owner',
    primarySource: 'page',
    links: toLinks(spec.name, spec.links),
    checked: spec.checked ?? '2026-12-09',
    status: 'currentGuidance',
    applicability: {
      state: 'California',
      county: spec.name,
      facility: null,
      program: 'CalFresh',
      channels: spec.channels,
    },
    tier: 'maintainedGuide',
    withdrawn: spec.withdrawn ?? false,
    name: spec.name,
    place: `${spec.name}, California`,
    program: 'CalFresh',
    parent: 'california',
    fips: spec.fips,
    agency: spec.agency,
    page: spec.page === undefined ? 'page' : spec.page,
    phone: toWay(phone),
    mail: toWay(mail),
    fax: toWay(fax),
    inPerson: toWay(inPerson),
    proofReturn: toWay(proofReturn),
    readNote: spec.readNote ?? null,
  }
}
