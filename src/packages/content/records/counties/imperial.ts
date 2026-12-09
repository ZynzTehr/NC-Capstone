// src/packages/content/records/counties/imperial.ts
import type { CountyRecord } from '../../types.ts'

export const caImperial: CountyRecord = {
  kind: 'county',
  id: 'ca-imperial',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Imperial County: CalFresh page',
      url: 'https://www.imperialcountysocialservices.org/calfresh',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Imperial County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Imperial County',
  place: 'Imperial County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06025',
  agency: 'Imperial County Department of Social Services (ICDSS)',
  page: 'page',
  phone: { lines: ['(760) 337-6800, to apply by telephone'], links: [], source: 'page', caution: null },
  mail: {
    lines: [
      'Any district office listed on the page: 2895 S. 4th St. Bldg C, El Centro, CA 92243; 2995 S. 4th St Suite#105, El Centro, CA 92243; Brawley One Stop, 860 Main St, Brawley, CA 92227',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['(760) 337-5080'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      '2895 S. 4th St. Bldg C, El Centro, CA 92243; 2995 S. 4th St Suite#105, El Centro, CA 92243; Brawley One Stop, 860 Main St, Brawley, CA 92227. All offices Monday through Friday 8:00 a.m. to 5:00 p.m.',
    ],
    links: [],
    source: 'page',
    caution: 'The two El Centro street numbers are as the county prints them. Confirm before you go.',
  },
  proofReturn: null,
  readNote: null,
}
