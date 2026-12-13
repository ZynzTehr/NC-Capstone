// src/packages/content/records/counties/alpine.ts
import { county } from './county.ts'

export const caAlpine = county({
  id: 'ca-alpine',
  name: 'Alpine County',
  fips: '06003',
  agency: 'Alpine County Health and Human Services',
  channels: ['phone', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://alpinecountyca.gov/290/CalFresh']],
  ways: [
    [['(530) 694-2235, to apply by phone'], [], 'page'],
    null,
    [['530 694-2252'], [], 'page'],
    [['75A Diamond Valley Road, Markleeville, CA 96120'], [], 'page'],
    null,
  ],
})
