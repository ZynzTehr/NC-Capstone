// src/packages/content/records/counties/santa-barbara.ts
import type { CountyRecord } from '../../types.ts'

export const caSantaBarbara: CountyRecord = {
  kind: 'county',
  id: 'ca-santa-barbara',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Santa Barbara County: CalFresh page', url: 'https://www.countyofsb.org/dss-calfresh' },
    {
      id: 'offices',
      label: 'Santa Barbara County: office list',
      url: 'https://www.countyofsb.org/dss-directory-social-services',
    },
    {
      id: 'source-a',
      label: 'Santa Barbara County: page for in person and proof',
      url: 'https://www.countyofsb.org/dss-contact-us',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Santa Barbara County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Santa Barbara County',
  place: 'Santa Barbara County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06083',
  agency: 'Santa Barbara County Department of Social Services',
  page: 'page',
  phone: {
    lines: [
      '1 (844) 289-4682, the Benefit Service Center (call center), for ongoing CalFresh and Medi-Cal cases; the county lists it "By telephone only. No applications; ongoing CalFresh & Medi-Cal cases only."',
    ],
    links: [],
    source: 'offices',
    caution: null,
  },
  mail: null,
  fax: { lines: ['(805) 287-3892'], links: [], source: 'offices', caution: null },
  inPerson: {
    lines: [
      'Visit the office nearest you.',
      'Santa Barbara 234 Camino del Remedio; Lompoc 1100 W Laurel Ave; Santa Maria has two addresses in the county listing, 1444 S Broadway and 2125 S. Centerpointe Pkwy., so confirm with the county',
    ],
    links: ['offices'],
    source: 'source-a',
    caution: 'The county lists two Santa Maria addresses. Confirm before you go.',
  },
  proofReturn: {
    lines: [
      'Secure online OCTOPUS tool (no account needed), or drop off, mail, or fax documents to the office nearest you',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
