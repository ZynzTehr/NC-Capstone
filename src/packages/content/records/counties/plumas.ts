// src/packages/content/records/counties/plumas.ts
import type { CountyRecord } from '../../types.ts'

export const caPlumas: CountyRecord = {
  kind: 'county',
  id: 'ca-plumas',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Plumas County: CalFresh page', url: 'https://plumascounty.us/2695/CalFresh' },
    { id: 'source-a', label: 'Plumas County: page for phone', url: 'https://plumascounty.us/94/Social-Services' },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Plumas County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Plumas County',
  place: 'Plumas County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06063',
  agency: 'Plumas County Social Services (Department of Social Services)',
  page: 'page',
  phone: {
    lines: ['(530) 283-6350 (Social Services main line); toll free (800) 242-3338'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  mail: {
    lines: ['Social Services, 270 County Hospital Road, Suite 207, Quincy, CA 95971'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['(530) 283-6368'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['270 County Hospital Road, Suite 207, Quincy, CA 95971 (single office)'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
