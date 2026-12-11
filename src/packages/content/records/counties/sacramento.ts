// src/packages/content/records/counties/sacramento.ts
import type { CountyRecord } from '../../types.ts'

export const caSacramento: CountyRecord = {
  kind: 'county',
  id: 'ca-sacramento',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Sacramento County: CalFresh page',
      url: 'https://ha.saccounty.gov/us/en/benefits/CalFresh.html',
    },
    { id: 'offices', label: 'Sacramento County: office list', url: 'https://ha.saccounty.gov/us/en/contact-us.html' },
    {
      id: 'source-a',
      label: 'Sacramento County: page for proof',
      url: 'https://ha.saccounty.gov/us/en/contact-us/application-center.html',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Sacramento County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Sacramento County',
  place: 'Sacramento County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06067',
  agency: 'Department of Human Assistance',
  page: 'page',
  phone: {
    lines: ['1-800-560-0976, to apply by phone; Service Center, TDD/TTY (800) 855-7100 or 711'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 487 Sacramento, CA 95812'], links: [], source: 'page', caution: null },
  fax: {
    lines: [
      '(916) 876-8454 or e-fax (916) 854-9225 (CalFresh page). The Application Center page instead lists (916) 854-9225 or (916) 854-9307',
    ],
    links: [],
    source: 'page',
    caution: "The county's two pages list different fax numbers. (916) 854-9225 is on both.",
  },
  inPerson: {
    lines: [
      'Locations: 5747 Watt Ave., North Highlands; 2450 Florin Road, Sacramento; 3960 Research Dr., Sacramento; 2700 Fulton Ave., Sacramento; 210 N. Lincoln Way, Galt',
    ],
    links: ['offices'],
    source: 'offices',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Online at BenefitsCal.com; by fax (916) 854-9225 or (916) 854-9307; by mail to P.O. Box 487 Sacramento, CA 95812; or in person',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
