// src/packages/content/records/counties/fresno.ts
import { county } from './county.ts'

export const caFresno = county({
  id: 'ca-fresno',
  name: 'Fresno County',
  fips: '06019',
  agency: 'Fresno County Department of Social Services (DSS)',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/CalFresh',
    ],
    [
      'source-a',
      '~page for proof',
      'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/BenefitsCal',
    ],
    [
      'offices',
      '~office list',
      'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/Locations-and-Services',
    ],
  ],
  ways: [
    [
      [
        'DSS Contact Center: 1-855-832-8082 (toll free) or (559) 600-1377; the page lists these as the Contact Center and does not say phone applications are taken',
      ],
      [],
      'page',
    ],
    [['PO Box 1912, Fresno, CA 93718-1912'], [], 'page'],
    [['(559) 600-7706'], [], 'page'],
    [[], ['offices'], 'page'],
    [['BenefitsCal (upload additional documents)']],
  ],
})
