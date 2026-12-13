// src/packages/content/records/counties/contra-costa.ts
import { county } from './county.ts'

export const caContraCosta = county({
  id: 'ca-contra-costa',
  name: 'Contra Costa County',
  fips: '06013',
  agency: 'Contra Costa County Employment & Human Services',
  channels: ['phone', 'mail', 'fax', 'in-person'],
  links: [
    ['page', '~CalFresh page', 'https://ehsd.org/benefit-programs/calfresh/'],
    ['offices', '~office list', 'https://ehsd.org/overview/find-an-office/'],
  ],
  ways: [
    [['(866) 663-3225, listed under Ways to Apply'], [], 'page'],
    [['Employment & Human Services, Contra Costa County, P.O. Box 4114, Concord, CA 94524-9700'], [], 'page'],
    [['(925) 228-0310'], [], 'page'],
    [['At any district office location'], ['offices'], 'page'],
    null,
  ],
})
