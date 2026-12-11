// src/packages/content/records/counties/calaveras.ts
import type { CountyRecord } from '../../types.ts'

export const caCalaveras: CountyRecord = {
  kind: 'county',
  id: 'ca-calaveras',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Calaveras County: CalFresh page',
      url: 'https://www.calaverascounty.gov/hhsa/HHSA/Human-Services/Public-Assistance/Eligibility/CalFresh',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Calaveras County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Calaveras County',
  place: 'Calaveras County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06009',
  agency: 'Calaveras Health and Human Services Agency',
  page: 'page',
  phone: { lines: ['(209) 754-6448, listed under Ways to Apply'], links: [], source: 'page', caution: null },
  mail: { lines: ['509 East St. Charles Street, San Andreas, CA 95249'], links: [], source: 'page', caution: null },
  fax: { lines: ['(209) 754-9049'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Main Office, 509 East St. Charles Street, San Andreas, CA 95249, 8 AM to 5 PM Monday through Friday; outstation offices also listed by the county',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
