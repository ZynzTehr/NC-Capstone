// src/packages/content/records/counties/nevada.ts
import type { CountyRecord } from '../../types.ts'

export const caNevada: CountyRecord = {
  kind: 'county',
  id: 'ca-nevada',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Nevada County: CalFresh page',
      url: 'https://www.nevadacountyca.gov/892/CalFresh---Food-Assistance',
    },
    {
      id: 'offices',
      label: 'Nevada County: office list',
      url: 'https://www.nevadacountyca.gov/903/Public-Assistance-Offices',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Nevada County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Nevada County',
  place: 'Nevada County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06057',
  agency: 'Nevada County Health & Human Services Agency, Social Services, Public Assistance',
  page: 'page',
  phone: { lines: ['530-265-1340, to apply by phone'], links: [], source: 'page', caution: null },
  mail: { lines: ['P.O. Box 1210, Nevada City, CA 95949'], links: [], source: 'page', caution: null },
  fax: { lines: ['530-265-9860'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['Nevada City office: 950 Maidu Avenue Suite 120, Nevada City, CA 95959'],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: ['Upload documents on BenefitsCal; or drop off paperwork at any of the three public assistance offices'],
    links: [],
    source: 'offices',
    caution: null,
  },
  readNote: null,
}
