// src/packages/content/records/counties/san-diego.ts
import { county } from './county.ts'

export const caSanDiego = county({
  id: 'ca-san-diego',
  name: 'San Diego County',
  fips: '06073',
  agency: 'Health and Human Services Agency',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.sandiegocounty.gov/hhsa/programs/ssp/food_stamps/how_to_apply.html'],
    [
      'source-a',
      '~page for mail, fax, in person and proof',
      'https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/submitting-your-calfresh-application.html',
    ],
    [
      'offices',
      '~office list',
      'https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/family_resource_centers.html',
    ],
  ],
  ways: [
    [
      [
        '1-866-262-9881 (Access Customer Service Call Center), to request application forms; 2-1-1 San Diego can help complete the application by phone',
      ],
      [],
      'page',
    ],
    [['County of San Diego, PO Box 939044, San Diego, CA 92193']],
    [['(619) 236-9167']],
    [[], ['offices']],
    [
      [
        'Online at BenefitsCal.com, U.S. mail (PO Box 939044, San Diego, CA 92193), email DPC.HHSA@sdcounty.ca.gov, fax (619) 236-9167, or in person at any Family Resource Center',
      ],
    ],
  ],
})
