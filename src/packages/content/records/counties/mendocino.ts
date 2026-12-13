// src/packages/content/records/counties/mendocino.ts
import { county } from './county.ts'

export const caMendocino = county({
  id: 'ca-mendocino',
  name: 'Mendocino County',
  fips: '06045',
  agency: 'Mendocino County Department of Social Services, Employment & Family Assistance Services',
  checked: '2026-12-11',
  channels: ['phone', 'fax', 'in-person', 'proof-return'],
  links: [
    [
      'page',
      '~CalFresh page',
      'https://www.mendocinocounty.gov/All-Departments/Social-Services/Employment-Family-Assistance-Services',
    ],
  ],
  ways: [
    [
      [
        'Ukiah (707) 463-7700 or (877) 327-1711; Fort Bragg (707) 962-1000 or (877) 327-1677, to receive assistance or an application by phone',
      ],
      [],
      'page',
    ],
    null,
    [['Ukiah (707) 463-7859; Fort Bragg (707) 962-1010'], [], 'page'],
    [
      [
        'Fort Bragg: 764 S. Franklin St., Fort Bragg, CA 95437; Ukiah: 737 S. State St., Ukiah, CA 95482; lobbies open 8am-5pm (closed 12pm-1pm) Monday - Friday excluding County Holidays',
      ],
      [],
      'page',
    ],
    [
      [
        'Documents can be dropped off and picked up at the Willits Office (472 E. Valley St., Willits, CA 95490), which has no application assistance',
      ],
      [],
      'page',
    ],
  ],
})
