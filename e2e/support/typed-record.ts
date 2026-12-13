// e2e/support/typed-record.ts
// Types one record through the Record what happened screen, by role and name.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { dateControl, pickDate, pickOption, selectControl } from './entry-count.ts'

/** How a reported fact's day is answered. A plan day is the option text, such as `Day 2, Wed Dec 2`. */
export type DayAnswer = 'unknown' | { day: string } | { typed: string }
type Kind = 'assistance' | 'card'
export type RecordSpec = {
  subject: Kind
  /** The label of the place, such as `California`. Assistance only. */
  place?: string
  /** The label of the channel, such as `Online`. Assistance only. */
  channel?: string
  started?: DayAnswer
  submitted?: DayAnswer
  evidence?: boolean
  verification?: DayAnswer
  response?: DayAnswer
  responseKind?: string
  issued?: 'Yes' | 'No' | "I don't know"
  usable?: 'Yes' | 'No' | "I don't know"
  access?: 'Available' | 'Not available' | "I don't know"
  note?: string
}

export const SUBJECT_LABEL: Record<Kind, string> = {
  assistance: 'Applying for help from an agency',
  card: 'Getting my release card balance back',
}
const LEGENDS = {
  started: { assistance: 'Did I start it?', card: 'Did I start asking for my card balance?' },
  submitted: { assistance: 'Did I submit it or hand it in?', card: 'Did I send the request?' },
  evidence: { assistance: 'Do I hold something that shows it?', card: 'Do I hold something that shows it?' },
  verification: {
    assistance: 'Did the agency ask me for proof or more information?',
    card: 'Did the card company ask me for proof or more information?',
  },
  response: { assistance: 'Did I get an answer?', card: 'Did I get an answer?' },
  issued: { assistance: 'Has the benefit been issued?', card: 'Has a check or transfer been issued?' },
  usable: { assistance: 'Can I use it now?', card: 'Can I use the money now?' },
}
const DAY_LABELS = {
  started: ['Day I started', 'Date I started'],
  submitted: ['Day I submitted or handed it in', 'Date I submitted or handed it in'],
  verification: ['Day they asked', 'Date they asked'],
  response: ['Day I got the answer', 'Date I got the answer'],
} as const

export const radios = (page: Page, legend: string) => page.getByRole('radiogroup', { name: legend, exact: true })
export const choose = (page: Page, legend: string, label: string) =>
  radios(page, legend).getByRole('radio', { name: label, exact: true }).check()

/** Answers one fact: Yes, then its day. With no plan the day is `I know the date` and a typed date. */
async function answerFact(page: Page, key: keyof typeof DAY_LABELS, kind: Kind, answer: DayAnswer): Promise<void> {
  await choose(page, LEGENDS[key][kind], 'Yes')
  const [dayLabel, dateLabel] = DAY_LABELS[key]
  const dayList = selectControl(page, dayLabel)
  const planned = (await dayList.count()) > 0
  if (answer === 'unknown') {
    if (planned) await pickOption(dayList, 'Date not known')
    else await choose(page, dayLabel, 'Date not known')
    return
  }
  if ('day' in answer) {
    await pickOption(dayList, answer.day)
    return
  }
  if (planned) await pickOption(dayList, 'A date outside the plan')
  else await choose(page, dayLabel, 'I know the date')
  await pickDate(dateControl(page, dateLabel), answer.typed)
}

/** Fills the form from the first field to the note. It does not press Write this record down. */
export async function typeRecord(page: Page, spec: RecordSpec): Promise<void> {
  const { subject: kind } = spec
  await choose(page, 'What is this about?', SUBJECT_LABEL[kind])
  if (kind === 'assistance') {
    if (spec.place !== undefined) await choose(page, 'Which place?', spec.place)
    if (spec.channel !== undefined) await choose(page, 'How did I do it?', spec.channel)
  }
  if (spec.started !== undefined) await answerFact(page, 'started', kind, spec.started)
  if (spec.submitted !== undefined) await answerFact(page, 'submitted', kind, spec.submitted)
  if (spec.evidence === true) await choose(page, LEGENDS.evidence[kind], 'Yes')
  if (spec.verification !== undefined) await answerFact(page, 'verification', kind, spec.verification)
  if (spec.response !== undefined) await answerFact(page, 'response', kind, spec.response)
  if (spec.responseKind !== undefined) await choose(page, 'What did the answer say?', spec.responseKind)
  if (spec.issued !== undefined) await choose(page, LEGENDS.issued[kind], spec.issued)
  if (spec.usable !== undefined) await choose(page, LEGENDS.usable[kind], spec.usable)
  if (spec.access !== undefined) await choose(page, 'Can the card be used today?', spec.access)
  if (spec.note !== undefined) await page.getByLabel('Note (optional)', { exact: true }).fill(spec.note)
}

/** Types the record and presses Write this record down, then waits for the line `Record <n> saved.`. */
export async function saveRecord(page: Page, spec: RecordSpec, n: number): Promise<void> {
  await typeRecord(page, spec)
  await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
  await expect(page.locator('main output')).toHaveText(`Record ${n} saved.`)
}

/** The two example records of the I/O table: the help record and the card record. */
export const HELP_RECORD: RecordSpec = {
  subject: 'assistance',
  place: 'California',
  channel: 'Online',
  started: { day: 'Day 2, Wed Dec 2' },
  submitted: 'unknown',
}
export const CARD_RECORD: RecordSpec = {
  subject: 'card',
  submitted: 'unknown',
  usable: 'No',
  access: 'Not available',
}
