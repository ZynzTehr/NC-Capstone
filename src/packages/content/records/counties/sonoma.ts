// src/packages/content/records/counties/sonoma.ts
import { county } from './county.ts'

export const caSonoma = county({
  id: 'ca-sonoma',
  name: 'Sonoma County',
  fips: '06097',
  agency: 'Human Services Department, Economic Assistance Division',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://sonomacounty.gov/health-and-human-services/human-services/health-food/calfresh-ebt-food-benefits/apply-for-calfresh-ebt',
    ],
    [
      'source-a',
      '~page for proof',
      'https://sonomacounty.gov/health-and-human-services/human-services/health-food/calfresh-ebt-food-benefits',
    ],
    [
      'offices',
      '~office list',
      'https://sonomacounty.gov/health-and-human-services/human-services/call-us-or-visit-us',
    ],
  ],
  ways: [
    [["(877) 699-6868 (toll free), listed under 'By Phone' on the county's Ways to Apply"], [], 'page'],
    [['P.O. Box 1539, Santa Rosa, CA 95402'], [], 'page'],
    [
      ['(707) 565-5252, for applications'],
      [],
      'page',
      "The county's contact block lists a different fax, (707) 565-2929. Call to confirm.",
    ],
    [
      [
        'Economic Assistance, 2550 Paulin Drive, Santa Rosa; Human Services South County Center, 5350 Old Redwood Highway, Suite 100, Petaluma.',
      ],
      ['offices'],
      'page',
    ],
    [
      [
        'Online at MyBenefitsCal.com (Submit Reports & Documents); fax (707) 565-2929; mail or outdoor dropbox at Economic Assistance, P.O. Box 1539, Santa Rosa, CA 95402; in person at 2550 Paulin Drive, Santa Rosa or 5350 Old Redwood Highway Suite 100, Petaluma',
      ],
    ],
  ],
})
