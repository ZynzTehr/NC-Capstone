// src/packages/content/records/human-help.ts
// Verified official directories for free human help (ADR 0005 Decision 7): 211, LawHelp, LawHelpCA, and NFCC.
import type { HumanHelpRecord } from '../types.ts'

export const humanHelpRecord: HumanHelpRecord = {
  kind: 'humanHelp',
  id: 'human-help',
  version: 1,
  owner: 'project owner',
  checked: '2026-12-17',
  status: 'directoryEntry',
  applicability: {
    state: null,
    county: null,
    facility: null,
    program: 'free human help directories',
    channels: ['directory'],
  },
  tier: 'entryOnly',
  withdrawn: false,
  primarySource: 'united-way-211',
  links: [
    {
      id: 'united-way-211',
      label: '211.org: local community help',
      url: 'https://www.211.org/',
    },
    {
      id: 'lawhelp-national',
      label: 'LawHelp.org: free legal aid directory',
      url: 'https://www.lawhelp.org/',
    },
    {
      id: 'lawhelp-ca',
      label: 'LawHelpCA.org: California free legal aid',
      url: 'https://www.lawhelpca.org/',
    },
    {
      id: 'nfcc',
      label: 'NFCC: nonprofit credit counseling',
      url: 'https://www.nfcc.org/',
    },
  ],
  title: 'Free human help directories',
}
