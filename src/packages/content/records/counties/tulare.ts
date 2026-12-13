// src/packages/content/records/counties/tulare.ts
import { county } from './county.ts'

export const caTulare = county({
  id: 'ca-tulare',
  name: 'Tulare County',
  fips: '06107',
  agency: 'Tulare County Health & Human Services Agency',
  channels: ['phone', 'fax'],
  links: [['page', '~CalFresh page', 'https://tchhsa.org/eng/human-services/calfresh-nutrition-assistance']],
  ways: [
    [['1-800-540-6880 (Call Center, 8 a.m. - 4 p.m.), to apply over the phone'], [], 'page'],
    null,
    [['(559) 685-3545'], [], 'page'],
    null,
    null,
  ],
})
