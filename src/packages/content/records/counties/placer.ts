// src/packages/content/records/counties/placer.ts
import { county } from './county.ts'

export const caPlacer = county({
  id: 'ca-placer',
  name: 'Placer County',
  fips: '06061',
  agency: 'Placer County Health and Human Services, Human Services',
  version: 2,
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.placer.ca.gov/2103/CalFresh-Food-Stamps'],
    ['source-a', '~page for phone, mail, in person and proof', 'https://www.placer.ca.gov/2096/Human-Services'],
  ],
  ways: [
    [
      [
        '1-888-385-5160 (Call Center), for benefit information, case questions or an eligibility specialist; CalFresh page also lists 916-784-6000 and 530-889-7610 under By Phone',
      ],
    ],
    [['P.O. Box 20400, Auburn, CA 95604']],
    [
      [
        'Rocklin 916-784-6100 (also listed on the Human Services page for applications); Auburn 530-889-7608; Tahoe 530-546-1912',
      ],
      [],
      'page',
    ],
    [
      [
        'Rocklin, 1000 Sunset Boulevard, 220, CA 95765; Auburn, 11434 B Avenue, CA 95603; North Lake Tahoe (Carnelian Bay), 5225 N Lake Boulevard, CA 96140',
      ],
    ],
    [['Online, or in the drop boxes in front of the buildings 24 hours per day, 7 days per week']],
  ],
})
