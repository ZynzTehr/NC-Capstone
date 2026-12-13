// src/packages/content/records/counties/riverside.ts
import { county } from './county.ts'

export const caRiverside = county({
  id: 'ca-riverside',
  name: 'Riverside County',
  fips: '06065',
  agency: 'Department of Public Social Services',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://rivcodpss.org/calfresh-food-assistance'],
    [
      'offices',
      '~office list',
      'https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work',
    ],
  ],
  ways: [
    [['1-877-410-8827, to apply by phone'], [], 'page'],
    [
      ['Applications can be mailed to your DPSS office location (the page gives no single mailing address).'],
      ['offices'],
      'page',
    ],
    [['Each DPSS office has its own fax number.'], ['offices'], 'page'],
    [['DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.'], ['offices'], 'offices'],
    null,
  ],
})
