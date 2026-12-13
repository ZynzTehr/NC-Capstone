// src/packages/content/records/counties/el-dorado.ts
import { county } from './county.ts'

export const caElDorado = county({
  id: 'ca-el-dorado',
  name: 'El Dorado County',
  fips: '06017',
  agency: 'El Dorado County Health and Human Services Agency, Human Services',
  channels: ['phone', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.eldoradocounty.ca.gov/Health-Well-Being/Human-Services/Food-Assistance/CalFresh',
    ],
  ],
  ways: [
    [['(530) 642-7300 (West Slope offices) or (530) 573-3200 (Tahoe basin), to apply by phone'], [], 'page'],
    null,
    [['(530) 626-7734 (Placerville) or (530) 578-6049 (South Lake Tahoe)'], [], 'page'],
    [
      [
        'Placerville Office, 3057 Briw Rd, Placerville, CA 95667; South Lake Tahoe Office, 3368 Sandy Way, South Lake Tahoe, CA 96150. Monday through Friday, 8:00 a.m. to 5:00 p.m., except legal holidays',
      ],
      [],
      'page',
    ],
    [['BenefitsCal (submit verifications online)'], [], 'page'],
  ],
})
