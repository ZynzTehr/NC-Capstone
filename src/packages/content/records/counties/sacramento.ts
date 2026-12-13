// src/packages/content/records/counties/sacramento.ts
import { county } from './county.ts'

export const caSacramento = county({
  id: 'ca-sacramento',
  name: 'Sacramento County',
  fips: '06067',
  agency: 'Department of Human Assistance',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://ha.saccounty.gov/us/en/benefits/CalFresh.html'],
    ['offices', '~office list', 'https://ha.saccounty.gov/us/en/contact-us.html'],
    ['source-a', '~page for proof', 'https://ha.saccounty.gov/us/en/contact-us/application-center.html'],
  ],
  ways: [
    [['1-800-560-0976, to apply by phone; Service Center, TDD/TTY (800) 855-7100 or 711'], [], 'page'],
    [['P.O. Box 487 Sacramento, CA 95812'], [], 'page'],
    [
      [
        '(916) 876-8454 or e-fax (916) 854-9225 (CalFresh page). The Application Center page instead lists (916) 854-9225 or (916) 854-9307',
      ],
      [],
      'page',
      "The county's two pages list different fax numbers. (916) 854-9225 is on both.",
    ],
    [
      [
        'Locations: 5747 Watt Ave., North Highlands; 2450 Florin Road, Sacramento; 3960 Research Dr., Sacramento; 2700 Fulton Ave., Sacramento; 210 N. Lincoln Way, Galt',
      ],
      ['offices'],
      'offices',
    ],
    [
      [
        'Online at BenefitsCal.com; by fax (916) 854-9225 or (916) 854-9307; by mail to P.O. Box 487 Sacramento, CA 95812; or in person',
      ],
    ],
  ],
})
