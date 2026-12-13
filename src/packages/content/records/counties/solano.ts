// src/packages/content/records/counties/solano.ts
import { county } from './county.ts'

export const caSolano = county({
  id: 'ca-solano',
  name: 'Solano County',
  fips: '06095',
  agency: 'Solano County Health and Social Services Department (Employment & Eligibility Services)',
  version: 2,
  channels: ['phone', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/calfresh',
    ],
    [
      'offices',
      '~office list',
      'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/office-hours-locations',
    ],
    [
      'source-a',
      '~page for proof',
      'https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/benefitscal',
    ],
  ],
  ways: [
    [['1-800-400-6001, to apply by phone with county assistance'], [], 'page'],
    null,
    [['eFax address EEfax@SolanoCounty.gov (the current county pages give no fax number)'], [], 'offices'],
    [
      [
        'Fairfield: 275 Beck Ave., Fairfield, CA 94533; Vallejo: 365 Tuolumne St., Vallejo CA 94590; Vacaville: 1119 E. Monte Vista Ave., Vacaville, CA 95688; Monday - Friday 8:00 AM to 5:00 PM.',
      ],
      ['offices'],
      'page',
    ],
    [['Online through BenefitsCal']],
  ],
})
