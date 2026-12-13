// src/packages/content/records/counties/mariposa.ts
import { county } from './county.ts'

export const caMariposa = county({
  id: 'ca-mariposa',
  name: 'Mariposa County',
  fips: '06043',
  agency: 'Mariposa County Health & Human Services Agency, Human Services Division',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://www.mariposacounty.gov/338/CalFresh-Food-Stamps'],
    ['offices', '~office list', 'https://www.mariposacounty.gov/2597/Locations-and-Services'],
  ],
  ways: [
    [['(209) 966-2000 or toll-free (800) 549-6741, to apply by phone'], [], 'page'],
    [['PO Box 99, Mariposa, CA 95338'], [], 'page'],
    [['(209) 966-8251'], [], 'page'],
    [['5362 Lemee Lane, Mariposa, CA 95338; 5026 Broadway, Coulterville, CA 95311'], ['offices'], 'page'],
    null,
  ],
})
