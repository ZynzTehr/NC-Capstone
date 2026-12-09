// src/packages/content/records/counties/inyo.ts
import type { CountyRecord } from '../../types.ts'

export const caInyo: CountyRecord = {
  kind: 'county',
  id: 'ca-inyo',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Inyo County: CalFresh page',
      url: 'https://www.inyocounty.us/aging-social-services/apply-public-assistance',
    },
    {
      id: 'source-a',
      label: 'Inyo County: page for mail',
      url: 'https://www.inyocounty.us/sites/default/files/2024-06/Inyo%20County%20-%20Methods%20to%20Apply%20Poster%206.2024%20%28002%29.pdf',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Inyo County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Inyo County',
  place: 'Inyo County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06027',
  agency: 'Inyo County Health & Human Services, Aging and Social Services (Employment & Eligibility)',
  page: 'page',
  phone: {
    lines: ['(760) 872-1394, local Employment & Eligibility Office (Bishop); Lone Pine office (760) 876-5545'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: [
      'Bishop Office, 1360 N. Main St., Bishop, CA 93514; Lone Pine Office, 310 N. Jackson St., Lone Pine, CA 93545',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  fax: { lines: ['(760) 872-4950 (Bishop); (760) 876-5127 (Lone Pine)'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Bishop Office, 1360 N. Main St., Monday-Friday 8:00am-5:00pm; Lone Pine Office, 310 N. Jackson St., Monday-Friday 8:00-12:00pm and 1:00pm-5:00pm',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
