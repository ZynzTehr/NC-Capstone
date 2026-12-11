// src/packages/content/records/counties/yolo.ts
import type { CountyRecord } from '../../types.ts'

export const caYolo: CountyRecord = {
  kind: 'county',
  id: 'ca-yolo',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Yolo County: CalFresh page',
      url: 'https://yolocounty.gov/government/general-government-departments/health-human-services/welfare/calfresh-formerly-food-stamps',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Yolo County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Yolo County',
  place: 'Yolo County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06113',
  agency: 'Health and Human Services Agency',
  page: 'page',
  phone: {
    lines: ['(855) 278-1594, to apply by phone (also shown as 1-855-278-1594 with the office list)'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['137 N Cottonwood St, Woodland, CA 95695'], links: [], source: 'page', caution: null },
  fax: { lines: ['(916) 372-2874'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Woodland, 25 N. Cottonwood Street, Woodland, CA 95695; West Sacramento, 500-A Jefferson Blvd., Suite 100, West Sacramento, CA 95605; Winters, 111 East Grant Avenue, Winters, CA 95694; Davis, 600 A Street, Davis, CA 95616. Monday through Friday, 8:00 am - 4:00 pm',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
