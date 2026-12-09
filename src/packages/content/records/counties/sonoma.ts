// src/packages/content/records/counties/sonoma.ts
import type { CountyRecord } from '../../types.ts'

export const caSonoma: CountyRecord = {
  kind: 'county',
  id: 'ca-sonoma',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Sonoma County: CalFresh page',
      url: 'https://sonomacounty.gov/health-and-human-services/human-services/health-food/calfresh-ebt-food-benefits/apply-for-calfresh-ebt',
    },
    {
      id: 'source-a',
      label: 'Sonoma County: page for proof',
      url: 'https://sonomacounty.gov/health-and-human-services/human-services/health-food/calfresh-ebt-food-benefits',
    },
    {
      id: 'offices',
      label: 'Sonoma County: office list',
      url: 'https://sonomacounty.gov/health-and-human-services/human-services/call-us-or-visit-us',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Sonoma County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Sonoma County',
  place: 'Sonoma County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06097',
  agency: 'Human Services Department, Economic Assistance Division',
  page: 'page',
  phone: {
    lines: ["(877) 699-6868 (toll free), listed under 'By Phone' on the county's Ways to Apply"],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 1539, Santa Rosa, CA 95402'], links: [], source: 'page', caution: null },
  fax: {
    lines: ['(707) 565-5252, for applications'],
    links: [],
    source: 'page',
    caution: "The county's contact block lists a different fax, (707) 565-2929. Call to confirm.",
  },
  inPerson: {
    lines: [
      'Economic Assistance, 2550 Paulin Drive, Santa Rosa; Human Services South County Center, 5350 Old Redwood Highway, Suite 100, Petaluma.',
    ],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Online at MyBenefitsCal.com (Submit Reports & Documents); fax (707) 565-2929; mail or outdoor dropbox at Economic Assistance, P.O. Box 1539, Santa Rosa, CA 95402; in person at 2550 Paulin Drive, Santa Rosa or 5350 Old Redwood Highway Suite 100, Petaluma',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
