// src/packages/content/records/california.ts
// The statewide record. Source: statewide.json of the California research, checked 2026-12-03.
import type { RouteRecord } from '../types.ts'

export const californiaRecord: RouteRecord = {
  kind: 'route',
  id: 'california',
  version: 1,
  owner: 'project owner',
  primarySource: 'state-calfresh',
  links: [
    {
      id: 'state-calfresh',
      label: 'California CalFresh: how to apply',
      url: 'https://calfresh.dss.ca.gov/food/index.html',
    },
    { id: 'benefitscal', label: 'BenefitsCal', url: 'https://benefitscal.com' },
    {
      id: 'cdss-letter',
      label: 'California Department of Social Services: BenefitsCal in all 58 counties, letter of May 14 2024',
      url: 'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf',
    },
    {
      id: 'cf285',
      label: 'CF 285, Application for CalFresh Benefits',
      url: 'https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf',
    },
    {
      id: 'county-list',
      label: 'California Department of Social Services: contact your county',
      url: 'https://www.cdss.ca.gov/county-offices',
    },
    {
      id: 'office-finder',
      label: 'California CalFresh: office finder',
      url: 'https://calfresh.dss.ca.gov/food/officelocator/',
    },
    {
      id: 'food-banks',
      label: 'California Association of Food Banks: find food',
      url: 'https://www.cafoodbanks.org/find-food/',
    },
    {
      id: 'food-source',
      label: 'California Department of Social Services: CalFresh outreach page',
      url: 'https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition',
    },
  ],
  checked: '2026-12-03',
  status: 'currentGuidance',
  applicability: {
    state: 'California',
    county: null,
    facility: null,
    program: 'CalFresh',
    channels: ['online', 'phone', 'mail', 'fax', 'in-person', 'paper-form'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  place: 'California',
  program: 'CalFresh',
  chooserLines: [
    "Enter your ZIP code or choose your county. You see the ways to apply that the county's own page states.",
  ],
  intro: ['Enter your ZIP code to see the official ways to apply.'],
  channels: [
    {
      id: 'online',
      kind: 'online',
      label: 'Online',
      lines: ['The state says BenefitsCal is available in all 58 California counties.'],
      action: 'Open BenefitsCal',
      link: 'benefitscal',
    },
    {
      id: 'phone',
      kind: 'phone',
      label: 'By phone',
      lines: [
        '1-877-847-3663',
        'The state lists this line under How to Apply, By Phone. The state lists help in English, Spanish, Cantonese, Vietnamese, Korean and Russian. For speech or hearing assistance, dial 711.',
      ],
      action: 'Open the state CalFresh page',
      link: 'state-calfresh',
    },
    {
      id: 'mail',
      kind: 'mail',
      label: 'By mail',
      lines: ["Your county's page gives the mailing address. The state gives none that covers every county."],
      action: 'Open the state county list',
      link: 'county-list',
    },
    {
      id: 'fax',
      kind: 'fax',
      label: 'By fax',
      lines: ["Your county's page gives the fax number. The state gives none that covers every county."],
      action: 'Open the state county list',
      link: 'county-list',
    },
    {
      id: 'in-person',
      kind: 'inPerson',
      label: 'In person',
      lines: ["Your county's page says where to go."],
      action: 'Open the state county list',
      link: 'county-list',
    },
    {
      id: 'paper-form',
      kind: 'paperForm',
      label: 'Paper form',
      lines: ['CF 285, Application for CalFresh Benefits, from the state:'],
      action: 'Open form CF 285',
      link: 'cf285',
    },
  ],
  proofReturn: null,
  beforeTrip: [],
  foodNow: {
    heading: 'Food needed before benefits arrive',
    lines: [
      'The California Association of Food Banks lists food banks to reach out to. It is a nonprofit, not a state agency. Food, a visit or acceptance is not promised.',
    ],
    action: 'Open the food bank finder',
    link: 'food-banks',
  },
}
