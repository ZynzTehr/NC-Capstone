// src/packages/content/records/counties/los-angeles.ts
import type { CountyRecord } from '../../types.ts'

export const caLosAngeles: CountyRecord = {
  kind: 'county',
  id: 'ca-los-angeles',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Los Angeles County: CalFresh page', url: 'https://dpss.lacounty.gov/en/food/calfresh.html' },
    {
      id: 'offices',
      label: 'Los Angeles County: office list',
      url: 'https://dpss.lacounty.gov/en/resources/offices.html',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Los Angeles County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Los Angeles County',
  place: 'Los Angeles County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06037',
  agency: 'Los Angeles County Department of Public Social Services (DPSS)',
  page: 'page',
  phone: {
    lines: [
      "(866) 613-3777, Customer Service Center, to apply by phone (press option 2 'Apply for Benefits', then option 2 'CalFresh Apply'); the page also says to call it to have an application mailed",
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: [
      'By mail to any local DPSS District office (the county gives no single mailing address; district office addresses are on the office list)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['(310) 215-8220'], links: [], source: 'page', caution: null },
  inPerson: { lines: [], links: ['offices'], source: 'page', caution: null },
  proofReturn: null,
  readNote: null,
}
