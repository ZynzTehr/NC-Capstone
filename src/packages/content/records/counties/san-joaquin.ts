// src/packages/content/records/counties/san-joaquin.ts
import type { CountyRecord } from '../../types.ts'

export const caSanJoaquin: CountyRecord = {
  kind: 'county',
  id: 'ca-san-joaquin',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'San Joaquin County: CalFresh page',
      url: 'https://www.sjchsa.org/Benefits-and-Assistance/Food-and-Nutrition-Assistance/CalFresh',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Joaquin County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Joaquin County',
  place: 'San Joaquin County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06077',
  agency: 'Human Services Agency',
  page: 'page',
  phone: {
    lines: ["(209) 468-1000; the county says individuals may apply 'via telephone'"],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: null,
  fax: { lines: ['(209) 932-2662'], links: [], source: 'page', caution: null },
  inPerson: { lines: ['333 E Washington Street, Stockton, CA 95202-3200'], links: [], source: 'page', caution: null },
  proofReturn: null,
  readNote: null,
}
