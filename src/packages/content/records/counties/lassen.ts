// src/packages/content/records/counties/lassen.ts
import type { CountyRecord } from '../../types.ts'
import { readNoteLine } from '../../strings.ts'

export const caLassen: CountyRecord = {
  kind: 'county',
  id: 'ca-lassen',
  version: 2,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Lassen County: CalFresh page',
      url: 'https://www.lassencounty.org/dept/lassen-works/lassen-works',
    },
  ],
  checked: '2026-12-03',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Lassen County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  // Withdrawn on the owner's word of 2026-12-09 ("drop lassen then"): its page did not load at 11:49, 11:50, 17:02 or 17:04
  // (TLS failure), and the owner could not reach it either; the county's .gov food page does not state these ways to apply.
  withdrawn: true,
  name: 'Lassen County',
  place: 'Lassen County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06035',
  agency: 'Lassen County Community Social Services (Lassen WORKs)',
  page: 'page',
  phone: {
    lines: [
      '(530) 251-8152, Customer Service Center, to request an application by mail or get directions to the office (county does not say applications are taken by phone)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['Lassen WORKs, P.O. Box 1359, Susanville, CA 96130'], links: [], source: 'page', caution: null },
  fax: { lines: ['(530) 251-8149'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['Lassen WORKs, 1616 Chestnut Street, Susanville, CA 96130, Monday to Friday 8:00 am-5:00 pm'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: readNoteLine,
}
