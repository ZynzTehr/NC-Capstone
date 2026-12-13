// src/packages/content/records/counties/lassen.ts
import { county } from './county.ts'

export const caLassen = county({
  id: 'ca-lassen',
  name: 'Lassen County',
  fips: '06035',
  agency: 'Lassen County Community Social Services (Lassen WORKs)',
  checked: '2026-12-03',
  version: 2,
  withdrawn: true,
  readNote:
    'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [['page', '~CalFresh page', 'https://www.lassencounty.org/dept/lassen-works/lassen-works']],
  ways: [
    [
      [
        '(530) 251-8152, Customer Service Center, to request an application by mail or get directions to the office (county does not say applications are taken by phone)',
      ],
      [],
      'page',
    ],
    [['Lassen WORKs, P.O. Box 1359, Susanville, CA 96130'], [], 'page'],
    [['(530) 251-8149'], [], 'page'],
    [['Lassen WORKs, 1616 Chestnut Street, Susanville, CA 96130, Monday to Friday 8:00 am-5:00 pm'], [], 'page'],
    null,
  ],
})
