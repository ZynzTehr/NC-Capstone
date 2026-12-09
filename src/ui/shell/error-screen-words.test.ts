// Unit suite error-screen-words: row EP12 of ticket 61, stage 3e (the owner's answers of 2026-12-08): the heading of the app's error screen
// is the owner's, the title follows it in the shell's `Title - Name` pattern, and neither is a banned phrase.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../app.config'
import { findBannedPhrases } from '../../packages/content/banned-phrases'
import { ERROR_HEADING, errorTitle } from './error-screen-words'

describe('the words of the error screen (EP12)', () => {
  test('the heading is the owner words and the title is the shell pattern', () => {
    expect(ERROR_HEADING).toBe('Sorry, this screen hit a snag')
    expect(errorTitle(name)).toBe(`Sorry, this screen hit a snag - ${name}`)
    expect(findBannedPhrases(ERROR_HEADING)).toEqual([])
  })
})
