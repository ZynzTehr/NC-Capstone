// src/packages/content/records/counties/trinity.ts
import { county } from './county.ts'

export const caTrinity = county({
  id: 'ca-trinity',
  name: 'Trinity County',
  fips: '06105',
  agency: 'Trinity County Health and Human Services',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [['page', '~CalFresh page', 'https://www.trinitycounty.org/253/Food-Assistance']],
  ways: [
    [
      [
        '530-623-8278, to apply by phone, Monday through Friday 8 am to 5 pm; also the number to request an application by mail',
      ],
      [],
      'page',
    ],
    [['Trinity County Health and Human Services, P.O. Box 1470, Weaverville, CA 96093'], [], 'page'],
    [['530-623-1250'], [], 'page'],
    [
      [
        'Weaverville Office: 51 Industrial Parkway, Weaverville, CA 96093 (Monday through Friday, 8 am to 5 pm excluding Holidays). Hayfork Office: 6641 CA-3, Suite B, Hayfork, CA 96041 (Tuesday and Thursday, 9 am to 4 pm, closed noon to 1 pm).',
      ],
      [],
      'page',
    ],
    [['Secure Application and Document Dropbox at the Weaverville and Hayfork offices, available 24/7'], [], 'page'],
  ],
})
