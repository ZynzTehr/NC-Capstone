// e2e/seeds.ts
export type Seed = { kind: 'amount' | 'text' | 'zip'; typed: string }

/** Values no page would contain. Every amount and free-text value a browser test types is listed here. */
export const seeds: Seed[] = [
  { kind: 'amount', typed: '731.19' },
  { kind: 'amount', typed: '268.43' },
  { kind: 'text', typed: 'SEED-LABEL-KQ7' },
  { kind: 'text', typed: 'SEED-TIME-R4' },
  { kind: 'amount', typed: '417.07' },
  { kind: 'amount', typed: '113.61' },
  { kind: 'amount', typed: '592.83' },
  { kind: 'amount', typed: '186.57' },
  { kind: 'amount', typed: '129.38' },
  { kind: 'amount', typed: '141.76' },
  { kind: 'text', typed: 'SEED-WORDS-V2' },
  { kind: 'text', typed: 'SEED-NOTE-W9' },
  { kind: 'amount', typed: '905.31' },
  { kind: 'amount', typed: '614.28' },
  { kind: 'amount', typed: '473.19' },
  { kind: 'amount', typed: '106.43' },
  { kind: 'amount', typed: '781.56' },
  { kind: 'text', typed: 'SEED-LABEL-ZM3' },
  { kind: 'amount', typed: '429.74' },
  { kind: 'text', typed: 'SEED-LABEL-ZN8' },
  { kind: 'amount', typed: '345.67' },
  { kind: 'amount', typed: '158.36' },
  { kind: 'amount', typed: '352.64' },
  { kind: 'amount', typed: '149.82' },
  { kind: 'amount', typed: '412.77' },
  { kind: 'amount', typed: '538.61' },
  { kind: 'text', typed: 'SEED-TIME-U9' },
  { kind: 'zip', typed: '94401' },
]

/** The forms searched for: as typed, percent-encoded, base64 of its UTF-8 bytes, and for an amount its integer cents. */
export function seedForms(seed: Seed): string[] {
  const forms = [seed.typed]
  const encoded = encodeURIComponent(seed.typed)
  if (encoded !== seed.typed) forms.push(encoded)
  forms.push(Buffer.from(seed.typed, 'utf8').toString('base64'))
  if (seed.kind === 'amount') forms.push(seed.typed.replace('.', ''))
  return forms
}

const SHIFT_SKIP = [0, 2, 3]

function trimmedCore(bytes: Buffer, offset: number): string {
  const total = offset + bytes.length
  const encoded = Buffer.concat([Buffer.alloc(offset), bytes])
    .toString('base64')
    .replace(/=+$/, '')
  // Drop the leading characters that depend on the prefix and the last one when the suffix changes it.
  const tail = total % 3 === 0 ? 0 : 1
  return encoded.slice(SHIFT_SKIP[offset] ?? 0, encoded.length - tail)
}

function urlSafe(text: string): string {
  return text.replaceAll('+', '-').replaceAll('/', '_')
}

/**
 * Every form the guard searches: seedForms, plus unpadded and URL-safe base64, lower case, hex, and the base64 core of
 * the value at each of the three byte offsets, so a seed wrapped inside a longer encoded value is still found.
 */
export function seedSearchForms(seed: Seed): string[] {
  const bytes = Buffer.from(seed.typed, 'utf8')
  const forms = new Set(seedForms(seed))
  const padded = bytes.toString('base64')
  forms.add(padded.replace(/=+$/, ''))
  forms.add(urlSafe(padded))
  forms.add(urlSafe(padded).replace(/=+$/, ''))
  forms.add(seed.typed.toLowerCase())
  forms.add(bytes.toString('hex'))
  for (const offset of [0, 1, 2]) {
    const core = trimmedCore(bytes, offset)
    if (core.length >= 6) {
      forms.add(core)
      forms.add(urlSafe(core))
    }
  }
  return [...forms]
}
