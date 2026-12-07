// src/ui/screens/credit/reader-fallback.test.ts
// Unit suite reader-fallback: row RD4 of ticket 57, checked without a browser. With the register's one checked date per record the
// reader can never be stale while steps 1 and 2 still show, so the mixed case is built here from the content package's own view
// (CV6 and CV10) and handed to the two components that draw steps 3 and 4. The components are called as functions and the
// elements they return are read directly, since the source scan bans a server renderer in src.
import { Children, isValidElement, type ReactNode } from 'react'
import { describe, expect, test } from 'vite-plus/test'
import { creditReader, register, type CreditReaderView, type OfficialLink } from '../../../packages/content/index'
import { SourceIndex } from '../../parts/source-index'
import { Glossary } from './glossary'
import { Reader, ReaderFallback } from './reader'

const STALE_WARNING =
  'The sample report and the words were last checked on November 1 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.'

type Fallback = Exclude<CreditReaderView, { view: 'ready' }>

function readerWith(change: { checked?: string; withdrawn?: boolean }): CreditReaderView | null {
  return creditReader(
    '2026-12-07',
    register.map((record) => (record.id === 'credit-reader' ? { ...record, ...change } : record)),
  )
}
function fallbackOf(view: CreditReaderView | null): Fallback {
  if (view === null || 'sample' in view) throw new Error('the reader is not a fallback')
  return view
}

/** What a fallback draws: its first paragraph's text and the links it hands to the sources index. */
function drawn(view: Fallback): { text: string; links: OfficialLink[] } {
  const inner = ReaderFallback({ view })
  if (!isValidElement<{ children?: ReactNode }>(inner)) throw new Error('no element')
  const [paragraph, index] = Children.toArray(inner.props.children)
  if (!isValidElement<{ children?: string }>(paragraph) || paragraph.type !== 'p') throw new Error('no paragraph')
  if (!isValidElement<{ links: OfficialLink[] }>(index) || index.type !== SourceIndex) throw new Error('no index')
  return { text: paragraph.props.children ?? '', links: index.props.links }
}

describe('RD4 a stale reader draws its warning and its official sources in place of the sample and the words', () => {
  for (const [name, part] of [
    ['the sample report (step 3)', Reader],
    ['the six words (step 4)', Glossary],
  ] as const) {
    test(name, () => {
      const view = fallbackOf(readerWith({ checked: '2026-11-01' }))
      const element = part({ view })
      // Step 3 and step 4 each hand the stale view to the one fallback: no sample, no list of words.
      expect(isValidElement(element) && element.type === ReaderFallback).toBe(true)
      const { text, links } = drawn(view)
      expect(text).toBe(STALE_WARNING)
      expect(links.length).toBeGreaterThan(0)
      expect(links).toEqual(view.sourceIndex)
    })
  }
  test('a withdrawn reader draws its notice and its sources the same way', () => {
    const view = fallbackOf(readerWith({ withdrawn: true }))
    for (const part of [Reader, Glossary]) {
      const element = part({ view })
      expect(isValidElement(element) && element.type === ReaderFallback).toBe(true)
    }
    const { text, links } = drawn(view)
    expect('notice' in view ? view.notice : '').not.toBe('')
    expect(text).toBe('notice' in view ? view.notice : '')
    expect(links).toEqual(view.sourceIndex)
  })
})
