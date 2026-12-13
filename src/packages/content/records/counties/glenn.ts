// src/packages/content/records/counties/glenn.ts
import { county } from './county.ts'

export const caGlenn = county({
  id: 'ca-glenn',
  name: 'Glenn County',
  fips: '06021',
  agency: 'County of Glenn Health & Human Services Agency (HHSA), Social Services',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.countyofglenn.net/government/departments/health-human-services/social-services/public-assistance/calfresh',
    ],
  ],
  ways: [
    [['(530) 934-6514 (listed on the in-person line; the page does not say phone applications are taken)'], [], 'page'],
    [['PO Box 611, Willows, CA 95988'], [], 'page'],
    [['(530) 865-1179'], [], 'page'],
    [['240 N Villa Ave., Willows; 127 E. Walker St., Orland; Monday-Friday 8am-5pm'], [], 'page'],
    null,
  ],
})
