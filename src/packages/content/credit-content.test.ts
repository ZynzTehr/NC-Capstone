// src/packages/content/credit-content.test.ts
// Unit suite credit-content: rows CC1 to CC12, CG1, CV1 to CV12 and CB1 to CB3 of ticket 57 (stage 1: the records, the views
// and the chrome strings). TABLE below is a literal copy of the ticket's Strings table, row by row, and is not read from any
// record or export, so an edit to a record or an export fails CC10 until the ticket's table is edited with it.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config.ts'
import { findBannedPhrases } from './banned-phrases.ts'
import { creditReadsConfirmed } from './records/credit-gate.ts'
import {
  checkContent,
  creditChoices,
  creditPrintWords,
  creditQuestionWords,
  creditReader,
  creditReaderWords,
  creditRoute,
  creditRouteWords,
  creditStaleWarnings,
  creditStartWords,
  register,
  route,
  routes,
  validateRegister,
} from './index.ts'
import type {
  CreditReaderRecord,
  CreditReaderView,
  CreditRouteRecord,
  CreditRouteView,
  Register,
  RouteRecord,
} from './index.ts'

/** Every row of the ticket's Strings table that the build holds: K, S, T, C, the five routes, the reader (D), the words (G) and
 *  E1, E2 and E4. A row with several quoted lines holds one entry for each. */
const TABLE: Record<string, readonly string[]> = {
  K1: ['Credit and identity'],
  K2: ['Free official routes'],
  K3: ['Pick the one closest to now. You will see only the steps for it. You can come back for the others.'],
  K4: ['What brings you here?'],
  K5: ['I want to see my credit report'],
  K6: ['Get your three free reports and learn to read them.'],
  K7: ['I see a debt I do not know'],
  K8: ['Find out what it is first.'],
  K9: ['I have a question about child support'],
  K10: ['California. Ask the agency what it has on record.'],
  K11: ['California'],
  K12: ['I think someone used my name'],
  K13: ['Look first. Then use the official site.'],
  K14: ['I want to protect my name'],
  K15: ['A free freeze, and a look at your reports now and then.'],
  K16: ['How this works'],
  K17: ['One question, then a short route. Steps that do not fit you stay out of sight.'],
  K18: [
    'Each step names the agency that runs it and links to its own site. This section asks for nothing: no names, numbers or documents.',
  ],
  K19: ['Nothing is saved. Reloading clears it.'],
  K20: ['Not sure where to start?'],
  K21: ['Start with your credit report. It shows what is there, and the other routes make more sense after.'],
  K22: ['Start with my report'],
  S1: ['Check my credit and identity'],
  S2: ['Get my free reports, look into a debt, and protect my name.'],
  S2b: ['Get my free reports and protect my name.'],
  S3: ['Answer one question'],
  S4: ['SAMPLE'],
  S5: ['and more'],
  T1: ['Credit and ID'],
  T2: ['Credit and identity'],
  T3: ['Credit and identity route'],
  C1: ['Step {n} of {total}'],
  C2: ['Your route'],
  C3: ['Only the steps for your answer are shown. Nothing here is kept.'],
  C4: ['Pick a different question'],
  C5: ['Change my answer'],
  C6: ['Back'],
  C7: ['Next: {heading}'],
  C8: ['Finish this route'],
  C9: ['Official route'],
  C10: ['Opening a link does not file or change anything.'],
  C11: ['That is the route.'],
  C12: ['Those are the steps for {what}. Nothing you did here was kept or sent. Come back when you have an answer.'],
  C13: ['Want to keep the steps on paper?'],
  C14: ['Print this route with a blank log'],
  C15: ['Something else on your mind?'],
  C16: ['The steps again'],
  'R1.1h': ['Use the one official site'],
  'R1.1a': [
    'Equifax, Experian and TransUnion are the three credit bureaus. The CFPB points to AnnualCreditReport.com as the place to ask for your free reports, and says it is authorized by law.',
  ],
  'R1.1b': [
    'The official site may ask for an account, contact details or identity questions. Those are its own rules. This section never asks for your name, account numbers or documents.',
  ],
  'R1.1c': ['AnnualCreditReport.com'],
  'R1.1d': ['The official place for your free credit reports.'],
  'R1.1e': ['Go to AnnualCreditReport.com'],
  'R1.2h': ['Ask for all three'],
  'R1.2a': ['The CFPB says you can see a free report from each of the three bureaus once a week, online.'],
  'R1.2b': [
    'Take all three, one at a time. Print or write down what you need from each one, and keep the copies somewhere private.',
  ],
  'R1.2c': ['Consumer Financial Protection Bureau (CFPB)'],
  'R1.2d': ['Explains your free reports and how often you can get them.'],
  'R1.2e': ['Read the CFPB page'],
  'R1.3h': ['Read it part by part'],
  'R1.3a': [
    "A report has parts, and these are the CFPB's. Go through each one slowly, with a pencil, on your own copy.",
  ],
  'R1.4h': ['The words a report uses'],
  'R1.4a': ['These are the words you will meet on a report and on the official pages.'],
  'R1.4p': ['Found a line you do not know?'],
  'R1.4b1': ['I see a debt I do not know'],
  'R1.4b2': ['I think someone used my name'],
  D1: ['FICTIONAL: DANA'],
  D2: ['Sample report'],
  D3: ['Made-up names and amounts. Yours will look different.'],
  D4: ['Your details'],
  D5: ['Names, addresses and phone numbers that were reported to the bureau, including past ones.'],
  D6: [
    'Name: Dana Sample',
    'Past name: D. Sample',
    'Address: 100 Example Road, Sampleton',
    'Past address: 7 Placeholder Lane, Sampleton',
  ],
  D7: ['Look for'],
  D8: [
    'A name you have never used.',
    'An address where you never lived.',
    'An old or wrong address can be plain out-of-date information. It is a question, not a finding.',
  ],
  D9: ['Accounts'],
  D10: [
    'Each line is an account a lender reported: who it is with, what kind it is, when it opened and closed, the balance and where it stands.',
  ],
  D11: [
    'Example Bank card, opened 2014, closed, balance $0',
    'Sample Auto Loan, opened 2016, paid, balance $0',
    'Placeholder Phone Co., opened 2018, open, balance $212',
  ],
  D12: ['A lender you do not know.', 'A date that does not fit what you remember.', 'A status that looks wrong.'],
  D13: ['?'],
  D14: [
    'Dana does not know the last line, so she marks it with a ? in pencil. That makes it a question to look into, not an answer.',
  ],
  D15: ['Collections'],
  D16: [
    'The CFPB says missed payments and debts sent to collections are listed here. It also says a government agency can report overdue child support, and it can show up here.',
  ],
  D17: ['Example Recovery Co., first reported March 2019, amount listed $480, with a collector'],
  D18: [
    'Who the collector says the debt is for.',
    'The date it was first reported.',
    'The amount listed. Copy it as written.',
  ],
  D19: [
    'The CFPB says many states have a time limit for legal action on an old debt, most of them three to six years. It differs by state. This site works out no dates.',
  ],
  D20: ['Public records'],
  D21: ['Bankruptcies are listed here.'],
  D22: ['None listed in this sample.'],
  D23: ['Anything you do not know about.'],
  D24: ['Who looked'],
  D25: ['Companies appear here when they asked to look at your report. The CFPB calls each one an inquiry.'],
  D26: ['Sample Landlord Co., March 2026', 'Example Wireless, July 2025'],
  D27: ['A company you do not remember dealing with.', 'A date from a time you were not applying for anything.'],
  D28: ['A line you do not remember is worth a question. It is not a conclusion.'],
  D29: [
    'Next to each line, mark one of three: I know it, not sure, I do not know it. An unfamiliar line is a reason to look closer. It is not proof of anything.',
  ],
  D30: ['Do not copy account numbers onto this site. This section has no box for them.'],
  G13: ['The CFPB and the FTC explain these words. This list does not say what any line on your report is.'],
  'R2.1h': ['Find out first'],
  'R2.1a': [
    'A line you do not know is not always a mistake, and not always someone else using your name. It can be an old debt, a debt passed to a new collector, or a mix-up.',
  ],
  'R2.1b': [
    'Before you pay or reply: the CFPB says that making a partial payment on an old debt, or acknowledging that you owe it, may restart the time period for legal action. Find out what the debt is first.',
  ],
  'R2.1c': ['The CFPB says most states have a time limit of between three and six years, and some are longer.'],
  'R2.1d': ['Consumer Financial Protection Bureau (CFPB)'],
  'R2.1e': ['Explains time limits on old debts. They differ by state.'],
  'R2.1f': ['Read the CFPB page on time limits'],
  'R2.2h': ['Write down what it says'],
  'R2.2a': ['Copy four things from your own report onto paper.'],
  'R2.2b': [
    'Who says it is due, and who is collecting it now.',
    'When it began.',
    'The amount listed.',
    'Where it stands today.',
  ],
  'R2.2c': ['Do not copy account numbers onto this site. This section has no box for them.'],
  'R2.2p': ['Want to see where these sit on a report?'],
  'R2.2b1': ['Show me a sample report'],
  'R2.3h': ['Ask the collector for proof'],
  'R2.3a': [
    'The CFPB says a debt collector must send you a notice about the debt with its first contact or within five days of it, with an end date for a 30 day window to dispute the debt in writing.',
  ],
  'R2.3b': [
    'The CFPB says that if you ask in writing within that window, the collector must pause collecting the amount you are disputing until it has responded.',
  ],
  'R2.3c': ['This site does not write the request for you. The CFPB page says what you can ask for.'],
  'R2.3d': ['Consumer Financial Protection Bureau (CFPB)'],
  'R2.3e': ['Explains what a collector has to tell you about a debt.'],
  'R2.3f': ['Read about asking for proof'],
  'R2.4h': ['Ask the credit bureau to look again'],
  'R2.4a': [
    'If a line looks wrong, the CFPB says to start by telling the credit bureau that shows it, and that the bureau must investigate your dispute. It also says the company that supplied the information generally must investigate and respond within 30 days.',
  ],
  'R2.4b': ['A dispute asks for a check. It does not promise the line will come off.'],
  'R2.4c': ['Consumer Financial Protection Bureau (CFPB)'],
  'R2.4d': ['Explains how to dispute an error with a credit bureau, with online, mail and phone options for each one.'],
  'R2.4e': ['Read how to dispute a line'],
  'R2.4p': ['Looks like it was never yours?'],
  'R2.4b1': ['I think someone used my name'],
  'R3.1h': ['Start with the child support agency'],
  'R3.1a': [
    'California child support services says local child support agencies help get and change support orders, and collect, send and track payments.',
  ],
  'R3.1b': ['Only the agency and your court order say what is due. This site cannot.'],
  'R3.1c': ['California child support services'],
  'R3.1d': ["The state's child support site. It explains what local child support agencies do."],
  'R3.1e': ['Go to childsupport.ca.gov'],
  'R3.1f': ['Not in California?'],
  'R3.1g': ['This route covers California only. This site has no steps for other states.'],
  'R3.2h': ['Ask four plain questions'],
  'R3.2a': ['Ask the agency, and write down the answers with the date you asked.'],
  'R3.2b': [
    'Is there an order for me, and is it still active?',
    'Has anything changed on my case while I was away, and what should I do next?',
    'What past-due amount, if any, do you have on record?',
    'My work or pay has changed. How do I ask for a change to the order?',
  ],
  'R3.2c': ['California child support services'],
  'R3.2d': ['Says what local child support agencies can and cannot do.'],
  'R3.2e': ['Read what agencies can do'],
  'R3.3h': ['See if it shows on your credit report'],
  'R3.3a': [
    'Look at your reports to see whether anything about child support is listed. It may be, or it may not. The CFPB says a government agency can report overdue child support, and it can appear with collection items.',
  ],
  'R3.3b': [
    'If a line looks wrong, ask the child support agency what it has on record. You can also ask the credit bureau to look at the line again.',
  ],
  'R3.3c': ['Consumer Financial Protection Bureau (CFPB)'],
  'R3.3d': ['Explains what a credit report holds, including collection items.'],
  'R3.3e': ['Read what a credit report holds'],
  'R3.3b1': ['See how to get my reports'],
  'R3.3b2': ['Ask a bureau to look again'],
  'R4.1h': ['Look at your reports first'],
  'R4.1a': [
    'A line you do not know is not proof that someone used your name. Look at your reports, then note anything that looks like it was never yours.',
  ],
  'R4.1b': [
    'An account you never opened.',
    'A name or address you have never used.',
    'A company that looked at your report when you applied for nothing.',
  ],
  'R4.1b1': ['I need my reports'],
  'R4.2h': ['If you believe it, report it at IdentityTheft.gov'],
  'R4.2a': [
    "The FTC says IdentityTheft.gov is the federal government's one-stop resource to help people report and recover from identity theft. It has step-by-step guidance, checklists and sample letters.",
  ],
  'R4.2b': ["You answer its questions there, on the FTC's site. This site never sees your answers."],
  'R4.2c': ['Federal Trade Commission (FTC)'],
  'R4.2d': ['The federal site for reporting identity theft and recovering from it.'],
  'R4.2e': ['Go to IdentityTheft.gov'],
  'R4.3h': ['Think about a free credit freeze'],
  'R4.3a': [
    'The CFPB says a credit freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift a freeze, and that you contact all three bureaus.',
  ],
  'R4.3b': ['Federal Trade Commission (FTC)'],
  'R4.3c': ['Explains credit freezes and fraud alerts.'],
  'R4.3d': ['Read the FTC page'],
  'R4.4h': ['Keep your own paper'],
  'R4.4a': [
    'Write down what you did, the date and who you spoke to. A page like this helps if you talk to a bureau or a collector later.',
  ],
  'R5.1h': ['Look at your reports now and then'],
  'R5.1a': [
    'The CFPB says you can see a free report from each bureau once a week, online. A look every few months shows if anything new has appeared.',
  ],
  'R5.1b1': ['Show me how to get my reports'],
  'R5.2h': ['Think about a free credit freeze'],
  'R5.2a': [
    'The CFPB says a credit freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift.',
  ],
  'R5.2b': [
    'A fraud alert is different. The CFPB says it requires creditors who check your report to take steps to verify your identity. The FTC says an initial fraud alert lasts one year and can be renewed.',
  ],
  'R5.2c': ['Federal Trade Commission (FTC)'],
  'R5.2d': ['Explains credit freezes and fraud alerts.'],
  'R5.2e': ['Read the FTC page'],
  'R5.3h': ['Stay with the official routes'],
  'R5.3a': [
    'The CFPB says your reports from the three bureaus are free. The FTC says there is no cost to place or lift a credit freeze.',
  ],
  'R5.3b': ["Each step in this section names the agency that runs it, and links to that agency's own site."],
  E1: [
    'The steps for this route were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
  ],
  E2: [
    'The sample report and the words were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
  ],
  E4: ['This report is fictional. Nothing on it is yours.'],
  P1: ['My credit and identity route'],
  P2: ['My steps'],
  P3: ['Official places'],
  P4: ['Who I contacted'],
  P5: ['Date', 'Who I spoke to', 'What they said', 'Date on their notice'],
  P6: ['Write dates exactly as they appear on a letter. This sheet works out nothing.'],
  P7: ['Do not write account numbers or your Social Security number on this sheet.'],
  P8: [
    'Self-prepared. Nothing is kept. A line you do not know is a question, not a finding. This sheet decides nothing about what is yours.',
  ],
  P9: ['The parts of a report'],
  P11: ['Lines I am unsure of'],
  P12: ['Which report', 'The line, in my words', 'Mine, not sure or ask', 'Date I looked'],
  P13: ['Notes by hand'],
  G1: ['Credit bureau'],
  G2: [
    'A company that keeps credit reports. Equifax, Experian and TransUnion are the three. The CFPB also calls them credit reporting companies.',
  ],
  G3: ['Collection'],
  G4: ['A debt that was sent to a collector. It can be listed on your report.'],
  G5: ['Inquiry'],
  G6: ['A request to look at your credit file. Each company that asks to look is listed on your report.'],
  G7: ['Dispute'],
  G8: [
    'Telling a credit bureau that a line on your report looks wrong. The CFPB says the bureau must investigate your dispute.',
  ],
  G9: ['Freeze'],
  G10: [
    'A security freeze stops new creditors from seeing your credit file. The FTC says it costs nothing to place or lift.',
  ],
  G11: ['Fraud alert'],
  G12: [
    'A note on your file that makes creditors take steps to verify who you are. The FTC says an initial fraud alert lasts one year and can be renewed.',
  ],
}

const w = (id: string): string => {
  const found = TABLE[id]
  if (found === undefined || found.length !== 1) throw new Error(`the table has no single line for ${id}`)
  return found[0] ?? ''
}
const wAll = (id: string): readonly string[] => {
  const found = TABLE[id]
  if (found === undefined) throw new Error(`the table has no row ${id}`)
  return found
}

const CREDIT_IDS = [
  'credit-report',
  'credit-debt',
  'credit-support',
  'credit-identity',
  'credit-protect',
  'credit-reader',
]
const ROUTE_IDS = CREDIT_IDS.slice(0, 5)
/** The two routes that carry the child support, old-debt and time-limit wording. They ship withdrawn until the owner's source
 *  reads confirm them (ticket 57, decision 4). */
const GATED = ['credit-debt', 'credit-support']
const confirmed = creditReadsConfirmed

type RouteViewOf<Name extends CreditRouteView['view']> = Extract<CreditRouteView, { view: Name }>
/** The view as a ready one, found by the field only a ready view holds. */
function readyOf(view: CreditRouteView | null): RouteViewOf<'ready'> {
  if (view === null || !('steps' in view)) throw new Error('the route is not ready')
  return view
}
function staleOf(view: CreditRouteView | null): RouteViewOf<'staleFallback'> {
  if (view === null || !('warning' in view)) throw new Error('the route is not stale')
  return view
}
function withdrawnOf(view: CreditRouteView | null): RouteViewOf<'withdrawn'> {
  if (view === null || !('notice' in view)) throw new Error('the route is not withdrawn')
  return view
}
/** Which of the three a view is, by the field it holds. */
const shapeOf = (view: CreditRouteView | null): string =>
  view === null ? 'none' : 'steps' in view ? 'ready' : 'warning' in view ? 'stale' : 'withdrawn'
const readerShape = (view: CreditReaderView | null): string =>
  view === null ? 'none' : 'sample' in view ? 'ready' : 'warning' in view ? 'stale' : 'withdrawn'

const creditRecords = (from: Register = register): CreditRouteRecord[] =>
  from.filter((record): record is CreditRouteRecord => record.kind === 'creditRoute')
const readerOf = (from: Register = register): CreditReaderRecord => {
  const found = from.find((record): record is CreditReaderRecord => record.kind === 'creditReader')
  if (found === undefined) throw new Error('no reader record')
  return found
}
const routeOf = (id: string, from: Register = register): CreditRouteRecord => {
  const found = creditRecords(from).find((record) => record.id === id)
  if (found === undefined) throw new Error(`no credit route ${id}`)
  return found
}
/** The shipped register with every credit route live, as the builder built them, so the routes can be tested whether or not the
 *  owner's gate is open. */
const live: Register = register.map((record) =>
  record.kind === 'creditRoute' ? { ...record, withdrawn: false } : record,
)
type Change = { withdrawn?: boolean; checked?: string }
/** A register with the named credit records changed. */
const planted = (change: Record<string, Change>, from: Register = live): Register =>
  from.map((record) => {
    const own = change[record.id]
    if (own === undefined) return record
    if (record.kind === 'creditRoute') return { ...record, ...own }
    if (record.kind === 'creditReader') return { ...record, ...own }
    return record
  })

const KEYS_WITHOUT_WORDS = new Set([
  'kind',
  'id',
  'version',
  'owner',
  'primarySource',
  'links',
  'checked',
  'status',
  'applicability',
  'tier',
  'withdrawn',
  'link',
  'route',
  'related',
])
/** Every line of wording a record holds, in the order written. Skips ids, addresses and dates. */
function wordsOf(value: unknown, key = ''): string[] {
  if (KEYS_WITHOUT_WORDS.has(key)) return []
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap((item) => wordsOf(item, key))
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([childKey, child]) => wordsOf(child, childKey))
  }
  return []
}
/** Every line of text a record holds, including its link labels. Skips ids, addresses and dates. */
const everyLine = (record: object): string[] => [
  ...wordsOf(record),
  ...('links' in record && Array.isArray(record.links)
    ? record.links.map((link: { label: string }) => link.label)
    : []),
]

const numbersIn = (text: string): string[] =>
  [...text.matchAll(/(?:1[-. ])?\(?(\d{3})\)?[-. ](\d{3})[-.](\d{4})/g)].map(
    (found) => `${found[1]}${found[2]}${found[3]}`,
  )

/** The checked line and the dates of the records: stamped the day the pages were read. */
const CHECKED = '2026-12-06'

/** The address of every link of every credit record, as the ticket's read pages give them. F10 and F12 are links only. */
const ADDRESSES: Record<string, string[]> = {
  'credit-report': [
    'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-a-free-copy-of-my-credit-reports-en-5/',
    'https://www.annualcreditreport.com/',
    'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
  ],
  'credit-debt': [
    'https://www.consumerfinance.gov/ask-cfpb/what-is-a-statute-of-limitations-on-a-debt-en-1389/',
    'https://www.consumerfinance.gov/ask-cfpb/what-information-does-a-debt-collector-have-to-give-me-about-a-debt-im-being-asked-to-pay-en-331/',
    'https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/',
  ],
  'credit-support': [
    'https://childsupport.ca.gov',
    'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-report-en-309/',
    'https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/',
  ],
  'credit-identity': [
    'https://www.ftc.gov/news-events/topics/identity-theft/report-identity-theft',
    'https://www.identitytheft.gov/',
    'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
    'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/answers/key-terms/',
  ],
  'credit-protect': [
    'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
    'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-a-free-copy-of-my-credit-reports-en-5/',
    'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/answers/key-terms/',
  ],
  'credit-reader': [
    'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-report-en-309/',
    'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/answers/key-terms/',
    'https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-an-error-on-my-credit-report-en-314/',
    'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
    // D19 cites F4, so once the owner's reads confirm the held lines the reader's record holds its address too.
    ...(confirmed
      ? ['https://www.consumerfinance.gov/ask-cfpb/what-is-a-statute-of-limitations-on-a-debt-en-1389/']
      : []),
  ],
}
/** The primary source of each record, by the address of the page it is read at. */
const PRIMARY_ADDRESS: Record<string, string> = {
  'credit-report': 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-a-free-copy-of-my-credit-reports-en-5/',
  'credit-debt': 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-statute-of-limitations-on-a-debt-en-1389/',
  'credit-support': 'https://childsupport.ca.gov',
  'credit-identity': 'https://www.ftc.gov/news-events/topics/identity-theft/report-identity-theft',
  'credit-protect': 'https://consumer.ftc.gov/articles/what-know-about-credit-freezes-fraud-alerts',
  'credit-reader': 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-report-en-309/',
}

const kinds = (list: Register): string[] => validateRegister(list).map((problem) => problem.kind)

describe('the records', () => {
  test('CC1 the six ids follow calfresh-limits, 73 ids in all, and the register is valid', () => {
    const ids = register.map((record) => record.id)
    expect(ids).toHaveLength(73)
    const start = ids.indexOf('calfresh-limits')
    expect(ids.slice(start, start + 1 + CREDIT_IDS.length)).toEqual(['calfresh-limits', ...CREDIT_IDS])
    expect(validateRegister(register)).toEqual([])
    for (const id of ROUTE_IDS) expect(register.find((record) => record.id === id)?.kind, id).toBe('creditRoute')
    expect(register.find((record) => record.id === 'credit-reader')?.kind).toBe('creditReader')
  })

  test('CC2 every credit record has its rule 1 fields; the two gated routes are withdrawn until the owner reads confirm them', () => {
    for (const id of CREDIT_IDS) {
      const record = register.find((candidate) => candidate.id === id)
      if (record === undefined || (record.kind !== 'creditRoute' && record.kind !== 'creditReader')) {
        throw new Error(`${id} is not a credit record`)
      }
      expect(record.version, id).toBe(1)
      expect(record.owner.trim(), id).not.toBe('')
      expect(record.checked, id).toBe(CHECKED)
      expect(record.tier, id).toBe('maintainedGuide')
      expect(record.status, id).toBe('currentGuidance')
      expect(record.withdrawn, id).toBe(GATED.includes(id) && !confirmed)
      expect(record.applicability.state, id).toBe(id === 'credit-support' ? 'California' : null)
      expect(
        record.links.map((link) => link.id),
        id,
      ).toContain(record.primarySource)
      expect(
        record.links.map((link) => link.url),
        id,
      ).toEqual(ADDRESSES[id])
      const primary = record.links.find((link) => link.id === record.primarySource)
      expect(primary?.url, id).toBe(PRIMARY_ADDRESS[id])
      for (const link of record.links) {
        expect(link.url.startsWith('https://'), link.url).toBe(true)
        expect(link.url, link.url).not.toMatch(/[?#@]/)
        expect(new URL(link.url).username).toBe('')
      }
    }
  })

  test('CC3 every named link is in its record, and each step names at most one', () => {
    for (const record of creditRecords()) {
      const ids = record.links.map((link) => link.id)
      for (const step of record.steps) {
        if (step.box !== undefined) expect(ids, `${record.id}: ${step.heading}`).toContain(step.box.link)
        expect(step.kind === 'text' || step.box === undefined, `${record.id}: ${step.heading}`).toBe(true)
      }
      const view = readyOf(creditRoute(record.id, '2026-12-07', live))
      for (const step of view.steps) {
        if (step.kind === 'text' && step.box !== null) {
          expect(record.links.some((link) => link.url === step.box?.link.url)).toBe(true)
        }
      }
    }
  })

  test('CC4 no phone number, fee, deadline, dollar figure outside the sample, or word the ticket bans', () => {
    const sampleLines = new Set(readerOf().sample.parts.flatMap((part) => part.lines))
    const caution = w('R2.1b')
    for (const id of CREDIT_IDS) {
      const record = register.find((candidate) => candidate.id === id)
      if (record === undefined) throw new Error(id)
      for (const text of everyLine(record)) {
        const where = `${id}: ${text}`
        expect(numbersIn(text), where).toEqual([])
        if (!sampleLines.has(text)) expect(text, where).not.toContain('$')
        expect(text, where).not.toMatch(/\bfees?\b|\bdeadlines?\b|\bmust pay\b|\bvictims?\b|\bscams?\b/i)
        if (text !== caution) expect(text, where).not.toMatch(/\bowe[sd]?\b/i)
        expect(text, where).not.toMatch(/\bfraud(?! alert)/i)
      }
    }
  })

  test('CC5 every sideways button and related route names a credit route and a step it has', () => {
    for (const record of creditRecords()) {
      for (const step of record.steps) {
        for (const go of step.sideways ?? []) {
          expect(ROUTE_IDS, `${record.id}: ${go.label}`).toContain(go.route)
          const target = routeOf(go.route)
          expect(Number.isInteger(go.step) && go.step >= 1 && go.step <= target.steps.length, go.label).toBe(true)
        }
      }
      for (const related of record.related) expect(ROUTE_IDS).toContain(related)
    }
    const stepTwo = routeOf('credit-debt').steps[1]
    expect(stepTwo?.sideways).toEqual([{ label: w('R2.2b1'), route: 'credit-report', step: 3 }])
    expect(routeOf('credit-support').steps[2]?.sideways).toEqual([
      { label: w('R3.3b1'), route: 'credit-report', step: 1 },
      { label: w('R3.3b2'), route: 'credit-debt', step: 4 },
    ])
  })

  test('CC6 credit-report has four steps in the order of the ticket; step 3 is the reader and step 4 the words', () => {
    const report = routeOf('credit-report')
    expect(report.steps.map((step) => [step.kind, step.heading])).toEqual([
      ['text', w('R1.1h')],
      ['text', w('R1.2h')],
      ['reader', w('R1.3h')],
      ['words', w('R1.4h')],
    ])
    for (const id of ROUTE_IDS.slice(1)) {
      for (const step of routeOf(id).steps) expect(step.kind, id).toBe('text')
    }
  })

  test('CC7 the step counts', () => {
    expect(ROUTE_IDS.map((id) => routeOf(id).steps.length)).toEqual([4, 4, 3, 4, 3])
  })

  test('CC8 credit-support is California only and names no date, number of months or code section', () => {
    const support = routeOf('credit-support')
    expect(support.applicability.state).toBe('California')
    expect(support.tag).toBe(w('K11'))
    const text = wordsOf(support).join(' ')
    expect(text).not.toMatch(/\d/)
    expect(text).not.toMatch(
      /Family Code|\bmonths?\b|January|February|March|April|June|July|August|September|October|November|December/,
    )
    expect(text).not.toMatch(/\bpause/i)
  })

  test('CC9 the reader holds five parts in the order of the CFPB page and six words', () => {
    const reader = readerOf()
    expect(reader.sample.parts.map((part) => part.name)).toEqual([w('D4'), w('D9'), w('D15'), w('D20'), w('D24')])
    for (const part of reader.sample.parts) {
      expect(part.whatItIs.trim(), part.id).not.toBe('')
      expect(part.lookFor.length, part.id).toBeGreaterThan(0)
      expect(part.lines.length, part.id).toBeGreaterThan(0)
    }
    expect(reader.words.map((entry) => entry.word)).toEqual([w('G1'), w('G3'), w('G5'), w('G7'), w('G9'), w('G11')])
    expect(reader.sample.parts[1]?.mark).toEqual({ line: 2, mark: w('D13'), note: w('D14') })
  })

  test('CC10 every line of the six records is a line of the ticket, word for word, and every line of the ticket is held', () => {
    const linesOf = (prefix: string, title: string, doneWhat: string, tag: string[] = []): string[] => [
      ...Object.keys(TABLE)
        .filter((id) => id.startsWith(prefix))
        .flatMap((id) => wAll(id)),
      title,
      doneWhat,
      ...tag,
    ]
    const expected: Record<string, string[]> = {
      'credit-report': linesOf('R1.', 'See my credit report', 'getting and reading your free reports'),
      'credit-debt': linesOf('R2.', 'A debt I do not know', 'finding out what a debt is before you answer it'),
      'credit-support': linesOf('R3.', 'Child support, California', 'asking the agency about your case', [
        'California',
      ]),
      'credit-identity': linesOf(
        'R4.',
        'Someone used my name',
        'looking into it, reporting it if you believe it, and freezing your credit',
      ),
      'credit-protect': linesOf(
        'R5.',
        'Protect my name',
        'watching your reports and, if you choose, freezing your credit',
      ),
    }
    for (const id of ROUTE_IDS) {
      expect(wordsOf(routeOf(id)).toSorted(), id).toEqual((expected[id] ?? []).toSorted())
    }
    const firstCollections = 'The CFPB says missed payments and debts sent to collections are listed here.'
    const heldCollections = `${firstCollections} It also says a government agency can report overdue child support, and it can show up here.`
    const dIds = Object.keys(TABLE).filter((id) => /^D\d+$/.test(id) && !['D7', 'D16', 'D19'].includes(id))
    const gIds = Object.keys(TABLE).filter((id) => /^G\d+$/.test(id))
    const readerExpected = [
      ...dIds.flatMap((id) => wAll(id)),
      ...gIds.flatMap((id) => wAll(id)),
      w('E4'),
      confirmed ? heldCollections : firstCollections,
      ...(confirmed ? [w('D19')] : []),
    ]
    expect(wordsOf(readerOf()).toSorted()).toEqual(readerExpected.toSorted())
    expect(wAll('D16')[0]).toBe(heldCollections)
    expect(readerOf().sample.parts[2]?.note === undefined).toBe(!confirmed)
    expect(readerOf().sample.parts[2]?.whatItIs).toBe(confirmed ? heldCollections : firstCollections)
    // The held lines H1 to H9 are not built in other words either.
    const all = CREDIT_IDS.flatMap((id) => everyLine(register.find((r) => r.id === id) ?? {})).join(' ')
    expect(all).not.toMatch(
      /by mail|similar name|Family Code|4007|recovery plan|Department of Child Support|for free, generally/i,
    )
  })

  test("CC10 the chrome strings are the ticket's, word for word", () => {
    expect(creditQuestionWords.heading).toBe(w('K1'))
    expect(creditQuestionWords.label).toBe(w('K2'))
    expect(creditQuestionWords.lead).toBe(w('K3'))
    expect(creditQuestionWords.question).toBe(w('K4'))
    expect(creditQuestionWords.choices).toEqual([
      { id: 'credit-report', label: w('K5'), line: w('K6') },
      { id: 'credit-debt', label: w('K7'), line: w('K8') },
      { id: 'credit-support', label: w('K9'), line: w('K10') },
      { id: 'credit-identity', label: w('K12'), line: w('K13') },
      { id: 'credit-protect', label: w('K14'), line: w('K15') },
    ])
    expect(creditQuestionWords.tagCalifornia).toBe(w('K11'))
    expect(creditQuestionWords.sideHeading).toBe(w('K16'))
    expect(creditQuestionWords.sideLines).toEqual([w('K17'), w('K18'), w('K19')])
    expect(creditQuestionWords.notSureHeading).toBe(w('K20'))
    expect(creditQuestionWords.notSureLine).toBe(w('K21'))
    expect(creditQuestionWords.notSureButton).toBe(w('K22'))
    expect(creditStartWords).toEqual({
      doorLabel: w('S1'),
      doorNote: creditReadsConfirmed ? w('S2') : w('S2b'),
      doorFoot: w('S3'),
      doorTag: w('S4'),
      andMore: w('S5'),
      tab: w('T1'),
      titleQuestion: w('T2'),
      titleRoute: w('T3'),
    })
    expect(creditRouteWords).toEqual({
      stepOf: w('C1'),
      listHeading: w('C2'),
      listNote: w('C3'),
      pickDifferent: w('C4'),
      changeAnswer: w('C5'),
      back: w('C6'),
      next: w('C7'),
      finish: w('C8'),
      officialLabel: w('C9'),
      openNote: w('C10'),
      doneHeading: w('C11'),
      doneLine: w('C12'),
      keepHeading: w('C13'),
      printButton: w('C14'),
      relatedHeading: w('C15'),
      stepsAgainHeading: w('C16'),
    })
    expect(creditPrintWords).toEqual({
      title: w('P1'),
      stepsHeading: w('P2'),
      placesHeading: w('P3'),
      logHeading: w('P4'),
      logColumns: wAll('P5'),
      logNote: w('P6'),
      noAccountNumbers: w('P7'),
      footLine: w('P8'),
      partsHeading: w('P9'),
      unsureHeading: w('P11'),
      unsureColumns: wAll('P12'),
      notesLabel: w('P13'),
    })
    expect(creditReaderWords).toEqual({ lookFor: w('D7') })
    expect(creditStaleWarnings).toEqual({ route: w('E1'), reader: w('E2') })
  })

  test('CC11 a planted record with each fault gives its own problem', () => {
    const report = routeOf('credit-report')
    const only = (change: Partial<CreditRouteRecord>): Register =>
      live.map((record) => (record.id === 'credit-report' ? { ...report, ...change } : record))
    const firstStep = report.steps[0]
    if (firstStep === undefined) throw new Error('no first step')
    const withStep = (change: Partial<typeof firstStep>): Register =>
      only({ steps: [{ ...firstStep, ...change }, ...report.steps.slice(1)] })
    expect(kinds(only({}))).toEqual([])
    expect(kinds([...live, report])).toEqual(['duplicateId'])
    expect(kinds(only({ version: 0 }))).toEqual(['badVersion'])
    expect(kinds(only({ owner: ' ' }))).toEqual(['ownerEmpty'])
    expect(kinds(only({ checked: '2026-02-30' }))).toEqual(['badCheckedDate'])
    expect(
      kinds(only({ links: report.links.map((link) => ({ ...link, url: link.url.replace('https', 'http') })) })),
    ).toEqual(['badUrl', 'badUrl', 'badUrl'])
    expect(kinds(only({ primarySource: 'nowhere' }))).toEqual(['primarySourceMissing'])
    expect(kinds(only({ links: report.links.slice(1) }))).toEqual(['primarySourceMissing', 'linkMissing'])
    expect(kinds(withStep({ lines: ['A line.', ' '] }))).toEqual(['emptyText'])
    expect(kinds(withStep({ sideways: [{ label: 'Go', route: 'credit-nowhere', step: 1 }] }))).toEqual(['badSideways'])
    expect(kinds(withStep({ sideways: [{ label: 'Go', route: 'credit-report', step: 5 }] }))).toEqual(['badSideways'])
    expect(kinds(only({ related: ['credit-nowhere'] }))).toEqual(['badSideways'])
    const missingLink = withStep({ box: { agency: 'A', what: 'B', linkText: 'C', link: 'absent' } })
    expect(kinds(missingLink)).toEqual(['linkMissing'])
  })

  test('CC12 on day 30 no credit record is stale; on day 31 each one that is not withdrawn is', () => {
    const creditProblems = (today: string) => checkContent(today).filter((problem) => CREDIT_IDS.includes(problem.id))
    expect(creditProblems('2027-01-05')).toEqual([])
    const expectedStale = CREDIT_IDS.filter((id) => !(GATED.includes(id) && !confirmed))
    expect(creditProblems('2027-01-06')).toEqual(
      expectedStale.map((id) => ({ kind: 'stale', id, checked: CHECKED, daysOld: 31 })),
    )
    expect(checkContent('2027-01-06', live).filter((problem) => CREDIT_IDS.includes(problem.id))).toHaveLength(6)
    const withdrawn = register.map((record) =>
      CREDIT_IDS.includes(record.id) ? { ...record, withdrawn: true } : record,
    )
    expect(
      checkContent('2027-01-06', withdrawn as Register).filter((problem) => CREDIT_IDS.includes(problem.id)),
    ).toEqual([])
  })
})

describe("the owner's gate, row CG1", () => {
  test('CG1 the two gated routes are withdrawn and the two held reader lines are absent until the owner reads confirm them', () => {
    expect(routeOf('credit-debt').withdrawn).toBe(!confirmed)
    expect(routeOf('credit-support').withdrawn).toBe(!confirmed)
    expect(creditChoices('2026-12-07').map((choice) => choice.id)).toEqual(
      confirmed
        ? ['credit-report', 'credit-debt', 'credit-support', 'credit-identity', 'credit-protect']
        : ['credit-report', 'credit-identity', 'credit-protect'],
    )
    const view = creditRoute('credit-debt', '2026-12-07')
    expect(shapeOf(view)).toBe(confirmed ? 'ready' : 'withdrawn')
    const reader = creditReader('2026-12-07')
    if (reader === null || !('sample' in reader)) throw new Error('the reader is not ready')
    const text = JSON.stringify(reader.sample)
    expect(text.includes('overdue child support')).toBe(confirmed)
    expect(text.includes('time limit for legal action')).toBe(confirmed)
  })
})

describe('the views', () => {
  test('CV1 creditChoices lists the five choices in the order of the question, the child support one tagged California', () => {
    expect(creditChoices('2026-12-07', live)).toEqual([
      { id: 'credit-report', label: w('K5'), line: w('K6'), tag: null },
      { id: 'credit-debt', label: w('K7'), line: w('K8'), tag: null },
      { id: 'credit-support', label: w('K9'), line: w('K10'), tag: 'California' },
      { id: 'credit-identity', label: w('K12'), line: w('K13'), tag: null },
      { id: 'credit-protect', label: w('K14'), line: w('K15'), tag: null },
    ])
  })

  test('CV2 a withdrawn route is not a choice and a stale route still is', () => {
    const withoutDebt = planted({ 'credit-debt': { withdrawn: true } })
    expect(creditChoices('2026-12-07', withoutDebt).map((choice) => choice.id)).toEqual([
      'credit-report',
      'credit-support',
      'credit-identity',
      'credit-protect',
    ])
    expect(creditChoices('2027-03-01', live)).toHaveLength(5)
  })

  test('CV3 a route on day 30 is ready, with four steps and the checked line', () => {
    const view = readyOf(creditRoute('credit-report', '2027-01-05'))
    expect(view.steps).toHaveLength(4)
    expect(view.head.checkedLine).toBe('Official sources checked December 6 2026.')
    expect(view.head.title).toBe('See my credit report')
  })

  test('CV4 a route on day 31 shows the warning and the sources, the primary source first', () => {
    const view = staleOf(creditRoute('credit-report', '2027-01-06'))
    expect(view.warning).toBe(
      'The steps for this route were last checked on December 6 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
    )
    expect(view.sourceIndex.map((link) => link.id)).toEqual([
      'cfpb-free-reports',
      'annualcreditreport',
      'ftc-freezes-alerts',
    ])
    expect('steps' in view).toBe(false)
  })

  test('CV5 a clock that cannot be read counts as stale', () => {
    expect(shapeOf(creditRoute('credit-report', '', live))).toBe('stale')
    expect(readerShape(creditReader(''))).toBe('stale')
  })

  test('CV6 and CV10 a stale reader makes steps 3 and 4 hold its warning while steps 1 and 2 are ready', () => {
    const oldReader = planted({ 'credit-reader': { checked: '2026-11-01' } })
    const view = readyOf(creditRoute('credit-report', '2026-12-07', oldReader))
    expect(view.steps.map((step) => step.kind)).toEqual(['text', 'text', 'reader', 'words'])
    const warning =
      'The sample report and the words were last checked on November 1 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.'
    for (const step of view.steps.slice(2)) {
      if (step.kind === 'text') throw new Error('a text step')
      expect(step.reader).toEqual({
        view: 'staleFallback',
        warning,
        sourceIndex: readerOf().links.map((link) => ({ id: link.id, label: link.label, url: link.url })),
      })
    }
    const reader = creditReader('2026-12-07', oldReader)
    expect(reader !== null && 'warning' in reader ? reader.warning : null).toBe(warning)
  })

  test('CV7 a withdrawn route shows the notice and the sources', () => {
    const view = withdrawnOf(
      creditRoute('credit-identity', '2026-12-07', planted({ 'credit-identity': { withdrawn: true } })),
    )
    expect(view.notice).toBe('This route is closed to new use on this site. The official sources are listed below.')
    expect(view.sourceIndex.map((link) => link.id)).toEqual([
      'ftc-report-identity-theft',
      'identitytheft-gov',
      'ftc-freezes-alerts',
      'cfpb-key-terms',
    ])
    for (const id of GATED) expect(shapeOf(creditRoute(id, '2026-12-07'))).toBe(confirmed ? 'ready' : 'withdrawn')
  })

  test('CV8 an id that is not a credit route gives null', () => {
    expect(creditRoute('no-such-id', '2026-12-07')).toBeNull()
    expect(creditRoute('credit-reader', '2026-12-07')).toBeNull()
  })

  test('CV9 a food route id gives null', () => {
    expect(creditRoute('california', '2026-12-07')).toBeNull()
    expect(creditRoute('somewhere-else', '2026-12-07')).toBeNull()
  })

  test('CV12 a withdrawn route is offered nowhere: not a choice, a sideways button, a prompt or a related route', () => {
    for (const gone of ['credit-report', 'credit-identity']) {
      const list = planted({ [gone]: { withdrawn: true } })
      expect(creditChoices('2026-12-07', list).map((choice) => choice.id)).not.toContain(gone)
      for (const record of creditRecords(list).filter((other) => other.id !== gone)) {
        const view = readyOf(creditRoute(record.id, '2026-12-07', list))
        expect(
          view.related.map((go) => go.route),
          record.id,
        ).not.toContain(gone)
        for (const step of view.steps) {
          expect(step.sideways.map((go) => go.route)).not.toContain(gone)
          if (step.sideways.length === 0) expect(step.prompt).toBeNull()
        }
      }
    }
    const noIdentity = readyOf(
      creditRoute('credit-debt', '2026-12-07', planted({ 'credit-identity': { withdrawn: true } })),
    )
    expect(noIdentity.steps[3]?.prompt).toBeNull()
    expect(noIdentity.steps[3]?.sideways).toEqual([])
    expect(noIdentity.related.map((go) => go.route)).toEqual(['credit-report'])
    const stale = planted({ 'credit-report': { checked: '2026-10-01' } })
    const target = readyOf(creditRoute('credit-identity', '2026-12-07', stale))
    expect(target.steps[0]?.sideways.map((go) => go.route)).toEqual(['credit-report'])
    expect(shapeOf(creditRoute('credit-report', '2026-12-07', stale))).toBe('stale')
    const none = planted(Object.fromEntries(ROUTE_IDS.map((id) => [id, { withdrawn: true }])))
    expect(creditChoices('2026-12-07', none)).toEqual([])
  })

  test('CV12 each sideways button, prompt and related route of a live route is as the ticket lists it', () => {
    const view = readyOf(creditRoute('credit-report', '2026-12-07', live))
    expect(view.steps[3]).toMatchObject({
      kind: 'words',
      prompt: w('R1.4p'),
      sideways: [
        { label: w('R1.4b1'), route: 'credit-debt', step: 1 },
        { label: w('R1.4b2'), route: 'credit-identity', step: 1 },
      ],
    })
    const relatedOf = (id: string): string[] => {
      const found = readyOf(creditRoute(id, '2026-12-07', live))
      return found.related.map((go) => go.route)
    }
    expect(ROUTE_IDS.map(relatedOf)).toEqual([
      ['credit-debt', 'credit-identity'],
      ['credit-report', 'credit-identity'],
      ['credit-report', 'credit-debt'],
      ['credit-report', 'credit-protect'],
      ['credit-report', 'credit-identity'],
    ])
  })

  test('CV11 the food views are as they were and list no credit id', () => {
    expect(routes('2026-12-07').map((choice) => choice.id)).toEqual(['california', 'somewhere-else'])
    const california = route('california', '2026-12-07')
    expect(california).toMatchObject({ view: 'maintained' })
    expect(route('credit-report', '2026-12-07')).toBeNull()
    const food = register.filter((record): record is RouteRecord => record.kind === 'route')
    expect(food.map((record) => record.id)).toEqual(['california', 'somewhere-else'])
  })
})

const filled = (text: string): string =>
  text
    .replaceAll('{n}', '2')
    .replaceAll('{total}', '4')
    .replaceAll('{heading}', 'Ask for all three')
    .replaceAll('{what}', 'getting and reading your free reports')
    .replaceAll('{date}', 'December 6 2026')

describe('the chrome and the banned phrases', () => {
  const chrome = [
    creditQuestionWords,
    creditStartWords,
    creditRouteWords,
    creditPrintWords,
    creditReaderWords,
    creditStaleWarnings,
  ]
  const chromeLines = chrome.flatMap((group) => wordsOf(group).map((text) => filled(text)))

  test('CB1 findBannedPhrases finds nothing in any line of the six records or the chrome', () => {
    const lines = [
      ...CREDIT_IDS.flatMap((id) => everyLine(register.find((record) => record.id === id) ?? {})),
      ...chromeLines,
    ]
    expect(lines.length).toBeGreaterThan(200)
    for (const line of lines) expect(findBannedPhrases(line), line).toEqual([])
    // The held lines of the reader are held until the owner reads them, and must pass too when they are let in.
    for (const id of ['D16', 'D19']) expect(findBannedPhrases(w(id)), id).toEqual([])
  })

  test('CB2 the chrome holds only the five placeholders, and a view fills each one it uses', () => {
    const marks = new Set(chrome.flatMap((group) => wordsOf(group)).flatMap((text) => text.match(/\{[a-z]+\}/g) ?? []))
    expect([...marks].toSorted()).toEqual(['{date}', '{heading}', '{n}', '{total}', '{what}'])
    const stale = staleOf(creditRoute('credit-report', '2027-01-06'))
    expect(stale.warning).not.toMatch(/[{}]/)
    const reader = creditReader('2027-01-06')
    if (reader === null || !('warning' in reader)) throw new Error('not stale')
    expect(reader.warning).not.toMatch(/[{}]/)
  })

  test('CB3 the working name appears in no record and no chrome string', () => {
    const all = [
      ...CREDIT_IDS.flatMap((id) => everyLine(register.find((record) => record.id === id) ?? {})),
      ...chromeLines,
    ]
    for (const line of all) expect(line.toLowerCase(), line).not.toContain(name.toLowerCase())
  })
})
