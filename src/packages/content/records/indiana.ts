// src/packages/content/records/indiana.ts
import type { RouteRecord } from '../types.ts'

export const indiana: RouteRecord = {
  kind: 'route',
  id: 'indiana',
  version: 1,
  owner: 'project owner',
  primarySource: 'in-snap',
  links: [
    {
      id: 'in-snap',
      label: 'Indiana: SNAP food assistance, official page',
      url: 'https://www.in.gov/fssa/dfr/snap-food-assistance/',
    },
    {
      id: 'in-forms',
      label: 'Indiana: official forms index',
      url: 'https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms',
    },
    {
      id: 'emergency-food',
      label: 'USAGov: emergency food help',
      url: 'https://www.usa.gov/emergency-food-assistance',
    },
  ],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: {
    state: 'Indiana',
    county: null,
    facility: null,
    program: 'SNAP',
    channels: ['online', 'paper-form', 'in-person'],
  },
  tier: 'maintainedGuide',
  withdrawn: false,
  place: 'Indiana',
  program: 'SNAP',
  chooserLines: ['Official portal, printable form and local DFR office route. Check the agency for your next step.'],
  intro: [
    "Indiana's official SNAP page links to its Benefits Portal and to local DFR offices. The official forms index holds the printable SNAP application.",
    'This site has not reviewed how Indiana takes proof back. Ask the agency about that.',
  ],
  channels: [
    {
      id: 'online',
      kind: 'online',
      label: 'Online',
      lines: ["Indiana's SNAP page links to the Benefits Portal, the official website for applying online."],
      action: 'Apply on the official website',
      link: 'in-snap',
    },
    {
      id: 'paper-form',
      kind: 'paperForm',
      label: 'Printable application',
      lines: [
        'The official forms index holds the printable SNAP application.',
        "Ask a local DFR office, or check Indiana's SNAP page, for where to hand it in. This site does not repeat that.",
        'Printing may cost money.',
      ],
      action: 'Open the official forms index',
      link: 'in-forms',
    },
    {
      id: 'in-person',
      kind: 'inPerson',
      label: 'A local DFR office',
      lines: ["Indiana's SNAP page links to local DFR offices."],
      action: "Open Indiana's SNAP page for local offices",
      link: 'in-snap',
    },
  ],
  proofReturn: null,
  beforeTrip: [
    'Check the exact service, the opening hours and holiday closures.',
    'Bring copies and keep your originals.',
    'Ask how to follow up without a phone or another trip.',
  ],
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
