// src/packages/content/records/counties/mendocino.ts
import type { CountyRecord } from '../../types.ts'

export const caMendocino: CountyRecord = {
  kind: 'county',
  id: 'ca-mendocino',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Mendocino County: CalFresh page',
      url: 'https://www.mendocinocounty.gov/All-Departments/Social-Services/Employment-Family-Assistance-Services',
    },
  ],
  // read 2026-12-11 by agent in Chrome on the owner's instruction, not by the owner
  checked: '2026-12-11',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Mendocino County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Mendocino County',
  place: 'Mendocino County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06045',
  agency: 'Mendocino County Department of Social Services, Employment & Family Assistance Services',
  page: 'page',
  phone: {
    lines: [
      'Ukiah (707) 463-7700 or (877) 327-1711; Fort Bragg (707) 962-1000 or (877) 327-1677, to receive assistance or an application by phone',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: null,
  fax: { lines: ['Ukiah (707) 463-7859; Fort Bragg (707) 962-1010'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Fort Bragg: 764 S. Franklin St., Fort Bragg, CA 95437; Ukiah: 737 S. State St., Ukiah, CA 95482; lobbies open 8am-5pm (closed 12pm-1pm) Monday - Friday excluding County Holidays',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Documents can be dropped off and picked up at the Willits Office (472 E. Valley St., Willits, CA 95490), which has no application assistance',
    ],
    links: [],
    source: 'page',
    caution: null,
  },
  readNote: null,
}
