// src/packages/content/records/counties/amador.ts
import { county } from './county.ts'

export const caAmador = county({
  id: 'ca-amador',
  name: 'Amador County',
  fips: '06005',
  agency: 'Department of Social Services',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [['page', '~CalFresh page', 'https://www.amadorcounty.gov/services/social-services/']],
  ways: [
    [['209-223-6550 or toll free (844) 835-3685, to apply by phone'], [], 'page'],
    [
      ['Department of Social Services, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA 95685'],
      [],
      'page',
      'The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.',
    ],
    [['209-257-0242'], [], 'page'],
    [
      [
        'Social Services office, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA (Monday-Friday 8 a.m.-5 p.m.); drop box outside the Social Services main doors',
      ],
      [],
      'page',
    ],
    [['Upload documents through BenefitsCal'], [], 'page'],
  ],
})
