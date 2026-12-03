// src/packages/content/records/counties/solano.ts
import type { CountyRecord } from '../../types.ts'

export const caSolano: CountyRecord = {
  kind: 'county',
  id: 'ca-solano',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Solano County: CalFresh page',
      url: 'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/calfresh',
    },
    {
      id: 'offices',
      label: 'Solano County: office list',
      url: 'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/office-hours-locations',
    },
    {
      id: 'source-a',
      label: 'Solano County: page for proof',
      url: 'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/benefitscal',
    },
  ],
  checked: '2026-12-03',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Solano County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Solano County',
  place: 'Solano County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06095',
  agency: 'Solano County Health and Social Services Department (Employment & Eligibility Services)',
  page: 'page',
  phone: {
    lines: ['1-800-400-6001, to apply by phone with county assistance'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Solano County Health and Social Services Department, PO Box 12000, Vallejo, CA 94590'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: {
    lines: ['eFax address EEfax@SolanoCounty.gov (the current county pages give no fax number)'],
    links: [],
    source: 'offices',
    caution: null,
  },
  inPerson: {
    lines: [
      'Fairfield: 275 Beck Ave., Fairfield, CA 94533; Vallejo: 365 Tuolumne St., Vallejo CA 94590; Vacaville: 1119 E. Monte Vista Ave., Vacaville, CA 95688; Monday - Friday 8:00 AM to 5:00 PM.',
    ],
    links: ['offices'],
    source: 'page',
    caution: null,
  },
  proofReturn: { lines: ['Online through BenefitsCal'], links: [], source: 'source-a', caution: null },
  readNote: null,
}
