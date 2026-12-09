// src/packages/content/records/counties/santa-clara.ts
import type { CountyRecord } from '../../types.ts'

export const caSantaClara: CountyRecord = {
  kind: 'county',
  id: 'ca-santa-clara',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Santa Clara County: CalFresh page',
      url: 'https://ssa.santaclaracounty.gov/apply-public-benefits',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Santa Clara County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Santa Clara County',
  place: 'Santa Clara County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06085',
  agency: 'County of Santa Clara Social Services Agency (Department of Employment and Benefit Services, DEBS)',
  page: 'page',
  phone: {
    lines: ['(408) 758-3800, to apply by phone and to get a paper application mailed'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['PO Box 11018, San Jose, CA 95103'], links: [], source: 'page', caution: null },
  fax: { lines: ['(408) 295-9248'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Benefits Assistance Center, 1867 Senter Road, San Jose, CA 95112; other offices (North County: 1330 W. Middlefield Road, Mountain View; South County: 379 Tomkins Court, Gilroy)',
    ],
    links: ['page'],
    source: 'page',
    caution: 'One county page gives the Gilroy office as 1879 Tomkins Ct. Confirm before you go.',
  },
  proofReturn: {
    lines: [
      'Online via BenefitsCal; fax (408) 295-9248; mail PO Box 11018, San Jose, CA 95103; drop box at office locations',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  readNote: null,
}
