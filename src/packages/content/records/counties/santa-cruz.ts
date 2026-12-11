// src/packages/content/records/counties/santa-cruz.ts
import type { CountyRecord } from '../../types.ts'

export const caSantaCruz: CountyRecord = {
  kind: 'county',
  id: 'ca-santa-cruz',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Santa Cruz County: CalFresh page',
      url: 'https://www.santacruzhumanservices.org/EmploymentBenefits/CalFresh(FoodStamps)/WheredoIapply',
    },
    {
      id: 'source-a',
      label: 'Santa Cruz County: page for mail',
      url: 'https://www.santacruzhumanservices.org/EmploymentBenefits/CalFresh(FoodStamps)/HowdoIapply',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Santa Cruz County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Santa Cruz County',
  place: 'Santa Cruz County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06087',
  agency: 'County of Santa Cruz Human Services Department',
  page: 'page',
  phone: {
    lines: ['1 (888) 421-8080, to apply by phone (Phone Customer Service Center) and to request a mailed application'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 1320, Santa Cruz CA 95060'], links: [], source: 'source-a', caution: null },
  fax: { lines: ['(831) 786-7100'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Walk-In Customer Service Centers: 1020 Emeline Avenue, Santa Cruz, CA 95060, and 500 Westridge Drive, Watsonville, CA 95076; Monday through Friday, 8 am to 5 pm',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
