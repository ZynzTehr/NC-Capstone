// src/packages/content/records/counties/santa-cruz.ts
import { county } from './county.ts'

export const caSantaCruz = county({
  id: 'ca-santa-cruz',
  name: 'Santa Cruz County',
  fips: '06087',
  agency: 'County of Santa Cruz Human Services Department',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.santacruzhumanservices.org/EmploymentBenefits/CalFresh(FoodStamps)/WheredoIapply',
    ],
    [
      'source-a',
      '~page for mail',
      'https://www.santacruzhumanservices.org/EmploymentBenefits/CalFresh(FoodStamps)/HowdoIapply',
    ],
  ],
  ways: [
    [
      ['1 (888) 421-8080, to apply by phone (Phone Customer Service Center) and to request a mailed application'],
      [],
      'page',
    ],
    [['P.O. Box 1320, Santa Cruz CA 95060']],
    [['(831) 786-7100'], [], 'page'],
    [
      [
        'Walk-In Customer Service Centers: 1020 Emeline Avenue, Santa Cruz, CA 95060, and 500 Westridge Drive, Watsonville, CA 95076; Monday through Friday, 8 am to 5 pm',
      ],
      [],
      'page',
    ],
    null,
  ],
})
