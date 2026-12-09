// scripts/motion-files.test.ts
// Rows MG7 and MW5 of ticket 62 (stage 2, tier 3) that read files as text, which a test under src/ui cannot do. The raw hints
// of the device and the frame probe stay inside src/ui/motion/, the hook gives out exactly six names, and Automatic's hint
// claims what the build reads: the longer sentence (M5b) only with the probe, and the shorter (M5a) only without it.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`],
  )
}

const provider = readFileSync('src/ui/motion/motion-provider.tsx', 'utf8')
const words = readFileSync('src/ui/motion/motion-words.ts', 'utf8')
const signals = readFileSync('src/ui/motion/device-signals.ts', 'utf8')

describe('MG7 the raw hints never leave src/ui/motion/', () => {
  test('no file outside the folder imports the signals or the probe', () => {
    for (const path of walk('src')) {
      if (path.startsWith('src/ui/motion/') || !/\.tsx?$/.test(path)) continue
      const text = readFileSync(path, 'utf8')
      expect(text, path).not.toMatch(/from\s*['"][^'"]*\/(device-signals|frame-probe)(\.tsx?)?['"]/)
    }
  })
  test('the hook gives out exactly six names, and no raw number', () => {
    const type = /export type MotionValue = \{([\s\S]*?)\n\}/.exec(provider)?.[1] ?? ''
    const names = [...type.matchAll(/^\s{2}(\w+)\??:/gm)].map((match) => match[1])
    expect(names).toEqual(['level', 'reason', 'choice', 'setChoice', 'reduceOn', 'heavyAllowed'])
    expect(type).not.toMatch(/\bnumber\b/)
  })
  test('the pure functions of the signals module take their source with no default', () => {
    for (const name of ['readSignals', 'watchSignals']) {
      const signature = new RegExp(`export function ${name}\\(([^)]*)\\)`).exec(signals)?.[1] ?? '='
      expect(signature, name).not.toContain('=')
    }
  })
  test('nothing the signals module reads is logged, stored, sent or put in the address, the title or a cookie', () => {
    for (const text of [signals, provider, readFileSync('src/ui/motion/frame-probe.ts', 'utf8')]) {
      expect(text).not.toMatch(
        /\b(console|fetch|localStorage|sessionStorage|indexedDB|history|location|cookie|title)\b\s*[.([=]/,
      )
    }
  })
})

describe('MW5 Automatic claims only what the build reads', () => {
  const M5A = "The page chooses. It follows your device's motion setting."
  const M5B =
    'The page chooses. It may check your device, your connection and how fast this page draws. It does this in this page and sends nothing.'
  const probes = /\brunProbe\b/.test(provider)
  const reads = /\breadLive\b/.test(provider) && /\bonSignalsChange\b/.test(provider)
  test('the build that has the probe and the signals shows M5b, and never M5a', () => {
    expect(probes).toBe(true)
    expect(reads).toBe(true)
    expect(words).toContain(M5B)
    expect(words).not.toContain(M5A)
  })
  test('a build with neither would show M5a, and a build with one without the other shows neither', () => {
    // The tie, stated as a rule over the two files: M5b is in the words file if and only if the provider runs the probe and reads the signals.
    expect(words.includes(M5B)).toBe(probes && reads)
    expect(words.includes(M5A)).toBe(!probes && !reads)
  })
})

describe('MX3 and MP6 imperative motion goes through one file, with no library and no style written', () => {
  const sources = walk('src').filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
  test('only src/ui/motion/play.ts calls .animate(', () => {
    const callers = sources.filter((path) => /\.animate\(/.test(readFileSync(path, 'utf8')))
    expect(callers).toEqual(['src/ui/motion/play.ts'])
  })
  test("no file under src imports the Motion library (ticket 62, Question 1: the browser's own animate)", () => {
    for (const path of sources) {
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/from\s*['"]motion(\/[^'"]*)?['"]/)
    }
  })
  test('the files of src/ui/motion/ write no style attribute, no style element and no inline style', () => {
    for (const path of sources.filter((file) => file.startsWith('src/ui/motion/'))) {
      const text = readFileSync(path, 'utf8').replaceAll(/\/\/.*$/gm, '')
      expect(text, path).not.toMatch(/\.style\b|cssText|setAttribute\(\s*['"]style|createElement\(\s*['"]style/)
    }
  })
  test('the two growths make their surface with a class and a node of their own, and send it nowhere', () => {
    const text = readFileSync('src/ui/motion/grow-into.ts', 'utf8')
    expect(text).toContain("setAttribute('aria-hidden', 'true')")
    expect(text).not.toMatch(/\b(fetch|localStorage|sessionStorage|indexedDB|history|location|cookie)\b\s*[.([=]/)
  })
})
