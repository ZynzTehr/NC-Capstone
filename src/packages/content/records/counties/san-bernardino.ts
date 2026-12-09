// src/packages/content/records/counties/san-bernardino.ts
import type { CountyRecord } from '../../types.ts'

export const caSanBernardino: CountyRecord = {
  kind: 'county',
  id: 'ca-san-bernardino',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'San Bernardino County: CalFresh page',
      url: 'https://wp.sbcounty.gov/tad/programs/calfresh/',
    },
    { id: 'offices', label: 'San Bernardino County: office list', url: 'https://wp.sbcounty.gov/tad/find-an-office/' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Bernardino County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Bernardino County',
  place: 'San Bernardino County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06071',
  agency: 'Transitional Assistance Department',
  page: 'page',
  phone: { lines: ['1-877-410-8829, to apply by telephone'], links: [], source: 'page', caution: null },
  mail: null,
  fax: null,
  inPerson: { lines: [], links: ['offices'], source: 'page', caution: null },
  proofReturn: null,
  readNote: null,
}
