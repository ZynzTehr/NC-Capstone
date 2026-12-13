// src/packages/content/records/counties/imperial.ts
import { county } from './county.ts'

export const caImperial = county({
  id: 'ca-imperial',
  name: 'Imperial County',
  fips: '06025',
  agency: 'Imperial County Department of Social Services (ICDSS)',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.imperialcountysocialservices.org/calfresh']],
  ways: [
    [['(760) 337-6800, to apply by telephone'], [], 'page'],
    [
      [
        'Any district office listed on the page: 2895 S. 4th St. Bldg C, El Centro, CA 92243; 2995 S. 4th St Suite#105, El Centro, CA 92243; Brawley One Stop, 860 Main St, Brawley, CA 92227',
      ],
      [],
      'page',
    ],
    [['(760) 337-5080'], [], 'page'],
    [
      [
        '2895 S. 4th St. Bldg C, El Centro, CA 92243; 2995 S. 4th St Suite#105, El Centro, CA 92243; Brawley One Stop, 860 Main St, Brawley, CA 92227. All offices Monday through Friday 8:00 a.m. to 5:00 p.m.',
      ],
      [],
      'page',
      'The two El Centro street numbers are as the county prints them. Confirm before you go.',
    ],
    null,
  ],
})
