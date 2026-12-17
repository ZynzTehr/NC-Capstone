// src/design/primitives/credit-word-ids.ts
// Lightweight map from credit-reader glossary word labels to Wren entry IDs and spotlight target IDs.
import type { TargetId } from './targets'

export type CreditWordMeta = { entryId: string; targetId: TargetId }

export const CREDIT_WORD_IDS: Readonly<Record<string, CreditWordMeta>> = {
  'Credit bureau': { entryId: 'W61', targetId: 'credit-word-bureau' },
  Collection: { entryId: 'W62', targetId: 'credit-word-collection' },
  Inquiry: { entryId: 'W63', targetId: 'credit-word-inquiry' },
  Dispute: { entryId: 'W64', targetId: 'credit-word-dispute' },
  Freeze: { entryId: 'W65', targetId: 'credit-word-freeze' },
  'Fraud alert': { entryId: 'W66', targetId: 'credit-word-fraud-alert' },
}
