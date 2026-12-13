// src/packages/content/records/counties/calaveras.ts
import { county } from './county.ts'

export const caCalaveras = county({
  id: 'ca-calaveras',
  name: 'Calaveras County',
  fips: '06009',
  agency: 'Calaveras Health and Human Services Agency',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.calaverascounty.gov/hhsa/HHSA/Human-Services/Public-Assistance/Eligibility/CalFresh',
    ],
  ],
  ways: [
    [['(209) 754-6448, listed under Ways to Apply'], [], 'page'],
    [['509 East St. Charles Street, San Andreas, CA 95249'], [], 'page'],
    [['(209) 754-9049'], [], 'page'],
    [
      [
        'Main Office, 509 East St. Charles Street, San Andreas, CA 95249, 8 AM to 5 PM Monday through Friday; outstation offices also listed by the county',
      ],
      [],
      'page',
    ],
    null,
  ],
})
