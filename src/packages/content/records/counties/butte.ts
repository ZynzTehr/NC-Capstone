// src/packages/content/records/counties/butte.ts
import type { CountyRecord } from '../../types.ts'

export const caButte: CountyRecord = {
  kind: 'county',
  id: 'ca-butte',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Butte County: CalFresh page', url: 'https://www.buttecounty.net/396/CalFresh-Food-Stamps' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Butte County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Butte County',
  place: 'Butte County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06007',
  agency: 'Employment & Social Services (Butte County Department of Employment and Social Services)',
  page: 'page',
  phone: {
    lines: ['877-410-8803 (Butte County Customer Service Center), to apply by phone'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: [
      'Chico office: 765 East Avenue, Chico, CA 95926; Oroville office: 78 Table Mountain Blvd., Oroville, CA 95965',
    ],
    links: [],
    source: 'page',
    caution:
      "The county's own pages disagree: one lists these street addresses, others list P.O. Box 1649, Oroville, CA 95965. Ask the county before you mail.",
  },
  fax: {
    lines: ['Chico office 530-879-3483; Oroville office 530-538-6918'],
    links: [],
    source: 'page',
    caution: 'Other county pages list different fax numbers. Call the county before you fax.',
  },
  inPerson: {
    lines: [
      'Butte Community Employment Center - Chico, 765 East Avenue, Chico, CA 95926; Butte Community Employment Center - Oroville, 78 Table Mountain Boulevard, Oroville, CA 95965',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
