// src/packages/content/records/counties/tuolumne.ts
import { county } from './county.ts'

export const caTuolumne = county({
  id: 'ca-tuolumne',
  name: 'Tuolumne County',
  fips: '06109',
  agency: 'Tuolumne County Department of Social Services',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.tuolumnecounty.ca.gov/293/CalFresh'],
    [
      'source-a',
      '~page for phone, mail, fax, in person and proof',
      'https://www.tuolumnecounty.ca.gov/608/How-to-Apply-for-Public-Assistance',
    ],
  ],
  ways: [
    [
      ['209-533-5711, to request an application packet by mail (county office phone)'],
      [],
      'source-a',
      "The county's pages list more than one number. Confirm before you call.",
    ],
    [['Tuolumne County Department of Social Services, 20075 Cedar Road N., Sonora, CA 95370']],
    [['(209) 533-5714']],
    [
      [
        'Tuolumne County Department of Social Services, 20075 Cedar Road N., Sonora, CA 95370 (Monday - Friday, 8:00 AM - 4:00 PM)',
      ],
    ],
    [['BenefitsCal (the county says to use it to submit verifications)']],
  ],
})
