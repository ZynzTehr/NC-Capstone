// src/packages/content/records/counties/placer.ts
import type { CountyRecord } from '../../types.ts'

export const caPlacer: CountyRecord = {
  kind: 'county',
  id: 'ca-placer',
  version: 2,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Placer County: CalFresh page', url: 'https://www.placer.ca.gov/2103/CalFresh-Food-Stamps' },
    {
      id: 'source-a',
      label: 'Placer County: page for phone, mail, in person and proof',
      url: 'https://www.placer.ca.gov/2096/Human-Services',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Placer County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Placer County',
  place: 'Placer County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06061',
  agency: 'Placer County Health and Human Services, Human Services',
  page: 'page',
  phone: {
    lines: [
      '1-888-385-5160 (Call Center), for benefit information, case questions or an eligibility specialist; CalFresh page also lists 916-784-6000 and 530-889-7610 under By Phone',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  mail: { lines: ['P.O. Box 20400, Auburn, CA 95604'], links: [], source: 'source-a', caution: null },
  fax: {
    lines: [
      'Rocklin 916-784-6100 (also listed on the Human Services page for applications); Auburn 530-889-7608; Tahoe 530-546-1912',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  inPerson: {
    lines: [
      'Rocklin, 1000 Sunset Boulevard, 220, CA 95765; Auburn, 11434 B Avenue, CA 95603; North Lake Tahoe (Carnelian Bay), 5225 N Lake Boulevard, CA 96140',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  proofReturn: {
    lines: ['Online, or in the drop boxes in front of the buildings 24 hours per day, 7 days per week'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
