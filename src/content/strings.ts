// src/content/strings.ts
// The fixed strings. {date} is replaced with longDate(checked). No function builds a sentence any other way.
export const tierHeadingMaintained = 'Checked steps for applying'
export const tierHeadingEntryOnly = 'Official starting point only'
export const checkedLine = 'Official sources checked {date}.'
export const noMoneyLine = 'You can start here without entering any money.'
export const staleMaintainedWarning =
  'The steps for this place were last checked on {date}. That is more than 90 days ago, so they are not shown here. Use the official sources below.'
export const staleEntryWarning =
  'These links were last checked on {date}. That is more than 90 days ago. The official pages may have changed.'
export const withdrawnNotice = 'This route is closed to new use on this site. The official sources are listed below.'
export const handoffLines: string[] = [
  'Each link opens the official site in a new tab. Nothing you typed here is sent with it.',
  'Opening a link is not filing. You review, answer and submit on the official site yourself.',
  'The official site may ask for an account, contact details or identity questions. Those are its own rules.',
]
export const agencyLine = 'The agency decides eligibility and timing. This site does not.'
export const newTabNote = '(opens the official site in a new tab)'
export const linkNotWorking =
  'Link not working? The official addresses are written out under Official sources on this page.'
export const sourcesHeading = 'Official sources'
export const sourcesIntro = "If a link does not open, type the address into the browser's address bar."
export const releaseCardHeading = 'Your release card is separate from food assistance'
export const releaseCardLine =
  'This list is only for food assistance. For card fees, check your own card and its agreement.'
export const chooserIntro = 'Pick the place where you will apply. No money questions are asked.'
export const applyOnlineHeading = 'Apply on the official website'
export const entryOnlyHeading = 'Find the official starting point'
export const otherWaysHeading = 'Paper and other ways to apply'
export const beforeTripHeading = 'Before a trip'
export const chooseAnotherPlace = 'Choose a different place'

// The card bill hardship request (ticket 19). Shared between screens and sheets.
export const notReliefHeading = 'An offer is not effective relief'
export const notReliefLines: string[] = [
  'An offer, or my agreeing to one, changes nothing in my money picture.',
  'My money picture changes only when I report that the issuer confirmed the payment and its dates.',
  'Until then, the original minimum stays in the picture.',
]
export const debtOwedNote =
  'The lower minimum changes this payment only. The remaining card debt is still owed. A lower minimum is not forgiveness. This site does not promise free relief, a credit score result, or permission to stop paying while a request is pending.'
export const unknownTermsLine =
  'Interest, fees and credit effects are not known. Ask the issuer to confirm later payments.'
export const zeroBufferLine =
  'Nothing is left over at the end of this plan. A cost I have not listed would leave me short.'
export const staleHardshipWarning =
  'These links and questions were last checked on {date}. That is more than 90 days ago. The official pages may have changed.'
export const withdrawnHardshipNotice =
  'This request wording is closed to new use on this site. The official sources are listed below.'
export const hardshipWordingMaxLength = 600
export const hardshipWordingMaxLines = 12

// The static assistance worksheet (ticket 21).
export const staleWorksheetWarning =
  'This worksheet was last checked on {date}. That is more than 90 days ago. Check the official sources below for anything that has changed.'
export const worksheetOfferHeading = 'A worksheet to keep by hand'
export const worksheetOfferLine =
  'Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.'
export const printWorksheet = 'Print the blank assistance worksheet'
