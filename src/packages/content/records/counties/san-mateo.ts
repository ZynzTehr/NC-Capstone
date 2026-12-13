// src/packages/content/records/counties/san-mateo.ts
import { county } from './county.ts'

export const caSanMateo = county({
  id: 'ca-san-mateo',
  name: 'San Mateo County',
  fips: '06081',
  agency: 'County of San Mateo Human Services Agency',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://www.smcgov.org/hsa/apply-calfresh'],
    ['source-a', '~page for phone, mail and fax', 'https://www.smcgov.org/hsa/apply-mail-phone-or-fax'],
    ['offices', '~office list', 'https://www.smcgov.org/hsa/office-locations'],
    ['source-b', '~page for proof', 'https://www.smcgov.org/hsa/submit-verifications'],
  ],
  ways: [
    [['1-800-223-8383, to apply by phone or request a paper application; Monday - Friday 8:00 am - 5:00 pm']],
    [['County of San Mateo Human Services Agency, PO BOX 25030, San Mateo, CA 94402']],
    [['(650) 654-8885']],
    [
      [
        'Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd',
      ],
      ['offices'],
      'offices',
    ],
    [
      [
        'Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885',
      ],
      [],
      'source-b',
    ],
  ],
})
