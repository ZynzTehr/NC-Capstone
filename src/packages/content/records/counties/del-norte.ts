// src/packages/content/records/counties/del-norte.ts
import type { CountyRecord } from '../../types.ts'

export const caDelNorte: CountyRecord = {
  kind: 'county',
  id: 'ca-del-norte',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Del Norte County: CalFresh page', url: 'https://www.co.del-norte.ca.us/DHHS-PA-CalFresh-1' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Del Norte County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Del Norte County',
  place: 'Del Norte County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06015',
  agency: 'Del Norte County Department of Health & Human Services (Public Assistance / Employment & Training Branch)',
  page: 'page',
  phone: {
    lines: ['707-464-3191, to request an application (the page does not say to apply by phone)'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: [
      'Department of Health and Human Services, 880 Northcrest Drive, Crescent City, CA (ZIP 95531 appears elsewhere on the page)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['707-465-1783'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['880 Northcrest Drive, Crescent City, CA 95531 (Monday through Friday 8am to 5pm)'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: { lines: ['Submit documents through a Benefitscal account'], links: [], source: 'page', caution: null },
  readNote: null,
}
