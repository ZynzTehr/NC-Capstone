// src/packages/content/records/counties/el-dorado.ts
import type { CountyRecord } from '../../types.ts'

export const caElDorado: CountyRecord = {
  kind: 'county',
  id: 'ca-el-dorado',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'El Dorado County: CalFresh page',
      url: 'https://www.eldoradocounty.ca.gov/Health-Well-Being/Human-Services/Food-Assistance/CalFresh',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'El Dorado County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'El Dorado County',
  place: 'El Dorado County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06017',
  agency: 'El Dorado County Health and Human Services Agency, Human Services',
  page: 'page',
  phone: {
    lines: ['(530) 642-7300 (West Slope offices) or (530) 573-3200 (Tahoe basin), to apply by phone'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: null,
  fax: {
    lines: ['(530) 626-7734 (Placerville) or (530) 578-6049 (South Lake Tahoe)'],
    links: [],
    source: 'page',
    caution: null,
  },
  inPerson: {
    lines: [
      'Placerville Office, 3057 Briw Rd, Placerville, CA 95667; South Lake Tahoe Office, 3368 Sandy Way, South Lake Tahoe, CA 96150. Monday through Friday, 8:00 a.m. to 5:00 p.m., except legal holidays',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: { lines: ['BenefitsCal (submit verifications online)'], links: [], source: 'page', caution: null },
  readNote: null,
}
