// src/packages/content/records/counties/tuolumne.ts
import type { CountyRecord } from '../../types.ts'

export const caTuolumne: CountyRecord = {
  kind: 'county',
  id: 'ca-tuolumne',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Tuolumne County: CalFresh page', url: 'https://www.tuolumnecounty.ca.gov/293/CalFresh' },
    {
      id: 'source-a',
      label: 'Tuolumne County: page for phone, mail, fax, in person and proof',
      url: 'https://www.tuolumnecounty.ca.gov/608/How-to-Apply-for-Public-Assistance',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Tuolumne County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Tuolumne County',
  place: 'Tuolumne County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06109',
  agency: 'Tuolumne County Department of Social Services',
  page: 'page',
  phone: {
    lines: ['209-533-5711, to request an application packet by mail (county office phone)'],
    links: [],
    source: 'source-a',
    caution: "The county's pages list more than one number. Confirm before you call.",
  },
  mail: {
    lines: ['Tuolumne County Department of Social Services, 20075 Cedar Road N., Sonora, CA 95370'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  fax: { lines: ['(209) 533-5714'], links: [], source: 'source-a', caution: null },
  inPerson: {
    lines: [
      'Tuolumne County Department of Social Services, 20075 Cedar Road N., Sonora, CA 95370 (Monday - Friday, 8:00 AM - 4:00 PM)',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  proofReturn: {
    lines: ['BenefitsCal (the county says to use it to submit verifications)'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
