// src/packages/content/records/counties/plumas.ts
import { county } from './county.ts'

export const caPlumas = county({
  id: 'ca-plumas',
  name: 'Plumas County',
  fips: '06063',
  agency: 'Plumas County Social Services (Department of Social Services)',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://plumascounty.us/2695/CalFresh'],
    ['source-a', '~page for phone', 'https://plumascounty.us/94/Social-Services'],
  ],
  ways: [
    [['(530) 283-6350 (Social Services main line); toll free (800) 242-3338']],
    [['Social Services, 270 County Hospital Road, Suite 207, Quincy, CA 95971'], [], 'page'],
    [['(530) 283-6368'], [], 'page'],
    [['270 County Hospital Road, Suite 207, Quincy, CA 95971 (single office)'], [], 'page'],
    null,
  ],
})
