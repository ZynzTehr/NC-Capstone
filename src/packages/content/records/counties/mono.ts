// src/packages/content/records/counties/mono.ts
import { county } from './county.ts'

export const caMono = county({
  id: 'ca-mono',
  name: 'Mono County',
  fips: '06051',
  agency: 'Mono County Health and Human Services Department',
  checked: '2026-12-11',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://monocounty.ca.gov/2014/CalFresh'],
    ['source-a', '~page for in person and proof', 'https://monocounty.ca.gov/2012/Assistance-Programs'],
  ],
  ways: [
    [['760-924-1770 (Customer Service), to have an application mailed or get directions'], [], 'page'],
    [['P.O. Box 2969, Mammoth Lakes, CA 93546'], [], 'page'],
    [['760-924-5431'], [], 'page'],
    [['Mammoth Lakes (1290 Tavern Rd.), Bridgeport (37 Emigrant St.), Walker (107384 Hwy 395)']],
    [['Upload documents on BenefitsCal, if needed']],
  ],
})
