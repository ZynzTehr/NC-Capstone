// src/packages/content/records/counties/merced.ts
import { county } from './county.ts'

export const caMerced = county({
  id: 'ca-merced',
  name: 'Merced County',
  fips: '06047',
  agency: 'Merced County Human Services Agency',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.countyofmerced.com/915/CalFresh']],
  ways: [
    [
      [
        '(209) 385-3000 or (855) 421-6770, to request an application be mailed (county does not say applications are taken by phone)',
      ],
      [],
      'page',
    ],
    [['Human Services Agency, P.O. Box 112, Merced, CA 95341'], [], 'page'],
    [['(209) 354-2505'], [], 'page'],
    [
      [
        'Merced: 2115 Wardrobe Ave., Merced, CA 95341; Castle: 1920 Customer Care Way, Atwater, CA 95301; Los Banos: 947 West Pacheco Blvd. Suite C, Los Banos, CA 93635; Monday - Friday 8 AM to 5 PM',
      ],
      [],
      'page',
    ],
    null,
  ],
})
