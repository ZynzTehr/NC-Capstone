// src/packages/content/records/counties/yuba.ts
import type { CountyRecord } from '../../types.ts'

export const caYuba: CountyRecord = {
  kind: 'county',
  id: 'ca-yuba',
  version: 2,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Yuba County: CalFresh page',
      url: 'https://www.yuba.gov/departments/health_and_human_services/apply_for_benefits.php',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Yuba County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: true,
  name: 'Yuba County',
  place: 'Yuba County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06115',
  agency: 'Yuba County Health and Human Services',
  page: 'page',
  phone: {
    lines: ['1-877-652-0739, to apply by phone and for CalFresh questions; 8 a.m. to 5 p.m. Monday through Friday'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: {
    lines: ['Yuba County Health and Human Services, PO Box 2320, Marysville, CA 95901'],
    links: [],
    source: 'page',
    caution: null,
  },
  fax: { lines: ['1-530-749-6797'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: ['5730 Packard Avenue, Suite 100, Marysville, CA 95901; 8 a.m. to 5 p.m. Monday through Friday'],
    links: [],
    source: 'page',
    caution: null,
  },
  proofReturn: null,
  readNote: null,
}
