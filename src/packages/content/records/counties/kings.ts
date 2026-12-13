// src/packages/content/records/counties/kings.ts
import { county } from './county.ts'

export const caKings = county({
  id: 'ca-kings',
  name: 'Kings County',
  fips: '06031',
  agency: 'Kings County Human Services Agency',
  channels: ['phone', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.countyofkingsca.gov/departments/human-services-agency/benefit-services-division/health-care-benefits/calfresh-snap',
    ],
  ],
  ways: [
    [
      [
        '1-877-410-8813, Human Services Agency Call Center (page says applications are accepted in person, by phone, by mail, fax, and online)',
      ],
      [],
      'page',
    ],
    null,
    [['559-585-0346'], [], 'page'],
    [
      [
        'Main Office, Kings County Government Center, 1400 W. Lacey Blvd, Bldg. 8, Hanford, CA 93230; 951 Chittenden Ave., Corcoran, CA 93212; 590 Skyline Blvd., Avenal, CA 93204. Open M-Th 8am-5pm, Fridays 8am-12pm, closed holidays and weekends',
      ],
      [],
      'page',
    ],
    [['BenefitsCal (upload documents)'], [], 'page'],
  ],
})
