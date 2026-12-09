// src/packages/content/strings.ts
// The fixed strings. {date} is replaced with longDate(checked). No function builds a sentence any other way.
export const tierHeadingMaintained = 'Checked steps for applying'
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
export const releaseCardHeading = 'Your release card is separate from food assistance'
export const releaseCardLine =
  'This list is only for food assistance. For card fees, check your own card and its agreement.'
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

// The California food screen: the ZIP box, the county list, the choice among counties and the card. {zip} is the five
// digits as typed and {name} is the county's name.
export const zipFieldLabel = 'ZIP code'
export const zipFieldHint = 'Stays on this device. Nothing is kept or sent.'
export const zipShowButton = 'Show the ways to apply'
export const countyListLabel = 'Choose my county instead'
export const countyListFirst = 'Choose a county'
export const zipFieldError = 'Enter the 5 digits of your ZIP code.'
export const severalHeading = 'Which county do you live in?'
export const severalLine = 'ZIP code {zip} is in more than one county.'
export const severalGroupName = 'Counties'
export const unknownHeading = 'ZIP code {zip} is not in the California list.'
export const unknownLine =
  'This page covers California only. Choose your county from the list above to see the ways to apply. Living somewhere else? Use Choose a different place.'
export const cardHeading = 'CalFresh, {name}'
export const chipZip = 'ZIP {zip}'
export const chipChose = 'You chose this county'
export const chipZipChose = 'ZIP {zip}, you chose this county'
export const anotherCountyButton = 'Not your county? Choose another'
export const statusOne = 'Showing the ways to apply for {name}.'
export const statusSeveral = 'ZIP code {zip} is in more than one county. Choose your county.'
export const statusUnknown = 'ZIP code {zip} is not in the California list.'
