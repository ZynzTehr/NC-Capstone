// src/packages/content/records/counties/riverside.ts
import type { CountyRecord } from '../../types.ts'

export const caRiverside: CountyRecord = {
  kind: 'county',
  id: 'ca-riverside',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Riverside County: CalFresh page', url: 'https://rivcodpss.org/calfresh-food-assistance' },
    {
      id: 'offices',
      label: 'Riverside County: office list',
      url: 'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Riverside County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Riverside County',
  place: 'Riverside County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06065',
  agency: 'Department of Public Social Services',
  page: 'page',
  phone: { lines: ['1-877-410-8827, to apply by phone'], links: [], source: 'page', caution: null },
  mail: {
    lines: ['Applications can be mailed to your DPSS office location (the page gives no single mailing address).'],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['Each DPSS office has its own fax number.'], links: ['offices'], source: 'page', caution: null },
  inPerson: {
    lines: ['DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.'],
    links: ['offices'],
    source: 'offices',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
