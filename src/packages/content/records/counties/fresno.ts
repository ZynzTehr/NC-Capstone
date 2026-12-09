// src/packages/content/records/counties/fresno.ts
import type { CountyRecord } from '../../types.ts'

export const caFresno: CountyRecord = {
  kind: 'county',
  id: 'ca-fresno',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Fresno County: CalFresh page',
      url: 'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/CalFresh',
    },
    {
      id: 'source-a',
      label: 'Fresno County: page for proof',
      url: 'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/BenefitsCal',
    },
    {
      id: 'offices',
      label: 'Fresno County: office list',
      url: 'https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/Locations-and-Services',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Fresno County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Fresno County',
  place: 'Fresno County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06019',
  agency: 'Fresno County Department of Social Services (DSS)',
  page: 'page',
  phone: {
    lines: [
      'DSS Contact Center: 1-855-832-8082 (toll free) or (559) 600-1377; the page lists these as the Contact Center and does not say phone applications are taken',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['PO Box 1912, Fresno, CA 93718-1912'], links: [], source: 'page', caution: null },
  fax: { lines: ['(559) 600-7706'], links: [], source: 'page', caution: null },
  inPerson: { lines: [], links: ['offices'], source: 'page', caution: null },
  proofReturn: { lines: ['BenefitsCal (upload additional documents)'], links: [], source: 'source-a', caution: null },
  readNote: null,
}
