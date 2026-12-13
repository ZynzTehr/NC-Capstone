// src/packages/content/records/counties/sierra.ts
import { county } from './county.ts'

export const caSierra = county({
  id: 'ca-sierra',
  name: 'Sierra County',
  fips: '06091',
  agency: 'Sierra County Social Services (Public Assistance)',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.sierracounty.ca.gov/306/Public-Assistance']],
  ways: [
    [
      [
        "530-993-6720, main office; the county's CalFresh poster says CalFresh applications cannot be completed over the phone",
      ],
      [],
      'page',
    ],
    [['Sierra County Social Services, P O Box 1019, Loyalton, CA 96118'], [], 'page'],
    [['530-993-6767 (Loyalton office)'], [], 'page'],
    [
      [
        'Loyalton: 202 Front St, Loyalton CA; Downieville: 22 Maiden Lane, Downieville CA; Monday through Friday 8 am to 5:00 pm (closed 12pm - 1pm)',
      ],
      [],
      'page',
    ],
    null,
  ],
})
