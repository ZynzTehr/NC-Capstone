// src/packages/content/records/counties/san-mateo.ts
import type { CountyRecord } from '../../types.ts'

export const caSanMateo: CountyRecord = {
  kind: 'county',
  id: 'ca-san-mateo',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'San Mateo County: CalFresh page', url: 'https://www.smcgov.org/hsa/apply-calfresh' },
    {
      id: 'source-a',
      label: 'San Mateo County: page for phone, mail and fax',
      url: 'https://www.smcgov.org/hsa/apply-mail-phone-or-fax',
    },
    { id: 'offices', label: 'San Mateo County: office list', url: 'https://www.smcgov.org/hsa/office-locations' },
    {
      id: 'source-b',
      label: 'San Mateo County: page for proof',
      url: 'https://www.smcgov.org/hsa/submit-verifications',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Mateo County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Mateo County',
  place: 'San Mateo County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06081',
  agency: 'County of San Mateo Human Services Agency',
  page: 'page',
  phone: {
    lines: ['1-800-223-8383, to apply by phone or request a paper application; Monday - Friday 8:00 am - 5:00 pm'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  mail: {
    lines: ['County of San Mateo Human Services Agency, PO BOX 25030, San Mateo, CA 94402'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  fax: { lines: ['(650) 654-8885'], links: [], source: 'source-a', caution: null },
  inPerson: {
    lines: [
      'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
    ],
    links: ['offices'],
    source: 'offices',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885',
    ],
    links: [],
    source: 'source-b',
    caution: null,
  },
  readNote: null,
}
