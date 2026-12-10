// src/packages/content/records/counties/alpine.ts
import type { CountyRecord } from '../../types.ts'

export const caAlpine: CountyRecord = {
  kind: 'county',
  id: 'ca-alpine',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [{ id: 'page', label: 'Alpine County: CalFresh page', url: 'https://alpinecountyca.gov/290/CalFresh' }],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction (the row S5 retry), not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Alpine County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Alpine County',
  place: 'Alpine County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06003',
  agency: 'Alpine County Health and Human Services',
  page: 'page',
  phone: { lines: ['(530) 694-2235, to apply by phone'], links: [], source: 'page', caution: null },
  mail: null,
  fax: { lines: ['530 694-2252'], links: [], source: 'page', caution: null },
  inPerson: { lines: ['75A Diamond Valley Road, Markleeville, CA 96120'], links: [], source: 'page', caution: null },
  proofReturn: null,
  readNote: null,
}
