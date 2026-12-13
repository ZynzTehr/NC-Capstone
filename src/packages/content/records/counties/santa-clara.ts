// src/packages/content/records/counties/santa-clara.ts
import { county } from './county.ts'

export const caSantaClara = county({
  id: 'ca-santa-clara',
  name: 'Santa Clara County',
  fips: '06085',
  agency: 'County of Santa Clara Social Services Agency (Department of Employment and Benefit Services, DEBS)',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [['page', '~CalFresh page', 'https://ssa.santaclaracounty.gov/apply-public-benefits']],
  ways: [
    [['(408) 758-3800, to apply by phone and to get a paper application mailed'], [], 'page'],
    [['PO Box 11018, San Jose, CA 95103'], [], 'page'],
    [['(408) 295-9248'], [], 'page'],
    [
      [
        'Benefits Assistance Center, 1867 Senter Road, San Jose, CA 95112; other offices (North County: 1330 W. Middlefield Road, Mountain View; South County: 379 Tomkins Court, Gilroy)',
      ],
      ['page'],
      'page',
      'One county page gives the Gilroy office as 1879 Tomkins Ct. Confirm before you go.',
    ],
    [
      [
        'Online via BenefitsCal; fax (408) 295-9248; mail PO Box 11018, San Jose, CA 95103; drop box at office locations',
      ],
      [],
      'page',
    ],
  ],
})
