// src/ui/screens/card-bill/card-bill-words.ts
// Every fixed string of the Ask about my card bill screen, except strings in content or domain/words.ts.
// No string carries a typed value or a link address.

export const kindOptions = [
  'currentCardMinimum',
  'otherBill',
  'oldDormant',
  'collector',
  'courtOrdered',
  'uncertain',
] as const

export type BillKindOption = (typeof kindOptions)[number]

export const kindLegend = 'What kind of bill is it?'
export const kindHint =
  "Only a current card bill from my card's own issuer opens the request wording. For any other answer the facts stay, and general questions or official help show."
export const issuerLegend = 'Who the bill is from'
export const amountLabelCard = 'Minimum payment due'
export const amountLabelOther = 'Amount due'
export const dueLabel = 'Day it is due'
export const dueOtherOption = 'A date outside the plan'
export const dueOtherField = 'Date it is due'
export const dueUnknown = 'Date not known'
export const dueNoPlanLabel = 'Date it is due'
export const dueNoPlanHint = 'Leave this empty if I do not know the date.'
export const permittedLegend = 'Can be paid by'
export const assignedLegend = 'Paid from'
export const assignedHint = 'One pocket pays the whole bill.'
export const saveBill = 'Keep this bill'
export const changeAnswers = 'Change my answers'
export const sectionBill = 'About this bill'
export const lockedLine = 'The bill is fixed while the request exists. To change the bill, remove the request first.'
export const removeRequest = 'Remove this request'
export const removeAsk = 'Remove the request and what I wrote about it? The bill stays.'
export const removeYes = 'Yes, remove it'
export const removeKeep = 'Keep it'
export const sectionAsk = 'What I will ask for'
export const proposedLabel = 'Payment I will ask for'
export const proposedHint = 'The lower minimum I want to ask for. This site does not compare it with the bill.'
export const wordingLabel = 'What I will say or write'
export const wordingHint =
  'Change these words as I like. Do not add my name or my account number. Up to 600 characters and 12 lines.'
export const reasonLegend = 'A reason to give, if I choose to (optional)'
export const reasonHint = 'Pick a general reason, or none. Do not write personal history here.'
export const reasonNone = 'I would rather not give a reason'
export const questionsHeading = 'Questions to ask the issuer'
export const sectionAnswer = 'What answer did I receive?'
export const statusLegend = 'Where this request stands'
export const unknownLegend = 'Questions I still have no answer to'
export const unknownHint = 'Untick a question when the issuer has answered it.'
export const confirmedHeading = 'What the issuer confirmed'
export const confirmedPaymentLabel = 'Confirmed payment'
export const confirmedFromLabel = 'Starting on'
export const confirmedThroughLabel = 'Through'
export const confirmedOnLabel = 'Confirmed on'
export const throughUnknown = 'End date not known'
export const onUnknown = 'Date not known'
export const outsideOption = 'A date outside the plan'
export const extrasHeading = 'Fees or catch-up amounts the issuer named'
export const extrasHint = 'Add one only if the issuer named it. Up to two.'
export const extraLegend = 'Fee or catch-up amount'
export const extraAmountLabel = 'Amount'
export const extraDayLabel = 'Day it is due'
export const extraAdd = 'Add a fee or catch-up amount'
export const extraRemove = 'Remove this fee or catch-up amount'
export const effectHeading = 'What this does to my money picture'
export const effectNote = 'These figures use the answers last kept.'
export const effectEmpty = 'Enter my balances to see what this does to my money picture.'
export const enterButton = 'Enter money and costs'
export const pictureButton = 'Show my money picture'
export const printButton = 'Print questions and terms'
export const saveTerms = 'Keep my answers'
export const savedLine = 'Saved.'
export const foodHelpLine =
  'If money is short while I wait, official food help can start now. It does not depend on this request.'
export const foodHelpButton = 'Start food assistance'
export const officialLine =
  'The Consumer Financial Protection Bureau suggests contacting the issuer early and explaining what I can afford and for how long.'
export const lockedNote =
  'This bill has a card bill request, so it cannot be removed here, and its amount, date, kind and issuer are fixed.'
export const openHere = 'Open Ask about my card bill'
export const openHereFor = (label: string): string => `Open Ask about my card bill for ${label}`
export const backToStart = 'Back to start'
export const screenTitle = 'Ask about my card bill'
export const billLabels: Record<BillKindOption, string> = {
  currentCardMinimum: 'Credit card minimum',
  otherBill: 'Another bill',
  oldDormant: 'Old or dormant debt',
  collector: 'Collector debt',
  courtOrdered: 'Court-related debt',
  uncertain: 'Debt, not sure',
}
export const confirmedFromDateField = 'Date it starts'
export const confirmedThroughDateField = 'Last date'
export const confirmedOnDateField = 'Date confirmed'
export const unknownNoPlanHint = 'Leave this empty if I do not know the date.'
export const extraDateField = 'Date it is due'
