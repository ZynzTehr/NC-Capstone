// src/packages/content/records/counties/modoc.ts
import { county } from './county.ts'

export const caModoc = county({
  id: 'ca-modoc',
  name: 'Modoc County',
  fips: '06049',
  agency: 'Modoc County Department of Social Services',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.countyofmodoc.gov/618/CalFresh']],
  ways: [
    [
      ['530-233-6501, to request an application or receive more information; 877-847-3663 toll-free, for CalFresh'],
      [],
      'page',
    ],
    [['120 N Main Street, Alturas, CA 96101'], [], 'page'],
    [['530-233-2136'], [], 'page'],
    [['120 N Main Street, Alturas, CA 96101 (single office)'], [], 'page'],
    null,
  ],
})
