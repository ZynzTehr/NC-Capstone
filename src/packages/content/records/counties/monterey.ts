// src/packages/content/records/counties/monterey.ts
import type { CountyRecord } from '../../types.ts'

export const caMonterey: CountyRecord = {
  kind: 'county',
  id: 'ca-monterey',
  version: 2,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Monterey County: CalFresh page',
      url: 'https://www.countyofmonterey.gov/government/departments-i-z/social-services/calfresh',
    },
    {
      id: 'source-a',
      label: 'Monterey County: page for mail and proof',
      url: 'https://www.countyofmonterey.gov/government/departments-i-z/social-services/community-benefits',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner; Marina/Seaside wording approved by owner 2026-12-11
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Monterey County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Monterey County',
  place: 'Monterey County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06053',
  agency: 'County of Monterey Department of Social Services',
  page: 'page',
  phone: { lines: ['(877) 410-8823, listed under Ways to Apply (By phone)'], links: [], source: 'page', caution: null },
  mail: { lines: ['1488 Schilling Place, Salinas, CA 93901'], links: [], source: 'source-a', caution: null },
  fax: { lines: ['(831) 784-5691'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Salinas, 1000 S. Main St., Ste. 216, CA 93901; Seaside, 1281 Broadway Ave., CA 93955; King City, 116 Broadway St., CA 93930',
    ],
    links: [],
    source: 'page',
    caution:
      'The county CalFresh page lists Seaside (1281 Broadway Ave., CA 93955), while the Community Benefits page lists Coastal Office in Marina (2620 1st Ave., CA 93933, Limited Services). Check the county page or call before visiting.',
  },
  proofReturn: {
    lines: [
      'Online at www.DSSupload.com or www.BenefitsCal.com; at office or drop box (King City, Marina, Salinas); by mail to 1488 Schilling Place, Salinas, CA 93901; by fax Salinas 831-784-5691, Marina 831-899-8097, King City 831-385-7450',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
