// src/packages/content/records/counties/napa.ts
import type { CountyRecord } from '../../types.ts'

export const caNapa: CountyRecord = {
  kind: 'county',
  id: 'ca-napa',
  version: 1,
  owner: 'project owner',
  primarySource: 'page',
  links: [
    { id: 'page', label: 'Napa County: CalFresh page', url: 'https://www.napacounty.gov/382/Food-Assistance' },
    {
      id: 'source-a',
      label: 'Napa County: page for in person and proof',
      url: 'https://www.napacounty.gov/428/Self-Sufficiency-Forms-and-Publications',
    },
    {
      id: 'upload',
      label: 'Napa County: upload documents on BenefitsCal',
      url: 'https://benefitscal.com/ApplyForBenefits/ABADU',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'Napa County',
    facility: null,
    program: 'CalFresh',
    channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  name: 'Napa County',
  place: 'Napa County, California',
  program: 'CalFresh',
  parent: 'california',
  fips: '06055',
  agency: 'Napa County Health and Human Services Agency, Self Sufficiency Services (Public Assistance)',
  page: 'page',
  phone: {
    lines: ['707-253-4511, to ask for an application by mail or to apply over the phone'],
    links: [],
    source: 'page',
    caution: null,
  },
  mail: { lines: ['2751 Napa Valley Corporate Drive, Napa CA 94558'], links: [], source: 'page', caution: null },
  fax: { lines: ['707-253-6095'], links: [], source: 'page', caution: null },
  inPerson: {
    lines: [
      'Napa South Campus, 2751 Napa Valley Corporate Drive, Building A, Suite 108; American Canyon, 4381 Broadway, Suite 101; Calistoga, 913 Washington Street',
    ],
    links: [],
    source: 'source-a',
    caution: null,
  },
  proofReturn: {
    lines: [
      'Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online',
    ],
    links: ['upload'],
    source: 'source-a',
    caution: null,
  },
  readNote: null,
}
