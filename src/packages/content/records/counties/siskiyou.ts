// src/packages/content/records/counties/siskiyou.ts
import type { CountyRecord } from '../../types.ts'

export const caSiskiyou: CountyRecord = {
  kind: 'county',
  id: 'ca-siskiyou',
  version: 2,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Siskiyou County: CalFresh page',
      url: 'https://www.siskiyoucounty.gov/eta/page/calfresh-foodnutritional-assistance',
    },
    {
      id: 'source-a',
      label: 'Siskiyou County: page for proof',
      url: 'https://www.siskiyoucounty.gov/eta/page/calfresh-frequently-asked-questions',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Siskiyou County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: true,
  name: 'Siskiyou County',
  place: 'Siskiyou County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06093',
  agency: 'Siskiyou County Health and Human Services Agency (Eligibility and Temporary Assistance Services)',
  page: 'page',
  phone: { lines: ['530-841-2700, to apply on the phone'], links: [], source: 'page', caution: null },
  mail: {
    lines: ['Siskiyou County Health and Human Services Agency, 818 S. Main Street, Yreka, CA 96097'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['530-841-2723'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['818 South Main Street, Yreka, CA 96097; 9:00 am - 4:00 pm, Monday - Friday'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Online using BenefitsCal; by mail to 818 S. Main Street, Yreka, CA 96097; by fax to 530-841-2723; in person at 818 S. Main Street in Yreka',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
