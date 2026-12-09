// src/packages/content/records/counties/colusa.ts
import type { CountyRecord } from '../../types.ts'

export const caColusa: CountyRecord = {
  kind: 'county',
  id: 'ca-colusa',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Colusa County: CalFresh page', url: 'https://countyofcolusaca.gov/797/CalFresh' },
    {
      id: 'source-a',
      label: 'Colusa County: page for proof',
      url: 'https://countyofcolusaca.gov/DocumentCenter/View/16185/Self-Service-Bifold',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Colusa County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Colusa County',
  place: 'Colusa County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06011',
  agency: 'Colusa County Health & Human Services',
  page: 'page',
  phone: {
    lines: ['(530) 458-0250, department phone listed on the CalFresh page'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['251 E. Webster Street, Colusa, CA 95932'], links: [], source: 'page', caution: null },
  fax: { lines: ['(530) 458-0492'], links: [], source: 'page', caution: null },
  inPerson: { lines: ['251 E. Webster Street, Colusa, CA 95932'], links: [], source: 'page', caution: null },
  proofReturn: {
    lines: [
      'By mail to Colusa County DHHS, 251 E. Webster St., Colusa, CA 95932; drop box outside the office; fax (530) 458-0492; or through BenefitsCal.com',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
