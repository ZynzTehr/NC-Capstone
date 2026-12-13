// src/packages/content/records/counties/yolo.ts
import { county } from './county.ts'

export const caYolo = county({
  id: 'ca-yolo',
  name: 'Yolo County',
  fips: '06113',
  agency: 'Health and Human Services Agency',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://yolocounty.gov/government/general-government-departments/health-human-services/welfare/calfresh-formerly-food-stamps',
    ],
  ],
  ways: [
    [['(855) 278-1594, to apply by phone (also shown as 1-855-278-1594 with the office list)'], [], 'page'],
    [['137 N Cottonwood St, Woodland, CA 95695'], [], 'page'],
    [['(916) 372-2874'], [], 'page'],
    [
      [
        'Woodland, 25 N. Cottonwood Street, Woodland, CA 95695; West Sacramento, 500-A Jefferson Blvd., Suite 100, West Sacramento, CA 95605; Winters, 111 East Grant Avenue, Winters, CA 95694; Davis, 600 A Street, Davis, CA 95616. Monday through Friday, 8:00 am - 4:00 pm',
      ],
      [],
      'page',
    ],
    null,
  ],
})
