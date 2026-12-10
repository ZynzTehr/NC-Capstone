// src/packages/content/records/counties/sierra.ts
import type { CountyRecord } from '../../types.ts'

export const caSierra: CountyRecord = {
  kind: 'county',
  id: 'ca-sierra',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Sierra County: CalFresh page', url: 'https://www.sierracounty.ca.gov/306/Public-Assistance' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction (the row S5 retry), not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Sierra County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Sierra County',
  place: 'Sierra County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06091',
  agency: 'Sierra County Social Services (Public Assistance)',
  page: 'page',
  phone: {
    lines: [
      "530-993-6720, main office; the county's CalFresh poster says CalFresh applications cannot be completed over the phone",
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Sierra County Social Services, P O Box 1019, Loyalton, CA 96118'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['530-993-6767 (Loyalton office)'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Loyalton: 202 Front St, Loyalton CA; Downieville: 22 Maiden Lane, Downieville CA; Monday through Friday 8 am to 5:00 pm (closed 12pm - 1pm)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
