// src/packages/content/records/somewhere-else.ts
import type { RouteRecord } from '../types.ts'

export const somewhereElse: RouteRecord = {
  kind: 'route',
  id: 'somewhere-else',
  version: 2,
  owner: 'project owner',
  primarySource: 'state-directory',
  links: [
    {
      id: 'state-directory',
      label: 'USAGov: state social services agencies',
      url: 'https://www.usa.gov/state-social-services',
    },
    {
      id: 'emergency-food',
      label: 'USAGov: emergency food help',
      url: 'https://www.usa.gov/emergency-food-assistance',
    },
  ],
  checked: '2026-12-09', // read 2026-12-09 by Claude in Chrome on the owner's instruction, not by the owner
  status: 'directoryEntry',
  applicability: { state: null, county: null, facility: null, program: null, channels: ['directory'] },
  tier: 'entryOnly',
  withdrawn: false,
  place: 'Somewhere else',
  program: null,
  chooserLines: [
    'Open the USAGov state agency directory. Local steps are not reviewed here.',
    'This choice is for places outside California.',
  ],
  intro: [
    "This site has no reviewed local steps for your place. It does not borrow another county's or another state's instructions.",
    'The official USAGov directory lists the social services agency for each state. Start there to find where food assistance is handled where you live.',
  ],
  channels: [
    {
      id: 'directory',
      kind: 'directory',
      label: "Find my state's agency",
      lines: ['The directory is an outside official site. This site has not reviewed what each state asks for.'],
      action: 'Open the official state agency directory',
      link: 'state-directory',
    },
  ],
  proofReturn: null,
  beforeTrip: [],
  foodNow: {
    heading: 'Food needed before benefits arrive',
    lines: [
      "USAGov's emergency food page is an official starting point. It links to lookups for food near you.",
      'This site does not know current pickup conditions. No stock, appointment, delivery or acceptance is guaranteed.',
    ],
    action: 'Open USAGov emergency food help',
    link: 'emergency-food',
  },
}
