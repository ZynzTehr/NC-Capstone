// src/packages/content/records/counties/yuba.ts
import { county } from './county.ts'

export const caYuba = county({
  id: 'ca-yuba',
  name: 'Yuba County',
  fips: '06115',
  agency: 'Yuba County Health and Human Services',
  version: 2,
  withdrawn: true,
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://www.yuba.gov/departments/health_and_human_services/apply_for_benefits.php'],
  ],
  ways: [
    [
      ['1-877-652-0739, to apply by phone and for CalFresh questions; 8 a.m. to 5 p.m. Monday through Friday'],
      [],
      'page',
    ],
    [['Yuba County Health and Human Services, PO Box 2320, Marysville, CA 95901'], [], 'page'],
    [['1-530-749-6797'], [], 'page'],
    [['5730 Packard Avenue, Suite 100, Marysville, CA 95901; 8 a.m. to 5 p.m. Monday through Friday'], [], 'page'],
    null,
  ],
})
