// src/packages/content/records/counties/san-bernardino.ts
import { county } from './county.ts'

export const caSanBernardino = county({
  id: 'ca-san-bernardino',
  name: 'San Bernardino County',
  fips: '06071',
  agency: 'Transitional Assistance Department',
  channels: ['phone', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://wp.sbcounty.gov/tad/programs/calfresh/'],
    ['offices', '~office list', 'https://wp.sbcounty.gov/tad/find-an-office/'],
  ],
  ways: [[['1-877-410-8829, to apply by telephone'], [], 'page'], null, null, [[], ['offices'], 'page'], null],
})
