// src/packages/content/records/counties/orange.ts
import { county } from './county.ts'

export const caOrange = county({
  id: 'ca-orange',
  name: 'Orange County',
  fips: '06059',
  agency: 'County of Orange Social Services Agency',
  channels: ['phone', 'mail', 'fax', 'in-person', 'proof-return'],
  links: [
    ['page', '~CalFresh page', 'https://ssa.ocgov.com/cash-calfresh/calfresh'],
    [
      'source-a',
      '~page for phone, mail, fax and in person',
      'https://ssa.ocgov.com/cash-calfresh/how-apply/how-apply-calfresh-food-stamps',
    ],
    [
      'source-b',
      '~page for proof',
      'https://ssa.ocgov.com/about-us/our-agency-services/contact-us/upload-your-documents',
    ],
    ['regions', '~find your Regional Center', 'https://ssaregionlocator.ocssa.net/'],
    ['offices', '~office list', 'https://ssa.ocgov.com/about-us/office-locations/office-location-list'],
    ['upload', '~upload documents on BenefitsCal', 'https://benefitscal.com/'],
  ],
  ways: [
    [['1-800-281-9799 / TTY 714-834-8500, to apply by phone (Call Center 7:30 a.m. to 5 p.m. Mon-Fri)']],
    [['County of Orange Social Services Agency, PO Box 70003, Anaheim, CA 92825-9922']],
    [['1-714-645-3489']],
    [['Find your Regional Center by city or zip code'], ['regions', 'offices']],
    [['Upload through BenefitsCal; no BenefitsCal account needed to upload documents'], ['upload'], 'source-b'],
  ],
})
