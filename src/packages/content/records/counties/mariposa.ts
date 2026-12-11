// src/packages/content/records/counties/mariposa.ts
import type { CountyRecord } from '../../types.ts'

export const caMariposa: CountyRecord = {
  kind: 'county',
  id: 'ca-mariposa',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Mariposa County: CalFresh page',
      url: 'https://www.mariposacounty.gov/338/CalFresh-Food-Stamps',
    },
    {
      id: 'offices',
      label: 'Mariposa County: office list',
      url: 'https://www.mariposacounty.gov/2597/Locations-and-Services',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Mariposa County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Mariposa County',
  place: 'Mariposa County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06043',
  agency: 'Mariposa County Health & Human Services Agency, Human Services Division',
  page: 'page',
  phone: {
    lines: ['(209) 966-2000 or toll-free (800) 549-6741, to apply by phone'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['PO Box 99, Mariposa, CA 95338'], links: [], source: 'page', caution: null },
  fax: { lines: ['(209) 966-8251'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['5362 Lemee Lane, Mariposa, CA 95338; 5026 Broadway, Coulterville, CA 95311'],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
