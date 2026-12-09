// src/packages/content/records/counties/alameda.ts
import type { CountyRecord } from '../../types.ts'

export const caAlameda: CountyRecord = {
  kind: 'county',
  id: 'ca-alameda',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    {
      id: 'page',
      label: 'Alameda County: CalFresh page',
      url: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index',
    },
    {
      id: 'source-a',
      label: 'Alameda County: page for phone, mail, fax and in person',
      url: 'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
    },
    {
      id: 'source-b',
      label: 'Alameda County: page for proof',
      url: 'https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk',
    },
    {
      id: 'offices',
      label: 'Alameda County: office list',
      url: 'https://socialservices.alamedacountyca.gov/contact-us/Our-Offices',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Alameda County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Alameda County',
  place: 'Alameda County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06001',
  agency: 'Alameda County Social Services Agency',
  page: 'page',
  phone: {
    lines: ['(510) 272-3663, to apply by phone or request a mail-in application'],
    links: [],
    source: 'source-a',
    caution: null,
  },
  mail: { lines: ['P.O. Box 12941, Oakland, CA 94604'], links: [], source: 'source-a', caution: null },
  fax: { lines: ['(510) 670-5095'], links: [], source: 'source-a', caution: null },
  inPerson: { lines: [], links: ['offices'], source: 'source-a', caution: null },
  proofReturn: {
    lines: ['Submit verifications through a BenefitsCal.com account'],
    links: [],
    source: 'source-b',
    caution: null,
  },
  readNote: null,
}
