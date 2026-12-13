// src/packages/content/records/counties/lake.ts
import { county } from './county.ts'

export const caLake = county({
  id: 'ca-lake',
  name: 'Lake County',
  fips: '06033',
  agency: 'Lake County Department of Social Services',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://dss.lakecountyca.gov/804/Food-Assistance']],
  ways: [
    [
      ['707-995-4200 or toll free 800-628-5288 (TTY 711), to apply by phone, Monday through Friday 8 am to 5 pm'],
      [],
      'page',
    ],
    [['P.O. Box 9000, Lower Lake, CA 95457'], [], 'page'],
    [['707-995-4204'], [], 'page'],
    [['15975 Anderson Ranch Parkway, Lower Lake, CA 95457, Monday through Friday 8 am to 5 pm'], [], 'page'],
    null,
  ],
})
