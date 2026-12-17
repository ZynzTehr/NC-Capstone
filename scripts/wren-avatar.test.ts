// scripts/wren-avatar.test.ts
// Unit suite wren-avatar: the acceptance line of ticket 58 that Wren's avatar is an original SVG with six poses and no image
// file (with rows AN8 and SZ4 as they apply to the drawing). It lives in scripts/ because a test under src/ may not import
// node:fs, and the drawing is read as text.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { POSES } from '../src/design/primitives/wren-avatar.tsx'

const source = readFileSync('src/design/primitives/wren-avatar.tsx', 'utf8')
const sheet = readFileSync('src/design/primitives/wren-trigger.module.css', 'utf8')

describe('the drawing of Wren', () => {
  test('there are six poses, each named in the drawing', () => {
    expect([...POSES]).toEqual(['rest', 'listening', 'thinking', 'pointing', 'glad', 'unsure'])
    for (const pose of POSES) expect(source, pose).toContain(`${pose}:`)
  })
  test('the drawing holds no image, no link and no style, and writes no colour', () => {
    for (const word of ['<image', 'href', 'xlink', 'url(', 'data:', 'foreignObject', 'import.meta']) {
      expect(source, word).not.toContain(word)
    }
    expect(source).not.toMatch(/\bstyle\b/)
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(source).not.toMatch(/\b(?:fill|stroke)="/)
  })
  test('the colours of the drawing are the four new tokens and the page tokens, by class', () => {
    for (const token of ['--wren-body', '--wren-belly', '--wren-wing', '--wren-beak', '--ink', '--pencil']) {
      expect(sheet, token).toContain(`var(${token})`)
    }
  })
})
