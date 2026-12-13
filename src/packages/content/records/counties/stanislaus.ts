// src/packages/content/records/counties/stanislaus.ts
import { county } from './county.ts'

export const caStanislaus = county({
  id: 'ca-stanislaus',
  name: 'Stanislaus County',
  fips: '06099',
  agency: 'Community Services Agency (CSA)',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.csa-stanislaus.com/cal-fresh/']],
  ways: [
    [
      ['1-877-652-0734 (CSA), to have an application mailed to you; the same number is the CSA customer service line'],
      [],
      'page',
    ],
    [['Stanislaus County CSA, P.O. Box 42, Modesto, CA 95353-0042'], [], 'page'],
    [['(209)558-2189'], [], 'page'],
    [
      [
        'Any CSA office. Main office: Community Services Agency, 251 E. Hackett Road, Modesto, CA 95358. South County Community Center, 1310 W. Main St, Turlock, CA 95380. East County Service Center, 1405 West F St, Suite I, Oakdale, CA 95361. West County Service Center, 101 W. Las Palmas Ave, Patterson, CA 95363. Housing & Homeless Access Center, 912 D St., Modesto (homeless customers only).',
      ],
      [],
      'page',
    ],
    null,
  ],
})
