// src/ui/wren/answers/credit.ts
// Stage F credit entries (W61 to W67 of ticket 58). Each credit word definition is read from ticket 57's creditReader(today)
// only when its view is ready (decision 21, authored-content rule 4); otherwise answerLinesFor returns W-U21. No credit fact
// is duplicated here.
import { creditReader, type ContentDate, type Register } from '../../../packages/content/index'
import type { TargetId } from '../targets'
import { creditWordUnavailable } from '../wren-words'
import type { Entry } from './types'

export type CreditWordMeta = { entryId: string; targetId: TargetId }

/** Map from credit-reader glossary word label (G1 to G12) to its Wren entry id and spotlight target id. */
export const CREDIT_WORD_IDS: Readonly<Record<string, CreditWordMeta>> = {
  'Credit bureau': { entryId: 'W61', targetId: 'credit-word-bureau' },
  Collection: { entryId: 'W62', targetId: 'credit-word-collection' },
  Inquiry: { entryId: 'W63', targetId: 'credit-word-inquiry' },
  Dispute: { entryId: 'W64', targetId: 'credit-word-dispute' },
  Freeze: { entryId: 'W65', targetId: 'credit-word-freeze' },
  'Fraud alert': { entryId: 'W66', targetId: 'credit-word-fraud-alert' },
}

const CREDIT_ENTRY_WORDS: Readonly<Record<string, string>> = {
  W61: 'Credit bureau',
  W62: 'Collection',
  W63: 'Inquiry',
  W64: 'Dispute',
  W65: 'Freeze',
  W66: 'Fraud alert',
}

export const CREDIT_ENTRIES: readonly Entry[] = [
  {
    id: 'W61',
    screens: ['credit', 'credit-route'],
    chip: 'What is a credit bureau?',
    answer: [creditWordUnavailable],
    callout: 'Credit bureau is explained here.',
    target: { 'credit-route': 'credit-word-bureau' },
    term: 'Credit bureau',
    keywords: ['credit bureau', 'bureau', 'equifax', 'experian', 'transunion', 'reporting company'],
    names: [],
  },
  {
    id: 'W62',
    screens: ['credit', 'credit-route'],
    chip: 'What is a collection?',
    answer: [creditWordUnavailable],
    callout: 'Collection is explained here.',
    target: { 'credit-route': 'credit-word-collection' },
    term: 'Collection',
    keywords: ['collection', 'collections', 'collector'],
    names: [],
  },
  {
    id: 'W63',
    screens: ['credit', 'credit-route'],
    chip: 'What is an inquiry?',
    answer: [creditWordUnavailable],
    callout: 'Inquiry is explained here.',
    target: { 'credit-route': 'credit-word-inquiry' },
    term: 'Inquiry',
    keywords: ['inquiry', 'inquiries', 'who looked', 'credit pull'],
    names: [],
  },
  {
    id: 'W64',
    screens: ['credit', 'credit-route'],
    chip: 'What is a dispute?',
    answer: [creditWordUnavailable],
    callout: 'Dispute is explained here.',
    target: { 'credit-route': 'credit-word-dispute' },
    term: 'Dispute',
    keywords: ['dispute', 'disputing', 'wrong line', 'error on report'],
    names: [],
  },
  {
    id: 'W65',
    screens: ['credit', 'credit-route'],
    chip: 'What is a freeze?',
    answer: [creditWordUnavailable],
    callout: 'Freeze is explained here.',
    target: { 'credit-route': 'credit-word-freeze' },
    term: 'Freeze',
    keywords: ['freeze', 'security freeze', 'credit freeze', 'lock credit'],
    names: [],
  },
  {
    id: 'W66',
    screens: ['credit', 'credit-route'],
    chip: 'What is a fraud alert?',
    answer: [creditWordUnavailable],
    callout: 'Fraud alert is explained here.',
    target: { 'credit-route': 'credit-word-fraud-alert' },
    term: 'Fraud alert',
    keywords: ['alert on my file', 'initial alert', 'credit alert'],
    names: [],
  },
  {
    id: 'W67',
    screens: ['credit'],
    chip: 'Where do I start?',
    answer: [
      'The credit section opens with one plain question, "What brings you here?". Pick the one closest to now and you will see only the steps for it.',
    ],
    callout: 'Pick the one closest to now.',
    target: { credit: 'credit-questions' },
    keywords: ['where do i start', 'credit section', 'credit report', 'what brings you here', 'start credit'],
    names: ['What brings you here?'],
  },
]

/** The answer lines shown for an entry on `today`. For W61 to W66 this reads the word's `meaning` from `creditReader(today)`
 *  when that view is ready, and returns W-U21 when the reader is stale, withdrawn or missing (decision 21, rows CR1 to CR3). */
export function answerLinesFor(entry: Entry, today: ContentDate, from?: Register): readonly string[] {
  const word = Object.hasOwn(CREDIT_ENTRY_WORDS, entry.id) ? CREDIT_ENTRY_WORDS[entry.id] : undefined
  if (word === undefined) return entry.answer
  const reader = creditReader(today, from)
  if (reader === null || !('words' in reader)) return [creditWordUnavailable]
  const found = reader.words.find((item) => item.word === word)
  return found === undefined ? [creditWordUnavailable] : [found.meaning]
}
