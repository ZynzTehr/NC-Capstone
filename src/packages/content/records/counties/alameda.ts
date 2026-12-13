// src/packages/content/records/counties/alameda.ts
import { county } from './county.ts'

export const caAlameda = county({
  id: 'ca-alameda',
  name: 'Alameda County',
  fips: '06001',
  agency: 'Alameda County Social Services Agency',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index',
    ],
    [
      'source-a',
      '~page for phone, mail, fax and in person',
      'https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply',
    ],
    [
      'source-b',
      '~page for proof',
      'https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk',
    ],
    ['offices', '~office list', 'https://socialservices.alamedacountyca.gov/contact-us/Our-Offices'],
  ],
  ways: [
    [['(510) 272-3663, to apply by phone or request a mail-in application']],
    [['P.O. Box 12941, Oakland, CA 94604']],
    [['(510) 670-5095']],
    [[], ['offices']],
    [['Submit verifications through a BenefitsCal.com account'], [], 'source-b'],
  ],
})
