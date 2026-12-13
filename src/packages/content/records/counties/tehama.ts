// src/packages/content/records/counties/tehama.ts
import { county } from './county.ts'

export const caTehama = county({
  id: 'ca-tehama',
  name: 'Tehama County',
  fips: '06103',
  agency: 'Tehama County Department of Social Services',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.tcdss.org/index.php/public-assistance']],
  ways: [
    [['(530) 527-1911, to apply by phone, Monday through Friday, 8:00 am - 5:00 pm'], [], 'page'],
    [['PO Box 1515, Red Bluff, Ca 96080'], [], 'page'],
    [['(530) 527-5410'], [], 'page'],
    [['310 S. Main Street, Red Bluff, Ca 96080 (lobby, Monday through Friday 8:00 am - 5:00 pm)'], [], 'page'],
    null,
  ],
})
