// src/packages/content/records/counties/sutter.ts
import { county } from './county.ts'

export const caSutter = county({
  id: 'ca-sutter',
  name: 'Sutter County',
  fips: '06101',
  agency: 'Sutter County Health and Human Services, Employment and Eligibility Services Branch',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.sutter.gov/government/county-departments/health-and-human-services/employment-and-eligibility-services-branch/calfresh-program',
    ],
  ],
  ways: [
    [['1-877-652-0735 (Customer Service Center/IVR System), to request an application by mail'], [], 'page'],
    [['P.O. Box 1535, Yuba City, CA 95992'], [], 'page'],
    [['1-530-822-7212'], [], 'page'],
    [['190 Garden Highway, Yuba City, CA 95991; 539 Garden Highway, Ste A, Yuba City, CA 95991'], [], 'page'],
    [
      [
        'Online through BenefitsCal; mail to P.O. Box 1535, Yuba City, CA 95992; fax 530-822-7212; in person at 190 Garden Hwy or 539 Garden Hwy, Suite A, Yuba City',
      ],
      [],
      'page',
    ],
  ],
})
