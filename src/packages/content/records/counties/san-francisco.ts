// src/packages/content/records/counties/san-francisco.ts
import type { CountyRecord } from '../../types.ts'

export const caSanFrancisco: CountyRecord = {
  kind: 'county',
  id: 'ca-san-francisco',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'San Francisco County: CalFresh page',
      url: 'https://www.sfhsa.org/services/food/calfresh/apply-calfresh',
    },
    { id: 'offices', label: 'San Francisco County: office list', url: 'https://www.sfhsa.org/contact-us/locations' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Francisco County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Francisco County',
  place: 'San Francisco County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06075',
  agency: 'Human Services Agency',
  page: 'page',
  phone: {
    lines: ['(855) 355-5757, for assistance with applying and to request Expedited Services'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['SFHSA, P.O. Box 7988, San Francisco, CA 94120'], links: [], source: 'page', caution: null },
  fax: { lines: ['(415) 355-2300'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Service Centers: 1460 Mission Street, 1440 Harrison Street, 3120 Mission Street, 170 Otis Street; 2 Gough Street for older adults and people with disabilities; also the Mobile Benefits Center',
    ],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
