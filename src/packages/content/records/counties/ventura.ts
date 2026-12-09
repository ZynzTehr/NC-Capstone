// src/packages/content/records/counties/ventura.ts
import type { CountyRecord } from '../../types.ts'

export const caVentura: CountyRecord = {
  kind: 'county',
  id: 'ca-ventura',
  version: 2,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Ventura County: CalFresh page',
      url: 'https://venturacounty.gov/human-services-agency/main-homepage/how-to-apply-for-calfresh/',
    },
    {
      id: 'offices',
      label: 'Ventura County: office list',
      url: 'https://www.venturacounty.gov/human-services-agency/locations-ways-to-apply/',
    },
    {
      id: 'source-a',
      label: 'Ventura County: page for proof',
      url: 'https://venturacounty.gov/human-services-agency/hsa-contact-us/',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Ventura County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Ventura County',
  place: 'Ventura County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06111',
  agency: 'Ventura County Human Services Agency',
  page: 'page',
  phone: {
    lines: ['888-472-4463, to apply by phone for CalFresh (TTY 1-800-735-2922 also listed on the CalFresh page)'],
    links: [],
    source: 'offices',
    caution: null,
  },
  mail: {
    lines: ['County of Ventura Human Services Agency L#5290, 855 Partridge Dr., Ventura, CA 93003-9565'],
    links: [],
    source: 'page',
    caution: 'Confirm the full address with the county.',
  },
  fax: { lines: ['805-658-4530'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['Community Service Centers (for example Ventura: 4651 Telephone Road)'],
    links: ['offices'],
    source: 'offices',
    caution: null,
  },
  proofReturn: {
    lines: [
      'BenefitsCal.com (upload documents, except General Relief); the county client portal at HSA.VenturaCounty.gov/submit; fax to 805-658-4530; or drop off at any Community Service Center',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
