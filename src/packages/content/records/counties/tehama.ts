// src/packages/content/records/counties/tehama.ts
import type { CountyRecord } from '../../types.ts'

export const caTehama: CountyRecord = {
  kind: 'county',
  id: 'ca-tehama',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Tehama County: CalFresh page', url: 'https://www.tcdss.org/index.php/public-assistance' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Tehama County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Tehama County',
  place: 'Tehama County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06103',
  agency: 'Tehama County Department of Social Services',
  page: 'page',
  phone: {
    lines: ['(530) 527-1911, to apply by phone, Monday through Friday, 8:00 am - 5:00 pm'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['PO Box 1515, Red Bluff, Ca 96080'], links: [], source: 'page', caution: null },
  fax: { lines: ['(530) 527-5410'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['310 S. Main Street, Red Bluff, Ca 96080 (lobby, Monday through Friday 8:00 am - 5:00 pm)'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
