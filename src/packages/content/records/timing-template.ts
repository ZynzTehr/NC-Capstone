// src/packages/content/records/timing-template.ts
import type { TimingTemplateRecord } from '../types.ts'

export const timingTemplateRecord: TimingTemplateRecord = {
  kind: 'timingTemplate',
  id: 'timing-request',
  version: 1,
  owner: 'project owner',
  checked: '2026-11-25',
  status: 'directoryEntry',
  applicability: {
    state: null,
    county: null,
    facility: null,
    program: 'voluntary payment timing request',
    channels: [],
  },
  tier: 'entryOnly',
  withdrawn: false,
  source: {
    kind: 'authored',
    statement:
      'Written by the site owner. No official page covers a request to a family member, a friend or someone a person lives with, so these words have no official source.',
  },
  roles: [
    { id: 'family', label: 'A family member' },
    { id: 'household', label: 'Someone I live with' },
    { id: 'friend', label: 'A friend' },
    { id: 'other', label: 'Someone else' },
  ],
  wording: {
    split:
      'Hello. I am asking about the {total} I planned to pay on {original}. Could I pay {first} on {original} and the remaining {rest} on {later}? The total stays the same. Thank you.',
    move: 'Hello. I am asking about the {total} I planned to pay on {original}. Could I pay all of it on {later} instead? The total stays the same. Thank you.',
  },
}
