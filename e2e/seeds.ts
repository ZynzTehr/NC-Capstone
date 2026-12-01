// e2e/seeds.ts
export type Seed = { kind: 'amount' | 'text'; typed: string }

/** Values no page would contain. Every amount and free-text value a browser test types is listed here. */
export const seeds: Seed[] = [
  { kind: 'amount', typed: '731.19' },
  { kind: 'amount', typed: '268.43' },
  { kind: 'text', typed: 'SEED-LABEL-KQ7' },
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
