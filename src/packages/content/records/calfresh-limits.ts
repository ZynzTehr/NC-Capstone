// src/packages/content/records/calfresh-limits.ts
// The official CalFresh limits for a household of one, for the money picture's "Food help you can ask for".
// Source: California Department of Social Services, All County Information Notice I-40-26, Attachment I,
// "CalFresh program, October 1, 2026 - September 30, 2027". Read 2026-12-05 through a web search; the owner reads the
// notice and the CDSS eligibility basics deck with the other sources (ticket 32).
import type { CalfreshLimitsRecord } from '../types.ts'

export const calfreshLimitsRecord: CalfreshLimitsRecord = {
  kind: 'calfreshLimits',
  id: 'calfresh-limits',
  version: 1,
  owner: 'project owner',
  primarySource: 'acin-i-40-26',
  links: [
    {
      id: 'acin-i-40-26',
      label: 'California Department of Social Services: All County Information Notice I-40-26, CalFresh program limits',
      url: 'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACINs/2026/I-40_26.pdf',
    },
    {
      id: 'cdss-basics',
      label: 'California Department of Social Services: CalFresh eligibility basics, expedited service',
      url: 'https://cdss.ca.gov/Portals/9/CalFreshOutreach/CalFreshEligibilityBasics_InteractiveSlideDeck.pdf',
    },
  ],
  checked: '2026-12-05',
  status: 'currentGuidance',
  applicability: { state: 'California', county: null, facility: null, program: 'CalFresh', channels: [] },
  tier: 'maintainedGuide',
  withdrawn: false,
  household: 1,
  effectiveFrom: '2026-10-01',
  validThrough: '2027-09-30',
  incomeUnderCents: 266_000,
  expeditedIncomeUnderCents: 15_000,
  expeditedMoneyAtMostCents: 10_000,
  expeditedWithinDays: 3,
}
