// src/packages/content/records/counties/monterey.ts
import { county } from './county.ts'

export const caMonterey = county({
  id: 'ca-monterey',
  name: 'Monterey County',
  fips: '06053',
  agency: 'County of Monterey Department of Social Services',
  checked: '2026-12-11',
  version: 2,
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.countyofmonterey.gov/government/departments-i-z/social-services/calfresh'],
    [
      'source-a',
      '~page for mail and proof',
      'https://www.countyofmonterey.gov/government/departments-i-z/social-services/community-benefits',
    ],
  ],
  ways: [
    [['(877) 410-8823, listed under Ways to Apply (By phone)'], [], 'page'],
    [['1488 Schilling Place, Salinas, CA 93901']],
    [['(831) 784-5691'], [], 'page'],
    [
      [
        'Salinas, 1000 S. Main St., Ste. 216, CA 93901; Seaside, 1281 Broadway Ave., CA 93955; King City, 116 Broadway St., CA 93930',
      ],
      [],
      'page',
      'The county CalFresh page lists Seaside (1281 Broadway Ave., CA 93955), while the Community Benefits page lists Coastal Office in Marina (2620 1st Ave., CA 93933, Limited Services). Check the county page or call before visiting.',
    ],
    [
      [
        'Online at www.DSSupload.com or www.BenefitsCal.com; at office or drop box (King City, Marina, Salinas); by mail to 1488 Schilling Place, Salinas, CA 93901; by fax Salinas 831-784-5691, Marina 831-899-8097, King City 831-385-7450',
      ],
    ],
  ],
})
