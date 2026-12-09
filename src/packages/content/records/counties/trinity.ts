// src/packages/content/records/counties/trinity.ts
import type { CountyRecord } from '../../types.ts'

export const caTrinity: CountyRecord = {
  kind: 'county',
  id: 'ca-trinity',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Trinity County: CalFresh page', url: 'https://www.trinitycounty.org/253/Food-Assistance' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Trinity County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Trinity County',
  place: 'Trinity County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06105',
  agency: 'Trinity County Health and Human Services',
  page: 'page',
  phone: {
    lines: [
      '530-623-8278, to apply by phone, Monday through Friday 8 am to 5 pm; also the number to request an application by mail',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Trinity County Health and Human Services, P.O. Box 1470, Weaverville, CA 96093'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['530-623-1250'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Weaverville Office: 51 Industrial Parkway, Weaverville, CA 96093 (Monday through Friday, 8 am to 5 pm excluding Holidays). Hayfork Office: 6641 CA-3, Suite B, Hayfork, CA 96041 (Tuesday and Thursday, 9 am to 4 pm, closed noon to 1 pm).',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: ['Secure Application and Document Dropbox at the Weaverville and Hayfork offices, available 24/7'],
    links: [],
    source: 'page',
    caution: null,
  },
  readNote: null,
}
