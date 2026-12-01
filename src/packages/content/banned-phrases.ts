// src/packages/content/banned-phrases.ts
export type BannedPhrase = { id: string; backs: string; pattern: RegExp }
export const bannedPhrases: BannedPhrase[] = [
  {
    id: 'B01',
    backs: 'no eligibility claim',
    pattern: /\byou(?:'re| are| will be| may be| might be| could be| should be) (?:likely |probably )?eligible\b/i,
  },
  {
    id: 'B02',
    backs: 'no eligibility claim',
    pattern: /\byou (?:will |may |might |could |should |probably |likely )?qualif(?:y|ied)\b/i,
  },
  {
    id: 'B03',
    backs: 'no approval claim',
    pattern: /\b(?:will be|are|is|was|has been|have been|get|gets|got) approved\b/i,
  },
  {
    id: 'B04',
    backs: 'no approval claim',
    pattern: /\bguaranteed approval\b|\bapproval is (?:certain|likely|automatic)\b/i,
  },
  { id: 'B05', backs: 'wording promises nothing', pattern: /\bguarantee(?:s|d)?\b/i },
  {
    id: 'B06',
    backs: 'no fee-waiver claim',
    pattern: /\bfees? (?:is|are|will be|has been|have been|gets?) waived\b|\bwill waive\b/i,
  },
  {
    id: 'B07',
    backs: 'submitted is not accepted',
    pattern:
      /\b(?:application|request|form|claim) (?:is|was|has been|will be) (?:accepted|received|processed|complete|completed)\b|\bsuccessfully (?:submitted|filed|sent)\b/i,
  },
  {
    id: 'B08',
    backs: 'opening a link is not filing',
    pattern: /\byou(?:'ve| have)(?: now)? (?:applied|filed|submitted)\b|\b(?:filed|submitted|sent) for you\b/i,
  },
  {
    id: 'B09',
    backs: 'a deferral is not savings',
    pattern: /\byou(?: will| can| could)? save\b|\bsav(?:es|ed|ing|ings) (?:you|of|money)\b|\bmoney saved\b/i,
  },
  {
    id: 'B10',
    backs: 'a zero buffer is not safe',
    pattern:
      /\b(?:is|are|you're|you are|looks|look) (?:safe|covered|fine|all set|in the clear)\b|\bsafe to\b|\ball[- ]clear\b/i,
  },
  {
    id: 'B11',
    backs: 'a lower minimum is not forgiveness',
    pattern: /\bforgiv(?:e|es|en|ing|eness)\b|\bdebt (?:is|was|will be) (?:cancelled|canceled|erased|cleared|wiped)\b/i,
  },
  {
    id: 'B12',
    backs: 'never tell someone to acknowledge a disputed debt',
    pattern:
      /\backnowledg(?:e|es|ed|ing) (?:the|this|that|your|a|any) (?:debt|balance|account)\b|\badmit (?:the|this|that|your) debt\b|\b(?:agree|admit|say|confirm) (?:that )?you owe\b/i,
  },
  {
    id: 'B13',
    backs: 'never tell someone to pay a disputed debt',
    pattern:
      /\b(?:pay|repay|settle|pay off) (?:the|this|that|your|a|any) (?:collector|collection agency|collection|old debt|disputed debt|debt)\b|\bmake a payment (?:to|on|toward|towards) (?:the|this|that|your|a) (?:collector|collection|debt)\b/i,
  },
]

const NEGATION = /\b(?:not|no|never|cannot|nor|neither|without)\b|\b\w+n't\b/gi
const BREAK = /\b(?:and|but)\b/i

/** True when a negation stands ahead of the match with no and or but between the last one and the match. */
function excused(before: string): boolean {
  const last = [...before.matchAll(NEGATION)].at(-1)
  if (last === undefined) return false
  return !BREAK.test(before.slice(last.index + last[0].length))
}

/** Each pattern is tried on each sentence. A negation ahead of the match in the same sentence allows it. */
export function findBannedPhrases(text: string): { id: string; sentence: string }[] {
  const found: { id: string; sentence: string }[] = []
  for (const sentence of text.replaceAll('\u2019', "'").split(/[.!?;]+/)) {
    for (const phrase of bannedPhrases) {
      const match = phrase.pattern.exec(sentence)
      if (match === null) continue
      if (excused(sentence.slice(0, match.index))) continue
      found.push({ id: phrase.id, sentence: sentence.trim() })
    }
  }
  return found
}
