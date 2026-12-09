// src/packages/content/records/counties/tulare.ts
import type { CountyRecord } from '../../types.ts'

export const caTulare: CountyRecord = {
  kind: 'county',
  id: 'ca-tulare',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Tulare County: CalFresh page',
      url: 'https://tchhsa.org/eng/human-services/calfresh-nutrition-assistance',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Tulare County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Tulare County',
  place: 'Tulare County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06107',
  agency: 'Tulare County Health & Human Services Agency',
  page: 'page',
  phone: {
    lines: ['1-800-540-6880 (Call Center, 8 a.m. - 4 p.m.), to apply over the phone'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: null,
  fax: { lines: ['(559) 685-3545'], links: [], source: 'page', caution: null },
  inPerson: null,
  proofReturn: null,
  readNote: null,
}
