// src/packages/content/records/counties/del-norte.ts
import { county } from './county.ts'

export const caDelNorte = county({
  id: 'ca-del-norte',
  name: 'Del Norte County',
  fips: '06015',
  agency: 'Del Norte County Department of Health & Human Services (Public Assistance / Employment & Training Branch)',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [['page', '~CalFresh page', 'https://www.co.del-norte.ca.us/DHHS-PA-CalFresh-1']],
  ways: [
    [['707-464-3191, to request an application (the page does not say to apply by phone)'], [], 'page'],
    [
      [
        'Department of Health and Human Services, 880 Northcrest Drive, Crescent City, CA (ZIP 95531 appears elsewhere on the page)',
      ],
      [],
      'page',
    ],
    [['707-465-1783'], [], 'page'],
    [['880 Northcrest Drive, Crescent City, CA 95531 (Monday through Friday 8am to 5pm)'], [], 'page'],
    [['Submit documents through a Benefitscal account'], [], 'page'],
  ],
})
