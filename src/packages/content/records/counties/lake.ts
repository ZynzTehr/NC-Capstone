// src/packages/content/records/counties/lake.ts
import type { CountyRecord } from '../../types.ts'

export const caLake: CountyRecord = {
  kind: 'county',
  id: 'ca-lake',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [{ id: 'page', label: 'Lake County: CalFresh page', url: 'https://dss.lakecountyca.gov/804/Food-Assistance' }],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Lake County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Lake County',
  place: 'Lake County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06033',
  agency: 'Lake County Department of Social Services',
  page: 'page',
  phone: {
    lines: ['707-995-4200 or toll free 800-628-5288 (TTY 711), to apply by phone, Monday through Friday 8 am to 5 pm'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['P.O. Box 9000, Lower Lake, CA 95457'], links: [], source: 'page', caution: null },
  fax: { lines: ['707-995-4204'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['15975 Anderson Ranch Parkway, Lower Lake, CA 95457, Monday through Friday 8 am to 5 pm'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
