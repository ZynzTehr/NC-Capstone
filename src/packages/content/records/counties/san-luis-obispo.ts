// src/packages/content/records/counties/san-luis-obispo.ts
import { county } from './county.ts'

export const caSanLuisObispo = county({
  id: 'ca-san-luis-obispo',
  name: 'San Luis Obispo County',
  fips: '06079',
  agency: 'Department of Social Services',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.slocounty.ca.gov/departments/social-services/calfresh/services/calfresh-food-assistance',
    ],
    [
      'source-a',
      '~page for phone and fax',
      'https://www.slocounty.ca.gov/departments/social-services/forms-documents/participant-services/calfresh/information/dss-cf-10-how-to-apply-for-cf-in-slo-co',
    ],
    ['offices', '~office list', 'https://www.slocounty.ca.gov/departments/social-services/our-locations'],
  ],
  ways: [
    [
      [
        "1-877-847-3663, toll-free, listed under 'By phone' on the county's how-to-apply flyer; local office lines also listed (San Luis Obispo (805) 781-1600)",
      ],
    ],
    [
      [
        'No single mailing address. Mail to your local office, e.g. 3433 S. Higuera St, San Luis Obispo, CA 93401 (six office addresses on the county flyer and CalFresh page)',
      ],
      [],
      'page',
    ],
    [
      [
        'Per office: San Luis Obispo (805) 781-1361; Paso Robles (805) 237-3115; Morro Bay (805) 772-6409; Arroyo Grande (805) 474-2134; Atascadero (805) 461-6036; Nipomo (805) 931-1804',
      ],
    ],
    [[], ['offices'], 'page'],
    null,
  ],
})
