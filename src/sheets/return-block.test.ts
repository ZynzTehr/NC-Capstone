// src/sheets/return-block.test.ts
import { describe, expect, test } from 'vite-plus/test'
import { siteUrl } from '../../app.config'
import { danaExampleSession, emptySession } from '../domain'
import { returnBlockCopyText } from './return-block'
import { toCopyText } from './to-plain-text'
import { weekSheet } from './week-sheet'

describe('returnBlockCopyText', () => {
  test('returns null for an empty session', () => {
    expect(returnBlockCopyText(emptySession, siteUrl)).toBeNull()
  })

  test('matches the weekSheet returnBlock plain text for a filled session', () => {
    const session = danaExampleSession
    const fromReturnBlock = returnBlockCopyText(session, siteUrl)
    const sheet = weekSheet(
      session,
      { sections: ['returnBlock'], applicationFacts: [] },
      { siteUrl, printDate: '', versions: [] },
    )
    expect(sheet).not.toBeNull()
    expect(fromReturnBlock).toBe(sheet === null ? null : toCopyText(sheet))
  })
})
