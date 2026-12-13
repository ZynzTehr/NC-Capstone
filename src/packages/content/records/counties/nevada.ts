// src/packages/content/records/counties/nevada.ts
import { county } from './county.ts'

export const caNevada = county({
  id: 'ca-nevada',
  name: 'Nevada County',
  fips: '06057',
  agency: 'Nevada County Health & Human Services Agency, Social Services, Public Assistance',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.nevadacountyca.gov/892/CalFresh---Food-Assistance'],
    ['offices', '~office list', 'https://www.nevadacountyca.gov/903/Public-Assistance-Offices'],
  ],
  ways: [
    [['530-265-1340, to apply by phone'], [], 'page'],
    [['P.O. Box 1210, Nevada City, CA 95949'], [], 'page'],
    [['530-265-9860'], [], 'page'],
    [['Nevada City office: 950 Maidu Avenue Suite 120, Nevada City, CA 95959'], ['offices'], 'page'],
    [
      ['Upload documents on BenefitsCal; or drop off paperwork at any of the three public assistance offices'],
      [],
      'offices',
    ],
  ],
})
