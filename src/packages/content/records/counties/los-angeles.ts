// src/packages/content/records/counties/los-angeles.ts
import { county } from './county.ts'

export const caLosAngeles = county({
  id: 'ca-los-angeles',
  name: 'Los Angeles County',
  fips: '06037',
  agency: 'Los Angeles County Department of Public Social Services (DPSS)',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://dpss.lacounty.gov/en/food/calfresh.html'],
    ['offices', '~office list', 'https://dpss.lacounty.gov/en/resources/offices.html'],
  ],
  ways: [
    [
      [
        "(866) 613-3777, Customer Service Center, to apply by phone (press option 2 'Apply for Benefits', then option 2 'CalFresh Apply'); the page also says to call it to have an application mailed",
      ],
      [],
      'page',
    ],
    [
      [
        'By mail to any local DPSS District office (the county gives no single mailing address; district office addresses are on the office list)',
      ],
      [],
      'page',
    ],
    [['(310) 215-8220'], [], 'page'],
    [[], ['offices'], 'page'],
    null,
  ],
})
