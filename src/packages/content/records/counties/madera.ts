// src/packages/content/records/counties/madera.ts
import type { CountyRecord } from '../../types.ts'

export const caMadera: CountyRecord = {
  kind: 'county',
  id: 'ca-madera',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Madera County: CalFresh page',
      url: 'https://www.maderacounty.com/government/social-services/calfresh-food-stamps',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Madera County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Madera County',
  place: 'Madera County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06039',
  agency: 'Madera County Department of Social Services',
  page: 'page',
  phone: {
    lines: ['559-675-2300, to apply by phone and to request an application'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Madera County Department of Social Services, PO BOX 569, Madera, CA 93639'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['559-675-7690'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      '1620 Sunrise Ave, Madera, CA 93638; 125 S. 2nd St, Chowchilla, CA 93610; 40232 Junction Drive Suite 200, Oakhurst, CA 93644',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
