// src/packages/content/records/counties/marin.ts
import type { CountyRecord } from '../../types.ts'

export const caMarin: CountyRecord = {
  kind: 'county',
  id: 'ca-marin',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Marin County: CalFresh page',
      url: 'https://hhs.marincounty.gov/services/apply-public-assistance-benefits-medi-cal-calfresh-calworks/calfresh',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Marin County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Marin County',
  place: 'Marin County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06041',
  agency: 'County of Marin Department of Health and Human Services',
  page: 'page',
  phone: {
    lines: ['877-410-8817, to apply, ask questions and get help; call center closed Thursday'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 4160, San Rafael, CA 94913'], links: [], source: 'page', caution: null },
  fax: { lines: ['415-473-3554'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      '120 N. Redwood Dr., San Rafael, CA 94903; 3240 Kerner Blvd., San Rafael, CA 94901; 1 6th St., Point Reyes Station, CA 94956; 630 Drake Ave., Sausalito, CA 94965',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: [
      'By mail to P.O. Box 4160, San Rafael, CA 94913, by fax to 415-473-3554, or by uploading documents on BenefitsCal.com',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  readNote: null,
}
