// src/packages/content/records/counties/san-diego.ts
import type { CountyRecord } from '../../types.ts'

export const caSanDiego: CountyRecord = {
  kind: 'county',
  id: 'ca-san-diego',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'San Diego County: CalFresh page',
      url: 'https://www.sandiegocounty.gov/hhsa/programs/ssp/food_stamps/how_to_apply.html',
    },
    {
      id: 'source-a',
      label: 'San Diego County: page for mail, fax, in person and proof',
      url: 'https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/submitting-your-calfresh-application.html',
    },
    {
      id: 'offices',
      label: 'San Diego County: office list',
      url: 'https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/family_resource_centers.html',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Diego County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Diego County',
  place: 'San Diego County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06073',
  agency: 'Health and Human Services Agency',
  page: 'page',
  phone: {
    lines: [
      '1-866-262-9881 (Access Customer Service Call Center), to request application forms; 2-1-1 San Diego can help complete the application by phone',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['County of San Diego, PO Box 939044, San Diego, CA 92193'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  fax: { lines: ['(619) 236-9167'], links: [], source: 'source-a', caution: null },
  inPerson: { lines: [], links: ['offices'], source: 'source-a', caution: null },
  proofReturn: {
    lines: [
      'Online at BenefitsCal.com, U.S. mail (PO Box 939044, San Diego, CA 92193), email DPC.HHSA@sdcounty.ca.gov, fax (619) 236-9167, or in person at any Family Resource Center',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
