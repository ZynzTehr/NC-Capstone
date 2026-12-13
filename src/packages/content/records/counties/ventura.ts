// src/packages/content/records/counties/ventura.ts
import { county } from './county.ts'

export const caVentura = county({
  id: 'ca-ventura',
  name: 'Ventura County',
  fips: '06111',
  agency: 'Ventura County Human Services Agency',
  version: 2,
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://venturacounty.gov/human-services-agency/main-homepage/how-to-apply-for-calfresh/',
    ],
    ['offices', '~office list', 'https://www.venturacounty.gov/human-services-agency/locations-ways-to-apply/'],
    ['source-a', '~page for proof', 'https://venturacounty.gov/human-services-agency/hsa-contact-us/'],
  ],
  ways: [
    [
      ['888-472-4463, to apply by phone for CalFresh (TTY 1-800-735-2922 also listed on the CalFresh page)'],
      [],
      'offices',
    ],
    [
      ['County of Ventura Human Services Agency L#5290, 855 Partridge Dr., Ventura, CA 93003-9565'],
      [],
      'page',
      'Confirm the full address with the county.',
    ],
    [['805-658-4530'], [], 'page'],
    [['Community Service Centers (for example Ventura: 4651 Telephone Road)'], ['offices'], 'offices'],
    [
      [
        'BenefitsCal.com (upload documents, except General Relief); the county client portal at HSA.VenturaCounty.gov/submit; fax to 805-658-4530; or drop off at any Community Service Center',
      ],
    ],
  ],
})
