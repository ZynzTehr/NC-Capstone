// src/packages/content/records/counties/shasta.ts
import type { CountyRecord } from '../../types.ts'

export const caShasta: CountyRecord = {
  kind: 'county',
  id: 'ca-shasta',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Shasta County: CalFresh page',
      url: 'https://www.shastacounty.gov/health-human-services/page/calfresh',
    },
    {
      id: 'offices',
      label: 'Shasta County: office list',
      url: 'https://www.shastacounty.gov/health-human-services/page/contacts-and-locations',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Shasta County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Shasta County',
  place: 'Shasta County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06089',
  agency: 'Shasta County Health & Human Services Agency (HHSA)',
  page: 'page',
  phone: {
    lines: [
      '1 (877) 652-0731, Shasta HHSA Customer Service Center (open 7:45 a.m. to 4 p.m.), for more information on applying',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Shasta County HHSA, P.O. Box 496005, Redding, CA 96049-6005'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['(530) 225-5288'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Regional offices (Anderson, Burney, Enterprise (Churn Creek), South Redding (Breslauer Way), Redding (Park Marina Drive)); open 8 a.m. to 4:30 p.m.',
    ],
    links: ['offices'],
    source: 'offices',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
