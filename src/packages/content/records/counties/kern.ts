// src/packages/content/records/counties/kern.ts
import { county } from './county.ts'

export const caKern = county({
  id: 'ca-kern',
  name: 'Kern County',
  fips: '06029',
  agency: 'Kern County Department of Human Services',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.kcdhs.org/services/apply-for-benefits/calfresh'],
    ['offices', '~office list', 'https://www.kcdhs.org/about-dhs/about-us/office-hours-and-locations'],
  ],
  ways: [
    [
      [
        '(661) 631-6062, CalFresh Application Line (leave name and address and an application is mailed); 1 (877) 410-8812, Customer Assistance TeleCenter; (661) 631-6000, department main number',
      ],
      [],
      'page',
    ],
    [['P.O. Box 511, Bakersfield, CA. 93302'], [], 'page'],
    [['(661) 631-6573'], [], 'page'],
    [
      [
        'Department address on the page: 100 E. California Ave Bakersfield, CA 93307',
        'Offices open Monday through Friday, 7:30 a.m. - 4:00 p.m.',
      ],
      ['offices'],
      'page',
    ],
    [
      [
        'Drop boxes near the front entrance of Department offices may be used to leave documents (the page does not say these are verification documents)',
      ],
      [],
      'offices',
    ],
  ],
})
