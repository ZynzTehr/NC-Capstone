// src/packages/content/records/counties/kings.ts
import type { CountyRecord } from '../../types.ts'

export const caKings: CountyRecord = {
  kind: 'county',
  id: 'ca-kings',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Kings County: CalFresh page',
      url: 'https://www.countyofkingsca.gov/departments/human-services-agency/benefit-services-division/health-care-benefits/calfresh-snap',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Kings County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Kings County',
  place: 'Kings County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06031',
  agency: 'Kings County Human Services Agency',
  page: 'page',
  phone: {
    lines: [
      '1-877-410-8813, Human Services Agency Call Center (page says applications are accepted in person, by phone, by mail, fax, and online)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: null,
  fax: { lines: ['559-585-0346'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Main Office, Kings County Government Center, 1400 W. Lacey Blvd, Bldg. 8, Hanford, CA 93230; 951 Chittenden Ave., Corcoran, CA 93212; 590 Skyline Blvd., Avenal, CA 93204. Open M-Th 8am-5pm, Fridays 8am-12pm, closed holidays and weekends',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: { lines: ['BenefitsCal (upload documents)'], links: [], source: 'page', caution: null },
  readNote: null,
}
