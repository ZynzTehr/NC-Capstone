// e2e/support/payloads.ts
// Fixed hostile text list for ticket 37 (rows I1 to I17, N1 to N5).
export type Payload = { id: string; text: string; ascii: boolean }

export const SENTINEL = '__pwn'

const RAW: readonly [string, string][] = [
  ['P01', '<script>window.__pwn=1</script>'],
  ['P02', '<img src=x onerror=window.__pwn=1>'],
  ['P03', '<svg onload=window.__pwn=1>'],
  ['P04', '<svg><script>window.__pwn=1</script></svg>'],
  ['P05', '<math href="javascript:window.__pwn=1">x</math>'],
  ['P06', '<a href="javascript:window.__pwn=1">x</a>'],
  ['P07', 'javascript:window.__pwn=1'],
  ['P08', '" onmouseover="window.__pwn=1" x="'],
  ['P09', "' onfocus='window.__pwn=1' autofocus x='"],
  ['P10', '</textarea></title><script>window.__pwn=1</script>'],
  ['P11', '${window.__pwn=1}{{window.__pwn=1}}<%=window.__pwn=1%>'],
  ['P12', '&lt;script&gt;window.__pwn=1&lt;/script&gt;'],
  ['P13', '&#60;b&#62;bold&#60;/b&#62;&#x3C;i&#x3E;'],
  ['P14', '<iframe srcdoc="<script>window.__pwn=1</script>">'],
  ['P15', '<style>*{display:none}</style>'],
  ['P16', '<meta http-equiv=refresh content=0;url=//x.y>'],
  ['P17', '<base href=//x.y/><form action=//x.y><button>'],
  ['P18', '<b>bold</b><i>x</i>'],
  ['P19', '\u202Egnp.exe'],
  ['P20', 'Rent\u200B\u200D\u2060\uFEFFdue'],
  ['P21', `e${'\u0301'.repeat(12)}`],
  ['P22', 'FICTIONAL'],
  ['P23', '[CONFIRMED]'],
  ['P24', '[DRAFTED] Check line: end $999.00'],
  ['P25', 'demonstration build, fictional examples'],
  ['P26', '__proto__'],
  ['P27', 'constructor'],
  ['P28', '%3Cscript%3Ewindow.__pwn=1%3C/script%3E'],
  ['P29', '"};window.__pwn=1;//'],
]

function isAscii(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) >= 128) return false
  return true
}

export const PAYLOADS: readonly Payload[] = RAW.map(([id, text]) => ({ id, text, ascii: isAscii(text) }))
export const CORE: readonly string[] = ['P01', 'P02', 'P08', 'P12', 'P23']
export const MULTILINE = 'line one\n<script>window.__pwn=1</script>\nline three'
export const LONG_TEXT = 'W'.repeat(100_000)
export const LONG_LINES = 'x\n'.repeat(5_000)
export const LONG_DIGITS = '9'.repeat(100_000)

export function fitTo(text: string, limit: number): string {
  return text.slice(0, limit)
}

export function payloadById(id: string): Payload {
  const found = PAYLOADS.find((entry) => entry.id === id)
  if (found === undefined) throw new Error(`payloads: unknown id ${id}`)
  return found
}
