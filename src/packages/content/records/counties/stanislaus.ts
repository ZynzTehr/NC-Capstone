// src/packages/content/records/counties/stanislaus.ts
import type { CountyRecord } from '../../types.ts'

export const caStanislaus: CountyRecord = {
  kind: 'county',
  id: 'ca-stanislaus',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [{ id: 'page', label: 'Stanislaus County: CalFresh page', url: 'https://www.csa-stanislaus.com/cal-fresh/' }],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Stanislaus County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Stanislaus County',
  place: 'Stanislaus County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06099',
  agency: 'Community Services Agency (CSA)',
  page: 'page',
  phone: {
    lines: [
      '1-877-652-0734 (CSA), to have an application mailed to you; the same number is the CSA customer service line',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Stanislaus County CSA, P.O. Box 42, Modesto, CA 95353-0042'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['(209)558-2189'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Any CSA office. Main office: Community Services Agency, 251 E. Hackett Road, Modesto, CA 95358. South County Community Center, 1310 W. Main St, Turlock, CA 95380. East County Service Center, 1405 West F St, Suite I, Oakdale, CA 95361. West County Service Center, 101 W. Las Palmas Ave, Patterson, CA 95363. Housing & Homeless Access Center, 912 D St., Modesto (homeless customers only).',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
