// src/packages/content/records/counties/san-benito.ts
import { county } from './county.ts'

export const caSanBenito = county({
  id: 'ca-san-benito',
  name: 'San Benito County',
  fips: '06069',
  agency: 'Health and Human Services Agency',
  checked: '2026-12-03',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://hhsa.sanbenitocountyca.gov/public-assistance-2/calfresh-2/']],
  ways: [
    [
      [
        '831-636-4180, Public Assistance (the county lists Public Assistance as covering CalFRESH); the page does not say a phone application is accepted',
      ],
      [],
      'page',
    ],
    [['1111 San Felipe Road, Suite 206, Hollister, CA 95023'], [], 'page'],
    [
      ['831-636-9754 (CalFresh page). The hours-locations page lists the Public Assistance fax as (831) 637-9754'],
      [],
      'page',
      "The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax.",
    ],
    [['1111 San Felipe Road, Suite 206, Hollister, CA 95023'], [], 'page'],
    null,
  ],
})
