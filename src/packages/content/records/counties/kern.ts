// src/packages/content/records/counties/kern.ts
import type { CountyRecord } from '../../types.ts'

export const caKern: CountyRecord = {
  kind: 'county',
  id: 'ca-kern',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Kern County: CalFresh page',
      url: 'https://www.kcdhs.org/services/apply-for-benefits/calfresh',
    },
    {
      id: 'offices',
      label: 'Kern County: office list',
      url: 'https://www.kcdhs.org/about-dhs/about-us/office-hours-and-locations',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Kern County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Kern County',
  place: 'Kern County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06029',
  agency: 'Kern County Department of Human Services',
  page: 'page',
  phone: {
    lines: [
      '(661) 631-6062, CalFresh Application Line (leave name and address and an application is mailed); 1 (877) 410-8812, Customer Assistance TeleCenter; (661) 631-6000, department main number',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 511, Bakersfield, CA. 93302'], links: [], source: 'page', caution: null },
  fax: { lines: ['(661) 631-6573'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Department address on the page: 100 E. California Ave Bakersfield, CA 93307',
      'Offices open Monday through Friday, 7:30 a.m. - 4:00 p.m.',
    ],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Drop boxes near the front entrance of Department offices may be used to leave documents (the page does not say these are verification documents)',
    ],
    links: [],
    source: 'offices',
    caution: null,
  },
  readNote: null,
}
