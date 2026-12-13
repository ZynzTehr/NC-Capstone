// src/packages/content/records/counties/san-francisco.ts
import { county } from './county.ts'

export const caSanFrancisco = county({
  id: 'ca-san-francisco',
  name: 'San Francisco County',
  fips: '06075',
  agency: 'Human Services Agency',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://www.sfhsa.org/services/food/calfresh/apply-calfresh'],
    ['offices', '~office list', 'https://www.sfhsa.org/contact-us/locations'],
  ],
  ways: [
    [['(855) 355-5757, for assistance with applying and to request Expedited Services'], [], 'page'],
    [['SFHSA, P.O. Box 7988, San Francisco, CA 94120'], [], 'page'],
    [['(415) 355-2300'], [], 'page'],
    [
      [
        'Service Centers: 1460 Mission Street, 1440 Harrison Street, 3120 Mission Street, 170 Otis Street; 2 Gough Street for older adults and people with disabilities; also the Mobile Benefits Center',
      ],
      ['offices'],
      'page',
    ],
    null,
  ],
})
