// src/ui/wren/wren-words.ts
// Every person-facing string of Wren that is not one of the written answers (ticket 58, Strings): the dock, the panel, the
// spotlight card and the four refusals. Strings only, so a test can read them all. The ids W-U1 to W-U21 and OO1 to OO4 are
// the ticket's. Wren says "this site", never "the app", and says nothing about the working name.
import { creditReadsConfirmed } from '../../packages/content/records/credit-gate'

/** W-U1: the dock's two lines and its accessible name, which is the two joined. */
export const dockWords = {
  lead: 'Ask Wren',
  sub: 'Stuck on this screen?',
  name: 'Ask Wren, stuck on this screen?',
} as const

/** W-U2: the panel's heading and its line under it. */
export const panelHeading = 'Wren'
export const guideLine = (screenTitle: string): string => `Guide to: ${screenTitle}`

/** W-U3: the notice under the heading. */
export const notice = 'Written answers, not AI. What you type never leaves this page.'

/** W-U4: the close button's accessible name. */
export const closeName = 'Close Wren'

/** W-U5: the question box's label, its placeholder and its button. */
export const askWords = {
  label: 'Ask Wren a question about this screen',
  placeholder: 'Type a question',
  button: 'Ask',
} as const

/** W-U6: the hint under the box. */
export const askHint = 'Do not type a name, birth date, address, or a card, case or Social Security number.'

/** W-U7: the greeting, two lines, first in a new log. */
export const greeting = [
  "Hi, I'm Wren. I know this site, and only this site.",
  'Pick a question below or type your own. I can point at the thing you are looking for.',
] as const

/** W-U8: the chip headings. */
export const chipHeadings = {
  screen: 'Ask about this screen',
  words: 'Words on this screen',
  also: 'You could also ask',
  more: 'More questions',
} as const

/** W-U9: the buttons inside an answer. */
export const showMe = 'Show me'
export const takeMeTo = (screenTitle: string): string => `Take me to ${screenTitle} and show me`
export const didYouMean = (chip: string): string => `Did you mean: ${chip}`

/** W-U10: the tag above an answer a word's mark opened. */
export const wordTag = 'Word'

/** W-U11: the line a screen reader hears while Wren looks. It is not drawn. */
export const lookingLine = 'Wren is looking'

/** W-U12: no written answer, two lines. */
export const noAnswer = [
  'I do not have a written answer for that. I am not guessing.',
  'Here is what I can help with on this screen. One or two words work too.',
] as const

/** W-U13: the spotlight card's buttons and its line, and the line after Keep it lit. */
export const cardWords = {
  gotIt: 'Got it',
  keepLit: 'Keep it lit',
  ends: 'The dimming ends in a few seconds. Esc ends it.',
  kept: 'Esc ends it.',
} as const

/** W-U14: the card's accessible group name. */
export const cardName = 'Wren is pointing at something on this screen'

/** W-U15: under an answer whose other screen cannot open now. It names no reason, because the gates differ. */
export const cannotOpen = 'That screen cannot open from here right now.'

/** W-U16: the name of a "?" button, from its word. */
export const markName = (term: string): string => `What does ${term} mean?`

/** W-U20: the line About gains in "What happens to what you type". */
export const aboutLine =
  'The helper in the corner, Wren, gives written answers. It is not AI. What you type to it stays on this page and is gone when you reload.'

/** W-U21: a credit word whose meaning the credit section is not showing (stage F, when creditReader is stale or withdrawn). */
export const creditWordUnavailable =
  "I cannot show this word's meaning right now. The credit section lists official sources for it."

/** Stage F second line of OO1, shown only while credit-debt is live (ticket 57 creditReadsConfirmed gate). */
export const oo1DebtLine = 'The credit section lists official places to ask about a debt you do not know.'

export type RefusalId = 'OO1' | 'OO2' | 'OO3' | 'OO4'

/** The four refusals of the guard. Each carries no button except OO3 (stage F, hopping to the credit section). None repeats
 *  the person's words, names a sender or tells anyone to follow a sender's instructions. */
export const refusals: Record<RefusalId, readonly string[]> = {
  OO1: creditReadsConfirmed
    ? [
        'I do not have a written answer about money you may owe, fines or court. This site does not rank legal obligations or interpret court orders.',
        oo1DebtLine,
      ]
    : [
        'I do not have a written answer about money you may owe, fines or court. This site does not rank legal obligations or interpret court orders.',
      ],
  OO2: [
    'I do not have a written answer about eligibility or approval.',
    'The agency decides eligibility and timing. This site does not.',
    'Food in the top bar lists official places to apply.',
  ],
  OO3: [
    'I do not have a written answer about fraud or scams. The credit section lists the official places to report identity theft.',
  ],
  OO4: [
    'I do not have a written answer about legal questions. I am not a lawyer, and this site does not give legal advice.',
  ],
}

const one = (id: string, text: string): { id: string; text: string } => ({ id, text })

/** Every string above, each function given an example, as id and text, for the tests that read them all. */
export function allWords(): { id: string; text: string }[] {
  return [
    one('W-U1a', dockWords.lead),
    one('W-U1b', dockWords.sub),
    one('W-U1c', dockWords.name),
    one('W-U2a', panelHeading),
    one('W-U2b', guideLine('Enter money and costs')),
    one('W-U3', notice),
    one('W-U4', closeName),
    one('W-U5a', askWords.label),
    one('W-U5b', askWords.placeholder),
    one('W-U5c', askWords.button),
    one('W-U6', askHint),
    ...greeting.map((text, at) => one(`W-U7.${at + 1}`, text)),
    one('W-U8a', chipHeadings.screen),
    one('W-U8b', chipHeadings.words),
    one('W-U8c', chipHeadings.also),
    one('W-U8d', chipHeadings.more),
    one('W-U9a', showMe),
    one('W-U9b', takeMeTo('Will my money last?')),
    one('W-U9c', didYouMean('Who are you?')),
    one('W-U10', wordTag),
    one('W-U11', lookingLine),
    ...noAnswer.map((text, at) => one(`W-U12.${at + 1}`, text)),
    one('W-U13a', cardWords.gotIt),
    one('W-U13b', cardWords.keepLit),
    one('W-U13c', cardWords.ends),
    one('W-U13d', cardWords.kept),
    one('W-U14', cardName),
    one('W-U15', cannotOpen),
    one('W-U16', markName('Day 1')),
    one('W-U20', aboutLine),
    one('W-U21', creditWordUnavailable),
    one('OO1.debt', oo1DebtLine),
    ...Object.entries(refusals).flatMap(([id, lines]) => lines.map((text, at) => one(`${id}.${at + 1}`, text))),
  ]
}
