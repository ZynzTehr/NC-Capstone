// src/packages/content/records/san-mateo.ts
import type { RouteRecord } from '../types.ts'

export const sanMateo: RouteRecord = {
  kind: 'route',
  id: 'san-mateo',
  version: 1,
  owner: 'project owner',
  primarySource: 'sm-apply',
  links: [
    {
      id: 'sm-apply',
      label: 'San Mateo County: ways to apply for CalFresh',
      url: 'https://www.smcgov.org/hsa/apply-calfresh',
    },
    {
      id: 'sm-verify',
      label: 'San Mateo County: ways to send verifications',
      url: 'https://www.smcgov.org/hsa/submit-verifications',
    },
    {
      id: 'sm-offices',
      label: 'San Mateo County: regional offices',
      url: 'https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices',
    },
    { id: 'second-harvest', label: 'Second Harvest: get food', url: 'https://www.shfb.org/get-food/' },
  ],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: 'San Mateo County',
    facility: null,
    program: 'CalFresh',
    channels: ['online', 'mail', 'phone', 'fax', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  place: 'San Mateo County, California',
  program: 'CalFresh',
  chooserLines: [
    'Official online, paper and other verified channels. Eligibility and follow-up remain with the agency.',
  ],
  intro: [
    'San Mateo County lists these ways to apply for CalFresh: online, by mail, by phone, by fax and in person.',
    "The county's page has the current details for each one. This site does not copy phone numbers, addresses or hours.",
    'These steps are for San Mateo County only. Do not use them for another county.',
  ],
  channels: [
    {
      id: 'online',
      kind: 'online',
      label: 'Online',
      lines: ["The county's page links to BenefitsCal, the official website for applying online."],
      action: 'Apply on the official website',
      link: 'sm-apply',
    },
    {
      id: 'mail',
      kind: 'mail',
      label: 'By mail',
      lines: ["The county's page gives the mailing details.", 'Postage may cost money.'],
      action: 'Open the county page for applying by mail',
      link: 'sm-apply',
    },
    {
      id: 'phone',
      kind: 'phone',
      label: 'By phone',
      lines: [
        "The county's page gives the phone number.",
        'If you have no phone of your own, ask how the county can reach you without one.',
      ],
      action: 'Open the county page for applying by phone',
      link: 'sm-apply',
    },
    {
      id: 'fax',
      kind: 'fax',
      label: 'By fax',
      lines: [
        "The county's page gives the fax number.",
        'Fax needs a machine you can reach. Check what it costs first.',
      ],
      action: 'Open the county page for applying by fax',
      link: 'sm-apply',
    },
    {
      id: 'in-person',
      kind: 'inPerson',
      label: 'In person',
      lines: ["The county's page says where to go."],
      action: 'Open the county page for applying in person',
      link: 'sm-apply',
    },
  ],
  proofReturn: {
    heading: 'If the county asks for proof',
    lines: [
      "San Mateo County's verification page links online, return-envelope, fax and regional-office options. Use the office list it links to.",
      'An upload needs a usable document file and any portal access the county requires.',
      'Fax needs a machine you can reach and a cost check.',
      'Mail needs the return envelope the county supplied, or a confirmed verification address, and postage.',
      'Another visit needs a way to travel and an open office.',
      'If you can use none of these, your access is unresolved. Ask the county what else it accepts.',
      'No answer is not a denial, a new application, a later deadline or money received.',
    ],
    links: ['sm-verify', 'sm-offices'],
  },
  beforeTrip: [
    'Check the exact service, the opening hours and holiday closures.',
    'Bring copies and keep your originals.',
    'Ask how to follow up without a phone or another trip.',
  ],
  foodNow: {
    heading: 'Food needed before benefits arrive',
    lines: [
      'Second Harvest runs a public locator for groceries or prepared meals.',
      'Check the location, hours, access and any required information before you travel.',
      'Second Harvest is a separate public service. No stock, appointment, delivery or acceptance is guaranteed.',
    ],
    action: 'Open the Second Harvest food locator',
    link: 'second-harvest',
  },
}
