// src/packages/content/records/counties/san-luis-obispo.ts
import type { CountyRecord } from '../../types.ts'

export const caSanLuisObispo: CountyRecord = {
  kind: 'county',
  id: 'ca-san-luis-obispo',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'San Luis Obispo County: CalFresh page',
      url: 'https://www.slocounty.ca.gov/departments/social-services/calfresh/services/calfresh-food-assistance',
    },
    {
      id: 'source-a',
      label: 'San Luis Obispo County: page for phone and fax',
      url: 'https://www.slocounty.ca.gov/departments/social-services/forms-documents/participant-services/calfresh/information/dss-cf-10-how-to-apply-for-cf-in-slo-co',
    },
    {
      id: 'offices',
      label: 'San Luis Obispo County: office list',
      url: 'https://www.slocounty.ca.gov/departments/social-services/our-locations',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Luis Obispo County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Luis Obispo County',
  place: 'San Luis Obispo County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06079',
  agency: 'Department of Social Services',
  page: 'page',
  phone: {
    lines: [
      "1-877-847-3663, toll-free, listed under 'By phone' on the county's how-to-apply flyer; local office lines also listed (San Luis Obispo (805) 781-1600)",
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  mail: {
    lines: [
      'No single mailing address. Mail to your local office, e.g. 3433 S. Higuera St, San Luis Obispo, CA 93401 (six office addresses on the county flyer and CalFresh page)',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: {
    lines: [
      'Per office: San Luis Obispo (805) 781-1361; Paso Robles (805) 237-3115; Morro Bay (805) 772-6409; Arroyo Grande (805) 474-2134; Atascadero (805) 461-6036; Nipomo (805) 931-1804',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  inPerson: { lines: [], links: ['offices'], source: 'page', caution: null },
  proofReturn: null,
  readNote: null,
}
