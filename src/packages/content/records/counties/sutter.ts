// src/packages/content/records/counties/sutter.ts
import type { CountyRecord } from '../../types.ts'

export const caSutter: CountyRecord = {
  kind: 'county',
  id: 'ca-sutter',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Sutter County: CalFresh page',
      url: 'https://www.sutter.gov/government/county-departments/health-and-human-services/employment-and-eligibility-services-branch/calfresh-program',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction (the row S5 retry), not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Sutter County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Sutter County',
  place: 'Sutter County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06101',
  agency: 'Sutter County Health and Human Services, Employment and Eligibility Services Branch',
  page: 'page',
  phone: {
    lines: ['1-877-652-0735 (Customer Service Center/IVR System), to request an application by mail'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 1535, Yuba City, CA 95992'], links: [], source: 'page', caution: null },
  fax: { lines: ['1-530-822-7212'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['190 Garden Highway, Yuba City, CA 95991; 539 Garden Highway, Ste A, Yuba City, CA 95991'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Online through BenefitsCal; mail to P.O. Box 1535, Yuba City, CA 95992; fax 530-822-7212; in person at 190 Garden Hwy or 539 Garden Hwy, Suite A, Yuba City',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  readNote: null,
}
