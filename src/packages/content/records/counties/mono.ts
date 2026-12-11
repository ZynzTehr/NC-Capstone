// src/packages/content/records/counties/mono.ts
import type { CountyRecord } from '../../types.ts'

export const caMono: CountyRecord = {
  kind: 'county',
  id: 'ca-mono',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Mono County: CalFresh page', url: 'https://monocounty.ca.gov/2014/CalFresh' },
    {
      id: 'source-a',
      label: 'Mono County: page for in person and proof',
      url: 'https://monocounty.ca.gov/2012/Assistance-Programs',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Mono County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Mono County',
  place: 'Mono County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06051',
  agency: 'Mono County Health and Human Services Department',
  page: 'page',
  phone: {
    lines: ['760-924-1770 (Customer Service), to have an application mailed or get directions'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 2969, Mammoth Lakes, CA 93546'], links: [], source: 'page', caution: null },
  fax: { lines: ['760-924-5431'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['Mammoth Lakes (1290 Tavern Rd.), Bridgeport (37 Emigrant St.), Walker (107384 Hwy 395)'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  proofReturn: { lines: ['Upload documents on BenefitsCal, if needed'], links: [], source: 'source-a', caution: null },
  readNote: null,
}
