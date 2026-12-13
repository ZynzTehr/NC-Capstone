// src/packages/content/records/counties/inyo.ts
import { county } from './county.ts'

export const caInyo = county({
  id: 'ca-inyo',
  name: 'Inyo County',
  fips: '06027',
  agency: 'Inyo County Health & Human Services, Aging and Social Services (Employment & Eligibility)',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://www.inyocounty.us/aging-social-services/apply-public-assistance'],
    [
      'source-a',
      '~page for mail',
      'https://www.inyocounty.us/sites/default/files/2024-06/Inyo%20County%20-%20Methods%20to%20Apply%20Poster%206.2024%20%28002%29.pdf',
    ],
  ],
  ways: [
    [['(760) 872-1394, local Employment & Eligibility Office (Bishop); Lone Pine office (760) 876-5545'], [], 'page'],
    [['Bishop Office, 1360 N. Main St., Bishop, CA 93514; Lone Pine Office, 310 N. Jackson St., Lone Pine, CA 93545']],
    [['(760) 872-4950 (Bishop); (760) 876-5127 (Lone Pine)'], [], 'page'],
    [
      [
        'Bishop Office, 1360 N. Main St., Monday-Friday 8:00am-5:00pm; Lone Pine Office, 310 N. Jackson St., Monday-Friday 8:00-12:00pm and 1:00pm-5:00pm',
      ],
      [],
      'page',
    ],
    null,
  ],
})
