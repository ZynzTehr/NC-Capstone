// src/packages/content/records/counties/merced.ts
import type { CountyRecord } from '../../types.ts'

export const caMerced: CountyRecord = {
  kind: 'county',
  id: 'ca-merced',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [{ id: 'page', label: 'Merced County: CalFresh page', url: 'https://www.countyofmerced.com/915/CalFresh' }],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Merced County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Merced County',
  place: 'Merced County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06047',
  agency: 'Merced County Human Services Agency',
  page: 'page',
  phone: {
    lines: [
      '(209) 385-3000 or (855) 421-6770, to request an application be mailed (county does not say applications are taken by phone)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['Human Services Agency, P.O. Box 112, Merced, CA 95341'], links: [], source: 'page', caution: null },
  fax: { lines: ['(209) 354-2505'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Merced: 2115 Wardrobe Ave., Merced, CA 95341; Castle: 1920 Customer Care Way, Atwater, CA 95301; Los Banos: 947 West Pacheco Blvd. Suite C, Los Banos, CA 93635; Monday - Friday 8 AM to 5 PM',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
