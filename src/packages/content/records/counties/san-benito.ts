// src/packages/content/records/counties/san-benito.ts
import type { CountyRecord } from '../../types.ts'

export const caSanBenito: CountyRecord = {
  kind: 'county',
  id: 'ca-san-benito',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'San Benito County: CalFresh page',
      url: 'https://hhsa.sanbenitocountyca.gov/public-assistance-2/calfresh-2/',
    },
  ],
  checked: '2026-12-03',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Benito County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'San Benito County',
  place: 'San Benito County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06069',
  agency: 'Health and Human Services Agency',
  page: 'page',
  phone: {
    lines: [
      '831-636-4180, Public Assistance (the county lists Public Assistance as covering CalFRESH); the page does not say a phone application is accepted',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['1111 San Felipe Road, Suite 206, Hollister, CA 95023'], links: [], source: 'page', caution: null },
  fax: {
    lines: ['831-636-9754 (CalFresh page). The hours-locations page lists the Public Assistance fax as (831) 637-9754'],
    links: [],
    source: 'page',
    caution: "The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax.",
  },
  inPerson: {
    lines: ['1111 San Felipe Road, Suite 206, Hollister, CA 95023'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
