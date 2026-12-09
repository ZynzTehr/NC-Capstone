// src/packages/content/records/counties/orange.ts
import type { CountyRecord } from '../../types.ts'

export const caOrange: CountyRecord = {
  kind: 'county',
  id: 'ca-orange',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Orange County: CalFresh page', url: 'https://ssa.ocgov.com/cash-calfresh/calfresh' },
    {
      id: 'source-a',
      label: 'Orange County: page for phone, mail, fax and in person',
      url: 'https://ssa.ocgov.com/cash-calfresh/how-apply/how-apply-calfresh-food-stamps',
    },
    {
      id: 'source-b',
      label: 'Orange County: page for proof',
      url: 'https://ssa.ocgov.com/about-us/our-agency-services/contact-us/upload-your-documents',
    },
    { id: 'regions', label: 'Orange County: find your Regional Center', url: 'https://ssaregionlocator.ocssa.net/' },
    {
      id: 'offices',
      label: 'Orange County: office list',
      url: 'https://ssa.ocgov.com/about-us/office-locations/office-location-list',
    },
    { id: 'upload', label: 'Orange County: upload documents on BenefitsCal', url: 'https://benefitscal.com/' },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Orange County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Orange County',
  place: 'Orange County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06059',
  agency: 'County of Orange Social Services Agency',
  page: 'page',
  phone: {
    lines: ['1-800-281-9799 / TTY 714-834-8500, to apply by phone (Call Center 7:30 a.m. to 5 p.m. Mon-Fri)'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  mail: {
    lines: ['County of Orange Social Services Agency, PO Box 70003, Anaheim, CA 92825-9922'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  fax: { lines: ['1-714-645-3489'], links: [], source: 'source-a', caution: null },
  inPerson: {
    lines: ['Find your Regional Center by city or zip code'],
    links: ['regions', 'offices'],
    source: 'source-a',
    caution: null,
  },
  proofReturn: {
    lines: ['Upload through BenefitsCal; no BenefitsCal account needed to upload documents'],
    links: ['upload'],
    source: 'source-b',
    caution: null,
  },
  readNote: null,
}
