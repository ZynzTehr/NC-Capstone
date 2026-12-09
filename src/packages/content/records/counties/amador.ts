// src/packages/content/records/counties/amador.ts
import type { CountyRecord } from '../../types.ts'

export const caAmador: CountyRecord = {
  kind: 'county',
  id: 'ca-amador',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Amador County: CalFresh page',
      url: 'https://www.amadorcounty.gov/services/social-services/',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Amador County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Amador County',
  place: 'Amador County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06005',
  agency: 'Department of Social Services',
  page: 'page',
  phone: {
    lines: ['209-223-6550 or toll free (844) 835-3685, to apply by phone'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Department of Social Services, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA 95685'],
    links: [],
    source: 'page',
    caution: 'The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.',
  },
  fax: { lines: ['209-257-0242'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Social Services office, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA (Monday-Friday 8 a.m.-5 p.m.); drop box outside the Social Services main doors',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: { lines: ['Upload documents through BenefitsCal'], links: [], source: 'page', caution: null },
  readNote: null,
}
