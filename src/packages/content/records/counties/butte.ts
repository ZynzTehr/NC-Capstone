// src/packages/content/records/counties/butte.ts
import { county } from './county.ts'

export const caButte = county({
  id: 'ca-butte',
  name: 'Butte County',
  fips: '06007',
  agency: 'Employment & Social Services (Butte County Department of Employment and Social Services)',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.buttecounty.net/396/CalFresh-Food-Stamps']],
  ways: [
    [['877-410-8803 (Butte County Customer Service Center), to apply by phone'], [], 'page'],
    [
      ['Chico office: 765 East Avenue, Chico, CA 95926; Oroville office: 78 Table Mountain Blvd., Oroville, CA 95965'],
      [],
      'page',
      "The county's own pages disagree: one lists these street addresses, others list P.O. Box 1649, Oroville, CA 95965. Ask the county before you mail.",
    ],
    [
      ['Chico office 530-879-3483; Oroville office 530-538-6918'],
      [],
      'page',
      'Other county pages list different fax numbers. Call the county before you fax.',
    ],
    [
      [
        'Butte Community Employment Center - Chico, 765 East Avenue, Chico, CA 95926; Butte Community Employment Center - Oroville, 78 Table Mountain Boulevard, Oroville, CA 95965',
      ],
      [],
      'page',
    ],
    null,
  ],
})
