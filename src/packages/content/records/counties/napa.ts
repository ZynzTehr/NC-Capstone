// src/packages/content/records/counties/napa.ts
import { county } from './county.ts'

export const caNapa = county({
  id: 'ca-napa',
  name: 'Napa County',
  fips: '06055',
  agency: 'Napa County Health and Human Services Agency, Self Sufficiency Services (Public Assistance)',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.napacounty.gov/382/Food-Assistance'],
    [
      'source-a',
      '~page for in person and proof',
      'https://www.napacounty.gov/428/Self-Sufficiency-Forms-and-Publications',
    ],
    ['upload', '~upload documents on BenefitsCal', 'https://benefitscal.com/ApplyForBenefits/ABADU'],
  ],
  ways: [
    [['707-253-4511, to ask for an application by mail or to apply over the phone'], [], 'page'],
    [['2751 Napa Valley Corporate Drive, Napa CA 94558'], [], 'page'],
    [['707-253-6095'], [], 'page'],
    [
      [
        'Napa South Campus, 2751 Napa Valley Corporate Drive, Building A, Suite 108; American Canyon, 4381 Broadway, Suite 101; Calistoga, 913 Washington Street',
      ],
    ],
    [
      [
        'Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online',
      ],
      ['upload'],
    ],
  ],
})
