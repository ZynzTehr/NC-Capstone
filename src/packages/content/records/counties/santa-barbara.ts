// src/packages/content/records/counties/santa-barbara.ts
import { county } from './county.ts'

export const caSantaBarbara = county({
  id: 'ca-santa-barbara',
  name: 'Santa Barbara County',
  fips: '06083',
  agency: 'Santa Barbara County Department of Social Services',
  channels: ['phone', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.countyofsb.org/dss-calfresh'],
    ['offices', '~office list', 'https://www.countyofsb.org/dss-directory-social-services'],
    ['source-a', '~page for in person and proof', 'https://www.countyofsb.org/dss-contact-us'],
  ],
  ways: [
    [
      [
        '1 (844) 289-4682, the Benefit Service Center (call center), for ongoing CalFresh and Medi-Cal cases; the county lists it "By telephone only. No applications; ongoing CalFresh & Medi-Cal cases only."',
      ],
      [],
      'offices',
    ],
    null,
    [['(805) 287-3892'], [], 'offices'],
    [
      [
        'Visit the office nearest you.',
        'Santa Barbara 234 Camino del Remedio; Lompoc 1100 W Laurel Ave; Santa Maria has two addresses in the county listing, 1444 S Broadway and 2125 S. Centerpointe Pkwy., so confirm with the county',
      ],
      ['offices'],
      'source-a',
      'The county lists two Santa Maria addresses. Confirm before you go.',
    ],
    [['Secure online OCTOPUS tool (no account needed), or drop off, mail, or fax documents to the office nearest you']],
  ],
})
