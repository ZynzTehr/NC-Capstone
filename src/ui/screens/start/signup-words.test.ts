// Unit suite signup-words: row SU6 of ticket 61, stage 3e (the owner's answers of 2026-12-08): the words of Sign up and its note are the
// owner's, word for word, and none is a banned phrase. The note promises nothing about accounts beyond "after the demonstration" and says
// the site keeps nothing a person types.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { SIGN_UP_LABEL, SIGN_UP_NOTE, SIGN_UP_TAG } from './signup-words'

describe('the words of Sign up (SU6)', () => {
  test('they are the owner words and pass the banned phrases', () => {
    expect(SIGN_UP_LABEL).toBe('Sign up')
    expect(SIGN_UP_TAG).toBe('Coming soon')
    expect(SIGN_UP_NOTE).toBe(
      "Accounts are coming after the demonstration. You don't need one now: this site keeps nothing you type.",
    )
    for (const line of [SIGN_UP_LABEL, SIGN_UP_TAG, SIGN_UP_NOTE]) expect(findBannedPhrases(line), line).toEqual([])
  })
})
