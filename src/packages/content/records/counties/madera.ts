// src/packages/content/records/counties/madera.ts
import { county } from './county.ts'

export const caMadera = county({
  id: 'ca-madera',
  name: 'Madera County',
  fips: '06039',
  agency: 'Madera County Department of Social Services',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.maderacounty.com/government/social-services/calfresh-food-stamps']],
  ways: [
    [['559-675-2300, to apply by phone and to request an application'], [], 'page'],
    [['Madera County Department of Social Services, PO BOX 569, Madera, CA 93639'], [], 'page'],
    [['559-675-7690'], [], 'page'],
    [
      [
        '1620 Sunrise Ave, Madera, CA 93638; 125 S. 2nd St, Chowchilla, CA 93610; 40232 Junction Drive Suite 200, Oakhurst, CA 93644',
      ],
      [],
      'page',
    ],
    null,
  ],
})
