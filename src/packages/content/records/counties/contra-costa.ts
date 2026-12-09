// src/packages/content/records/counties/contra-costa.ts
import type { CountyRecord } from '../../types.ts'

export const caContraCosta: CountyRecord = {
  kind: 'county',
  id: 'ca-contra-costa',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Contra Costa County: CalFresh page', url: 'https://ehsd.org/benefit-programs/calfresh/' },
    { id: 'offices', label: 'Contra Costa County: office list', url: 'https://ehsd.org/overview/find-an-office/' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Contra Costa County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Contra Costa County',
  place: 'Contra Costa County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06013',
  agency: 'Contra Costa County Employment & Human Services',
  page: 'page',
  phone: { lines: ['(866) 663-3225, listed under Ways to Apply'], links: [], source: 'page', caution: null },
  mail: {
    lines: ['Employment & Human Services, Contra Costa County, P.O. Box 4114, Concord, CA 94524-9700'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['(925) 228-0310'], links: [], source: 'page', caution: null },
  inPerson: { lines: ['At any district office location'], links: ['offices'], source: 'page', caution: null },
  proofReturn: null,
  readNote: null,
}
