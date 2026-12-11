// src/packages/content/records/counties/modoc.ts
import type { CountyRecord } from '../../types.ts'

export const caModoc: CountyRecord = {
  kind: 'county',
  id: 'ca-modoc',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [{ id: 'page', label: 'Modoc County: CalFresh page', url: 'https://www.countyofmodoc.gov/618/CalFresh' }],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Modoc County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Modoc County',
  place: 'Modoc County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06049',
  agency: 'Modoc County Department of Social Services',
  page: 'page',
  phone: {
    lines: [
      '530-233-6501, to request an application or receive more information; 877-847-3663 toll-free, for CalFresh',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['120 N Main Street, Alturas, CA 96101'], links: [], source: 'page', caution: null },
  fax: { lines: ['530-233-2136'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['120 N Main Street, Alturas, CA 96101 (single office)'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
