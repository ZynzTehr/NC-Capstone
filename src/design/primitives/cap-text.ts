// src/design/primitives/cap-text.ts
// No React import, so a test can reach it.

/** The text cut to its first `maxLines` lines and then to its first `maxLength` characters. A line break ends a line, so
 *  a thirteenth line is cut with its break, a blank line included. `\r\n` and `\r` count as one line break. */
export function capText(text: string, maxLength: number, maxLines: number): string {
  return text.replace(/\r\n?/g, '\n').split('\n').slice(0, maxLines).join('\n').slice(0, maxLength)
}
