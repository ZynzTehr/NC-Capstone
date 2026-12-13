// src/packages/content/records/counties/colusa.ts
import { county } from './county.ts'

export const caColusa = county({
  id: 'ca-colusa',
  name: 'Colusa County',
  fips: '06011',
  agency: 'Colusa County Health & Human Services',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://countyofcolusaca.gov/797/CalFresh'],
    ['source-a', '~page for proof', 'https://countyofcolusaca.gov/DocumentCenter/View/16185/Self-Service-Bifold'],
  ],
  ways: [
    [['(530) 458-0250, department phone listed on the CalFresh page'], [], 'page'],
    [['251 E. Webster Street, Colusa, CA 95932'], [], 'page'],
    [['(530) 458-0492'], [], 'page'],
    [['251 E. Webster Street, Colusa, CA 95932'], [], 'page'],
    [
      [
        'By mail to Colusa County DHHS, 251 E. Webster St., Colusa, CA 95932; drop box outside the office; fax (530) 458-0492; or through BenefitsCal.com',
      ],
    ],
  ],
})
