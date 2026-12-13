// src/packages/content/records/counties/san-joaquin.ts
import { county } from './county.ts'

export const caSanJoaquin = county({
  id: 'ca-san-joaquin',
  name: 'San Joaquin County',
  fips: '06077',
  agency: 'Human Services Agency',
  checked: '2026-12-11',
  channels: ['phone', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://www.sjchsa.org/Benefits-and-Assistance/Food-and-Nutrition-Assistance/CalFresh'],
  ],
  ways: [
    [["(209) 468-1000; the county says individuals may apply 'via telephone'"], [], 'page'],
    null,
    [['(209) 932-2662'], [], 'page'],
    [['333 E Washington Street, Stockton, CA 95202-3200'], [], 'page'],
    null,
  ],
})
