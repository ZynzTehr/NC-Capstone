// src/packages/content/records/counties/humboldt.ts
import { county } from './county.ts'

export const caHumboldt = county({
  id: 'ca-humboldt',
  name: 'Humboldt County',
  fips: '06023',
  agency: 'Humboldt County Department of Health & Human Services (DHHS), Social Services Branch',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://humboldtgov.org/519/CalFresh'],
    ['source-a', '~page for proof', 'https://humboldtgov.org/332/Social-Services'],
  ],
  ways: [
    [['1-877-410-8809, Eureka Call Center, to apply by phone'], [], 'page'],
    [['929 Koster St. in Eureka (the page gives no ZIP code or box number)'], [], 'page'],
    [['707-269-3598'], [], 'page'],
    [
      [
        'Eureka 929 Koster St.; Fortuna 3306 Renner Drive; Garberville 727 Cedar St.; McKinleyville 1615 Heartwood Drive; Hoopa 68 Orchard St.',
      ],
      [],
      'page',
    ],
    [['BenefitsCal.com (upload documents)']],
  ],
})
