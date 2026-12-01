// e2e/seeds.ts
export type Seed = { kind: 'amount' | 'text'; typed: string }

/** Values no page would contain. Every amount and free-text value a browser test types is listed here. */
export const seeds: Seed[] = [
  { kind: 'amount', typed: '731.19' },
  { kind: 'amount', typed: '268.43' },
  { kind: 'text', typed: 'SEED-LABEL-KQ7' },
  { kind: 'text', typed: 'SEED-TIME-R4' },
  { kind: 'amount', typed: '417.07' },
  { kind: 'amount', typed: '3.61' },
  { kind: 'amount', typed: '592.83' },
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

/**
 * True when the text holds the form. A form of digits only is read on hex boundaries: the random load id of a
 * history entry is 16 hex digits and can hold any short run of digits by chance, but a hex digit on either side
 * means the run is part of a longer hex word and not an amount.
 */
export function holdsForm(text: string, form: string): boolean {
  if (!/^[0-9]+$/.test(form)) return text.includes(form)
  let at = text.indexOf(form)
  while (at !== -1) {
    const before = text.charAt(at - 1)
    const after = text.charAt(at + form.length)
    if (!/[0-9a-fA-F]/.test(before) && !/[0-9a-fA-F]/.test(after)) return true
    at = text.indexOf(form, at + 1)
  }
  return false
}
