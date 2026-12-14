// src/ui/wren/wren-guide-knowledge.ts
// Scripted local guide knowledge backing Wren's Q&A across Release Card, ATM fees, Bank accounts,
// Spending plan, Food & benefits, Hardship calls, Credit reports, Child support, and Human help.
// Pure lookup: no network, no storage, no model, and never overrides safety refusals (OO1-OO4).
import { toForecastInput, type Session } from '../../packages/domain'
import type { ScreenId } from '../shell/screen-ids'
import { MAX_QUESTION, plain } from './match'
import type { WrenScreen } from './targets'
import type { ClarifyChoice, LocalWrenMatch } from './wren-clarify'

// Action codes: 'cg' card-guide, 'cb' card-bill, 'bk' bank, 'rt' routes, 'cr' credit,
// 'en' enter, 'cl' clear, 'cn' continue, 'rc' record, 'pl' plan-or-enter, '211' human-help.
type Act = 'cg' | 'cb' | 'bk' | 'rt' | 'cr' | 'en' | 'cl' | 'cn' | 'rc' | 'pl' | '211'
type Row = readonly [head: string, body: string, spec: string, broad: string, scr?: string, acts?: readonly Act[]]

const TYPOS: Readonly<Record<string, string>> = {
  hlp: 'help',
  needa: 'need',
  housin: 'housing',
  payed: 'paid',
  spnd: 'spend',
  crad: 'card',
  cadr: 'card',
  wit: 'with',
  recive: 'receive',
  wats: 'whats',
  fone: 'phone',
  atmfees: 'atm fees',
  balnce: 'balance',
  bal: 'balance',
  chk: 'check',
  paychk: 'paycheck',
  recieved: 'received',
  recieve: 'receive',
  grocerys: 'groceries',
  benifits: 'benefits',
  forbarance: 'forbearance',
  forbearence: 'forbearance',
  finacial: 'financial',
  counselling: 'counseling',
  atms: 'atm',
}

const ROWS: readonly Row[] = [
  [
    'How to check your card balance',
    'Look on the back of your release card for the help number and ask how to check your balance for free. The card shown in this guide is an example.',
    'check my card balance|how much is on my card|back of the card|balance on card',
    'card balance|prepaid card balance|check card balance|release card balance',
    'card-guide enter',
    ['cg'],
  ],
  [
    'Release card vs. credit card',
    'A release card holds money given to you. A credit card lets you borrow money you have to repay. Lower payments and payment pauses apply to credit card bills, not release cards.',
    'which kind of card|credit vs release|release card vs credit card|card types|different cards',
    'kind of card|release or credit|is this for my release card',
    'card-guide card-bill',
    ['cg', 'cb'],
  ],
  [
    'Why there are two ATM fees',
    'The card company and the ATM owner can each charge a fee. Check your fee list and the ATM screen first. Taking out cash moves money from your card into your hand — only the fees reduce your total.',
    'two atm fees|why are there two atm fees|two fees|atm owner fee|card company fee|atm fees|atm fee',
    'take out cash|withdraw cash|atm math|cash withdrawal twice|did i spend the cash',
    'card-guide enter',
    ['cg'],
  ],
  [
    'Where to add card fees',
    'Open Release card, choose Fees, then enter your own fees. Your spending plan uses the same list so each fee counts once. Leave an unknown fee blank; use 0 only if free.',
    'add my card fees|card fees|fee list|fee schedule|enter my fees|plan my fees|unknown atm fee|not sure of fee',
    'where do i add fees|find fees|my card fees',
    'card-guide enter picture',
    ['cg'],
  ],
  [
    'How to pay less in fees',
    'Before using a release card, ask how to check your balance and get your money for free. Check both the card company fee and any ATM owner fee before withdrawing cash.',
    'pay less in fees|avoid fees|free atm|no fees|free withdrawal|without a fee|for free',
    'avoid fee|cheaper|less in fees|free of charge',
    'card-guide',
    ['cg'],
  ],
  [
    'Remembering fees for later',
    'You can enter the ATM fees you know now and decide how much cash to take later. Fees count only when you plan a charge or withdrawal.',
    'decide later|remember fees|remember these fees|atm rates',
    'how much cash to take later|decide how much cash',
    'card-guide',
    ['cg'],
  ],
  [
    'Per-purchase card fees',
    'Enter just the card fee for each purchase and how many purchases you expect. List what you buy separately under daily costs or bills.',
    'per purchase|transaction fee|swipe fee|purchase fee|include what i bought',
    'fee for each purchase|card swipe',
    'card-guide',
  ],
  [
    'Maintenance fees',
    'A maintenance fee is a recurring charge for keeping a card open. Check your fee list for when it starts and how often it repeats, and enter only expected charges.',
    'maintenance fee|monthly card fee|weekly card fee|account fee|recurring fee',
    'maintenance|keeping the card open',
    'card-guide bank',
  ],
  [
    'If a fee already came out',
    'If your current card balance already reflects a fee, skip adding it again so it is not subtracted twice.',
    'fee already paid|fee already came out|already charged|paid a fee',
    'fee already|charged already',
    'card-guide enter',
  ],
  [
    'When a mailed check counts',
    'Count a mailed balance check or refund only once you have cashed it or can spend the money. Update your card balance too so each dollar counts once.',
    'check in the mail|mailed check|count a check as cash|money back|cash out my card',
    'cash a check|mailed balance|refund check|cashout',
    'card-guide enter',
    ['cg'],
  ],
  [
    'Getting help with your PIN',
    'A PIN is secret — never type it into this site. Check your paperwork or call the official number on your card to set or reset it. No phone? Ask a library or community worker for a phone.',
    'forgot pin|no pin|pin without phone|reset my pin|set my pin|know my pin',
    'pin',
    'card-guide',
    ['cg'],
  ],
  [
    'If your card is lost or missing',
    'Contact the card company right away using the number on your paperwork or official site to block the card, check charges, and ask about a replacement. Leave a missing card out of usable money.',
    'lost card|stolen card|missing card|lost my card|cant find my card|release card is missing',
    'card is missing|card was stolen|replace my card',
    'card-guide enter',
    ['cg'],
  ],
  [
    'Moving card money to a bank',
    'Ask the card company if it can transfer your balance to a bank or credit union, what it costs, and when you can spend it. Update your balances only after the move clears.',
    'move money to a bank|move the money to my bank|bank transfer|transfer to my bank',
    'transfer off the card|credit union transfer|move it to a bank',
    'card-guide bank',
    ['bk'],
  ],
  [
    'Do you need a bank account?',
    'You can use this guide without a bank account. If you want to open one, compare monthly and ATM fees and ask which IDs or documents the bank accepts.',
    'do i need a bank account|open a bank account|open an account|bank documents|bank fees',
    'before opening a bank account|credit union|what to bring to the bank',
    'bank card-guide',
    ['bk'],
  ],
  [
    'If a bank turned you down',
    'Ask why, then ask: “Is there another account I can apply for? What does it cost?” If they used a checking account report, ask which company made it and how to get a copy.',
    'bank turned me down|turned me down|denied a checking account|bank said no|couldnt open an account|cant open a bank',
    'checking account report|chexsystems|refused an account|rejected by a bank',
    'bank',
    ['bk'],
  ],
  [
    'Opening an account without a permanent address',
    'Ask the bank or credit union what it accepts. Try: “I don’t have a permanent address. What can I use to show where I’m staying? Can I use a separate mailing address?”',
    'bank without address|account without a permanent address|without a permanent address',
    'permanent address|separate mailing address|temporary address|staying with someone',
    'bank routes food',
    ['bk'],
  ],
  [
    'If you already spent some today',
    'Update your cash or account balance to what you have right now, and enter only what is still left to spend today so today’s costs are not counted twice.',
    'already spent some today|already spent today|spent some today|daily cost twice',
    'spent today|spent already',
    'enter picture update',
    ['pl'],
  ],
  [
    'Why there are two pay dates',
    '“Pay expected” is when money should arrive. “Pay available” is when you can spend it. Only “With pay” adds expected pay, starting on the day it can be used.',
    'two pay dates|pay available|when can i spend my pay|when can i use my pay|usable date',
    'two dates for pay|arrive vs usable|pay timing',
    'enter picture',
    ['pl'],
  ],
  [
    'With pay vs. Without pay',
    '“Without pay” counts only money you already have. “With pay” adds expected cash or direct deposit into a counted bank account on its usable date. If pay is uncertain, check “Without pay” first.',
    'with pay|without pay|both forecasts|compare pay|pay not showing|why isnt my pay included',
    'compare calendars|expected income not counted',
    'picture enter',
    ['pl'],
  ],
  [
    'What take-home pay means',
    'Enter what you expect after taxes and deductions for one payment. Leave an unknown amount blank — it stays listed without entering your totals.',
    'take home pay|take home|net pay|after taxes|unknown pay amount|leave the pay amount blank',
    'how much pay to enter|pay amount blank',
    'enter guided',
  ],
  [
    'Pending payments and paper checks',
    'Pending deposits and paper checks stay out of usable totals until the money clears and you can spend it. Then record only the usable amount with “I got paid.”',
    'pending payment|pending pay|pending deposit|check on hold|paper check|cash my check|cant cash my check',
    'on hold|uncashed check|check funds|check expected',
    'enter picture',
    ['pl'],
  ],
  [
    'If expected pay never arrives',
    'Check “Without pay” to plan using money you already have. Update or remove expected pay anytime under Expected pay.',
    'never get paid|never pay me|never see the money|if it never comes',
    'what if pay doesnt come|pay never arrives',
    'picture enter',
  ],
  [
    'Why there are two amounts',
    'Today shows usable money minus today’s listed costs. The calendar shows what could be left on later dates. Switching to “With pay” changes only the daily estimate, never today’s usable total.',
    'why are there two amounts|why two amounts|two balances|two numbers|two totals',
    'today vs calendar',
    'picture',
  ],
  [
    'Avoid counting money twice',
    'When recording pay you received, choose “Yes” if your balance already went up, or “No, add it” if your balance still shows the older amount.',
    'already in my balance|count twice|double count|already included in my balance',
    'counted twice|add it to my balance',
    'picture enter',
  ],
  [
    'Checking whether pay arrived',
    'This site cannot see your bank account or card. Check your balance directly; leave pending or unsure pay under Expected pay until you can spend it.',
    'did my pay arrive|has my pay arrived|did i get paid|did i get my paycheck',
    'did my check clear|is my pay in',
    'picture',
  ],
  [
    'Adding a bill that repeats',
    'Under Bills & other expenses, choose how often the bill repeats (daily, weekly, every two weeks, or monthly) and enter one payment and its first due date.',
    'repeating cost|bill that repeats|recurring|monthly bill|every two weeks',
    'repeat|repeats|weekly bill|how often',
    'enter picture',
    ['en'],
  ],
  [
    'If you already paid a bill',
    'If your balance already reflects a bill you paid, mark it paid in Review bills or remove it so it is not subtracted twice.',
    'paid a bill already|already paid a bill|paid bill|bills paid|mark a bill paid|drop a bill',
    'review bills|paid already',
    'picture enter',
    ['pl'],
  ],
  [
    'Estimating daily costs',
    'Think about one typical day of meals, rides, and basics, skipping anything listed as a bill. Leave it unknown if unsure — this site never defaults an unknown cost to $0.',
    'estimate daily costs|how much per day|everyday costs|food and rides',
    'daily costs|daily spending|meals and rides',
    'enter guided',
    ['en'],
  ],
  [
    'Checking upcoming bills and tomorrow',
    'Open Money by day on your plan and select any date to see starting balance, bills due, and what is left. “Without pay” leaves out money not yet received.',
    'what bill is due next|due next|whats left after all my bills|whats due tomorrow|what about tomorrow',
    'next bill|after my bills|after all bills|tomorrow|calendar numbers',
    'picture enter',
    ['pl'],
  ],
  [
    'What to check on the form',
    'Check only the lines that fit you — each box opens fields for that item. If you only have cash right now, start with Cash and add other lines later.',
    'what should i check|what do i check|what do i choose',
    'checklist boxes|fill out the form',
    'enter',
  ],
  [
    'What a payment pause is',
    'A payment pause (forbearance) means the card company agrees to let you pay later. Ask about fees, interest, and restart dates. Your original minimum stays due until confirmed.',
    'payment pause|forbearance|pause payments|pay later',
    'pause my payment|pause my bill',
    'card-bill',
    ['cb'],
  ],
  [
    'While you wait for a decision',
    'Keep the original payment and due date in your plan until the company confirms a new amount and start date. A promise to review or call back is not confirmation.',
    'skip a payment while i wait|skip payment|waiting for a decision|called me back|when do i change the payment',
    'original payment|still waiting|confirmed new amount|when do i change',
    'card-bill picture',
    ['cb'],
  ],
  [
    'Finding food without a phone or ride',
    'Open Food today and enter your ZIP on the food bank finder for walk-up hours or delivery, or ask a public library desk, shelter, or community worker to call 211 with you.',
    'food without a phone|no phone food|food without a ride|meal delivery|no phone or ride',
    'cant call for food|no ride to pantry',
    'routes food',
    ['rt', '211'],
  ],
  [
    'If you cannot make a call',
    'If you have internet, open “You’re not alone” to visit 211.org online, or ask a public library desk or community worker to look up local addresses and hours with you.',
    'what if i cant call|cant call|no phone|no service|no ride|no transportation',
    'without a phone|dont have a phone',
    '',
    ['211'],
  ],
  [
    'Food benefits without a permanent address',
    'You can ask your local office about applying for SNAP or CalFresh without a permanent address. Ask: “Where can I get mail about my application?” Only the agency decides eligibility and timing.',
    'food benefits without a permanent address|snap without an address|food benefits without an address',
    'apply for food without an address|calfresh without address',
    'routes food',
    ['rt'],
  ],
  [
    'Help with rent, utilities, or bills',
    'Open Food & financial help and choose Bill help, or dial or text 211 to ask about local utility and rent programs. For credit card bills, you can prepare a hardship script here.',
    'help with bills|bill help|rent help|utility help|help paying bills|help paying rent|cant pay rent|cant afford rent|cant make rent|rent assistance|lights shut off|help with utilities',
    'financial help|financial assistance|pay my bills|pay my rent',
    'routes picture',
    ['rt', '211'],
  ],
  [
    'Documents you may be asked for',
    'Under Food benefits, open “What proof you may be asked for.” Missing a document? You can still start an application and ask what backup proof the agency accepts. Never upload documents here.',
    'what documents might i need|missing documents|no pay stub|what proof',
    'documents|paperwork|proof|what to bring',
    'routes food',
    ['rt'],
  ],
  [
    'Who counts in your household',
    'Food benefit programs generally look at people living together who buy and prepare meals together. If unsure, ask your local agency — only the agency decides.',
    'who counts in my household|who should i count|how many people',
    'household|who do i count|roommate',
    'routes food',
    ['rt'],
  ],
  [
    'What “before taxes” means',
    '“Before taxes” (gross income) is earnings before taxes or deductions come out. It can be higher than take-home pay.',
    'before taxes|gross income|what does before taxes mean',
    'gross',
    'routes food',
  ],
  [
    'If you do not have ID',
    'Ask the office or bank which backup documents or release paperwork they accept before traveling. For local ID replacement help, dial or text 211.',
    'no id|dont have an id|dont have id|lost my id|need id|replace my id',
    'identification|missing id',
    '',
    ['211'],
  ],
  [
    'Talking to a real person (211)',
    'In the U.S., dial or text 211 to ask about local food, shelter, housing, ID replacement, or bill help. You do not have to explain your whole story.',
    'talk to a person|talk to someone|real people|find help|somewhere to sleep|nowhere to stay|place to stay|sleep tonight',
    '211|human|housing|shelter|homeless|caseworker|case worker|out of money|no money',
    '',
    ['211'],
  ],
  [
    'Free financial planning and fiduciary advisors',
    'A fiduciary has a duty to put your interests first. Ask any advisor: “Are you a fiduciary for this advice?” and “What does this cost in writing?” Ask 211 or a library about free nonprofit coaching.',
    'fiduciary|financial advisor|financial adviser|free financial planning|free planning|money coach|credit counseling|credit counselor',
    'advisor|adviser|cfp|financial planner|free advisor|free advice',
    '',
    ['211'],
  ],
  [
    'What “30” means on a credit report',
    'In the sample report, “30” means that month’s payment was reported 30 days late and “OK” means up to date. Your own report may use other marks — check its key.',
    'what does 30 mean|30 mean|30 days late|what does ok mean|ok on my report|report codes',
    'late mark|payment history|late payment',
    'credit credit-route',
    ['cr'],
  ],
  [
    'Why a credit report balance looks different',
    'Check the date next to the reported balance — the lender may have sent it before your latest payment. Compare it with a statement from the same month.',
    'balance wrong|balance different|why is the balance different|reported balance|balance on my report',
    'report balance|last updated',
    'credit credit-route',
    ['cr'],
  ],
  [
    'If a name or address is wrong on your report',
    'Compare every name and address on your report with your records, mark mistakes, and ask the credit bureau to correct them. Never type your real address here.',
    'address is wrong|wrong address|wrong name|my name is wrong',
    'addresses on my report|wrong personal information',
    'credit credit-route',
    ['cr'],
  ],
  [
    'Where to get a free credit report',
    'The CFPB points to AnnualCreditReport.com as the official service authorized by law for free Equifax, Experian, and TransUnion reports. Give private details only to the official service.',
    'free credit report|get a free report|annualcreditreport|get my credit report|request a report',
    'free report|check my credit|get my report|get a report',
    'credit credit-route',
    ['cr'],
  ],
  [
    'Credit report vs. credit score',
    'Your credit report lists your accounts and payment history. A credit score is a number calculated from information in a report. Start by checking the report for errors.',
    'credit score|fico|same as a credit score',
    'score',
    'credit credit-route',
    ['cr'],
  ],
  [
    'Checking child support records',
    'Ask your state child support agency for a payment history and compare it with your receipts. If support built up while you were away, ask how to request a review. This site cannot tell you what you owe.',
    'child support|childsupport|support payment|support payments|child support arrears|back child support',
    'agency payment history|missing support payment',
    'credit credit-route',
    ['cr'],
  ],
  [
    'Leaving a shared device',
    'Print or copy what you need on paper, keep browser saving off, and choose “Clear entries” before leaving. Clearing this tab does not delete files already on a shared device.',
    'shared computer|shared device|library computer|borrowed phone|leave a shared',
    'public computer|clear before leaving',
    '',
    ['cl'],
  ],
  [
    'If you forgot your passphrase',
    'This site cannot recover a passphrase. If your plan is still open, print or copy it by hand now. If locked, look for an earlier sheet or QR code and keep the locked copy in case you remember.',
    'forgot my passphrase|forgot passphrase|forgot password|forgot my password|forgot the words',
    'lost my passphrase|cant unlock',
    '',
    ['cn'],
  ],
  [
    'Leaving the fictional example',
    'Choose “Start my own plan” on the plan screen, or open Clear entries to start fresh with your own numbers.',
    'leave the example|exit example|my real numbers|own plan',
    'stop example|start my own plan',
    'picture examples start',
    ['en'],
  ],
  [
    'Keeping track of outside steps',
    'This site never sends applications or calls for you. Use “Record what happened” to note a date, confirmation number, or next step — leaving out private numbers.',
    'confirmation number|application notes|did i send an application|what can i put in my notes',
    'write down a reminder|keep notes',
    '',
    ['rc'],
  ],
]

const ACT_MAP: Readonly<Record<Exclude<Act, '211' | 'pl'>, { label: string; to: ScreenId }>> = {
  cg: { label: 'Open Release Card guide', to: 'card-guide' },
  cb: { label: 'Lower my credit card payment', to: 'card-bill' },
  bk: { label: 'Explore bank accounts', to: 'bank' },
  rt: { label: 'Open Food & financial help', to: 'routes' },
  cr: { label: 'Open Credit & identity', to: 'credit' },
  en: { label: 'Enter money and costs', to: 'enter' },
  cl: { label: 'Clear my work', to: 'clear' },
  cn: { label: 'Continue my work', to: 'continue' },
  rc: { label: 'Record what happened', to: 'record' },
}

function normQuery(raw: string): string {
  const cleaned = plain(raw.slice(0, MAX_QUESTION))
  if (cleaned === '') return ''
  return cleaned
    .split(' ')
    .map((w) => (Object.hasOwn(TYPOS, w) ? (TYPOS[w] ?? w) : w))
    .join(' ')
}

function toReply(row: Row, session: Session): LocalWrenMatch {
  const [heading, body, , , , acts] = row
  const hasPlan = toForecastInput(session) !== null
  const choices: ClarifyChoice[] | undefined = acts?.map((code) => {
    if (code === '211') return { label: 'People who can help (211)', action: { kind: 'openHumanHelp' } }
    if (code === 'pl') {
      return {
        label: hasPlan ? 'Open my spending plan' : 'Enter my balances',
        action: { kind: 'navigate', to: hasPlan ? 'picture' : 'enter' },
      }
    }
    const target = ACT_MAP[code]
    return { label: target.label, action: { kind: 'navigate', to: target.to } }
  })
  return { kind: 'local', heading, lines: [body], ...(choices === undefined ? {} : { choices }) }
}

function matchRows(typed: string, screen: WrenScreen, session: Session, specificOnly: boolean): LocalWrenMatch | null {
  const norm = normQuery(typed)
  if (norm === '') return null
  const padded = ` ${norm} `
  let best: { row: Row; score: number } | null = null
  for (const row of ROWS) {
    const phrases = (specificOnly ? row[2] : `${row[2]}|${row[3]}`).split('|').filter(Boolean)
    let score = 0
    for (const phrase of phrases) {
      if (padded.includes(` ${phrase} `)) score = Math.max(score, (specificOnly ? 10 : 5) + phrase.length)
    }
    if (score === 0) continue
    if (row[4]?.split(' ').includes(screen) === true) score += 2
    if (best === null || score > best.score) best = { row, score }
  }
  return best === null ? null : toReply(best.row, session)
}

/** High-precision guide topics without a pinned ticket-58 Entry. Caller must check guardFor(typed) === null first. */
export function matchSpecificGuideTopic(typed: string, screen: WrenScreen, session: Session): LocalWrenMatch | null {
  return matchRows(typed, screen, session, true)
}

/** Broad fallback across every prototype guide topic when pinned ticket-58 Entries return no match. */
export function matchGuideKnowledge(typed: string, screen: WrenScreen, session: Session): LocalWrenMatch | null {
  return matchRows(typed, screen, session, false)
}

export const GUIDE_KNOWLEDGE_COUNT = ROWS.length
