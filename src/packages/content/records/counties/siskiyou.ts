// src/packages/content/records/counties/siskiyou.ts
import { county } from './county.ts'

export const caSiskiyou = county({
  id: 'ca-siskiyou',
  name: 'Siskiyou County',
  fips: '06093',
  agency: 'Siskiyou County Health and Human Services Agency (Eligibility and Temporary Assistance Services)',
  version: 2,
  withdrawn: true,
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.siskiyoucounty.gov/eta/page/calfresh-foodnutritional-assistance'],
    ['source-a', '~page for proof', 'https://www.siskiyoucounty.gov/eta/page/calfresh-frequently-asked-questions'],
  ],
  ways: [
    [['530-841-2700, to apply on the phone'], [], 'page'],
    [['Siskiyou County Health and Human Services Agency, 818 S. Main Street, Yreka, CA 96097'], [], 'page'],
    [['530-841-2723'], [], 'page'],
    [['818 South Main Street, Yreka, CA 96097; 9:00 am - 4:00 pm, Monday - Friday'], [], 'page'],
    [
      [
        'Online using BenefitsCal; by mail to 818 S. Main Street, Yreka, CA 96097; by fax to 530-841-2723; in person at 818 S. Main Street in Yreka',
      ],
    ],
  ],
})
