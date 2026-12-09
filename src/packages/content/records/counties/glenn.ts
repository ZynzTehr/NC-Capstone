// src/packages/content/records/counties/glenn.ts
import type { CountyRecord } from '../../types.ts'

export const caGlenn: CountyRecord = {
  kind: 'county',
  id: 'ca-glenn',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Glenn County: CalFresh page',
      url: 'https://www.countyofglenn.net/government/departments/health-human-services/social-services/public-assistance/calfresh',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Glenn County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Glenn County',
  place: 'Glenn County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06021',
  agency: 'County of Glenn Health & Human Services Agency (HHSA), Social Services',
  page: 'page',
  phone: {
    lines: ['(530) 934-6514 (listed on the in-person line; the page does not say phone applications are taken)'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['PO Box 611, Willows, CA 95988'], links: [], source: 'page', caution: null },
  fax: { lines: ['(530) 865-1179'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['240 N Villa Ave., Willows; 127 E. Walker St., Orland; Monday-Friday 8am-5pm'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
