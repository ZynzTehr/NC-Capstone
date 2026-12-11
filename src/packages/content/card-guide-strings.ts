// src/packages/content/card-guide-strings.ts
// The fixed strings of the release-card and banking guide (ticket 20). {date} is replaced with longDate(checked).
import type { ReviewStatus } from './types.ts'

export const cardGuideTitle = 'Get my remaining balance'
export const bankTitle = 'Do I want a bank account?'
export const aboutGuideHeading = 'About this guide'
export const termsHeading = 'Find my terms'
export const questionLabel = 'My question for my card company'
export const questionHint =
  'You can change the wording. It prints as you write it. Do not type your name, a card number or an ID number.'
export const questionRowLabel = 'My question'
export const questionMaxLength = 200
export const questionMaxLines = 12
export const asksHeading = 'Ask which of these apply'
export const agreementsLine = 'To read an agreement for yourself, start with this directory.'
export const examplesHeading = 'Two examples, with their sources'
export const examplesIntro: string[] = [
  'These are two examples only. They do not say which terms your card has.',
  'No place or brand name picks an example for you. Check your own agreement first.',
]
export const exampleHeadingPrefix = 'Example: '
export const exampleQuestionsHeading = 'Questions for this example'
export const exampleRowLabels = {
  issuer: 'Issuer named in the source',
  scope: 'Scope',
  agreement: 'Agreement',
  checked: 'Checked',
}
export const agreementNotNamed = 'Not named in the source this site uses.'
export const agreementMissing = {
  both: 'Version and date not recorded here.',
  version: 'Version not recorded here.',
  date: 'Date not recorded here.',
}
export const pendingHeading = 'A pending check is not money I can use'
export const bankHeading = 'Questions to ask about an account'
export const balanceSectionHeading = 'Questions about getting my card balance back'
export const bankSectionHeading = 'Questions about bank accounts'
export const toldLabel = 'What I was told, and when'
export const printQuestions = 'Print these questions'
export const staleGuideWarning =
  'The questions on this page were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
export const staleExampleWarning =
  'The terms in this example were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official source below.'
export const exampleNotices: Record<Exclude<ReviewStatus, 'currentGuidance'>, string> = {
  historicalLead:
    'This example is an older lead and is not confirmed as current. Its terms are not shown here. Use the official source below.',
  unknown:
    'This site does not know the current terms for this example. They are not shown here. Use the official source below.',
  directoryEntry:
    'This site does not know the current terms for this example. They are not shown here. Use the official source below.',
  conflict:
    'The sources for this example disagree. Its terms are not shown here until that is cleared up. Use the official source below.',
}
export const guideWithdrawnNotice =
  'This guide is closed to new use on this site. The official sources are listed below.'
