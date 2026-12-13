// src/packages/content/records/counties/shasta.ts
import { county } from './county.ts'

export const caShasta = county({
  id: 'ca-shasta',
  name: 'Shasta County',
  fips: '06089',
  agency: 'Shasta County Health & Human Services Agency (HHSA)',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://www.shastacounty.gov/health-human-services/page/calfresh'],
    ['offices', '~office list', 'https://www.shastacounty.gov/health-human-services/page/contacts-and-locations'],
  ],
  ways: [
    [
      [
        '1 (877) 652-0731, Shasta HHSA Customer Service Center (open 7:45 a.m. to 4 p.m.), for more information on applying',
      ],
      [],
      'page',
    ],
    [['Shasta County HHSA, P.O. Box 496005, Redding, CA 96049-6005'], [], 'page'],
    [['(530) 225-5288'], [], 'page'],
    [
      [
        'Regional offices (Anderson, Burney, Enterprise (Churn Creek), South Redding (Breslauer Way), Redding (Park Marina Drive)); open 8 a.m. to 4:30 p.m.',
      ],
      ['offices'],
      'offices',
    ],
    null,
  ],
})
