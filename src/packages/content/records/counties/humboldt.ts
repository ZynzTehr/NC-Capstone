// src/packages/content/records/counties/humboldt.ts
import type { CountyRecord } from '../../types.ts'

export const caHumboldt: CountyRecord = {
  kind: 'county',
  id: 'ca-humboldt',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Humboldt County: CalFresh page', url: 'https://humboldtgov.org/519/CalFresh' },
    { id: 'source-a', label: 'Humboldt County: page for proof', url: 'https://humboldtgov.org/332/Social-Services' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction (the row S5 retry), not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Humboldt County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Humboldt County',
  place: 'Humboldt County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06023',
  agency: 'Humboldt County Department of Health & Human Services (DHHS), Social Services Branch',
  page: 'page',
  phone: { lines: ['1-877-410-8809, Eureka Call Center, to apply by phone'], links: [], source: 'page', caution: null },
  mail: {
    lines: ['929 Koster St. in Eureka (the page gives no ZIP code or box number)'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['707-269-3598'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Eureka 929 Koster St.; Fortuna 3306 Renner Drive; Garberville 727 Cedar St.; McKinleyville 1615 Heartwood Drive; Hoopa 68 Orchard St.',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: { lines: ['BenefitsCal.com (upload documents)'], links: [], source: 'source-a', caution: null },
  readNote: null,
}
