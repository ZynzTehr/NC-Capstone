// src/packages/content/strings.ts
// The fixed strings. {date} is replaced with longDate(checked). No function builds a sentence any other way.
export const tierHeadingMaintained = 'Reviewed application navigation'
export const tierHeadingEntryOnly = 'Official starting point only'
export const checkedLine = 'Official sources checked {date}.'
export const noMoneyLine = 'You can start here without entering any money.'
export const staleMaintainedWarning =
  'The steps for this place were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.'
export const staleEntryWarning =
  'These links were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'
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
export const releaseCardHeading = 'Release-card coverage is separate'
export const releaseCardLine =
  'A place on this list covers food assistance only. Check your own card and agreement for the fees that apply.'
export const chooserIntro = 'Pick the place where you will apply. No money questions are asked.'
export const applyOnlineHeading = 'Apply on the official website'
export const entryOnlyHeading = 'Find the official starting point'
export const otherWaysHeading = 'Paper and other ways to apply'
export const beforeTripHeading = 'Before a trip'
export const chooseAnotherPlace = 'Choose a different place'

// The California county screen and its records. Each is shown on the card or the printed card.
export const countyMoreLine = "For other ways, check the county's CalFresh page:"
export const countyMoreEntryLine = "For other ways, find your county's office on the state's county list:"
export const countyNoDetailsLine = "This county's own phone, mail, fax and office details are not in our checked list."
export const proofNoneLine = "This county's page does not say how to send proof. Ask the county how it takes proof."
export const readNoteLine =
  'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.'
export const wayLabels = { phone: 'Phone', mail: 'Mail', fax: 'Fax', inPerson: 'In person' }
export const countyViewLines = { online: 'Online', paperForm: 'Paper form', stateLine: 'California CalFresh line' }
export const countyDecidesLine = 'The county decides eligibility and timing.'
export const openingNotApplyingLine = 'Opening a link is not applying.'
export const proofHeading = 'If the county asks for proof'
export const proofSummary = 'Show the options'
