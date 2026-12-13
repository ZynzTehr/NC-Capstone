// src/packages/content/records/counties/marin.ts
import { county } from './county.ts'

export const caMarin = county({
  id: 'ca-marin',
  name: 'Marin County',
  fips: '06041',
  agency: 'County of Marin Department of Health and Human Services',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://hhs.marincounty.gov/services/apply-public-assistance-benefits-medi-cal-calfresh-calworks/calfresh',
    ],
  ],
  ways: [
    [['877-410-8817, to apply, ask questions and get help; call center closed Thursday'], [], 'page'],
    [['P.O. Box 4160, San Rafael, CA 94913'], [], 'page'],
    [['415-473-3554'], [], 'page'],
    [
      [
        '120 N. Redwood Dr., San Rafael, CA 94903; 3240 Kerner Blvd., San Rafael, CA 94901; 1 6th St., Point Reyes Station, CA 94956; 630 Drake Ave., Sausalito, CA 94965',
      ],
      [],
      'page',
    ],
    [
      [
        'By mail to P.O. Box 4160, San Rafael, CA 94913, by fax to 415-473-3554, or by uploading documents on BenefitsCal.com',
      ],
      [],
      'page',
    ],
  ],
})
